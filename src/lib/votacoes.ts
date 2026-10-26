// Acesso a data/votacoes.json. O arquivo é grande: só componentes de servidor importam este módulo,
// e cada página manda para o navegador apenas os votos da votação que mostra.
import "server-only";
import votacoesJson from "@data/votacoes.json";
import type { BaseVotacoes, ProposicaoNaCasa, TipoVoto, Votacao } from "./tipos";
import { alinhamento, contar, type Contagem, orientacaoGoverno } from "./votos";

export const baseVotacoes = votacoesJson as unknown as BaseVotacoes;

export type ProposicaoListada = ProposicaoNaCasa & { titulo: string };

const dataPrincipal = (p: ProposicaoNaCasa) => p.votacoes.find((v) => v.id === p.principal)?.data ?? "";

/**
 * Proposições agrupadas, da votação principal mais recente para a mais antiga.
 * Dentro de cada uma, as Casas na ordem em que votaram.
 */
export const grupos = baseVotacoes.proposicoes
  .map((p) => ({
    id: p.id,
    titulo: p.titulo,
    casas: [...p.casas]
      .sort((a, b) => dataPrincipal(a).localeCompare(dataPrincipal(b)))
      .map((c): ProposicaoListada => ({ ...c, titulo: p.titulo })),
  }))
  .sort((a, b) => dataPrincipal(b.casas.at(-1)!).localeCompare(dataPrincipal(a.casas.at(-1)!)));

export const listaProposicoes = grupos.flatMap((g) => g.casas);

export function proposicaoPorSlug(slug: string) {
  return listaProposicoes.find((p) => p.slug === slug);
}

/** A votação principal fica no endereço da proposição; as demais, num subcaminho. */
export function caminhoVotacao(p: ProposicaoNaCasa, v: Votacao) {
  return v.id === p.principal ? `/votacoes/${p.slug}` : `/votacoes/${p.slug}/${v.id}`;
}

export type LinhaParlamentar = {
  id: number;
  nome: string;
  partido: string;
  uf: string;
  voto: TipoVoto;
  motivo?: string;
};

export function linhasParlamentares(p: ProposicaoNaCasa, v: Votacao): LinhaParlamentar[] {
  const nomes = baseVotacoes.parlamentares[p.casa];
  return v.votos.map(([id, partido, voto, motivo]) => ({
    id,
    nome: nomes[id]?.nome ?? `Parlamentar ${id}`,
    partido,
    uf: nomes[id]?.uf ?? "",
    voto,
    motivo,
  }));
}

export type LinhaPartido = Contagem & { partido: string; alinhamento?: { com: number; contra: number } };

/** Votos por partido, do maior para o menor, com quantos seguiram a orientação do governo. */
export function porPartido(v: Votacao): LinhaPartido[] {
  const governo = orientacaoGoverno(v);
  const mapa = new Map<string, Votacao["votos"]>();
  for (const voto of v.votos) {
    if (!mapa.has(voto[1])) mapa.set(voto[1], []);
    mapa.get(voto[1])!.push(voto);
  }
  return [...mapa]
    .map(([partido, votos]) => ({ partido, ...contar(votos), alinhamento: alinhamento(votos, governo) }))
    .sort((a, b) => b.total - a.total || a.partido.localeCompare(b.partido));
}

/** Resumo de cada votação da proposição, para a lista e o gráfico de presença. */
export function resumoVotacoes(p: ProposicaoNaCasa) {
  return p.votacoes.map((v) => ({
    id: v.id,
    data: v.data,
    objeto: v.objeto,
    descricao: v.descricao,
    aprovada: v.aprovada,
    principal: v.id === p.principal,
    href: caminhoVotacao(p, v),
    contagem: contar(v.votos),
  }));
}

export type ResumoVotacao = ReturnType<typeof resumoVotacoes>[number];
