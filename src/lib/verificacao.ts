// Motor de verificação: as regras que todo número comparado e toda afirmação com fonte
// cumprem antes de ir ao ar. Roda antes de cada build e no robô diário de dados
// (scripts/verificar.mjs). Erro trava a publicação; aviso entra na fila de revisão.
//
// Só tem imports de tipo, para o Node executar este arquivo direto, sem compilar.

import type { Feito, Fonte, Indicadores, Mandato, Ponto, Promessa, Serie } from "./tipos";

// ---------------------------------------------------------------- regras

type GrupoRegra = "numeros" | "fontes" | "promessas" | "feitos";

export const GRUPOS: Record<GrupoRegra, string> = {
  numeros: "Números e comparações",
  fontes: "Fontes",
  promessas: "Promessas",
  feitos: "Feitos",
};

export const REGRAS = {
  "origem-da-serie": {
    grupo: "numeros",
    texto: "Cada série aponta para a API do Banco Central com o mesmo código exibido na tabela de indicadores.",
  },
  "serie-cadastrada": {
    grupo: "numeros",
    texto: "Toda série tem faixa de valores plausíveis e variação máxima cadastradas. Série nova sem esses limites não vai ao ar.",
  },
  datas: {
    grupo: "numeros",
    texto: "Datas válidas, em ordem, sem repetição, sem período faltando no meio e nenhuma no futuro.",
  },
  "mes-fechado": {
    grupo: "numeros",
    texto: "Médias e acumulados do mês (Selic e dólar) só entram depois que o mês termina, para não comparar meio mês com um mês inteiro.",
  },
  faixa: {
    grupo: "numeros",
    texto: "Valor fora da faixa plausível do indicador, sinal de erro de unidade ou de leitura, trava a publicação.",
  },
  salto: {
    grupo: "numeros",
    texto: "Variação entre dois períodos seguidos acima do limite do indicador também trava, até alguém conferir.",
  },
  ancora: {
    grupo: "numeros",
    texto:
      "Valores que não mudam mais (IPCA e salário mínimo de 2022, Selic de dezembro de 2022, superávit primário de 2022) são reconferidos a cada atualização.",
  },
  coerencia: {
    grupo: "numeros",
    texto: "O IPCA em 12 meses tem de bater com os 12 IPCAs mensais compostos, com tolerância de 0,05 ponto.",
  },
  "base-exata": {
    grupo: "numeros",
    texto:
      "Toda série tem o mês-base da comparação (dezembro de 2022). Se ele faltar, a comparação não aparece: nunca trocamos pelo mês mais próximo.",
  },
  "conferencia-ibge": {
    grupo: "numeros",
    texto: "IPCA, desemprego e PIB, baixados do Banco Central, são conferidos ponto a ponto com as tabelas do IBGE. Divergência trava a publicação.",
  },
  defasagem: {
    grupo: "numeros",
    texto: "Dado mensal com mais de quatro meses de atraso, ou série que não é baixada há mais de três dias, é sinalizado.",
  },
  "fonte-cadastrada": {
    grupo: "fontes",
    texto: "Todo link é https e de um domínio cadastrado e classificado por tipo. Domínio novo trava a publicação até ser classificado.",
  },
  independencia: {
    grupo: "fontes",
    texto: "Nenhum status de promessa ou avaliação de feito se apoia só no governo ou em parte interessada: há ao menos uma fonte oficial, jornalística ou de checagem.",
  },
  "conclusao-forte": {
    grupo: "fontes",
    texto:
      "Os rótulos mais fortes (promessa cumprida ou descumprida, feito positivo ou negativo) exigem um ato ou dado oficial, ou duas fontes independentes de veículos diferentes.",
  },
  "lei-citada": {
    grupo: "fontes",
    texto: "Lei, MP, decreto ou PEC citado no texto deve ter link próprio entre as fontes; quando não tem, o item entra na fila de revisão.",
  },
  "link-no-ar": {
    grupo: "fontes",
    texto: "Os links das fontes são testados periodicamente; link que deixou de existir entra na fila de revisão.",
  },
  identificador: {
    grupo: "promessas",
    texto: "Cada promessa e cada feito tem identificador único.",
  },
  "promessa-completa": {
    grupo: "promessas",
    texto: "Toda promessa tem a fonte de onde foi feita; depois da posse, também a evidência, a fonte do que aconteceu e a data da última revisão.",
  },
  "status-e-mandato": {
    grupo: "promessas",
    texto: "Promessa de mandato que ainda não começou só pode estar como “aguardando posse”.",
  },
  relacionada: {
    grupo: "promessas",
    texto: "Promessa ligada a uma de campanha anterior aponta para uma que existe, de outro mandato.",
  },
  revisao: {
    grupo: "promessas",
    texto: "Promessa em andamento ou não iniciada sem revisão há mais de 90 dias entra na fila de revisão.",
  },
  "dois-lados": {
    grupo: "feitos",
    texto: "Todo feito traz o principal argumento a favor e a principal crítica.",
  },
  "feito-no-mandato": {
    grupo: "feitos",
    texto: "Feito tem data válida, não futura e dentro de um mandato; fora dele, é sinalizado em vez de sumir da página.",
  },
} as const satisfies Record<string, { grupo: GrupoRegra; texto: string }>;

