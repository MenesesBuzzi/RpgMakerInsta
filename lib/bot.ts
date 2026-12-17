import { TIPOS } from "./tipos.ts";

export type Ficha = {
  slug: string; tipo: string; titulo: string; resumo: string;
  campos: Record<string, string>; segredos: string; ligacoes: string[];
  sugestoes: string[]; publicado: boolean; imagem?: boolean; legenda?: string; nova?: boolean;
  livro?: string; // slug da ficha "mundo" (o livro) a que pertence
};
export type Estado = { tipo?: string; ficha?: Ficha; livro?: string };

export type Deps = {
  estado(): Promise<Estado>;
  gravarEstado(e: Estado): Promise<void>;
  listar(): Promise<Ficha[]>;
  gravar(f: Ficha): Promise<void>;
  gravarImagem(slug: string, bytes: Uint8Array): Promise<void>;
  ia(sistema: string, texto: string, audio?: Uint8Array, json?: boolean): Promise<string>;
  responder(texto: string): Promise<void>;
  baixar(fileId: string): Promise<Uint8Array>;
};

export type Mensagem = {
  text?: string; caption?: string;
  voice?: { file_id: string }; audio?: { file_id: string };
  photo?: { file_id: string; file_size?: number }[];
};

export const AJUDA = `📜 Grimório

Criar fichas (pode escrever a ideia junto ou mandar áudio depois):
/mundo /regiao /faccao /npc /monstro /animal /item /evento /regra

Na ficha aberta:
/ver — mostrar de novo
/revisar — corrigir e apontar contradições
/salvar — guardar como rascunho
/publicar — guardar e mostrar no site
/cancelar — descartar

Livros (cada /mundo é um livro na estante do site):
/livros — ver os livros e qual está aberto
/livro nome — escrever dentro desse livro
/jogar nome — jogar o livro (o mestre é a IA); /sair para voltar

Outros:
/ideias tema — três caminhos para escolher
/lista — tudo que já foi guardado
/editar nome — reabrir uma ficha
/ocultar nome — tirar do site

Ilustração: mande a foto com o nome da ficha na legenda (ou sem legenda, para a ficha aberta).`;

export const slugify = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

const BASE = `Você ajuda um autor a escrever a lore de um RPG de mundo aberto, com exploração e turnos.
Responda em português do Brasil. Os fatos do autor mandam: nunca os mude sem ele pedir.`;

const resumoDoMundo = (fichas: Ficha[]) =>
  fichas.map((f) => `- [${f.tipo}] ${f.titulo}: ${f.resumo}`).join("\n") || "(nada ainda)";

export function mostrar(f: Ficha) {
  const t = TIPOS[f.tipo];
  const marca = (k: string) => (f.sugestoes.includes(k) ? " (sugestão)" : "");
  const linhas = Object.entries(t.campos)
    .filter(([k]) => f.campos[k]).map(([k, rotulo]) => `\n${rotulo}${marca(k)}:\n${f.campos[k]}`);
  return [`📖 ${f.titulo} — ${t.nome}`, f.resumo + marca("resumo"), ...linhas,
    f.segredos && `\n🔒 Segredos${marca("segredos")} (não vão para o site):\n${f.segredos}`,
    f.ligacoes.length ? `\nLigações: ${f.ligacoes.join(", ")}` : ""].filter(Boolean).join("\n");
}

