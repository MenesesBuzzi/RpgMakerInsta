import assert from "node:assert/strict";
import { tratar, type Deps, type Ficha, type Estado } from "../lib/bot.ts";

let estado: Estado = {};
const fichas = new Map<string, Ficha>();
const saidas: string[] = [];
const d: Deps = {
  estado: async () => structuredClone(estado),
  gravarEstado: async (e) => { estado = e; },
  listar: async () => [...fichas.values()],
  gravar: async (f) => { fichas.set(f.slug, f); },
  gravarImagem: async () => {},
  ia: async (_s, _t, _a, json) => json ? JSON.stringify({
    titulo: "Lobo da Bruma", resumo: "Um lobo cinzento da neblina.",
    campos: { habitat: "Na neblina", vida: 30, invalido: "x" }, segredos: "Já foi um homem.",
    ligacoes: [], sugestoes: ["vida"], pergunta: "Caça em bando?" }) : "ideias",
  responder: async (t) => { saidas.push(t); },
  baixar: async () => new Uint8Array([1]),
};
const ultima = () => saidas.at(-1)!;

await tratar({ text: "/monstro um lobo cinzento na neblina" }, d);
assert.match(ultima(), /Lobo da Bruma/);
assert.match(ultima(), /Vida \(sugestão\)/);
assert.equal(fichas.size, 0, "nada é salvo sem aprovação");
assert.equal(estado.ficha!.campos.invalido, undefined);

await tratar({ text: "/salvar" }, d);
assert.equal(fichas.get("lobo-da-bruma")!.publicado, false);
await tratar({ text: "/editar Lobo da Bruma" }, d);
await tratar({ text: "/publicar" }, d);
assert.equal(fichas.get("lobo-da-bruma")!.publicado, true);

await tratar({ photo: [{ file_id: "a", file_size: 10 }], caption: "Lobo da Bruma" }, d);
assert.equal(fichas.get("lobo-da-bruma")!.imagem, true);

await tratar({ text: "/monstro outro lobo" }, d);
assert.equal(estado.ficha!.slug, "lobo-da-bruma-2", "não sobrescreve nome repetido");

await tratar({ text: "/npc" }, d);
await tratar({ voice: { file_id: "v" } }, d);
assert.equal(estado.ficha!.tipo, "npc");

await tratar({ text: "/ocultar lobo da bruma" }, d);
assert.equal(fichas.get("lobo-da-bruma")!.publicado, false);

await tratar({ text: "/constructor" }, d);
assert.match(ultima(), /desconhecido/);
console.log("Todos os testes passaram");