export type IdRegra = keyof typeof REGRAS;

/** `item`: id da promessa ou do feito a que o problema se refere. */
export type Problema = { nivel: "erro" | "aviso"; regra: IdRegra; onde: string; mensagem: string; item?: string };

type Anotar = (nivel: Problema["nivel"], regra: IdRegra, onde: string, mensagem: string) => void;

function anotador(problemas: Problema[], item?: string): Anotar {
  return (nivel, regra, onde, mensagem) => problemas.push({ nivel, regra, onde, mensagem, item });
}

// ---------------------------------------------------------------- datas

const DIA_MS = 86_400_000;
const dataValida = (iso: string | undefined) => !!iso && /^\d{4}-\d{2}-\d{2}/.test(iso) && !Number.isNaN(Date.parse(iso.slice(0, 10)));
const dias = (de: string, ate: string) => (Date.parse(ate.slice(0, 10)) - Date.parse(de.slice(0, 10))) / DIA_MS;
const mes = (iso: string) => iso.slice(0, 7);

/** "AAAA-MM" do período seguinte. */
function periodoSeguinte(iso: string, anual: boolean) {
  const [a, m] = iso.split("-").map(Number);
  if (anual) return `${a + 1}-01`;
  return m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, "0")}`;
}

/** Ponto do mês exato ("AAAA-MM" ou data ISO), sem cair para o mês mais próximo. */
export function pontoNoMes(s: Serie | undefined, iso: string): Ponto | undefined {
  return s?.dados.find((p) => mes(p.data) === mes(iso));
}

// ---------------------------------------------------------------- indicadores

type Limite = {
  /** Valores possíveis; fora disso é erro de unidade, sinal ou leitura. */
  faixa: [number, number];
  /** Maior variação aceita entre dois períodos seguidos: em pontos, ou em % se `relativo`. */
  salto: number;
  relativo?: boolean;
  /** Média ou acumulado do mês: o mês corrente ainda está incompleto. */
  mesFechado?: boolean;
};

// Folgados de propósito: pegam erro de unidade (×10, ×100) e de sinal, não crise real.
export const LIMITES: Record<string, Limite> = {
  pib_crescimento: { faixa: [-10, 15], salto: 10 },
  ibc_br: { faixa: [50, 250], salto: 12, relativo: true },
  pib_12m: { faixa: [5e6, 5e7], salto: 10, relativo: true },
  ipca_12m: { faixa: [-5, 30], salto: 3 },
  ipca_mensal: { faixa: [-3, 5], salto: 3 },
  desemprego: { faixa: [2, 25], salto: 2 },
  divida_bruta: { faixa: [30, 130], salto: 6 },
  divida_liquida: { faixa: [10, 110], salto: 6 },
  resultado_primario: { faixa: [-15, 10], salto: 4 },
  selic: { faixa: [1, 40], salto: 4, mesFechado: true },
  dolar: { faixa: [1, 20], salto: 20, relativo: true, mesFechado: true },
  salario_minimo: { faixa: [500, 10_000], salto: 25, relativo: true },
};

/** Valores publicados que não são mais revisados. `sinal` confere só se é positivo. */
const ANCORAS: { serie: string; data: string; valor?: number; sinal?: 1 | -1; oQue: string }[] = [
  { serie: "ipca_12m", data: "2022-12-01", valor: 5.79, oQue: "IPCA de 2022 (IBGE)" },
  { serie: "ipca_mensal", data: "2022-12-01", valor: 0.62, oQue: "IPCA de dezembro de 2022 (IBGE)" },
  { serie: "salario_minimo", data: "2022-12-01", valor: 1212, oQue: "salário mínimo de 2022 (Lei 14.358/2022)" },
  { serie: "selic", data: "2022-12-01", valor: 13.65, oQue: "Selic efetiva de dezembro de 2022" },
  { serie: "resultado_primario", data: "2022-12-01", sinal: 1, oQue: "superávit primário de 2022" },
];

const ATRASO_MAX_DIAS = { mensal: 125, anual: 850 };
const DOWNLOAD_MAX_DIAS = 3;

export function verificarIndicadores(ind: Indicadores, { hoje, base }: { hoje: string; base: string }): Problema[] {
  const problemas: Problema[] = [];
  const anotar = anotador(problemas);

  for (const [id, s] of Object.entries(ind.series)) {
    const onde = `série ${id}`;
    const limite = LIMITES[id];
    const anual = s.periodicidade === "anual";

    if (!limite) anotar("erro", "serie-cadastrada", onde, "sem faixa plausível e variação máxima em LIMITES (src/lib/verificacao.ts).");
    if (s.id !== id || !s.url.startsWith(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.${s.codigo}/dados`)) {
      anotar("erro", "origem-da-serie", onde, `o link ${s.url} não corresponde ao código SGS ${s.codigo}.`);
    }
    if (s.dados.length === 0) {
      anotar("erro", "datas", onde, "série vazia.");
      continue;
    }

    let anterior: Ponto | undefined;
    for (const p of s.dados) {
      if (!dataValida(p.data) || !Number.isFinite(p.valor)) {
        anotar("erro", "datas", onde, `ponto inválido: ${JSON.stringify(p)}.`);
        continue;
      }
      if (p.data.slice(0, 10) > hoje) anotar("erro", "datas", onde, `dado com data futura (${p.data}).`);
      if (limite && (p.valor < limite.faixa[0] || p.valor > limite.faixa[1])) {
        anotar("erro", "faixa", onde, `${mes(p.data)}: ${p.valor} fora da faixa plausível (${limite.faixa[0]} a ${limite.faixa[1]}).`);
      }
      if (anterior) {
        if (p.data <= anterior.data) anotar("erro", "datas", onde, `${p.data} fora de ordem ou repetido.`);
        else if (mes(p.data) !== periodoSeguinte(anterior.data, anual)) {
          anotar("erro", "datas", onde, `falta dado entre ${mes(anterior.data)} e ${mes(p.data)}.`);
        }
        if (limite) {
          const salto = limite.relativo ? Math.abs(p.valor / anterior.valor - 1) * 100 : Math.abs(p.valor - anterior.valor);
          if (salto > limite.salto) {
            anotar(
              "erro",
              "salto",
              onde,
              `de ${mes(anterior.data)} para ${mes(p.data)} variou ${salto.toFixed(2)}${limite.relativo ? "%" : " ponto(s)"}; o limite é ${limite.salto}.`,
            );
          }
        }
      }
      anterior = p;
    }

    const mesBase = anual ? `${base.slice(0, 4)}-01` : mes(base);
    if (!pontoNoMes(s, mesBase)) anotar("erro", "base-exata", onde, `falta o dado de ${anual ? base.slice(0, 4) : mesBase}, base das comparações.`);

    const ultimo = s.dados.at(-1)!;
    if (limite?.mesFechado && mes(ultimo.data) >= mes(hoje)) {
      anotar("erro", "mes-fechado", onde, `${mes(ultimo.data)} ainda não terminou; o valor é parcial.`);
    }
    if (dias(ultimo.data, hoje) > ATRASO_MAX_DIAS[anual ? "anual" : "mensal"]) {
      anotar("aviso", "defasagem", onde, `o último dado é de ${anual ? ultimo.data.slice(0, 4) : mes(ultimo.data)}.`);
    }
    if (dataValida(s.baixado_em) && dias(s.baixado_em, hoje) > DOWNLOAD_MAX_DIAS) {
      anotar("aviso", "defasagem", onde, `não é baixada desde ${s.baixado_em.slice(0, 10)}; o download pode estar falhando.`);
    }
  }

  for (const a of ANCORAS) {
    const s = ind.series[a.serie];
    if (!s) continue;
    const p = pontoNoMes(s, a.data);
    const confere = p && (a.valor !== undefined ? Math.abs(p.valor - a.valor) < 1e-9 : Math.sign(p.valor) === a.sinal);
    if (!confere) anotar("erro", "ancora", `série ${a.serie}`, `${a.oQue} não confere (encontrado: ${p?.valor ?? "nada"}).`);
  }

  // IPCA em 12 meses x 12 IPCAs mensais compostos.
  const mensal = ind.series.ipca_mensal?.dados;
  for (const p of ind.series.ipca_12m?.dados ?? []) {
    const i = mensal?.findIndex((m) => mes(m.data) === mes(p.data)) ?? -1;
    if (!mensal || i < 11) continue;
    const composto = (mensal.slice(i - 11, i + 1).reduce((f, m) => f * (1 + m.valor / 100), 1) - 1) * 100;
    if (Math.abs(composto - p.valor) > 0.05) {
      anotar("erro", "coerencia", "série ipca_12m", `${mes(p.data)}: ${p.valor}%, mas os 12 meses compostos dão ${composto.toFixed(2)}%.`);
    }
  }

  return problemas;
}

