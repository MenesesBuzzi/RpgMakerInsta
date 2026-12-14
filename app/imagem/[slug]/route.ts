import { listar, lerImagem } from "../../../lib/db.ts";
import { logado } from "../../../lib/sessao.ts";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!(await logado())) return new Response("não autorizado", { status: 401 });
  const { slug } = await params;
  const [f] = await listar({ slug, publicado: true });
  const img = f && (await lerImagem(slug));
  if (!img) return new Response("não encontrado", { status: 404 });
  return new Response(new Uint8Array(img), { headers: { "content-type": "image/jpeg", "cache-control": "private, no-store" } });
}
