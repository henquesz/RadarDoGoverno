// Chamado pelos cron jobs da Vercel (vercel.json): coleta de notícias todo dia e
// atualização dos dados toda quinta. A Vercel manda "Authorization: Bearer <CRON_SECRET>".

import { ehTarefa, publicarSite, rodarTarefa, type Resultado } from "@/lib/admin/tarefas";

export const maxDuration = 300;

export async function GET(req: Request) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || req.headers.get("authorization") !== `Bearer ${segredo}`) {
    return Response.json({ erro: "não autorizado" }, { status: 401 });
  }

  const pedidas = new URL(req.url).searchParams.get("tarefas")?.split(",") ?? [];
  const tarefas = pedidas.filter(ehTarefa);
  if (tarefas.length === 0) return Response.json({ erro: "informe ?tarefas=noticias,indicadores,votacoes" }, { status: 400 });

  const resultados: Resultado[] = [];
  for (const id of tarefas) resultados.push(await rodarTarefa(id));

  // Notícias só vão para a fila; dados novos precisam de um deploy para aparecer no site.
  const publicacao = resultados.some((r) => r.ok && r.tarefa !== "noticias") ? await publicarSite() : undefined;
  return Response.json({ resultados: resultados.map(({ detalhes, ...r }) => ({ ...r, linhas: detalhes.length })), publicacao });
}