// ---------------------------------------------------------------- conferência com o IBGE

export type ConferenciaIbge = { serie: string; tabela: number; caminho: string; casas: number };

/** Séries do IBGE que o Banco Central republica: conferidas na fonte original (API Sidra). */
export const CONFERENCIAS_IBGE: ConferenciaIbge[] = [
  { serie: "ipca_12m", tabela: 1737, caminho: "v/2265", casas: 2 },
  { serie: "ipca_mensal", tabela: 1737, caminho: "v/63", casas: 2 },
  { serie: "desemprego", tabela: 6381, caminho: "v/4099", casas: 1 },
  // Taxa acumulada em quatro trimestres do PIB a preços de mercado: no 4º trimestre, é o crescimento do ano.
  { serie: "pib_crescimento", tabela: 5932, caminho: "v/6562/c11255/90707", casas: 1 },
];

/** Código do período no Sidra: o mês ("202608") ou, para dados anuais, o 4º trimestre ("202504"). */
const periodoSidra = (s: Serie, iso: string) => (s.periodicidade === "anual" ? `${iso.slice(0, 4)}04` : iso.slice(0, 4) + iso.slice(5, 7));

export function urlSidra(c: ConferenciaIbge, s: Serie) {
  const periodos = s.dados.map((p) => periodoSidra(s, p.data)).join(",");
  return `https://apisidra.ibge.gov.br/values/t/${c.tabela}/n1/all/${c.caminho}/p/${periodos}`;
}

