import { cookies } from "next/headers";
import { COOKIE, cookieValido } from "./senha.ts";

// o site só pede senha se SITE_SENHA estiver preenchida
export const logado = async () => !process.env.SITE_SENHA || cookieValido((await cookies()).get(COOKIE)?.value);