async function montar(d: Deps, tipo: string, atual: Ficha | undefined, texto: string, audio?: Uint8Array, livroAtual?: string) {
  const fichas = await d.listar();
  const t = TIPOS[tipo];
  const sistema = `${BASE}
Monte ou atualize uma ficha do tipo "${t.nome}". Devolva só JSON:
{"titulo":"","resumo":"uma frase","campos":{},"segredos":"","ligacoes":[],"sugestoes":[],"pergunta":""}
"campos" usa apenas estas chaves: ${JSON.stringify(t.campos)}. Todos os valores são texto.
Complete o que faltar e liste em "sugestoes" a chave de todo campo que você inventou (inclusive "resumo" ou "segredos").
Ao atualizar, mantenha o que não foi pedido para mudar; campo confirmado pelo autor sai de "sugestoes".
"pergunta": uma pergunta curta, ou o aviso de uma contradição com o mundo.
Mundo já escrito:
${resumoDoMundo(fichas)}`;
  const pedido = `${atual ? `Ficha atual:\n${JSON.stringify(atual)}\n\n` : ""}Autor: ${texto || "(veja o áudio)"}`;
  const r = JSON.parse(await d.ia(sistema, pedido, audio, true));
  const titulo = String(r.titulo || atual?.titulo || "Sem nome");
  const campos: Record<string, string> = {};
  for (const k of Object.keys(t.campos)) if (r.campos?.[k]) campos[k] = String(r.campos[k]);
  let slug = atual?.slug ?? (slugify(titulo) || "ficha");
  // não sobrescreve outra ficha que tenha o mesmo nome
  if (!atual) for (let n = 2; fichas.some((f) => f.slug === slug); n++) slug = `${slugify(titulo) || "ficha"}-${n}`;
  const ficha: Ficha = {
    slug, tipo, titulo, resumo: String(r.resumo ?? ""), campos,
    segredos: String(r.segredos ?? ""), ligacoes: (r.ligacoes ?? []).map(String),
    sugestoes: (r.sugestoes ?? []).map(String), publicado: atual?.publicado ?? false,
    imagem: atual?.imagem, legenda: atual?.legenda, nova: atual ? atual.nova : true,
    livro: tipo === "mundo" ? undefined : (atual?.livro ?? livroAtual),
  };
  await d.gravarEstado({ tipo, ficha });
  await d.responder(mostrar(ficha) + (r.pergunta ? `\n\n❓ ${r.pergunta}` : "") + "\n\n/salvar ou /publicar quando aprovar.");
}