/** Compara a série com os valores do Sidra (código do período → valor), com a tolerância do arredondamento do IBGE. */
export function conferirComIbge(c: ConferenciaIbge, s: Serie, ibge: Map<string, number | null>) {
  const problemas: Problema[] = [];
  const anotar = anotador(problemas);
  const tolerancia = 0.5 * 10 ** -c.casas + 1e-9;
  let conferidos = 0;
  for (const p of s.dados) {
    const v = ibge.get(periodoSidra(s, p.data));
    if (v === undefined || v === null) {
      anotar("aviso", "conferencia-ibge", `série ${s.id}`, `${mes(p.data)}: o IBGE (tabela ${c.tabela}) não tem esse período.`);
      continue;
    }
    conferidos++;
    if (Math.abs(v - p.valor) > tolerancia) {
      anotar("erro", "conferencia-ibge", `série ${s.id}`, `${mes(p.data)}: Banco Central tem ${p.valor}, IBGE tem ${v} (tabela ${c.tabela}).`);
    }
  }
  return { conferidos, problemas };
}

export type Conferencias = { series: Record<string, { conferido_em: string; fonte: string; url: string; pontos: number }> };

/**
 * Confere todas as séries de CONFERENCIAS_IBGE. `baixar` lê o Sidra (scripts/sidra.mjs).
 * Só registra conferência completa e sem divergência; senão fica a anterior, com a data dela.
 */
