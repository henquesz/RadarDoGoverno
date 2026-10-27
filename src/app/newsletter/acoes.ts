"use server";

import { EM_BREVE } from "@/lib/em-breve";
import { VALIDADE_LINK, enderecoDoSite, gerarToken, normalizarEmail, tokenValido } from "@/lib/inscricao";
import { htmlConfirmacao } from "@/lib/newsletter";
import { enviarEmail, inscrever, resendConfigurado } from "@/lib/resend";

export type Estado = { ok: boolean; mensagem: string } | null;

const FORA_DO_AR = "As inscrições ainda não estão abertas. Tente de novo em alguns dias.";

/** Primeira etapa: manda o link de confirmação. Ninguém entra na lista sem clicar nele. */
export async function pedirInscricao(_: Estado, form: FormData): Promise<Estado> {
  const email = normalizarEmail(form.get("email"));
  // Campo escondido: pessoas não o veem, robôs preenchem. Respondemos como se tivesse dado certo.
  if (form.get("site")) return { ok: true, mensagem: "Enviamos o link de confirmação." };
  if (!email) return { ok: false, mensagem: "Confira o endereço de e-mail." };
  if (EM_BREVE.newsletter || !resendConfigurado()) return { ok: false, mensagem: FORA_DO_AR };

  try {
    const link = `${enderecoDoSite()}/newsletter/confirmar?email=${encodeURIComponent(email)}&token=${gerarToken(email)}`;
    await enviarEmail(email, "Confirme sua inscrição no Radar do Governo", htmlConfirmacao(link, VALIDADE_LINK));
  } catch (erro) {
    console.error("newsletter: falha ao pedir inscrição", erro);
    return { ok: false, mensagem: "Não conseguimos enviar o e-mail de confirmação agora. Tente de novo mais tarde." };
  }
  return {
    ok: true,
    mensagem: `Enviamos um link para ${email}. A inscrição vale depois que você clicar nele (veja também o spam).`,
  };
}

/** Segunda etapa: o clique no link do e-mail, num botão, para leitores de link automáticos não confirmarem sozinhos. */
export async function confirmarInscricao(_: Estado, form: FormData): Promise<Estado> {
  const email = normalizarEmail(form.get("email"));
  const token = String(form.get("token") ?? "");
  if (EM_BREVE.newsletter || !resendConfigurado()) return { ok: false, mensagem: FORA_DO_AR };

  try {
    if (!email || !tokenValido(email, token)) {
      return {
        ok: false,
        mensagem: `Este link é inválido ou venceu (vale por ${VALIDADE_LINK}). Peça outro na página da newsletter.`,
      };
    }
    await inscrever(email);
  } catch (erro) {
    console.error("newsletter: falha ao confirmar inscrição", erro);
    return { ok: false, mensagem: "Não conseguimos concluir a inscrição agora. Tente de novo em alguns minutos." };
  }
  return { ok: true, mensagem: `Pronto: ${email} vai receber a próxima edição.` };
}
