// Tipos e opções do painel de admin que o navegador também usa (sem nada de servidor).

import type { TipoFonte } from "../verificacao";

export type StatusNoticia = "pendente" | "publicada" | "descartada";

export type Noticia = {
  /** Hash curto da URL. */
  id: string;
  url: string;
  titulo: string;
  resumo: string;
  /** Nome curto do veículo ou órgão, como vai no título da fonte ("g1", "Senado Federal"). */
  fonte: string;
  tipo_fonte: TipoFonte;
  /** Ato oficial (lei, decreto, MP) ou notícia. */
  origem: "ato" | "noticia";
  tipo_sugerido: string;
  area_sugerida: string;
  /** Data da publicação ou da assinatura do ato (AAAA-MM-DD). */
  publicado_em: string;
  coletado_em: string;
  status: StatusNoticia;
  feito_id?: string | null;
};

export const AREAS_FEITO = [
  "Economia",
  "Impostos",
  "Trabalho",
  "Previdência",
  "Assistência social",
  "Saúde",
  "Educação",
  "Segurança",
  "Meio ambiente",
  "Moradia",
  "Infraestrutura",
  "Relações exteriores",
  "Direitos",
  "Transparência",
  "Outra",
];

export const TIPOS_FEITO = [
  "Lei",
  "Decreto",
  "Medida provisória",
  "Emenda constitucional",
  "Programa",
  "Acontecimento",
  "Investigação",
  "Política externa",
];

/** Título de fonte no padrão do site: "Veículo: Título". */
export const tituloDeFonte = (n: Pick<Noticia, "fonte" | "titulo">) => `${n.fonte}: ${n.titulo}`;
