import { redirect } from "next/navigation";
import { listar } from "../lib/db.ts";
import { logado } from "../lib/sessao.ts";
import { estante } from "../lib/livros.ts";

export const dynamic = "force-dynamic";

export default async function Estante() {
  if (!(await logado())) redirect("/entrar");
  const livros = estante(await listar({ publicado: true }));
  return (
    <>
      <h1>Grimório</h1>
      <div className="sub">A biblioteca dos mundos. Escolha um livro e comece a ler.</div>
      {livros.length === 0 && <p className="sub">As prateleiras ainda estão vazias.</p>}
      <div className="estante">
        {livros.map(({ capa, fichas }, i) => (
          <a key={capa.slug} href={`/livro/${capa.slug}`} className={`livro cor${i % 4}`}>
            {capa.imagem
              ? <img src={`/imagem/${capa.slug}`} alt={capa.titulo} />
              : <span className="ornamento">❦</span>}
            <strong>{capa.titulo}</strong>
            <span className="sinopse">{capa.resumo}</span>
            <span className="paginas">{fichas.length} {fichas.length === 1 ? "capítulo" : "capítulos"}</span>
          </a>
        ))}
      </div>
    </>
  );
}
