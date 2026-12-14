import assert from "node:assert/strict";
import { senhaCerta, cookieValido, assinatura } from "../lib/senha.ts";

delete process.env.SITE_SENHA;
assert.equal(senhaCerta(""), false, "sem senha configurada ninguém entra");
assert.equal(cookieValido(assinatura("")), false);
process.env.SITE_SENHA = "dragao-de-prata";
assert.equal(senhaCerta("dragao-de-prata"), true);
assert.equal(senhaCerta("errada"), false);
assert.equal(cookieValido(assinatura("dragao-de-prata")), true);
assert.equal(cookieValido("dragao-de-prata"), false);
assert.equal(cookieValido(undefined), false);
console.log("Testes de senha passaram");
