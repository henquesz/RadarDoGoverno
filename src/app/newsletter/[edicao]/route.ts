// Versão online de cada edição ("Leia online", no topo do e-mail) e a prévia da próxima, em /newsletter/previa.
import { edicoes, previa } from "@/lib/edicoes";
import { EM_BREVE } from "@/lib/em-breve";
import { htmlDaEdicao } from "@/lib/newsletter";

const PREVIA = "previa";

export function generateStaticParams() {
  return [...edicoes.map((e) => ({ edicao: e.data })), { edicao: PREVIA }];
}

export async function GET(_: Request, ctx: RouteContext<"/newsletter/[edicao]">) {
  if (EM_BREVE.newsletter) return new Response("Edição não encontrada.", { status: 404 });
  const { edicao } = await ctx.params;
  const e = edicao === PREVIA ? previa() : edicoes.find((x) => x.data === edicao);
  if (!e) return new Response("Edição não encontrada.", { status: 404 });
  return new Response(htmlDaEdicao(e, { site: "", versao: "online", previa: edicao === PREVIA }), {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
