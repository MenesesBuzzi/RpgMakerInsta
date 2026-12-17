import assert from "node:assert/strict";
import { jogar, type Jogo } from "../lib/jogo.ts";
import type { Ficha } from "../lib/bot.ts";

const f = (slug: string, tipo: string, livro?: string): Ficha => ({ slug, tipo, titulo: slug, resumo: "r", campos: {}, segredos: tipo === "npc" ? "é o traidor" : "", ligacoes: [], sugestoes: [], publicado: true, livro });
let salvo: Jogo | null = null;
const ditos: { t: string; o?: string[] }[] = [];
let sistema = "";
const d = {
  jogo: async () => structuredClone(salvo), gravarJogo: async (j: Jogo | null) => { salvo = j; },
  listar: async () => [f("caravana", "mundo"), f("frei", "npc", "caravana")],
  ia: async (s: string) => { sistema = s; return JSON.stringify({ narracao: "Você acorda na mata.", opcoes: ["Seguir o rio", "Gritar"], vida: 9, inventario: ["faca"], resumo: "acordou", fim: false }); },
  responder: async (t: string, o?: string[]) => { ditos.push({ t, o }); }, dado: () => 12, hoje: () => "2026-12-17",
};
assert.equal(await jogar(d, "oi"), false, "sem jogo, segue para o grimório");
assert.equal(await jogar(d, "/jogar caravana"), true);
assert.equal(salvo!.livro, "caravana");
assert.match(sistema, /VERDADE OCULTA: é o traidor/);
assert.deepEqual(ditos.at(-1)!.o, ["Seguir o rio", "Gritar", "/sair"]);
await jogar(d, "Seguir o rio");
assert.equal(salvo!.turnos, 2);
assert.match(ditos.at(-1)!.t, /🎲 12/);
assert.equal(await jogar(d, "/npc"), false, "comandos do grimório passam");
await jogar(d, "/sair");
assert.equal(salvo, null);
assert.equal(await jogar(d, "/jogar inexistente"), true);
console.log("Testes do jogo passaram");