export async function conferirComIbgeTudo(
  ind: Indicadores,
  anteriores: Conferencias,
  baixar: (url: string) => Promise<Map<string, number | null>>,
) {
  const conferencias: Conferencias = { series: { ...anteriores.series } };
  const problemas: Problema[] = [];
  const linhas: string[] = [];
  for (const c of CONFERENCIAS_IBGE) {
    const s = ind.series[c.serie];
    if (!s) continue;
    try {
      const r = conferirComIbge(c, s, await baixar(urlSidra(c, s)));
      problemas.push(...r.problemas);
      const ok = !r.problemas.some((p) => p.nivel === "erro") && r.conferidos === s.dados.length;
      if (ok) {
        conferencias.series[c.serie] = {
          conferido_em: new Date().toISOString(),
          fonte: `IBGE, tabela ${c.tabela} do Sidra`,
          url: `https://sidra.ibge.gov.br/tabela/${c.tabela}`,
          pontos: r.conferidos,
        };
      }
      linhas.push(`${ok ? "ok " : "ERRO"} ${c.serie.padEnd(18)} ${r.conferidos}/${s.dados.length} pontos conferidos com a tabela ${c.tabela}`);
    } catch (erro) {
      problemas.push({
        nivel: "aviso",
        regra: "conferencia-ibge",
        onde: `série ${c.serie}`,
        mensagem: `não foi possível consultar o IBGE (${erro instanceof Error ? erro.message : erro}).`,
      });
    }
  }
  return { conferencias, problemas, linhas };
}

const CONFERENCIA_MAX_DIAS = 7;

export function verificarConferencias(conf: Conferencias, ind: Indicadores, hoje: string): Problema[] {
  const problemas: Problema[] = [];
  const anotar = anotador(problemas);
  for (const c of CONFERENCIAS_IBGE) {
    if (!ind.series[c.serie]) continue;
    const r = conf.series[c.serie];
    if (!r) anotar("aviso", "conferencia-ibge", `série ${c.serie}`, "ainda não foi conferida com o IBGE (rode npm run verificar -- --online).");
    else if (dias(r.conferido_em, hoje) > CONFERENCIA_MAX_DIAS) {
      anotar("aviso", "conferencia-ibge", `série ${c.serie}`, `última conferência com o IBGE em ${r.conferido_em.slice(0, 10)}.`);
    }
  }
  return problemas;
}

// ---------------------------------------------------------------- fontes

export type TipoFonte = "oficial" | "governo" | "imprensa" | "checagem" | "interessada" | "agregador";

export const TIPOS_FONTE: Record<TipoFonte, { rotulo: string; descricao: string }> = {
  oficial: {
    rotulo: "Oficial",
    descricao: "Ato ou dado oficial: legislação, Diário Oficial, Congresso, Judiciário, IBGE, Banco Central, INPE, TCU.",
  },
  governo: {
    rotulo: "Governo",
    descricao: "Comunicação do próprio governo federal (gov.br, EBC). Mostra o que o governo diz; sozinha, não confirma nada.",
  },
  imprensa: { rotulo: "Imprensa", descricao: "Veículo jornalístico profissional." },
  checagem: { rotulo: "Checagem", descricao: "Agência de checagem de fatos." },
  interessada: {
    rotulo: "Parte interessada",
    descricao: "Partido, fundação partidária, sindicato, ONG ou movimento. Vale como origem de uma promessa, não como prova.",
  },
  agregador: { rotulo: "Agregador", descricao: "Site que republica atos oficiais." },
};

/** Tipos que contam como confirmação independente do governo avaliado. */
const INDEPENDENTES: TipoFonte[] = ["oficial", "imprensa", "checagem"];

/** Entrada de data/fontes.json. `dominio` pode ter caminho ("planalto.gov.br/ccivil_03"); vale a entrada mais específica. */
export type RegistroFonte = { dominio: string; nome: string; tipo: TipoFonte };

export function classificarFonte(url: string, registro: RegistroFonte[]): RegistroFonte | undefined {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return undefined;
  }
  const host = u.hostname.replace(/^www\./, "");
  let melhor: RegistroFonte | undefined;
  for (const r of registro) {
    const barra = r.dominio.indexOf("/");
    const dominio = barra < 0 ? r.dominio : r.dominio.slice(0, barra);
    const caminho = barra < 0 ? "/" : r.dominio.slice(barra);
    const casa = (host === dominio || host.endsWith(`.${dominio}`)) && u.pathname.startsWith(caminho);
    if (casa && (!melhor || r.dominio.length > melhor.dominio.length)) melhor = r;
  }
  return melhor;
}

