// Inscrição na newsletter em duas etapas: o formulário manda um link de confirmação e só entra na
// lista quem clica nele, para ninguém inscrever o e-mail de outra pessoa. O link leva o e-mail, o
// prazo e uma assinatura (HMAC), por isso o site não precisa guardar pedidos pendentes.
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

const VALIDADE_DIAS = 7;
export const VALIDADE_LINK = `${VALIDADE_DIAS} dias`;

function assinar(email: string, expira: number) {
  const segredo = process.env.NEWSLETTER_SEGREDO;
  if (!segredo) throw new Error("Falta a variável de ambiente NEWSLETTER_SEGREDO.");
  return createHmac("sha256", segredo).update(`${email}|${expira}`).digest("base64url");
}

export function normalizarEmail(bruto: FormDataEntryValue | null) {
  const email = String(bruto ?? "").trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : undefined;
}

export function gerarToken(email: string) {
  const expira = Date.now() + VALIDADE_DIAS * 24 * 60 * 60 * 1000;
  return `${expira}.${assinar(email, expira)}`;
}

export function tokenValido(email: string, token: string) {
  const [prazo, assinatura] = token.split(".");
  const expira = Number(prazo);
  if (!assinatura || !Number.isFinite(expira) || expira < Date.now()) return false;
  const esperada = Buffer.from(assinar(email, expira));
  const recebida = Buffer.from(assinatura);
  return esperada.length === recebida.length && timingSafeEqual(esperada, recebida);
}

/** Endereço público do site, para o link do e-mail de confirmação. Na Vercel, o domínio de produção. */
export function enderecoDoSite() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}
