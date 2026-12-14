import { MongoClient, Binary } from "mongodb";
import type { Ficha, Estado } from "./bot.ts";
import type { Pessoa } from "./acesso.ts";

const g = globalThis as unknown as { mongo?: Promise<MongoClient> };

async function db() {
  g.mongo ??= new MongoClient(process.env.MONGODB_URI!).connect().catch((e) => { g.mongo = undefined; throw e; });
  return (await g.mongo).db("grimorio");
}

export async function listar(filtro: Partial<Ficha> = {}) {
  return (await db()).collection<Ficha>("fichas").find(filtro, { projection: { _id: 0 } }).sort({ titulo: 1 }).toArray();
}
export async function gravar(f: Ficha) {
  await (await db()).collection<Ficha>("fichas").replaceOne({ slug: f.slug }, f, { upsert: true });
}
// cada pessoa tem a sua ficha aberta
const estados = async () => (await db()).collection<{ _id: number; e: Estado }>("estado");
export async function estado(id: number): Promise<Estado> {
  return (await (await estados()).findOne({ _id: id }))?.e ?? {};
}
export async function gravarEstado(id: number, e: Estado) {
  await (await estados()).replaceOne({ _id: id }, { e }, { upsert: true });
}
const acessos = async () => (await db()).collection<Pessoa>("pessoas");
export async function pessoa(id: number) {
  return (await acessos()).findOne({ id }, { projection: { _id: 0 } });
}
export async function pessoas() {
  return (await acessos()).find({}, { projection: { _id: 0 } }).toArray();
}
export async function gravarPessoa(p: Pessoa) {
  await (await acessos()).replaceOne({ id: p.id }, p, { upsert: true });
}
export async function gravarImagem(slug: string, bytes: Uint8Array) {
  await (await db()).collection<{ _id: string; dados: Binary }>("imagens")
    .replaceOne({ _id: slug }, { dados: new Binary(bytes) }, { upsert: true });
}
export async function lerImagem(slug: string) {
  const doc = await (await db()).collection<{ _id: string; dados: Binary }>("imagens").findOne({ _id: slug });
  return doc ? new Uint8Array(doc.dados.buffer) : null;
}
/** true se o Telegram já tinha entregado esta atualização */
export async function repetida(id: number) {
  try {
    await (await db()).collection<{ _id: number }>("updates").insertOne({ _id: id });
    return false;
  } catch (e) {
    if ((e as { code?: number }).code === 11000) return true;
    throw e;
  }
}