function checarFonte(f: Fonte | undefined, onde: string, registro: RegistroFonte[], anotar: Anotar) {
  if (!f?.url) {
    anotar("erro", "fonte-cadastrada", onde, "fonte sem link.");
    return undefined;
  }
  if (!f.titulo?.trim()) anotar("erro", "fonte-cadastrada", onde, `fonte sem título (${f.url}).`);
  if (!f.url.startsWith("https://")) anotar("erro", "fonte-cadastrada", onde, `link sem https: ${f.url}.`);
  const r = classificarFonte(f.url, registro);
  if (!r) anotar("erro", "fonte-cadastrada", onde, `o domínio de ${f.url} não está cadastrado em data/fontes.json.`);
  return r;
}

function classificarTodas(fontes: Fonte[], onde: string, registro: RegistroFonte[], anotar: Anotar) {
  return fontes.map((f) => checarFonte(f, onde, registro, anotar)).filter((r): r is RegistroFonte => r !== undefined);
}

const nomes = (fontes: RegistroFonte[]) => [...new Set(fontes.map((f) => f.nome))].join(", ") || "nenhuma cadastrada";

function exigirIndependente(fontes: RegistroFonte[], onde: string, anotar: Anotar) {
  if (!fontes.some((f) => INDEPENDENTES.includes(f.tipo))) {
    anotar("erro", "independencia", onde, `só tem fontes do governo ou de partes interessadas (${nomes(fontes)}).`);
  }
}

function exigirConclusaoForte(fontes: RegistroFonte[], rotulo: string, onde: string, anotar: Anotar) {
  const oficial = fontes.some((f) => f.tipo === "oficial");
  const veiculos = new Set(fontes.filter((f) => f.tipo === "imprensa" || f.tipo === "checagem").map((f) => f.dominio));
  if (!oficial && veiculos.size < 2) {
    anotar("erro", "conclusao-forte", onde, `“${rotulo}” sem ato ou dado oficial nem duas fontes independentes (tem: ${nomes(fontes)}).`);
  }
}

const ATO =
  /\b(?:Lei Complementar|Lei|Medida Provisória|MP|Decreto|PEC|PLP|PL|Emenda Constitucional|EC)\s+(?:n[º°.]\s*)?(\d{1,3}(?:\.\d{3})+|\d+)(?:\/\d{2,4})?/g;

/** Atos citados no texto ("Lei 15.270/2025") cujo número não aparece em nenhuma fonte. */
function atosSemFonte(texto: string, fontes: Fonte[]) {
  const palheiro = fontes.map((f) => `${f.titulo} ${f.url}`).join(" ").replaceAll(".", "");
  return [...new Set([...texto.matchAll(ATO)].filter((m) => !palheiro.includes(m[1].replaceAll(".", ""))).map((m) => m[0]))];
}

export function verificarFontes(lista: { onde: string; fonte: Fonte }[], registro: RegistroFonte[]): Problema[] {
  const problemas: Problema[] = [];
  const anotar = anotador(problemas);
  for (const r of registro) {
    if (!(r.tipo in TIPOS_FONTE)) anotar("erro", "fonte-cadastrada", `data/fontes.json (${r.dominio})`, `tipo desconhecido: ${r.tipo}.`);
  }
  for (const { onde, fonte } of lista) checarFonte(fonte, onde, registro, anotar);
  return problemas;
}

// ---------------------------------------------------------------- promessas e feitos

const REVISAO_MAX_DIAS = 90;

