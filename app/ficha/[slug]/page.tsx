import { notFound, redirect } from "next/navigation";
import { listar } from "../../../lib/db.ts";
import { logado } from "../../../lib/sessao.ts";
import { TIPOS } from "../../../lib/tipos.ts";

export const dynamic = "force-dynamic";

export default async function Pagina({ params }: { params: Promise<{ slug: string }> }) {
  if (!(await logado())) redirect("/entrar");
  const { slug } = await params;
  const [f] = await listar({ slug, publicado: true });
  if (!f) notFound();
  const t = TIPOS[f.tipo];
  // os segredos nunca são renderizados aqui
  return (
    <article>
      <a href={f.livro ? `/livro/${f.livro}` : "/"}>← Voltar ao livro</a>
      <h1>{f.titulo}</h1>
      <div className="sub">{t.nome}</div>
      <p className="capitular">{f.resumo}</p>
      <figure className="gravura">
        {f.imagem ? <img src={`/imagem/${f.slug}`} alt={f.legenda ?? f.titulo} /> : <div className="vazia">Gravura em breve</div>}
        {f.imagem && <figcaption>{f.legenda}</figcaption>}
      </figure>
      {Object.entries(t.campos).map(([k, rotulo]) => f.campos[k] && (
        <section key={k}><h3>{rotulo}</h3><p>{f.campos[k]}</p></section>
      ))}
      {f.ligacoes.length > 0 && <><h2>Ligações</h2><ul>{f.ligacoes.map((l) => <li key={l}>{l}</li>)}</ul></>}
    </article>
  );
}
