// Modo de jogo: o Gemini é o mestre de um livro da estante. Qualquer pessoa pode jogar.
import type { Ficha } from "./bot.ts";
import { TIPOS } from "./tipos.ts";
import { estante } from "./livros.ts";

export type Jogo = {
  livro: string; titulo: string;
  vida: number; inventario: string[]; resumo: string;
  ultima: string; turnos: number; dia: string; turnosHoje: number; fim?: boolean;
};

export type DepsJogo = {
  jogo(): Promise<Jogo | null>;
  gravarJogo(j: Jogo | null): Promise<void>;
  listar(): Promise<Ficha[]>;
  ia(sistema: string, texto: string, audio?: Uint8Array, json?: boolean): Promise<string>;
  /** manda a narração com as opções como botões do teclado */
  responder(texto: string, opcoes?: string[]): Promise<void>;
  dado?(): number;
  hoje?(): string;
};

const LIMITE_DIA = Number(process.env.JOGO_LIMITE_DIA || 60); // segura o custo da IA por jogador
export const COMANDOS_JOGO = ["/jogar", "/sair", "/ficha", "/recomecar"];

function mundoDoLivro(capa: Ficha, fichas: Ficha[]) {
  const linha = (f: Ficha) => {
    const campos = Object.entries(f.campos).map(([k, v]) => `${TIPOS[f.tipo]?.campos[k] ?? k}: ${v}`).join("; ");
    return `- [${TIPOS[f.tipo]?.nome ?? f.tipo}] ${f.titulo}: ${f.resumo}${campos ? ` (${campos})` : ""}${f.segredos ? `\n  VERDADE OCULTA: ${f.segredos}` : ""}`;
  };
  return [linha(capa), ...fichas.map(linha)].join("\n").slice(0, 24000);
}

const mestre = (titulo: string, mundo: string) => `Você é o mestre de um RPG de texto no Telegram, no livro "${titulo}".
Responda em português do Brasil, em segunda pessoa, como um narrador vivo e misterioso.
Use só este mundo como verdade (não contradiga). As VERDADES OCULTAS só aparecem quando o jogador descobrir por mérito, aos poucos:
${mundo}

Regras: cada turno, narre em até 900 caracteres o resultado da ação e termine numa situação que pede decisão.
O valor do dado (1 a 20) decide o sucesso de ações arriscadas: 1-5 falha com custo, 6-10 falha ou sucesso parcial, 11-15 sucesso, 16-20 sucesso brilhante.
Perigo tira vida (máx 10). Itens achados entram no inventário. Se a vida chegar a 0 ou a história se resolver, "fim": true.
Devolva só JSON: {"narracao":"","opcoes":["até 3 ações curtas, máx 40 caracteres"],"vida":10,"inventario":[],"resumo":"o que aconteceu até agora, em até 600 caracteres","fim":false}`;

const ficha = (j: Jogo) => `❤️ Vida ${j.vida}/10 · 🎒 ${j.inventario.join(", ") || "nada"} · turno ${j.turnos}`;

async function turno(d: DepsJogo, j: Jogo, acao: string) {
  const fichas = await d.listar();
  const livro = estante(fichas.filter((f) => f.publicado)).find((l) => l.capa.slug === j.livro);
  if (!livro) { await d.gravarJogo(null); return d.responder("Este livro saiu da estante. Escolha outro no site."); }
  const hoje = d.hoje?.() ?? new Date().toISOString().slice(0, 10);
  if (j.dia !== hoje) { j.dia = hoje; j.turnosHoje = 0; }
  if (j.turnosHoje >= LIMITE_DIA) return d.responder("🌙 Sua tocha apagou por hoje. Volte amanhã para continuar a aventura.");
  const dado = d.dado?.() ?? 1 + Math.floor(Math.random() * 20);
  const pedido = `Estado: vida ${j.vida}, inventário ${JSON.stringify(j.inventario)}.
Até agora: ${j.resumo || "(início da aventura)"}
Última cena: ${j.ultima || "(nenhuma)"}
Ação do jogador: ${acao}
Dado: ${dado}`;
  const r = JSON.parse(await d.ia(mestre(livro.capa.titulo, mundoDoLivro(livro.capa, livro.fichas)), pedido, undefined, true));
  const novo: Jogo = {
    ...j,
    vida: Math.max(0, Math.min(10, Number(r.vida ?? j.vida))),
    inventario: Array.isArray(r.inventario) ? r.inventario.map(String).slice(0, 20) : j.inventario,
    resumo: String(r.resumo ?? j.resumo).slice(0, 800),
    ultima: String(r.narracao ?? "").slice(0, 1200),
    turnos: j.turnos + 1, turnosHoje: j.turnosHoje + 1,
    fim: !!r.fim || Number(r.vida) <= 0,
  };
  await d.gravarJogo(novo);
  const opcoes = (Array.isArray(r.opcoes) ? r.opcoes : []).map((o: unknown) => String(o).slice(0, 60)).slice(0, 3);
  const rolagem = j.turnos > 0 ? `🎲 ${dado}\n\n` : "";
  if (novo.fim) return d.responder(`${rolagem}${novo.ultima}\n\n📕 Fim desta jornada. ${ficha(novo)}\n/recomecar para tentar de novo.`, ["/recomecar"]);
  return d.responder(`${rolagem}${novo.ultima}\n\n${ficha(novo)}`, [...opcoes, "/sair"]);
}

/** true se a mensagem foi tratada como jogo */
export async function jogar(d: DepsJogo, texto: string): Promise<boolean> {
  const [cmd = "", ...resto] = texto.trim().split(/\s+/);
  const c = cmd.toLowerCase().replace(/@\w+$/, "");
  const atual = await d.jogo();

  if ((c === "/start" && resto[0]) || c === "/jogar") {
    const livros = estante((await d.listar()).filter((f) => f.publicado));
    const alvo = livros.find((l) => l.capa.slug === resto[0]) ?? (resto[0] ? undefined : livros.length === 1 ? livros[0] : undefined);
    if (!alvo) {
      await d.responder(livros.length ? `Qual livro?\n${livros.map((l) => `/jogar ${l.capa.slug} — ${l.capa.titulo}`).join("\n")}` : "A estante ainda está vazia.");
      return true;
    }
    const novo: Jogo = { livro: alvo.capa.slug, titulo: alvo.capa.titulo, vida: 10, inventario: [], resumo: "", ultima: "", turnos: 0, dia: "", turnosHoje: 0 };
    await d.responder(`📖 ${alvo.capa.titulo}\n${alvo.capa.resumo}\n\nVocê pode tocar nas opções ou escrever o que quiser fazer. /sair encerra.`);
    await turno(d, novo, "Comece a aventura: apresente o personagem do jogador e a primeira cena.");
    return true;
  }
  if (!atual) return false;
  if (c === "/sair") {
    await d.gravarJogo(null);
    await d.responder(`Você fechou "${atual.titulo}". /jogar ${atual.livro} para voltar do começo.`, []);
    return true;
  }
  if (c === "/recomecar") return jogar(d, `/jogar ${atual.livro}`);
  if (c === "/ficha") { await d.responder(ficha(atual)); return true; }
  if (c.startsWith("/")) return false; // outros comandos seguem para o grimório
  if (atual.fim) { await d.responder("Esta jornada acabou. /recomecar ou /sair.", ["/recomecar", "/sair"]); return true; }
  if (!texto.trim()) { await d.responder("Escreva o que você faz."); return true; }
  await turno(d, atual, texto.trim().slice(0, 500));
  return true;
}
