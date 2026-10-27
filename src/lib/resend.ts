// API do Resend, que guarda a lista de inscritos da newsletter e manda os e-mails. Usado pelo site
// (inscrição) e pelo robô de envio (scripts/newsletter.mjs), que executa este arquivo direto no Node.
//
// Variáveis de ambiente:
//   RESEND_API_KEY         chave da API
//   RESEND_SEGMENT_ID      segmento com os inscritos (no painel do Resend: Audience → Segments)
//   NEWSLETTER_REMETENTE   ex.: "Radar do Governo <newsletter@seudominio.com.br>", de um domínio verificado no Resend
//
// O Resend põe o link de cancelar em cada envio e tira da lista quem clica nele: o site não guarda e-mails.

const API = "https://api.resend.com";

function variavel(nome: string) {
  const valor = process.env[nome];
  if (!valor) throw new Error(`Falta a variável de ambiente ${nome}.`);
  return valor;
}

export const resendConfigurado = () =>
  Boolean(process.env.RESEND_API_KEY && process.env.RESEND_SEGMENT_ID && process.env.NEWSLETTER_REMETENTE);

async function chamar<T>(metodo: string, caminho: string, corpo?: unknown): Promise<T> {
  const res = await fetch(`${API}${caminho}`, {
    method: metodo,
    headers: { Authorization: `Bearer ${variavel("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
    signal: AbortSignal.timeout(30_000),
  });
  const texto = await res.text();
  if (!res.ok) {
    throw Object.assign(new Error(`Resend ${metodo} ${caminho}: HTTP ${res.status} ${texto.slice(0, 300)}`), {
      status: res.status,
    });
  }
  return (texto ? JSON.parse(texto) : {}) as T;
}

const statusDo = (erro: unknown) => (erro as { status?: number }).status ?? 0;
/** Erro do pedido (e não de chave, limite de taxa ou do próprio Resend). */
const recusado = (erro: unknown) => statusDo(erro) >= 400 && statusDo(erro) < 500 && ![401, 403, 429].includes(statusDo(erro));

/** E-mail avulso: a confirmação de inscrição e os testes da edição. */
export function enviarEmail(para: string, assunto: string, html: string) {
  return chamar<{ id: string }>("POST", "/emails", {
    from: variavel("NEWSLETTER_REMETENTE"),
    to: [para],
    subject: assunto,
    html,
  });
}

/** Põe o e-mail na lista. Quem tinha cancelado e confirma de novo volta a receber. */
export async function inscrever(email: string) {
  const segmento = variavel("RESEND_SEGMENT_ID");
  const contato = `/contacts/${encodeURIComponent(email)}`;
  try {
    await chamar("POST", "/contacts", { email, unsubscribed: false, segments: [{ id: segmento }] });
    return;
  } catch (erro) {
    if (!recusado(erro)) throw erro;
  }
  // O contato já existia.
  await chamar("PATCH", contato, { unsubscribed: false });
  await chamar("POST", `${contato}/segments/${segmento}`).catch((erro) => {
    // Recusa aqui é o contato que já está no segmento.
    if (!recusado(erro) || statusDo(erro) === 404) throw erro;
  });
}

/** Manda a edição a todos os inscritos do segmento. */
export function transmitir({ nome, assunto, html }: { nome: string; assunto: string; html: string }) {
  return chamar<{ id: string }>("POST", "/broadcasts", {
    segment_id: variavel("RESEND_SEGMENT_ID"),
    from: variavel("NEWSLETTER_REMETENTE"),
    subject: assunto,
    html,
    name: nome,
    send: true,
  });
}