export function verificarPromessas(promessas: Promessa[], mandatos: Mandato[], registro: RegistroFonte[], hoje: string): Problema[] {
  const problemas: Problema[] = [];
  const porId = new Map(promessas.map((p) => [p.id, p]));
  const vistos = new Set<string>();

  for (const p of promessas) {
    const onde = `promessa ${p.id}`;
    const anotar = anotador(problemas, p.id);
    if (vistos.has(p.id)) anotar("erro", "identificador", onde, "identificador repetido.");
    vistos.add(p.id);
    const m = mandatos.find((x) => x.id === p.mandato);
    if (!m) {
      anotar("erro", "status-e-mandato", onde, `o mandato ${p.mandato} não existe.`);
      continue;
    }
    if (!p.titulo?.trim() || !p.descricao?.trim()) anotar("erro", "promessa-completa", onde, "sem título ou sem descrição do que foi prometido.");
    if (!p.origem) anotar("erro", "promessa-completa", onde, "sem a fonte de onde a promessa foi feita.");
    else checarFonte(p.origem, `${onde} (origem)`, registro, anotar);
    const fontes = classificarTodas(p.fontes ?? [], onde, registro, anotar);

    const empossado = hoje >= m.inicio;
    if (p.status === "aguardando-posse") {
      if (empossado) anotar("aviso", "status-e-mandato", onde, `o mandato começou em ${m.inicio}; o status precisa ser revisto.`);
    } else if (!empossado) {
      anotar("erro", "status-e-mandato", onde, `está como “${p.status}”, mas o mandato só começa em ${m.inicio}.`);
    } else {
      if (!p.evidencia?.trim() || fontes.length === 0) anotar("erro", "promessa-completa", onde, "status sem evidência ou sem fonte do que aconteceu.");
      if (!dataValida(p.atualizado_em) || p.atualizado_em > hoje) {
        anotar("erro", "promessa-completa", onde, `data de revisão inválida ou futura (${p.atualizado_em}).`);
      }
      exigirIndependente(fontes, onde, anotar);
      if (p.status === "cumprida" || p.status === "descumprida") exigirConclusaoForte(fontes, p.status, onde, anotar);
      if ((p.status === "em-andamento" || p.status === "nao-iniciada") && dias(p.atualizado_em, hoje) > REVISAO_MAX_DIAS) {
        anotar("aviso", "revisao", onde, `“${p.status}” sem revisão desde ${p.atualizado_em}.`);
      }
      for (const ato of atosSemFonte(p.evidencia ?? "", p.fontes ?? [])) {
        anotar("aviso", "lei-citada", onde, `cita “${ato}” sem link próprio entre as fontes.`);
      }
    }

    if (p.relacionada) {
      const r = porId.get(p.relacionada);
      if (!r) anotar("erro", "relacionada", onde, `aponta para “${p.relacionada}”, que não existe.`);
      else if (r.mandato === p.mandato) anotar("erro", "relacionada", onde, `aponta para “${r.id}”, do mesmo mandato.`);
    }
  }
  return problemas;
}

export function verificarFeitos(feitos: Feito[], mandatos: Mandato[], registro: RegistroFonte[], hoje: string): Problema[] {
  const problemas: Problema[] = [];
  const ids = new Set<string>();

  for (const f of feitos) {
    const onde = `feito ${f.id}`;
    const anotar = anotador(problemas, f.id);
    if (ids.has(f.id)) anotar("erro", "identificador", onde, "identificador repetido.");
    ids.add(f.id);

    if (!dataValida(f.data) || f.data > hoje) anotar("erro", "feito-no-mandato", onde, `data inválida ou futura (${f.data}).`);
    else if (!mandatos.some((m) => f.data >= m.inicio && f.data < m.fim)) {
      anotar("aviso", "feito-no-mandato", onde, `${f.data} não cai em nenhum mandato e não aparece no site.`);
    }
    if (!f.a_favor?.trim() || !f.contra?.trim()) anotar("erro", "dois-lados", onde, "falta o argumento a favor ou a crítica.");

    const fontes = classificarTodas(f.fontes ?? [], onde, registro, anotar);
    if (fontes.length === 0 && (f.fontes ?? []).length === 0) anotar("erro", "independencia", onde, "sem fontes.");
    else exigirIndependente(fontes, onde, anotar);
    if (f.avaliacao === "positivo" || f.avaliacao === "negativo") exigirConclusaoForte(fontes, f.avaliacao, onde, anotar);
    for (const ato of atosSemFonte(f.resumo ?? "", f.fontes ?? [])) {
      anotar("aviso", "lei-citada", onde, `cita “${ato}” sem link próprio entre as fontes.`);
    }
  }
  return problemas;
}

/**
 * Promessas e feitos sem nenhum problema, nem aviso: os que o site marca como verificados.
 * Um item na fila de revisão (lei citada sem link, status a rever) perde a marca até ser revisto.
 */
export function itensVerificados(
  promessas: Promessa[],
  feitos: Feito[],
  mandatos: Mandato[],
  registro: RegistroFonte[],
  hoje: string,
) {
  const pendentes = (problemas: Problema[]) => new Set(problemas.map((p) => p.item));
  const comPromessa = pendentes(verificarPromessas(promessas, mandatos, registro, hoje));
  const comFeito = pendentes(verificarFeitos(feitos, mandatos, registro, hoje));
  return {
    promessas: new Set(promessas.map((p) => p.id).filter((id) => !comPromessa.has(id))),
    feitos: new Set(feitos.map((f) => f.id).filter((id) => !comFeito.has(id))),
  };
}
