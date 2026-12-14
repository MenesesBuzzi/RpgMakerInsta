import { createHmac, timingSafeEqual } from "node:crypto";

export const COOKIE = "grimorio";

// o cookie guarda uma assinatura feita com a senha, nunca a senha
export const assinatura = (senha: string) => createHmac("sha256", senha).update("grimorio-v1").digest("hex");

export const iguais = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export function senhaCerta(tentativa: string) {
  const s = process.env.SITE_SENHA;
  return !!s && iguais(assinatura(tentativa), assinatura(s));
}
export function cookieValido(valor: string | undefined) {
  const s = process.env.SITE_SENHA;
  return !!s && !!valor && iguais(valor, assinatura(s));
}
