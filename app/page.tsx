import { redirect } from "next/navigation";
import { listar } from "../lib/db.ts";
import { logado } from "../lib/sessao.ts";
import { TIPOS } from "../lib/tipos.ts";

export const dynamic = "force-dynamic";

export default async function Indice() {
  if (!(await logado())) redirect("/entrar");
  const fichas = await listar({ publicado: true });
  return (
    <>
      <h1>Grimório</h1>
      <div className="sub">Crônicas, criaturas e caminhos deste mundo</div>
      {fichas.length === 0 && <p className="sub">As páginas ainda estão em branco.</p>}
      {Object.entries(TIPOS).map(([tipo, t]) => {
        const grupo = fichas.filter((f) => f.tipo === tipo);
        return grupo.length > 0 && (
          <section key={tipo}>
            <h2>{t.plural}</h2>
            <ul>{grupo.map((f) => <li key={f.slug}><a href={`/ficha/${f.slug}`}>{f.titulo}</a> — {f.resumo}</li>)}</ul>
          </section>
        );
      })}
    </>
  );
}
