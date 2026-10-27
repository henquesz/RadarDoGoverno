// Newsletter semanal: monta cada edição com os dados do site e gera o HTML do e-mail.
//
// Roda no site (prévia e versão online) e no robô de envio (scripts/newsletter.mjs), que executa
// este arquivo direto no Node, sem compilar. Por isso os imports de código levam ".ts" e só apontam
// para módulos que não leem arquivos de dados: os dados chegam como parâmetro.

import type { Transparencia } from "./dinheiro";
import { dataCurta, dataLonga, mesCurto, mesPorExtenso, numero, sinal } from "./formato.ts";
import { BASE_3_MANDATO, LISTA_MANDATOS, caminhoMandato } from "./mandatos.ts";
import { STATUS } from "./status.ts";
import type { BaseVotacoes, Feito, Fonte, Indicadores, Ponto, Promessa, Serie, StatusPromessa } from "./tipos";
import { CASAS, alinhamento, caminhoVotacao, comArtigo, contar, orientacaoGoverno } from "./votos.ts";

export type Dados = {
  indicadores: Indicadores;
  promessas: Promessa[];
  feitos: Feito[];
  votacoes: BaseVotacoes;
  transparencia: Transparencia;
};

/** O que a edição viu. A seguinte compara com isto para dizer o que mudou. */
export type Retrato = {
  indicadores: Record<string, Ponto>;
  promessas: Record<string, StatusPromessa>;
  feitos: string[];
  arrecadacao?: { ano: string; dados_ate: string | null; total: number; tributos: Record<string, number> };
};

export type Tabela = {
  colunas: string[];
  /** A primeira célula é o rótulo; as demais, números alinhados à direita. */
  linhas: { celulas: string[]; detalhe?: string; novo?: boolean }[];
};

export type Bloco = {
  id: string;
  /** Linha pequena abaixo da manchete: editoria, tipo do ato, proposição. */
  rotulo: string;
  titulo: string;
  /** Texto corrido; **trecho** sai em negrito. */
  paragrafos: string[];
  tabela?: Tabela;
  /** Página do site com o assunto completo. */
  aprofunde?: string;
  fontes: Fonte[];
};

export type Edicao = {
  numero: number;
  /** Dia do envio. */
  data: string;
  /** A edição cobre o que aconteceu depois deste dia: o da edição anterior. */
  desde: string;
  saudacao: string;
  assunto: string;
  /** O número da semana, que abre o e-mail. */
  abertura: { destaque: string; texto: string };
  blocos: Bloco[];
  retrato: Retrato;
};

/** Hora do envio em Brasília, aos sábados (.github/workflows/newsletter.yml). */
export const HORA_ENVIO = 9;
/** Sem edição anterior, a primeira cobre o último mês. */
const DIAS_PRIMEIRA_EDICAO = 30;
/** Feito cadastrado depois da edição em que caberia entra na seguinte, se for recente. */
const DIAS_FEITO_ATRASADO = 30;
const MAX_FEITOS = 4;
const MAX_VOTACOES = 3;

// ---------------------------------------------------------------- utilitários

function menosDias(iso: string, dias: number) {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - dias);
  return d.toISOString().slice(0, 10);
}

