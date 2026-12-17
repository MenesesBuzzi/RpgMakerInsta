// A estante: cada ficha "mundo" é um livro; as outras fichas são os capítulos dele.
import type { Ficha } from "./bot.ts";

export type Livro = { capa: Ficha; fichas: Ficha[] };

export function estante(fichas: Ficha[]): Livro[] {
  const capas = fichas.filter((f) => f.tipo === "mundo");
  // fichas antigas, sem livro, ficam no primeiro livro
  const padrao = capas[0]?.slug;
  const livros = capas.map((capa) => ({
    capa,
    fichas: fichas.filter((f) => f.tipo !== "mundo" && (f.livro ?? padrao) === capa.slug),
  }));
  // fichas cujo livro não existe (ou ainda não há nenhum /mundo) não somem do site
  const soltas = fichas.filter((f) => f.tipo !== "mundo" && !capas.some((c) => c.slug === (f.livro ?? padrao)));
  if (soltas.length) livros.push({
    capa: { slug: "paginas-soltas", tipo: "mundo", titulo: "Páginas soltas", resumo: "Fichas que ainda esperam um livro.",
      campos: {}, segredos: "", ligacoes: [], sugestoes: [], publicado: true },
    fichas: soltas,
  });
  return livros;
}

export const linkJogo = (slug: string) =>
  `https://t.me/${process.env.TELEGRAM_BOT_USER || "LasFinzBot"}?start=${encodeURIComponent(slug)}`;
