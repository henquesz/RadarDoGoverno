export type MandatoId = "2023-2026" | "2027-2030";

export type Fonte = { titulo: string; url: string };

export type Ponto = { data: string; valor: number };

export type Serie = {
  id: string;
  codigo: number;
  nome: string;
  unidade: string;
  periodicidade: string;
  fonte: string;
  url: string;
  baixado_em: string;
  dados: Ponto[];
};

export type Indicadores = {
  atualizado_em: string;
  series: Record<string, Serie>;
};

export type StatusPromessa =
  | "aguardando-posse"
  | "nao-iniciada"
  | "em-andamento"
  | "parcial"
  | "cumprida"
  | "descumprida";

export type Promessa = {
  id: string;
  mandato: MandatoId;
  titulo: string;
  /** O que foi prometido, fiel ao original. */
  descricao: string;
  /** Onde a promessa foi feita (plano de governo, debate, discurso). */
  origem: Fonte;
  area: string;
  status: StatusPromessa;
  /** O que aconteceu e por que o status é esse. */
  evidencia: string;
  atualizado_em: string;
  /** Fontes do que aconteceu. */
  fontes: Fonte[];
  /** id de uma promessa equivalente feita em outra campanha (ex.: repetida de 2022). */
  relacionada?: string;
  /** Calculado no build: passou em todas as checagens do motor de verificação. */
  verificada?: boolean;
};

export type Avaliacao = "positivo" | "negativo" | "controverso";

export type Feito = {
  id: string;
  data: string;
  titulo: string;
  resumo: string;
  area: string;
  tipo: string;
  avaliacao: Avaliacao;
  a_favor: string;
  contra: string;
  fontes: Fonte[];
  /** Calculado no build: passou em todas as checagens do motor de verificação. */
  verificada?: boolean;
};

export type Casa = "camara" | "senado";

/**
 * "presidente": presidia a sessão, e quem preside não vota. "presente": estava em plenário e não
 * registrou voto (só o Senado informa). "ausente": no exercício do mandato e sem voto registrado.
 */
export type TipoVoto = "sim" | "nao" | "abstencao" | "obstrucao" | "presidente" | "presente" | "ausente";

/** Código do parlamentar, partido na data da votação, voto e, no Senado, o motivo da ausência. */
export type Voto = [id: number, partido: string, voto: TipoVoto, motivo?: string];

export type Votacao = {
  id: string;
  /** Data e hora do registro, em ISO (no Senado, às vezes só a data). */
  data: string;
  /** O que estava em votação (ex.: "Votação em segundo turno."); só a Câmara informa. */
  objeto?: string;
  /** Resultado, como registrado pela Casa. */
  descricao: string;
  aprovada: boolean | null;
  orientacoes: { lideranca: string; voto: string }[];
  votos: Voto[];
};

/** Uma proposição numa das Casas: o que aparece no seletor da página de votações. */
export type ProposicaoNaCasa = {
  casa: Casa;
  slug: string;
  identificacao: string;
  ementa: string;
  situacao?: string;
  /** Página da proposição no site da Casa. */
  url: string;
  /** Votações na API de dados abertos. */
  dados: string;
  principal: string;
  votacoes: Votacao[];
};

export type BaseVotacoes = {
  atualizado_em: string;
  proposicoes: { id: string; titulo: string; casas: ProposicaoNaCasa[] }[];
  parlamentares: Record<Casa, Record<string, { nome: string; uf: string }>>;
};

export type Mandato = {
  id: MandatoId;
  ordinal: string;
  rotulo: string;
  /** Datas de posse (início) e de posse do sucessor (fim), em ISO. */
  inicio: string;
  fim: string;
  eleicao: {
    data: string;
    turno: string;
    adversario: string;
    votosValidos: string;
    fonte: Fonte;
  };
  vice: string;
};
