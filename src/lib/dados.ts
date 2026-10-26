import indicadoresJson from "@data/indicadores.json";
import promessasJson from "@data/promessas.json";
import feitosJson from "@data/feitos.json";
import type { FormatoValor } from "./formato";
import type { Feito, Indicadores, Mandato, MandatoId, Ponto, Promessa, Serie } from "./tipos";

export const indicadores = indicadoresJson as Indicadores;
export const promessas = promessasJson as Promessa[];
export const feitos = feitosJson as Feito[];

/** Último mês antes da posse de 01/01/2023: a "linha de base" do 3º mandato. */
export const BASE_3_MANDATO = "2022-12-01";

export type ConfigIndicador = {
  id: string;
  titulo: string;
  explicacao: string;
  formato: FormatoValor;
  /** Como medir a mudança: pontos percentuais ou variação percentual. */
  variacao: "pp" | "pct";
  /** Só colorimos a variação quando há consenso sobre o que é melhora. */
  direcao: "menor-melhor" | "maior-melhor" | "neutro";
};

export const CONFIG: Record<string, ConfigIndicador> = {
  ipca_12m: {
    id: "ipca_12m",
    titulo: "Inflação (IPCA em 12 meses)",
    explicacao:
      "Quanto os preços ao consumidor subiram nos últimos 12 meses. A meta é 3% desde 2024 (3,25% em 2023), com tolerância de 1,5 ponto para cima ou para baixo.",
    formato: { sufixo: "%", casas: 2 },
    variacao: "pp",
    direcao: "menor-melhor",
  },
  desemprego: {
    id: "desemprego",
    titulo: "Desemprego",
    explicacao: "Parcela da força de trabalho que procura emprego e não encontra (trimestre móvel).",
    formato: { sufixo: "%", casas: 1 },
    variacao: "pp",
    direcao: "menor-melhor",
  },
  divida_bruta: {
    id: "divida_bruta",
    titulo: "Dívida bruta do governo",
    explicacao: "Tudo o que União, estados e municípios devem, em proporção do tamanho da economia (PIB).",
    formato: { sufixo: "% do PIB", casas: 1 },
    variacao: "pp",
    direcao: "menor-melhor",
  },
  divida_liquida: {
    id: "divida_liquida",
    titulo: "Dívida líquida do setor público",
    explicacao: "A dívida descontados os ativos do governo, como as reservas internacionais.",
    formato: { sufixo: "% do PIB", casas: 1 },
    variacao: "pp",
    direcao: "menor-melhor",
  },
  resultado_primario: {
    id: "resultado_primario",
    titulo: "Resultado primário (12 meses)",
    explicacao:
      "Receitas menos despesas do setor público, sem contar os juros da dívida. Positivo é superávit; negativo é déficit.",
    formato: { sufixo: "% do PIB", casas: 2 },
    variacao: "pp",
    direcao: "maior-melhor",
  },
  selic: {
    id: "selic",
    titulo: "Juros básicos (Selic)",
    explicacao:
      "Definida pelo Copom do Banco Central, que tem autonomia formal desde 2021: o presidente não fixa os juros.",
    formato: { sufixo: "% ao ano", casas: 2 },
    variacao: "pp",
    direcao: "neutro",
  },
  dolar: {
    id: "dolar",
    titulo: "Dólar",
    explicacao: "Cotação média do mês (venda). Câmbio flutuante, influenciado também pelo cenário externo.",
    formato: { prefixo: "R$ ", casas: 2 },
    variacao: "pct",
    direcao: "neutro",
  },
  salario_minimo: {
    id: "salario_minimo",
    titulo: "Salário mínimo",
    explicacao: "Valor nominal em vigor, definido por lei/decreto federal.",
    formato: { prefixo: "R$ ", casas: 0 },
    variacao: "pct",
    direcao: "neutro",
  },
  ibc_br: {
    id: "ibc_br",
    titulo: "Atividade econômica (IBC-Br)",
    explicacao: "Índice mensal do Banco Central usado como prévia do PIB, com ajuste sazonal.",
    formato: { casas: 1 },
    variacao: "pct",
    direcao: "maior-melhor",
  },
  pib_crescimento: {
    id: "pib_crescimento",
    titulo: "Crescimento do PIB",
    explicacao: "Variação real (descontada a inflação) de tudo o que o país produziu no ano.",
    formato: { sufixo: "%", casas: 1 },
    variacao: "pp",
    direcao: "maior-melhor",
  },
};

export function serie(id: string): Serie | undefined {
  return indicadores.series[id];
}

export function ultimo(s: Serie | undefined): Ponto | undefined {
  return s?.dados.at(-1);
}

/** Último ponto com data até `iso` (inclusive). */
export function pontoAte(s: Serie | undefined, iso: string): Ponto | undefined {
  if (!s) return undefined;
  let achado: Ponto | undefined;
  for (const p of s.dados) {
    if (p.data <= iso) achado = p;
    else break;
  }
  return achado;
}

/** IPCA acumulado entre dois meses: exclui `de`, inclui `ate`. Em %. */
export function inflacaoAcumulada(de: string, ate: string): number | undefined {
  const s = serie("ipca_mensal");
  if (!s) return undefined;
  const meses = s.dados.filter((p) => p.data > de && p.data <= ate);
  if (meses.length === 0) return undefined;
  return (meses.reduce((acc, p) => acc * (1 + p.valor / 100), 1) - 1) * 100;
}

/** Média geométrica de taxas anuais de crescimento, em %. */
export function crescimentoMedio(anos: Ponto[]): number | undefined {
  if (anos.length === 0) return undefined;
  const fator = anos.reduce((acc, p) => acc * (1 + p.valor / 100), 1);
  return (Math.pow(fator, 1 / anos.length) - 1) * 100;
}

export function promessasDo(mandato: MandatoId) {
  return promessas.filter((p) => p.mandato === mandato);
}

export function feitosDo(m: Mandato) {
  return feitos
    .filter((f) => f.data >= m.inicio && f.data < m.fim)
    .sort((a, b) => b.data.localeCompare(a.data));
}

export function promessaPorId(id: string) {
  return promessas.find((p) => p.id === id);
}

/** Variação entre dois valores na unidade adequada ao indicador. */
export function variacao(cfg: ConfigIndicador, antes: number, depois: number) {
  return cfg.variacao === "pp" ? depois - antes : (depois / antes - 1) * 100;
}

export function tom(cfg: ConfigIndicador, delta: number): "bom" | "ruim" | "neutro" {
  if (cfg.direcao === "neutro" || Math.abs(delta) < 1e-9) return "neutro";
  const melhorou = cfg.direcao === "maior-melhor" ? delta > 0 : delta < 0;
  return melhorou ? "bom" : "ruim";
}
