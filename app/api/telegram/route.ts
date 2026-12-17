import { tratar } from "../../../lib/bot.ts";
import { porteiro } from "../../../lib/acesso.ts";
import * as db from "../../../lib/db.ts";
import { enviar, apagar, baixar, ia } from "../../../lib/servicos.ts";
import { jogar } from "../../../lib/jogo.ts";

export const maxDuration = 120;

export async function POST(req: Request) {
  const segredo = process.env.WEBHOOK_SECRET;
  if (!segredo || req.headers.get("x-telegram-bot-api-secret-token") !== segredo) {
    return new Response("não autorizado", { status: 401 });
  }
  const u = await req.json();
  const m = u.message;
  if (!m?.from) return new Response("ok");
  const chat: number = m.chat.id;

  if (!process.env.OWNER_ID) {
    await enviar(chat, `Seu ID é ${m.from.id}. Coloque em OWNER_ID e publique de novo.`);
    return new Response("ok");
  }
  // só no privado, para os segredos e a senha não caírem num grupo
  if (m.chat.type !== "private") return new Response("ok");

  try {
    if (await db.repetida(u.update_id)) return new Response("ok");
    const id: number = m.from.id;
    // modo de jogo: aberto a qualquer pessoa
    const jogou = await jogar({
      jogo: () => db.jogo(id), gravarJogo: (j) => db.gravarJogo(id, j), listar: () => db.listar(), ia,
      responder: (t, opcoes) => enviar(chat, t, opcoes),
    }, m.text ?? "");
    if (jogou) return new Response("ok");
    const responder = (t: string) => enviar(chat, t);
    const passa = await porteiro(db, {
      id, nome: [m.from.first_name, m.from.username && `@${m.from.username}`].filter(Boolean).join(" "),
      texto: m.text ?? "", responder, apagarMensagem: () => apagar(chat, m.message_id),
    });
    if (passa) await tratar(m, {
      ...db, ia, baixar, responder,
      estado: () => db.estado(id), gravarEstado: (e) => db.gravarEstado(id, e),
    });
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    await enviar(chat, "⚠️ Deu erro e talvez nada tenha sido salvo. Tente de novo em um minuto.").catch(() => {});
  }
  return new Response("ok");
}
