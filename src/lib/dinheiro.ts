import transparenciaJson from "@data/transparencia.json";
import mapaJson from "@data/mapa-uf.json";
import { numero } from "./formato";

// Tipos do que scripts/atualizar-transparencia.mjs grava em data/transparencia.json.

export type Execucao = { inicial: number; autorizado: number; empenhado: number; pago: number };
export type Arrecadacao = { previsto: number; arrecadado: number };
export type Entrega = { destinado: number; entregue: number };

/** Grupos de repasse: os quatro primeiros vêm do Tesouro, os três últimos do Portal da Transparência. */
export type GrupoRepasse = "fundos" | "fundeb" | "royalties" | "outros_constitucionais" | "saude" | "educacao" | "outros";
export type Repasse = Partial<Record<GrupoRepasse, number>>;

export type Transparencia = {
  atualizado_em: string;
  anos: number[];
  orcamento: Record<string, { dados_ate: string | null; areas: Record<string, Execucao> }>;
  receitas: Record<string, { dados_ate: string | null; grupos: Record<string, Arrecadacao>; tributos: Record<string, Arrecadacao> }>;
  emendas: {
    dados_ate: string | null;
    por_ano: Record<string, { total: Entrega; tipos: Record<string, Entrega>; areas: Record<string, Entrega>; ufs: Record<string, Entrega> }>;
  };
  repasses: {
    por_ano: Record<string, Record<string, { estado?: Repasse; municipios?: Repasse }>>;
    ultimo_mes: Record<string, { tesouro?: string; portal?: string }>;
    /** Meses em que parte dos repasses não pôde ser apurada, por ano. */
    lacunas?: Record<string, { mes: string; falta: string }[]>;
  };
  populacao: { ano: number; ufs: Record<string, number> };
};

export type MapaUF = {
  fonte: string;
  largura: number;
  altura: number;
  ufs: { uf: string; nome: string; d: string; rotulo: { x: number; y: number } | null }[];
};

export const transparencia = transparenciaJson as unknown as Transparencia;
export const mapaUF = mapaJson as MapaUF;

export const ROLAGEM = "Rolagem da dívida";
export const EMPRESTIMOS = "Empréstimos (venda de títulos da dívida)";

export const ROTULO_GRUPO: Record<GrupoRepasse, string> = {
  fundos: "Fundos de participação (FPE e FPM)",
  fundeb: "Complementação da União ao Fundeb",
  royalties: "Royalties de petróleo e mineração",
  outros_constitucionais: "IPI-Exportação, ITR e CIDE",
  saude: "Saúde (SUS)",
  educacao: "Educação (merenda, salário-educação, PDDE…)",
  outros: "Outros programas, convênios e compensações",
};
export const ORDEM_GRUPOS = Object.keys(ROTULO_GRUPO) as GrupoRepasse[];

/** Escala sequencial de um só tom (do mais claro ao mais escuro) para o mapa. */
export const ESCALA_MAPA = ["#cddcf6", "#9dbcef", "#6497e4", "#3069cf", "#173f9e"];

// ---------------------------------------------------------------- formatação

/** "R$ 1,02 tri", "R$ 312 bi", "R$ 45,6 mi". Valores públicos são grandes; o detalhe fica na tabela. */
export function reais(v: number) {
  const a = Math.abs(v);
  if (a >= 1e12) return `R$ ${numero(v / 1e12, 2)} tri`;
  if (a >= 1e9) return `R$ ${numero(v / 1e9, a >= 1e11 ? 0 : 1)} bi`;
  if (a >= 1e6) return `R$ ${numero(v / 1e6, a >= 1e8 ? 0 : 1)} mi`;
  if (a >= 1e3) return `R$ ${numero(v / 1e3, 0)} mil`;
  return `R$ ${numero(v, 0)}`;
}

export const reaisInteiros = (v: number) => `R$ ${numero(v, 0)}`;
export const pct = (parte: number, todo: number) => (todo > 0 ? `${numero((parte / todo) * 100, 0)}%` : "–");

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
/** "2026-09" → "setembro de 2026". */
export const mesPorExtenso = (am: string) => `${MESES[Number(am.slice(5, 7)) - 1]} de ${am.slice(0, 4)}`;

// ---------------------------------------------------------------- contas

const soma = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
export const totalRepasse = (r?: Repasse) => soma(Object.values(r ?? {}).map(Number));

export type LinhaUF = {
  uf: string;
  nome: string;
  populacao: number;
  estado: Repasse;
  municipios: Repasse;
  repasses: number;
  emendas: Entrega;
};

/** Uma linha por estado com tudo o que o mapa e a tabela mostram para o ano. */
export function linhasPorUF(ano: string): LinhaUF[] {
  const repasses = transparencia.repasses?.por_ano?.[ano] ?? {};
  const emendas = transparencia.emendas?.por_ano?.[ano]?.ufs ?? {};
  return mapaUF.ufs.map(({ uf, nome }) => {
    const r = repasses[uf] ?? {};
    return {
      uf,
      nome,
      populacao: transparencia.populacao?.ufs?.[uf] ?? 0,
      estado: r.estado ?? {},
      municipios: r.municipios ?? {},
      repasses: totalRepasse(r.estado) + totalRepasse(r.municipios),
      emendas: emendas[uf] ?? { destinado: 0, entregue: 0 },
    };
  });
}

/** Limites de cinco faixas com o mesmo número de estados em cada (quantis). */
export function faixas(valores: number[]) {
  const ord = valores.filter((v) => v > 0).sort((a, b) => a - b);
  if (ord.length === 0) return [];
  return [1, 2, 3, 4].map((i) => ord[Math.floor((ord.length * i) / 5)]);
}

export const faixaDe = (v: number, limites: number[]) => limites.filter((l) => v >= l).length;

/** Resumo do ano: o que entrou, o que saiu, os repasses e as emendas. */
export function resumoDoAno(ano: string) {
  const orc = Object.entries(transparencia.orcamento?.[ano]?.areas ?? {}).filter(([n]) => n !== ROLAGEM);
  const rec = Object.entries(transparencia.receitas?.[ano]?.grupos ?? {}).filter(([n]) => n !== EMPRESTIMOS);
  const ufs = linhasPorUF(ano);
  const populacao = soma(ufs.map((u) => u.populacao));
  const repasses = soma(ufs.map((u) => u.repasses));
  return {
    pago: soma(orc.map(([, v]) => v.pago)),
    autorizado: soma(orc.map(([, v]) => v.autorizado)),
    arrecadado: soma(rec.map(([, v]) => v.arrecadado)),
    previsto: soma(rec.map(([, v]) => v.previsto)),
    repasses,
    repassesPorHabitante: populacao ? repasses / populacao : 0,
    emendas: transparencia.emendas?.por_ano?.[ano]?.total ?? { destinado: 0, entregue: 0 },
  };
}