export async function tratar(m: Mensagem, dep: Deps) {
  const e = await dep.estado();
  // o livro aberto continua aberto entre uma ficha e outra
  const d: Deps = { ...dep, gravarEstado: (n) => dep.gravarEstado({ livro: e.livro, ...n }) };

  if (m.photo?.length) {
    const nome = slugify(m.caption ?? "");
    const fichas = await d.listar();
    const alvo = nome ? fichas.find((f) => f.slug === nome) : e.ficha;
    if (!alvo) return d.responder("Não achei a ficha. Mande a foto com o nome dela na legenda (veja /lista).");
    // maior versão com até 1 MB
    const foto = [...m.photo].reverse().find((p) => (p.file_size ?? 0) <= 1_000_000) ?? m.photo[0];
    await d.gravarImagem(alvo.slug, await d.baixar(foto.file_id));
    const nova = { ...alvo, imagem: true, legenda: alvo.titulo };
    if (e.ficha?.slug === alvo.slug) await d.gravarEstado({ ...e, ficha: { ...e.ficha, imagem: true, legenda: alvo.titulo } });
    if (fichas.some((f) => f.slug === alvo.slug)) await d.gravar(nova);
    return d.responder(`🖼️ Ilustração guardada em "${alvo.titulo}".`);
  }

  const voz = m.voice ?? m.audio;
  const texto = (m.text ?? "").trim();
  if (!texto && !voz) return d.responder("Mande texto, áudio ou uma foto. /ajuda mostra os comandos.");

  const comando = texto.match(/^\/([a-z]+)(?:@\w+)?\s*([\s\S]*)$/i);
  if (comando) {
    const c = comando[1].toLowerCase();
    const resto = comando[2].trim();

    if (Object.hasOwn(TIPOS, c)) {
      if (resto) return montar(d, c, undefined, resto, undefined, e.livro);
      await d.gravarEstado({ tipo: c });
      return d.responder(`Nova ficha: ${TIPOS[c].nome}. Conte a ideia, por texto ou áudio.`);
    }
    if (c === "livros" || c === "livro" || (c === "start" && resto)) {
      const fichas = await d.listar();
      const livros = fichas.filter((f) => f.tipo === "mundo");
      if (c !== "livros") {
        const alvo = livros.find((f) => f.slug === slugify(resto));
        if (!alvo) return d.responder("Não achei esse livro. Veja em /livros, ou crie um com /mundo.");
        await dep.gravarEstado({ ...e, livro: alvo.slug });
        return d.responder(`📕 Livro aberto: "${alvo.titulo}". As próximas fichas entram nele.`);
      }
      if (!livros.length) return d.responder("Nenhum livro ainda. Crie com /mundo ideia.");
      const aberto = e.livro ?? livros[0]?.slug;
      return d.responder(livros.map((f) => `${f.slug === aberto ? "📖" : "📕"} ${f.titulo}${f.publicado ? "" : " (rascunho)"} — ${fichas.filter((x) => (x.livro ?? livros[0]?.slug) === f.slug && x.tipo !== "mundo").length} fichas`).join("\n")
        + "\n\n/livro nome — abrir outro");
    }
    if (c === "start" || c === "ajuda") return d.responder(AJUDA);
    if (c === "cancelar") { await d.gravarEstado({}); return d.responder("Descartado."); }
    if (c === "lista") {
      const fichas = await d.listar();
      return d.responder(fichas.map((f) => `${f.publicado ? "🌐" : "✏️"} ${f.titulo} (${TIPOS[f.tipo].nome})`).join("\n") || "Ainda não há fichas.");
    }
    if (c === "editar" || c === "ocultar") {
      const f = (await d.listar()).find((x) => x.slug === slugify(resto));
      if (!f) return d.responder("Não achei. Veja os nomes em /lista.");
      if (c === "editar") {
        await d.gravarEstado({ tipo: f.tipo, ficha: f });
        return d.responder(mostrar(f) + "\n\nDiga o que mudar.");
      }
      await d.gravar({ ...f, publicado: false });
      if (e.ficha?.slug === f.slug) await d.gravarEstado({ ...e, ficha: { ...e.ficha, publicado: false } });
      return d.responder(`"${f.titulo}" saiu do site.`);
    }
    if (c === "ideias") {
      return d.responder(await d.ia(`${BASE}\nDê três caminhos diferentes e curtos, numerados. São sugestões.\nMundo:\n${resumoDoMundo(await d.listar())}`, resto || "o que falta no meu mundo?"));
    }
    if (!["ver", "salvar", "publicar", "revisar"].includes(c)) return d.responder("Comando desconhecido. /ajuda");
    if (!e.ficha) return d.responder("Não há ficha aberta. Comece com /npc, /monstro, /regiao…");
    if (c === "ver") return d.responder(mostrar(e.ficha));
    if (c === "revisar") {
      return montar(d, e.ficha.tipo, e.ficha, "Corrija ortografia e estilo sem mudar os fatos. Aponte contradições com o mundo.");
    }
    const publicado = c === "publicar" || e.ficha.publicado;
    const { nova, ...ficha } = e.ficha;
    // outra pessoa pode ter guardado o mesmo nome enquanto esta estava aberta
    if (nova) {
      const usados = new Set((await d.listar()).map((f) => f.slug));
      const base = ficha.slug;
      for (let n = 2; usados.has(ficha.slug); n++) ficha.slug = `${base}-${n}`;
    }
    await d.gravar({ ...ficha, publicado });
    await dep.gravarEstado(ficha.tipo === "mundo" ? { livro: ficha.slug } : { livro: e.livro });
    return d.responder(c === "publicar" ? `🌐 "${e.ficha.titulo}" está no site.`
      : `✏️ "${e.ficha.titulo}" guardada${publicado ? " (continua no site, já atualizada)" : " como rascunho"}.`);
  }

  const audio = voz ? await d.baixar(voz.file_id) : undefined;
  if (e.tipo) return montar(d, e.tipo, e.ficha, texto, audio, e.livro);
  // conversa solta: não grava nada
  return d.responder(await d.ia(`${BASE}\nCorrija, comente e sugira, em poucas linhas. Se virar ficha, indique o comando (/npc, /monstro, /regiao...).\nMundo:\n${resumoDoMundo(await d.listar())}`, texto || "(veja o áudio)", audio));
}
