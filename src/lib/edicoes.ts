// Edições da newsletter já enviadas, da primeira à última. O robô de envio (scripts/newsletter.mjs)
// acrescenta cada uma a data/newsletter.json; o site publica a versão online e monta a prévia da próxima.
import "server-only";
import newsletterJson from "@data/newsletter.json";
import { feitos, indicadores, promessas } from "./dados";
import { transparencia } from "./dinheiro";
import { type Edicao, HORA_ENVIO, montarEdicao } from "./newsletter";
import { baseVotacoes } from "./votacoes";

export const edicoes = (newsletterJson as unknown as { edicoes: Edicao[] }).edicoes;

/** A próxima edição com os dados do último download: o prerender não pode ler o relógio. */
export const dataDaPrevia = indicadores.atualizado_em.slice(0, 10);

export function previa() {
  return montarEdicao(
    { indicadores, promessas, feitos, votacoes: baseVotacoes, transparencia },
    { data: dataDaPrevia, hora: HORA_ENVIO, anterior: edicoes.filter((e) => e.data < dataDaPrevia).at(-1) },
  );
}
