// Quem pode mexer na lore: o dono e quem entrou com BOT_SENHA.
import { assinatura, iguais } from "./senha.ts";

export type Pessoa = { id: number; nome: string; chave?: string; erros: number; bloqueado: boolean };
export type Acessos = {
  pessoa(id: number): Promise<Pessoa | null>;
  pessoas(): Promise<Pessoa[]>;
  gravarPessoa(p: Pessoa): Promise<void>;
};
type Pedido = {
  id: number; nome: string; texto: string;
  responder(t: string): Promise<void>;
  apagarMensagem(): Promise<void>;
};

const MAX_ERROS = 5;
const chaveAtual = () => {
  const s = process.env.BOT_SENHA;
  return s ? assinatura(s) : null; // sem BOT_SENHA só o dono usa
};

/** true: a mensagem segue para o grimório. false: já foi tratada aqui. */
export async function porteiro(a: Acessos, m: Pedido): Promise<boolean> {
  const dono = String(m.id) === process.env.OWNER_ID;
  const [comando = "", ...resto] = m.texto.trim().split(/\s+/);
  const c = comando.toLowerCase().replace(/@\w+$/, "");

  if (dono) {
    if (c === "/usuarios") {
      const lista = (await a.pessoas()).map((p) => {
        const situacao = p.bloqueado ? "bloqueado" : p.chave && p.chave === chaveAtual() ? "com acesso" : "sem acesso";
        return `${p.id} — ${p.nome} (${situacao})`;
      });
      await m.responder(lista.join("\n") || "Ninguém além de você tentou entrar.");
      return false;
    }
    if (c === "/remover" || c === "/liberar") {
      const p = await a.pessoa(Number(resto[0]));
      if (!p) await m.responder("Não achei. Use o número que aparece em /usuarios.");
      else {
        await a.gravarPessoa({ ...p, chave: undefined, erros: 0, bloqueado: c === "/remover" });
        await m.responder(c === "/remover" ? `${p.nome} foi bloqueado.` : `${p.nome} pode usar /entrar de novo.`);
      }
      return false;
    }
    return true;
  }

  const p = (await a.pessoa(m.id)) ?? { id: m.id, nome: m.nome, erros: 0, bloqueado: false };
  if (c === "/entrar") {
    await m.apagarMensagem().catch(() => {}); // não deixa a senha na conversa
    const chave = chaveAtual();
    if (p.bloqueado || p.erros >= MAX_ERROS) await m.responder("Acesso bloqueado. Fale com o autor.");
    else if (chave && iguais(assinatura(resto.join(" ")), chave)) {
      await a.gravarPessoa({ ...p, nome: m.nome, chave, erros: 0 });
      await m.responder("O selo se abriu. Use /ajuda.");
    } else {
      await a.gravarPessoa({ ...p, erros: p.erros + 1 });
      await m.responder("Senha errada.");
    }
    return false;
  }
  // trocar BOT_SENHA derruba todos os acessos antigos
  if (!p.bloqueado && p.chave && p.chave === chaveAtual()) return true;
  if (c === "/start" && resto[0]) {
    const site = process.env.SITE_URL || "https://rpgmakerinsta.vercel.app";
    await m.responder(`🎲 O modo de jogo deste livro está sendo preparado. Enquanto isso, leia em ${site}/livro/${encodeURIComponent(resto[0])}`);
    return false;
  }
  await m.responder("Este grimório é fechado. Se o autor te deu a senha: /entrar senha");
  return false;
}
