// Acesso ao painel de admin: uma senha (ADMIN_SENHA) e um cookie assinado que vale 12 horas.
// Toda página, ação e rota do painel chama ehAdmin() ou exigirAdmin() antes de qualquer coisa.

import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "radar_admin";
const DURACAO_S = 12 * 60 * 60;

export const adminConfigurado = () => Boolean(process.env.ADMIN_SENHA);

const segredo = () => process.env.ADMIN_SEGREDO || `radar-admin:${process.env.ADMIN_SENHA}`;
const assinar = (valor: string) => createHmac("sha256", segredo()).update(valor).digest("base64url");

/** Compara em tempo constante (resumos de mesmo tamanho), para não vazar a senha pelo tempo de resposta. */
function iguais(a: string, b: string) {
  const resumo = (t: string) => createHash("sha256").update(t).digest();
  return timingSafeEqual(resumo(a), resumo(b));
}

export async function entrar(senha: string) {
  if (!adminConfigurado() || !iguais(senha, process.env.ADMIN_SENHA!)) {
    // Atraso fixo a cada tentativa errada: torna inviável testar senhas em sequência.
    await new Promise((r) => setTimeout(r, 1500));
    return false;
  }
  const expira = String(Date.now() + DURACAO_S * 1000);
  (await cookies()).set(COOKIE, `${expira}.${assinar(expira)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: DURACAO_S,
  });
  return true;
}

export async function sair() {
  (await cookies()).delete(COOKIE);
}

export async function ehAdmin() {
  if (!adminConfigurado()) return false;
  const valor = (await cookies()).get(COOKIE)?.value;
  const [expira, assinatura] = valor?.split(".") ?? [];
  return Boolean(expira && assinatura && iguais(assinatura, assinar(expira)) && Number(expira) > Date.now());
}

export async function exigirAdmin() {
  if (!(await ehAdmin())) throw new Error("Sessão de admin expirada. Entre de novo.");
}