const soma = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const minuscula = (s: string) => (/^.\p{Ll}/u.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const maiuscula = (s: string) => s[0].toUpperCase() + s.slice(1);

/** "agosto" no ano da edição; "dezembro de 2025" fora dele. */
function quando(iso: string, hoje: string) {
  const m = mesPorExtenso(iso);
  return iso.slice(0, 4) === hoje.slice(0, 4) ? m.replace(/ de \d{4}$/, "") : m;
}

/** "R$ 41,2 bilhões" no texto; "R$ 41,2 bi" nas tabelas. */
function reais(v: number, curto = false) {
  const a = Math.abs(v);
  if (a >= 1e12) return `R$ ${numero(v / 1e12, 2)} ${curto ? "tri" : a >= 2e12 ? "trilhões" : "trilhão"}`;
  if (a >= 1e9) return `R$ ${numero(v / 1e9, 1)} ${curto ? "bi" : a >= 2e9 ? "bilhões" : "bilhão"}`;
  if (a >= 1e6) return `R$ ${numero(v / 1e6, 1)} ${curto ? "mi" : "milhões"}`;
  return `R$ ${numero(v, 0)}`;
}

const pontos = (d: number) => `${numero(Math.abs(d), 1)} ${Math.abs(d) >= 2 ? "pontos" : "ponto"}`;
const EXTENSO = ["zero", "uma", "duas", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez"];
const promessasPorExtenso = (n: number) => `${EXTENSO[n] ?? n} ${n === 1 ? "promessa" : "promessas"}`;

const mandatoDe = (iso: string) => LISTA_MANDATOS.find((m) => iso >= m.inicio && iso < m.fim) ?? LISTA_MANDATOS[0];

export function saudacao(hora: number) {
  return hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";
}

// ---------------------------------------------------------------- indicadores

type Indicador = { id: string; rotulo: string; unidade?: string; casas: number; prefixo?: string; pct?: boolean };

/** A tabela "Em números", na ordem do e-mail. */
const NUMEROS: Indicador[] = [
  { id: "pib_crescimento", rotulo: "Crescimento do PIB", casas: 1, pct: true },
  { id: "divida_bruta", rotulo: "Dívida bruta", unidade: "do PIB", casas: 1, pct: true },
  { id: "divida_liquida", rotulo: "Dívida líquida", unidade: "do PIB", casas: 1, pct: true },
  { id: "resultado_primario", rotulo: "Resultado primário em 12 meses", unidade: "do PIB", casas: 2, pct: true },
  { id: "ipca_12m", rotulo: "Inflação em 12 meses", casas: 2, pct: true },
  { id: "desemprego", rotulo: "Desemprego", casas: 1, pct: true },
  { id: "selic", rotulo: "Selic", unidade: "ao ano", casas: 2, pct: true },
  { id: "dolar", rotulo: "Dólar", casas: 2, prefixo: "R$ " },
];
const ACOMPANHADOS = [...NUMEROS.map((i) => i.id), "ibc_br"];

const valorCurto = (i: Indicador, v: number) => `${i.prefixo ?? ""}${numero(v, i.casas)}${i.pct ? "%" : ""}`;
const ehAnual = (s: Serie) => s.periodicidade.includes("anual");

/** Valor do fim de 2022, antes da posse: dezembro nas séries mensais, o ano nas anuais. */
function noFimDe2022(s: Serie) {
  const alvo = ehAnual(s) ? "2022-01-01" : BASE_3_MANDATO;
  return s.dados.find((p) => p.data === alvo);
}

type Contexto = { dados: Dados; data: string; desde: string; anterior?: Edicao };

/** Saiu dado novo desde a edição anterior? Na primeira, todo dado conta como novo. */
function mudou(ctx: Contexto, id: string) {
  const ult = ctx.dados.indicadores.series[id]?.dados.at(-1);
  if (!ult) return false;
  return !ctx.anterior || ctx.anterior.retrato.indicadores[id]?.data !== ult.data;
}

type Leitura = { titulo: string; texto: string };

/** Manchete e parágrafo de cada indicador de PIB e dívida, com o mês anterior para comparar. */
function lerIndicador(id: string, s: Serie, hoje: string): Leitura | undefined {
  const [ant, ult] = s.dados.slice(-2);
  if (!ant || !ult) return undefined;
  const mes = quando(ult.data, hoje);
  const mesAnt = quando(ant.data, hoje);

  if (id === "pib_crescimento") {
    const ano = ult.data.slice(0, 4);
    const verbo = ult.valor >= 0 ? ["cresce", "cresceu"] : ["encolhe", "encolheu"];
    return {
      titulo: `PIB ${verbo[0]} ${numero(Math.abs(ult.valor), 1)}% em ${ano}`,
      texto: `O PIB ${verbo[1]} **${numero(Math.abs(ult.valor), 1)}% em ${ano}**, descontada a inflação, segundo o IBGE. Em ${ant.data.slice(0, 4)}, a variação tinha sido de ${sinal(ant.valor, 1)}%.`,
    };
  }

  if (id === "ibc_br") {
    const v = (ult.valor / ant.valor - 1) * 100;
    const estavel = Number(v.toFixed(1)) === 0;
    const verbo = estavel ? ["fica estável", "ficou estável"] : v > 0 ? ["sobe", "subiu"] : ["cai", "caiu"];
    const taxa = estavel ? "" : ` ${numero(Math.abs(v), 1)}%`;
    return {
      titulo: `Prévia do PIB ${verbo[0]}${taxa} em ${mes}`,
      texto: `O IBC-Br, índice do Banco Central usado como prévia do PIB, **${verbo[1]}${taxa} em ${mes}** na comparação com ${mesAnt}, já descontados os efeitos de cada época do ano.`,
    };
  }

  if (id === "divida_bruta" || id === "divida_liquida") {
    const d = ult.valor - ant.valor;
    const estavel = Number(d.toFixed(1)) === 0;
    const nome = id === "divida_bruta" ? "Dívida bruta" : "Dívida líquida";
    const definicao =
      id === "divida_bruta"
        ? "A dívida bruta do governo geral, que soma União, estados e municípios,"
        : "A dívida líquida do setor público, que desconta as reservas internacionais e outros ativos,";
    const base = noFimDe2022(s);
    const valor = `${numero(ult.valor, 1)}% do PIB`;
    return {
      titulo: `${nome} ${estavel ? "fica em" : d > 0 ? "vai a" : "cai para"} ${valor}`,
      texto:
        `${definicao} ${estavel ? "ficou em" : "chegou a"} **${valor} em ${mes}**` +
        (estavel ? `, o mesmo nível de ${mesAnt}.` : `, ${pontos(d)} ${d > 0 ? "acima" : "abaixo"} de ${mesAnt}.`) +
        (base ? ` Em dezembro de 2022, antes da posse, era ${numero(base.valor, 1)}%.` : ""),
    };
  }

  if (id === "resultado_primario") {
    const conta = (v: number) => `${v < 0 ? "déficit" : "superávit"} de ${numero(Math.abs(v), 2)}% do PIB`;
    return {
      titulo: `${maiuscula(ult.valor < 0 ? "déficit" : "superávit")} primário de ${numero(Math.abs(ult.valor), 2)}% do PIB em 12 meses`,
      texto: `Nos 12 meses até ${mes}, o setor público teve **${conta(ult.valor)}** nas contas sem os juros da dívida (o resultado primário). Até ${mesAnt}, era ${conta(ant.valor)}.`,
    };
  }
  return undefined;
}

// ---------------------------------------------------------------- blocos

function blocosFeitos(ctx: Contexto): Bloco[] {
  const { anterior, data, desde } = ctx;
  const vistos = anterior && new Set(anterior.retrato.feitos);
  return ctx.dados.feitos
    .filter((f) => f.data <= data && (vistos ? !vistos.has(f.id) && f.data > menosDias(data, DIAS_FEITO_ATRASADO) : f.data > desde))
    .sort((a, b) => b.data.localeCompare(a.data))
    .slice(0, MAX_FEITOS)
    .map((f) => ({
      id: `feito-${f.id}`,
      rotulo: `${f.tipo} · ${f.area} · ${dataCurta(f.data)}`,
      titulo: f.titulo,
      paragrafos: [f.resumo, `**A favor:** ${f.a_favor}`, `**Contra:** ${f.contra}`],
      aprofunde: `${caminhoMandato(mandatoDe(f.data).id)}#feito-${f.id}`,
      fontes: f.fontes,
    }));
}

function blocosVotacoes(ctx: Contexto): Bloco[] {
  const dia = (iso: string) => iso.slice(0, 10);
  const achadas = ctx.dados.votacoes.proposicoes.flatMap((p) =>
    p.casas.flatMap((c) => {
      const vs = c.votacoes
        .filter((v) => dia(v.data) > ctx.desde && dia(v.data) <= ctx.data)
        .sort((a, b) => a.data.localeCompare(b.data));
      // A votação principal (a do texto final) vale mais que a última, que pode ser um destaque.
      const v = vs.find((x) => x.id === c.principal) ?? vs.at(-1);
      return v ? [{ titulo: p.titulo, c, v, n: vs.length }] : [];
    }),
  );

  return achadas
    .sort((a, b) => b.v.data.localeCompare(a.v.data))
    .slice(0, MAX_VOTACOES)
    .map(({ titulo, c, v, n }) => {
      const k = contar(v.votos);
      const casa = CASAS[c.casa];
      const sujeito = c.casa === "camara" ? "A Câmara" : "O Senado";
      const verbo = v.aprovada === true ? ["aprova", "aprovou"] : v.aprovada === false ? ["rejeita", "rejeitou"] : ["vota", "votou"];
      const placar =
        v.aprovada === null ? `**${k.sim} votos sim e ${k.nao} não**` : `**${k.sim} votos a favor e ${k.nao} contra**`;
      const governo = orientacaoGoverno(v);
      const seguiram = alinhamento(v.votos, governo);

      return {
        id: `votacao-${c.slug}-${v.id}`,
        rotulo: `${casa.curto} · ${c.identificacao} · ${dataCurta(v.data)}`,
        titulo: `${casa.curto} ${verbo[0]} ${minuscula(titulo)}`,
        paragrafos: [
          `${sujeito} ${verbo[1]} o texto ${comArtigo(c.identificacao, "de")} por ${placar}.${v.objeto ? ` ${v.objeto}` : ""}`,
          // Quando o texto muda na tramitação, a Câmara acrescenta "NOVA EMENTA:" depois da original.
          `**O que é:** ${c.ementa.split(/NOVA EMENTA:\s*/i).at(-1)}`,
          [
            governo &&
              seguiram &&
              `O governo orientou voto ${governo === "sim" ? "Sim" : "Não"}: ${seguiram.com} ${casa.plural} seguiram a orientação e ${seguiram.contra} votaram contra.`,
            k.ausente > 0 && `Não votaram ${k.ausente} dos ${k.total} ${casa.plural}.`,
            n > 1 && `Foram ${n} votações da proposta ${casa.na} no período.`,
          ]
            .filter(Boolean)
            .join(" "),
        ].filter(Boolean),
        aprofunde: caminhoVotacao(c, v),
        fontes: [{ titulo: `${casa.nome}: tramitação ${comArtigo(c.identificacao, "de")}`, url: c.url }],
      };
    });
}

const PASSA_A: Record<StatusPromessa, string> = {
  cumprida: "é cumprida",
  parcial: "é cumprida em parte",
  "em-andamento": "entra em andamento",
  "nao-iniciada": "volta a não iniciada",
  descumprida: "é descumprida",
  "aguardando-posse": "aguarda a posse",
};

function blocosPromessas(ctx: Contexto): Bloco[] {
  const antes = ctx.anterior?.retrato.promessas;
  if (!antes) return [];
  const mudaram = ctx.dados.promessas.filter((p) => antes[p.id] && antes[p.id] !== p.status);
  const novas = ctx.dados.promessas.filter((p) => !antes[p.id]);
  if (mudaram.length === 0 && novas.length === 0) return [];

  const primeira = mudaram[0] ?? novas[0];
  const titulo =
    mudaram.length === 1
      ? `Promessa ${PASSA_A[primeira.status]}: ${minuscula(primeira.titulo)}`
      : mudaram.length > 1
        ? `${maiuscula(promessasPorExtenso(mudaram.length))} mudam de situação`
        : `${maiuscula(promessasPorExtenso(novas.length))} ${novas.length === 1 ? "entra" : "entram"} no Radar`;

  return [
    {
      id: "promessas",
      rotulo: "Promessas",
      titulo,
      paragrafos: [
        ...mudaram.map(
          (p) =>
            `**${p.titulo}** (campanha de ${p.mandato === "2023-2026" ? "2022" : "2026"}): de ${STATUS[antes[p.id]].rotulo.toLowerCase()} para **${STATUS[p.status].rotulo.toLowerCase()}**. ${p.evidencia}`,
        ),
        ...(novas.length > 0
          ? [`Registramos ${promessasPorExtenso(novas.length)} ${novas.length === 1 ? "nova" : "novas"}: ${novas.map((p) => p.titulo).join("; ")}.`]
          : []),
      ],
      aprofunde: `${caminhoMandato(primeira.mandato)}#promessa-${primeira.id}`,
      fontes: primeira.fontes,
    },
  ];
}

const FONTES_INDICADORES: Fonte[] = [
  { titulo: "Banco Central: séries temporais (SGS)", url: "https://www3.bcb.gov.br/sgspub/" },
  { titulo: "IBGE: Contas Nacionais", url: "https://www.ibge.gov.br/estatisticas/economicas/contas-nacionais.html" },
];

function blocoEconomia(ctx: Contexto): Bloco {
  const series = ctx.dados.indicadores.series;
  // O PIB anual só abre a seção quando acabou de sair; na primeira edição ele seria notícia velha.
  const atividade = (ctx.anterior ? ["pib_crescimento", "ibc_br"] : ["ibc_br", "pib_crescimento"]).filter((id) => mudou(ctx, id));
  const contas = ["divida_bruta", "divida_liquida", "resultado_primario"].filter((id) => mudou(ctx, id));
  const ler = (id: string) => (series[id] ? lerIndicador(id, series[id], ctx.data) : undefined);
  const leituras = [...atividade, ...contas].map(ler).filter((l): l is Leitura => Boolean(l));

  // Vírgula, e não ponto e vírgula: no sumário do e-mail, o ponto e vírgula separa uma manchete da outra.
  const manchetes = [atividade[0], contas[0]].flatMap((id) => ler(id)?.titulo ?? []);
  return {
    id: "economia",
    rotulo: "PIB e dívida pública",
    titulo:
      manchetes.length > 0
        ? manchetes.map((t, i) => (i > 0 ? minuscula(t) : t)).join(", e ")
        : "PIB e dívida: nenhum número novo nesta semana",
    paragrafos:
      leituras.length > 0
        ? leituras.map((l) => l.texto)
        : [
            "O Banco Central e o IBGE não publicaram dados novos de atividade, dívida ou contas públicas desde a última edição. Os mais recentes estão na tabela abaixo.",
          ],
    aprofunde: `${caminhoMandato(mandatoDe(ctx.data).id)}#economia`,
    fontes: FONTES_INDICADORES,
  };
}

function arrecadacaoAtual(dados: Dados, data: string) {
  const ano = data.slice(0, 4);
  const r = dados.transparencia.receitas?.[ano];
  const tributos = Object.entries(r?.tributos ?? {})
    .map(([nome, v]) => ({ nome, valor: v.arrecadado }))
    .sort((a, b) => b.valor - a.valor);
  if (!r || tributos.length === 0) return undefined;
  return { ano, dados_ate: r.dados_ate, total: soma(tributos.map((t) => t.valor)), tributos };
}

function blocoArrecadacao(ctx: Contexto): Bloco[] {
  const atual = arrecadacaoAtual(ctx.dados, ctx.data);
  if (!atual) return [];
  const { ano, dados_ate, total, tributos } = atual;
  const ant = ctx.anterior?.retrato.arrecadacao;
  const mesmoAno = ant?.ano === ano;
  const semNovidade = mesmoAno && ant.dados_ate === dados_ate;
  const delta = mesmoAno && !semNovidade && total >= ant.total ? total - ant.total : undefined;
  const populacao = soma(Object.values(ctx.dados.transparencia.populacao?.ufs ?? {}));
  const ate = dados_ate ? `até ${dataCurta(dados_ate)}` : "até o último registro";
  const maior = tributos[0];

  return [
    {
      id: "arrecadacao",
      rotulo: "Arrecadação federal",
      titulo:
        delta !== undefined
          ? `União arrecada ${reais(delta)} em tributos desde a última edição`
          : `União já arrecadou ${reais(total)} em tributos em ${ano}`,
      paragrafos: [
        delta !== undefined &&
          `Entre ${dataCurta(ant!.dados_ate!)} e ${dataCurta(dados_ate!)}, entraram **${reais(delta)}** em impostos e contribuições federais, segundo os registros do Portal da Transparência.`,
        semNovidade && "O Portal da Transparência não publicou arrecadação nova desde a última edição.",
        `No ano, são **${reais(total)}** ${ate}` +
          (populacao > 0 ? `, ou **R$ ${numero(total / populacao, 0)} por habitante**.` : ".") +
          ` ${maior.nome} responde pela maior parte: ${reais(maior.valor)}, ${numero((maior.valor / total) * 100, 0)}% do total.`,
        "A conta soma Imposto de Renda, Cofins, contribuições à Previdência e os demais tributos federais. ICMS, ISS, IPVA e IPTU, cobrados por estados e municípios, ficam de fora.",
      ].filter((p): p is string => Boolean(p)),
      tabela: {
        colunas: ["Tributo", "No ano", ...(delta !== undefined ? ["Na semana"] : [])],
        linhas: tributos.map((t) => ({
          celulas: [
            t.nome,
            reais(t.valor, true),
            ...(delta !== undefined ? [reais(t.valor - (ant!.tributos[t.nome] ?? 0), true)] : []),
          ],
        })),
      },
      aprofunde: "/dinheiro-publico",
      fontes: [{ titulo: "CGU, Portal da Transparência: receitas", url: "https://portaldatransparencia.gov.br/download-de-dados/receitas" }],
    },
  ];
}

function blocoNumeros(ctx: Contexto): Bloco {
  const series = ctx.dados.indicadores.series;
  const linhas: Tabela["linhas"] = NUMEROS.flatMap((i) => {
    const s = series[i.id];
    const ult = s?.dados.at(-1);
    if (!s || !ult) return [];
    const base = noFimDe2022(s);
    const unidade = i.unidade ? `${i.pct ? "% " : ""}${i.unidade} · ` : "";
    return [
      {
        celulas: [i.rotulo, valorCurto(i, ult.valor), base ? valorCurto(i, base.valor) : "–"],
        detalhe: `${unidade}${ehAnual(s) ? ult.data.slice(0, 4) : mesCurto(ult.data)}`,
        novo: Boolean(ctx.anterior) && mudou(ctx, i.id),
      },
    ];
  });

  const de2022 = ctx.dados.promessas.filter((p) => p.mandato === "2023-2026");
  if (de2022.length > 0) {
    const cumpridas = de2022.filter((p) => p.status === "cumprida").length;
    linhas.push({ celulas: ["Promessas de 2022 cumpridas", `${cumpridas} de ${de2022.length}`, "–"], detalhe: "inteiramente" });
  }

  return {
    id: "numeros",
    rotulo: "Último dado de cada indicador",
    titulo: "Em números",
    paragrafos: [],
    tabela: { colunas: ["", "Agora", "Fim de 2022"], linhas },
    aprofunde: caminhoMandato(mandatoDe(ctx.data).id),
    fontes: FONTES_INDICADORES,
  };
}

/** O número que abre o e-mail: a arrecadação da semana, a do ano ou, sem ela, a dívida bruta. */
function abrir(ctx: Contexto, blocos: Bloco[]): Edicao["abertura"] {
  const arrec = arrecadacaoAtual(ctx.dados, ctx.data);
  const ant = ctx.anterior?.retrato.arrecadacao;
  if (arrec && ant?.ano === arrec.ano && ant.dados_ate !== arrec.dados_ate && arrec.total > ant.total) {
    return {
      destaque: reais(arrec.total - ant.total),
      texto: `É quanto a União arrecadou em impostos e contribuições desde a última edição, pelos registros do Portal da Transparência. No ano, já são ${reais(arrec.total)}.`,
    };
  }
  if (arrec) {
    return {
      destaque: reais(arrec.total),
      texto: `É quanto a União arrecadou em impostos e contribuições em ${arrec.ano}${arrec.dados_ate ? `, até ${dataLonga(arrec.dados_ate).replace(/ de \d{4}$/, "")}` : ""}, pelos registros do Portal da Transparência.`,
    };
  }
  const divida = ctx.dados.indicadores.series.divida_bruta;
  const ult = divida?.dados.at(-1);
  if (divida && ult) {
    const base = noFimDe2022(divida);
    return {
      destaque: `${numero(ult.valor, 1)}% do PIB`,
      texto: `É o tamanho da dívida bruta do governo em ${quando(ult.data, ctx.data)}, pelo Banco Central.${base ? ` No fim de 2022, era ${numero(base.valor, 1)}%.` : ""}`,
    };
  }
  return { destaque: blocos[0].titulo, texto: "" };
}

// ---------------------------------------------------------------- edição

/**
 * Monta a edição do dia `data` (AAAA-MM-DD, horário de Brasília). Entra o que aconteceu depois da
 * edição anterior: feitos, votações no Congresso, promessas que mudaram de situação, dados novos de PIB
 * e dívida e a arrecadação federal.
 */
export function montarEdicao(dados: Dados, { data, hora, anterior }: { data: string; hora: number; anterior?: Edicao }): Edicao {
  const ctx: Contexto = { dados, data, desde: anterior?.data ?? menosDias(data, DIAS_PRIMEIRA_EDICAO), anterior };
  const blocos = [
    ...blocosFeitos(ctx),
    ...blocosVotacoes(ctx),
    ...blocosPromessas(ctx),
    blocoEconomia(ctx),
    ...blocoArrecadacao(ctx),
    blocoNumeros(ctx),
  ];
  const arrec = arrecadacaoAtual(dados, data);

  return {
    numero: (anterior?.numero ?? 0) + 1,
    data,
    desde: ctx.desde,
    saudacao: saudacao(hora),
    assunto: blocos[0].titulo,
    abertura: abrir(ctx, blocos),
    blocos,
    retrato: {
      indicadores: Object.fromEntries(
        ACOMPANHADOS.flatMap((id) => {
          const p = dados.indicadores.series[id]?.dados.at(-1);
          return p ? [[id, p]] : [];
        }),
      ),
      promessas: Object.fromEntries(dados.promessas.map((p) => [p.id, p.status])),
      feitos: dados.feitos.map((f) => f.id),
      arrecadacao: arrec && {
        ano: arrec.ano,
        dados_ate: arrec.dados_ate,
        total: arrec.total,
        tributos: Object.fromEntries(arrec.tributos.map((t) => [t.nome, t.valor])),
      },
    },
  };
}

// ---------------------------------------------------------------- HTML do e-mail

// E-mail não tem as fontes nem o CSS do site: tabelas e estilo em linha, que todo leitor de e-mail entende.
const COR = {
  fundo: "#f6f6f3",
  papel: "#ffffff",
  cabecalho: "#e4e6eb",
  caixa: "#f1f1ed",
  tinta: "#0c1322",
  texto: "#2b3240",
  apoio: "#4c5363",
  mudo: "#858a95",
  linha: "#e8e8e2",
  link: "#1a45b0",
};
const SANS = "Helvetica,Arial,sans-serif";
const MONO = "'SFMono-Regular',Menlo,Consolas,monospace";

export type OpcoesHtml = {
  /** Endereço público do site, sem barra no fim. Vazio na versão online, que usa links relativos. */
  site: string;
  /** "email" leva "Leia online" e o link de cancelar; "online" é a página no próprio site. */
  versao: "email" | "online";
  previa?: boolean;
};

/** Marca de cancelamento que o Resend troca pelo link de cada inscrito. */
export const LINK_CANCELAR = "{{{RESEND_UNSUBSCRIBE_URL}}}";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const negrito = (s: string) => esc(s).replace(/\*\*(.+?)\*\*/g, `<strong style="color:${COR.tinta};font-weight:700;">$1</strong>`);
const semNegrito = (s: string) => s.replace(/\*\*/g, "");
const nomeDaFonte = (f: Fonte) => f.titulo.split(":")[0].trim();
const diaDaSemana = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { weekday: "long", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));

/** Texto escondido que os leitores de e-mail mostram ao lado do assunto. */
export function previaDoAssunto(e: Edicao) {
  return `${semNegrito(e.abertura.destaque)}. ${e.blocos
    .filter((b) => b.id !== "numeros")
    .map((b) => b.titulo)
    .join("; ")}`;
}

export function htmlDaEdicao(e: Edicao, { site, versao, previa }: OpcoesHtml) {
  const url = (caminho: string) => (/^https?:/.test(caminho) ? caminho : `${site}${caminho}`);
  const a = (href: string, texto: string, estilo = "") =>
    `<a href="${esc(url(href))}" target="_blank" style="color:${COR.link};text-decoration:underline;${estilo}">${texto}</a>`;
  const titulos = e.blocos.filter((b) => b.id !== "numeros").map((b) => esc(b.titulo));
  const primeiroDia = dataCurta(menosDias(e.desde, -1));
  const edicao = previa ? `Prévia da edição nº ${e.numero}` : `Edição nº ${e.numero}`;

  const blocos = e.blocos.map((b) => {
    const paragrafos = b.paragrafos.map((p, i) => {
      const ultimo = i === b.paragrafos.length - 1;
      const aprofunde = ultimo && b.aprofunde && !b.tabela ? ` (${a(b.aprofunde, "Aprofunde")})` : "";
      return `<p style="margin:18px 0 0;font:15px/1.65 ${SANS};color:${COR.texto};">${negrito(p)}${aprofunde}</p>`;
    });
    const fontes = [...new Map(b.fontes.map((f) => [nomeDaFonte(f), f])).values()];
    return `
      <p style="margin:44px 0 0;text-align:center;font:700 14px/1 ${SANS};letter-spacing:5px;color:${COR.link};">&bull;&bull;&bull;&bull;</p>
      <h2 style="margin:22px 0 0;text-align:center;font:700 25px/1.2 ${SANS};letter-spacing:-0.4px;color:${COR.tinta};">${esc(b.titulo)}</h2>
      <p style="margin:10px 0 0;text-align:center;font:600 11px/1.5 ${SANS};letter-spacing:0.8px;text-transform:uppercase;color:${COR.mudo};">${esc(b.rotulo)}</p>
      ${paragrafos.join("\n")}
      ${b.tabela ? tabela(b.tabela) : ""}
      <p style="margin:16px 0 0;font:12px/1.6 ${SANS};color:${COR.mudo};">
        ${fontes.length > 0 ? `Fonte${fontes.length > 1 ? "s" : ""}: ${fontes.map((f) => a(f.url, esc(nomeDaFonte(f)), `color:${COR.mudo};`)).join(", ")}` : ""}
        ${b.tabela && b.aprofunde ? `${fontes.length > 0 ? " · " : ""}${a(b.aprofunde, "Aprofunde no Radar", `color:${COR.mudo};`)}` : ""}
      </p>`;
  });

  const rodape =
    versao === "email"
      ? `Você recebe este e-mail porque assinou a newsletter do ${a("/", "Radar do Governo", `color:${COR.mudo};`)}.
         ${a(LINK_CANCELAR, "Cancelar inscrição", `color:${COR.mudo};`)}.`
      : `${a("/newsletter", "Receba a newsletter por e-mail", `color:${COR.mudo};`)}: uma edição por semana, grátis.`;

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${esc(e.assunto)}</title>
</head>
<body style="margin:0;padding:0;background:${COR.fundo};-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(previaDoAssunto(e))}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${COR.fundo};">
<tr><td align="center" style="padding:20px 12px 40px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">
  ${
    versao === "email"
      ? `<tr><td align="right" style="padding:0 6px 10px;font:12px/1 ${SANS};">${a(`/newsletter/${e.data}`, "Leia online", `color:${COR.apoio};`)}</td></tr>`
      : ""
  }
  <tr><td style="background:${COR.cabecalho};border-radius:24px;padding:28px 28px 24px;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
      <td style="vertical-align:middle;padding-right:12px;"><img src="${esc(url("/apple-icon.png"))}" width="40" height="40" alt="" style="display:block;border:0;border-radius:10px;"></td>
      <td style="vertical-align:middle;font:700 21px/1.1 ${SANS};letter-spacing:-0.4px;color:${COR.tinta};">Radar do Governo</td>
    </tr></table>
    <p style="margin:18px 0 0;font:14px/1.4 ${SANS};color:${COR.apoio};">${edicao} · ${diaDaSemana(e.data)}, ${dataLonga(e.data)}</p>
  </td></tr>
  <tr><td style="height:12px;line-height:12px;font-size:0;">&nbsp;</td></tr>
  <tr><td style="background:${COR.papel};border-radius:24px;padding:36px 28px 40px;">
    <p style="margin:0;font:700 12px/1 ${SANS};letter-spacing:1px;text-transform:uppercase;color:${COR.link};">${esc(e.saudacao)}</p>
    <p style="margin:18px 0 0;font:15px/1.65 ${SANS};color:${COR.texto};"><strong style="color:${COR.tinta};"><em>${esc(e.abertura.destaque)}...</em></strong> ${negrito(e.abertura.texto)}</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:24px;background:${COR.caixa};border-radius:14px;">
      <tr><td style="padding:18px 20px;font:14px/1.6 ${SANS};color:${COR.texto};">
        <strong style="color:${COR.tinta};"><em>Nesta edição...</em></strong> ${titulos.join("; ")}.
        <p style="margin:12px 0 0;font:11px/1.4 ${SANS};color:${COR.mudo};">De ${primeiroDia} a ${dataCurta(e.data)}</p>
      </td></tr>
    </table>
    ${blocos.join("\n")}
  </td></tr>
  <tr><td style="padding:28px 20px 0;text-align:center;font:12px/1.6 ${SANS};color:${COR.mudo};">
    <p style="margin:0;">${rodape}</p>
    <p style="margin:10px 0 0;">Números do Banco Central, do IBGE, do Portal da Transparência, da Câmara e do Senado; cada notícia traz a sua fonte. O Radar do Governo é independente, sem vínculo com partidos, candidatos ou governos.</p>
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>
`;
}

/** E-mail com o link que confirma a inscrição. */
export function htmlConfirmacao(link: string, validade: string) {
  return `<!doctype html>
<html lang="pt-BR">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Confirme sua inscrição</title></head>
<body style="margin:0;padding:0;background:${COR.fundo};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${COR.fundo};">
<tr><td align="center" style="padding:32px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">
  <tr><td style="background:${COR.papel};border-radius:24px;padding:36px 32px;font:15px/1.65 ${SANS};color:${COR.texto};">
    <p style="margin:0;font:700 21px/1.2 ${SANS};letter-spacing:-0.4px;color:${COR.tinta};">Radar do Governo</p>
    <p style="margin:20px 0 0;">Recebemos um pedido para enviar a newsletter semanal do Radar do Governo a este endereço. Para começar a receber, confirme:</p>
    <p style="margin:26px 0 0;"><a href="${esc(link)}" target="_blank" style="display:inline-block;padding:13px 24px;border-radius:999px;background:${COR.tinta};font:600 15px/1 ${SANS};color:#ffffff;text-decoration:none;">Confirmar inscrição</a></p>
    <p style="margin:26px 0 0;font-size:13px;color:${COR.mudo};">O link vale por ${esc(validade)}. Se não foi você, ignore este e-mail: sem a confirmação, o endereço não entra na lista.</p>
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>
`;
}

function tabela(t: Tabela) {
  const celula = (texto: string, i: number, cabecalho = false) => {
    const base = `padding:${cabecalho ? "0 0 8px" : "11px 0"};${i > 0 ? "padding-left:12px;" : ""}border-bottom:1px solid ${COR.linha};text-align:${i === 0 ? "left" : "right"};`;
    return cabecalho
      ? `<th style="${base}font:600 11px/1.4 ${SANS};letter-spacing:0.6px;text-transform:uppercase;color:${COR.mudo};">${esc(texto)}</th>`
      : `<td style="${base}${i > 0 ? `white-space:nowrap;font:14px/1.4 ${MONO};color:${i === 1 ? COR.tinta : COR.apoio};` : ""}">${texto}</td>`;
  };
  const linhas = t.linhas.map((l) => {
    const novo = l.novo
      ? ` <span style="display:inline-block;padding:1px 6px;border-radius:6px;background:#e4ecfa;font:700 10px/1.5 ${SANS};letter-spacing:0.4px;text-transform:uppercase;color:${COR.link};">novo</span>`
      : "";
    const rotulo = `<span style="font:14px/1.4 ${SANS};color:${COR.tinta};">${esc(l.celulas[0])}</span>${novo}${
      l.detalhe ? `<br><span style="font:12px/1.5 ${SANS};color:${COR.mudo};">${esc(l.detalhe)}</span>` : ""
    }`;
    return `<tr>${[rotulo, ...l.celulas.slice(1).map(esc)].map((c, i) => celula(c, i)).join("")}</tr>`;
  });
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:22px;border-collapse:collapse;">
    <tr>${t.colunas.map((c, i) => celula(c, i, true)).join("")}</tr>
    ${linhas.join("\n")}
  </table>`;
}
