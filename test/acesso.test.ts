import assert from "node:assert/strict";
import { porteiro, type Pessoa } from "../lib/acesso.ts";

process.env.OWNER_ID = "1";
process.env.BOT_SENHA = "dragao-de-prata";
const banco = new Map<number, Pessoa>();
let apagadas = 0;
const a = {
  pessoa: async (id: number) => banco.get(id) ?? null,
  pessoas: async () => [...banco.values()],
  gravarPessoa: async (p: Pessoa) => { banco.set(p.id, p); },
};
const diz = (id: number, texto: string) =>
  porteiro(a, { id, nome: "Ana", texto, responder: async () => {}, apagarMensagem: async () => { apagadas++; } });

assert.equal(await diz(1, "/npc"), true, "dono passa");
assert.equal(await diz(2, "/npc"), false, "estranho não passa");
await diz(2, "/entrar errada");
assert.equal(await diz(2, "/npc"), false);
await diz(2, "/entrar dragao-de-prata");
assert.equal(apagadas, 2);
assert.equal(await diz(2, "/npc"), true);
assert.equal(await diz(2, "/remover 2"), true, "não gerencia: segue como comando comum");
assert.equal(banco.get(2)!.bloqueado, false);
await diz(1, "/remover 2");
await diz(2, "/entrar dragao-de-prata");
assert.equal(await diz(2, "/npc"), false, "bloqueado não volta");
await diz(1, "/liberar 2");
await diz(2, "/entrar dragao-de-prata");
process.env.BOT_SENHA = "outra-senha";
assert.equal(await diz(2, "/npc"), false, "trocar a senha derruba");
for (let i = 0; i < 5; i++) await diz(3, "/entrar chute");
await diz(3, "/entrar outra-senha");
assert.equal(await diz(3, "/npc"), false, "cinco erros bloqueiam");
delete process.env.BOT_SENHA;
await diz(4, "/entrar ");
assert.equal(await diz(4, "/npc"), false, "sem BOT_SENHA só o dono");
console.log("Testes de acesso passaram");
