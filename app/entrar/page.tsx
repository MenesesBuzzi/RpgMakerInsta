import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE, assinatura, senhaCerta } from "../../lib/senha.ts";

async function entrar(dados: FormData) {
  "use server";
  const senha = String(dados.get("senha") ?? "");
  if (!senhaCerta(senha)) {
    await new Promise((r) => setTimeout(r, 1000)); // atrasa quem fica chutando
    redirect("/entrar?erro=1");
  }
  (await cookies()).set(COOKIE, assinatura(senha), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30,
  });
  redirect("/");
}

export default async function Entrar({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  return (
    <>
      <h1>Grimório</h1>
      <div className="sub">Este mundo está selado</div>
      <form action={entrar} className="selo">
        <label htmlFor="senha">Palavra secreta</label>
        <input id="senha" name="senha" type="password" required autoFocus autoComplete="current-password" />
        <button type="submit">Romper o selo</button>
        {erro && <p role="alert">O selo não se abriu. Tente outra palavra.</p>}
      </form>
    </>
  );
}
