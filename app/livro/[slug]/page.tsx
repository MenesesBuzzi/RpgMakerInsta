import { notFound, redirect } from "next/navigation";
import { listar } from "../../../lib/db.ts";
import { logado } from "../../../lib/sessao.ts";
import { TIPOS } from "../../../lib/tipos.ts";
import { estante, linkJogo } from "../../../lib/livros.ts";

export const dynamic = "force-dynamic";

export default async function Livro({ params }: { params: Promise<{ slug: string }> }) {
  if (!(await logado())) redirect("/entrar");
  const { slug } = await params;
  const livro = estante(await listar({ publicado: true })).find((l) => l.capa.slug === slug);
  if (!livro) notFound();
  const { capa, fichas } = livro;
  const t = TIPOS.mundo;
  return (
    <article>
      <a href="/">← Estante</a>
      <h1>{capa.titulo}</h1>
      <div className="sub">Um livro do Grimório</div>
      {capa.imagem && <figure className="gravura"><img src={`/imagem/${capa.slug}`} alt={capa.legenda ?? capa.titulo} /></figure>}
      <p className="capitular">{capa.resumo}</p>
      {Object.entries(t.campos).map(([k, rotulo]) => capa.campos[k] && (
        <section key={k}><h3>{rotulo}</h3><p>{capa.campos[k]}</p></section>
      ))}
      {fichas.length > 0 && <h2>Sumário</h2>}
      {Object.entries(TIPOS).filter(([tipo]) => tipo !== "mundo").map(([tipo, tp]) => {
        const grupo = fichas.filter((f) => f.tipo === tipo);
        return grupo.length > 0 && (
          <section key={tipo}>
            <h3>{tp.plural}</h3>
            <ul>{grupo.map((f) => <li key={f.slug}><a href={`/ficha/${f.slug}`}>{f.titulo}</a> — {f.resumo}</li>)}</ul>
          </section>
        );
      })}
      <div className="convite">
        <p>Quer entrar nesta história?</p>
        <a className="botao" href={linkJogo(capa.slug)}>🎲 Jogar no Telegram</a>
      </div>
    </article>
  );
}
