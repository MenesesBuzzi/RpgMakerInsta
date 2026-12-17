// Banco: Supabase (Postgres) pela API REST, só no servidor, com a chave secreta.
// Tabelas: veja supabase.sql
import type { Ficha, Estado } from "./bot.ts";
import type { Pessoa } from "./acesso.ts";
import type { Jogo } from "./jogo.ts";

function config() {
  const url = process.env.SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) throw new Error("Faltam SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY nas variáveis de ambiente");
  return { url: url.replace(/\/$/, ""), chave };
}

async function rest(caminho: string, init: RequestInit & { prefer?: string } = {}) {
  const { url, chave } = config();
  const headers: Record<string, string> = {
    apikey: chave,
    "content-type": "application/json",
  };
  // chaves antigas (JWT) também vão no Authorization; as novas sb_secret_ só no apikey
  if (chave.startsWith("ey")) headers.authorization = `Bearer ${chave}`;
  if (init.prefer) headers.prefer = init.prefer;
  const r = await fetch(`${url}/rest/v1/${caminho}`, { ...init, headers, cache: "no-store" });
  if (!r.ok) {
    const erro = new Error(`Supabase ${r.status}: ${await r.text()}`) as Error & { status: number; code?: string };
    erro.status = r.status;
    throw erro;
  }
  const texto = await r.text();
  return texto ? JSON.parse(texto) : null;
}

const upsert = (tabela: string, linha: unknown) =>
  rest(tabela, { method: "POST", body: JSON.stringify(linha), prefer: "resolution=merge-duplicates,return=minimal" });
const q = encodeURIComponent;

export async function listar(filtro: Partial<Ficha> = {}): Promise<Ficha[]> {
  const partes = ["select=dados", "order=titulo.asc"];
  for (const [k, v] of Object.entries(filtro)) {
    if (v === undefined) continue;
    if (k === "slug" || k === "titulo") partes.push(`${k}=eq.${q(String(v))}`);
    else if (k === "publicado") partes.push(`publicado=is.${v ? "true" : "false"}`);
    else partes.push(`dados=cs.${q(JSON.stringify({ [k]: v }))}`);
  }
  const linhas: { dados: Ficha }[] = await rest(`fichas?${partes.join("&")}`);
  return linhas.map((l) => l.dados);
}
export async function gravar(f: Ficha) {
  await upsert("fichas", { slug: f.slug, titulo: f.titulo, publicado: !!f.publicado, dados: f });
}

// cada pessoa tem a sua ficha aberta
export async function estado(id: number): Promise<Estado> {
  const [l]: { e: Estado }[] = await rest(`estado?select=e&id=eq.${id}`);
  return l?.e ?? {};
}
export async function gravarEstado(id: number, e: Estado) {
  await upsert("estado", { id, e });
}

// o jogo de cada pessoa fica na tabela estado, na linha de id negativo (-id do Telegram)
export async function jogo(id: number): Promise<Jogo | null> {
  const [l]: { e: { jogo?: Jogo } }[] = await rest(`estado?select=e&id=eq.${-id}`);
  return l?.e?.jogo ?? null;
}
export async function gravarJogo(id: number, j: Jogo | null) {
  await upsert("estado", { id: -id, e: j ? { jogo: j } : {} });
}

export async function pessoa(id: number): Promise<Pessoa | null> {
  const [l]: { dados: Pessoa }[] = await rest(`pessoas?select=dados&id=eq.${id}`);
  return l?.dados ?? null;
}
export async function pessoas(): Promise<Pessoa[]> {
  const linhas: { dados: Pessoa }[] = await rest("pessoas?select=dados");
  return linhas.map((l) => l.dados);
}
export async function gravarPessoa(p: Pessoa) {
  await upsert("pessoas", { id: p.id, dados: p });
}

export async function gravarImagem(slug: string, bytes: Uint8Array) {
  await upsert("imagens", { slug, dados: Buffer.from(bytes).toString("base64") });
}
export async function lerImagem(slug: string) {
  const [l]: { dados: string }[] = await rest(`imagens?select=dados&slug=eq.${q(slug)}`);
  return l ? new Uint8Array(Buffer.from(l.dados, "base64")) : null;
}

/** true se o Telegram já tinha entregado esta atualização */
export async function repetida(id: number) {
  try {
    await rest("updates", { method: "POST", body: JSON.stringify({ id }), prefer: "return=minimal" });
    return false;
  } catch (e) {
    if ((e as { status?: number }).status === 409) return true;
    throw e;
  }
}
