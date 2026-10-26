import type { Fonte, Mandato, MandatoId } from "./tipos";

export const PRESIDENTE = {
  nome: "Luiz Inácio Lula da Silva",
  nomeCurto: "Lula",
  partido: "PT",
};

// A EC 111/2021 mudou a posse presidencial para 5 de janeiro a partir da eleição de 2026.
export const FONTE_EC111: Fonte = {
  titulo: "Planalto: Emenda Constitucional nº 111/2021 (posse em 5 de janeiro)",
  url: "https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc111.htm",
};

export const MANDATOS: Record<MandatoId, Mandato> = {
  "2023-2026": {
    id: "2023-2026",
    ordinal: "3º mandato",
    rotulo: "2023–2026",
    inicio: "2023-01-01",
    fim: "2027-01-05",
    eleicao: {
      data: "2022-10-30",
      turno: "2º turno",
      adversario: "Jair Bolsonaro (PL)",
      votosValidos: "50,90%",
      fonte: {
        titulo: "TSE: com 100% das seções totalizadas, confira o quadro após o 2º turno (2022)",
        url: "https://www.tse.jus.br/comunicacao/noticias/2022/Outubro/100-das-secoes-totalizadas-confira-como-ficou-o-quadro-eleitoral-apos-o-2o-turno",
      },
    },
    vice: "Geraldo Alckmin (PSB)",
  },
  "2027-2030": {
    id: "2027-2030",
    ordinal: "4º mandato",
    rotulo: "2027–2030",
    inicio: "2027-01-05",
    fim: "2031-01-05",
    eleicao: {
      data: "2026-10-25",
      turno: "2º turno",
      adversario: "Flávio Bolsonaro (PL)",
      votosValidos: "51,79%",
      fonte: {
        titulo: "TRE-SP: Lula é reeleito presidente da República (2026)",
        url: "https://www.tre-sp.jus.br/comunicacao/noticias/2026/Outubro/eleicoes-2026-lula-e-reeleito-presidente-da-republica-confira-resultado-do-2o-turno-em-sp",
      },
    },
    vice: "Geraldo Alckmin (PSB)",
  },
};

export const LISTA_MANDATOS = [MANDATOS["2023-2026"], MANDATOS["2027-2030"]];

/** Último mês antes da posse de 01/01/2023: a "linha de base" do 3º mandato. */
export const BASE_3_MANDATO = "2022-12-01";

export const caminhoMandato = (id: MandatoId) => `/mandato/${id}`;
