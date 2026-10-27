// Baixa as votações nominais em plenário das proposições acompanhadas, na Câmara e
// no Senado, e grava um retrato em data/votacoes.json, que o site lê no build.
//
// Uso: npm run votacoes
// O painel de admin e o cron semanal chamam baixarVotacoes() direto.
//
// Fontes: API de Dados Abertos da Câmara (dadosabertos.camara.leg.br/api/v2) e do
// Senado (legis.senado.leg.br/dadosabertos). Se uma proposição falhar numa Casa,
// mantemos a versão anterior dela no arquivo em vez de apagar o dado.

import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const CAMARA = "https://dadosabertos.camara.leg.br/api/v2";
const SENADO = "https://legis.senado.leg.br/dadosabertos";

// Início da 57ª legislatura, a primeira com Lula no governo: a "orientação do governo"
// de votações anteriores seria a do governo Bolsonaro, então elas ficam de fora.
const DATA_INICIAL = "2023-02-01";
const LEGISLATURA_CAMARA = 57;

/**
 * Proposições acompanhadas. `titulo` é o nome pelo qual ficou conhecida; o resto vem das APIs.
 * Quando a numeração muda entre as Casas, cada uma leva a sua. `principal` fixa a votação
 * em destaque quando a escolha automática (veja escolherPrincipal) não serve. `outrosIds` são
 * proposições da Câmara onde parte das votações foi registrada (ex.: a PEC à qual ela estava apensada).
 */
const PROPOSICOES = [
  {
    id: "reforma-tributaria",
    titulo: "Reforma tributária",
    // Em dez/2023, o texto que voltou do Senado foi votado na PEC 293/2004, à qual a 45/2019 estava apensada.
    camara: { sigla: "PEC", numero: 45, ano: 2019, outrosIds: [259094] },
    senado: { sigla: "PEC", numero: 45, ano: 2019 },
  },
  {
    id: "arcabouco-fiscal",
    titulo: "Arcabouço fiscal",
    camara: { sigla: "PLP", numero: 93, ano: 2023 },
    senado: { sigla: "PLP", numero: 93, ano: 2023 },
  },
  {
    id: "regulamentacao-reforma-tributaria",
    titulo: "Regulamentação da reforma tributária",
    camara: { sigla: "PLP", numero: 68, ano: 2024 },
    senado: { sigla: "PLP", numero: 68, ano: 2024 },
  },
  {
    id: "isencao-ir-5-mil",
    titulo: "Isenção do IR para quem ganha até R$ 5 mil",
    camara: { sigla: "PL", numero: 1087, ano: 2025 },
    senado: { sigla: "PL", numero: 1087, ano: 2025 },
  },
  {
    id: "salario-minimo-corte-de-gastos",
    titulo: "Corte de gastos: regra do salário mínimo",
    camara: { sigla: "PL", numero: 4614, ano: 2024 },
    senado: { sigla: "PL", numero: 4614, ano: 2024 },
  },
  {
    id: "marco-temporal",
    titulo: "Marco temporal das terras indígenas",
    camara: { sigla: "PL", numero: 490, ano: 2007 },
    senado: { sigla: "PL", numero: 2903, ano: 2023 },
  },
  {
    id: "saidinha",
    titulo: "Fim da saída temporária de presos",
    camara: { sigla: "PL", numero: 2253, ano: 2022 },
    senado: { sigla: "PL", numero: 2253, ano: 2022 },
  },
  {
    id: "licenciamento-ambiental",
    titulo: "Licenciamento ambiental",
    camara: { sigla: "PL", numero: 2159, ano: 2021 },
    senado: { sigla: "PL", numero: 2159, ano: 2021 },
  },
  {
    id: "numero-de-deputados",
    titulo: "Aumento do número de deputados",
    camara: { sigla: "PLP", numero: 177, ano: 2023 },
    senado: { sigla: "PLP", numero: 177, ano: 2023 },
  },
  {
    id: "decreto-iof",
    titulo: "Derrubada do aumento do IOF",
    // O PDL 314/2025 foi apensado ao 214/2025, que é o que foi votado.
    camara: { sigla: "PDL", numero: 214, ano: 2025 },
  },
  {
    id: "pec-da-blindagem",
    titulo: "PEC da Blindagem",
    camara: { sigla: "PEC", numero: 3, ano: 2021 },
  },
  {
    id: "dosimetria-8-de-janeiro",
    titulo: "Dosimetria das penas do 8 de janeiro",
    camara: { sigla: "PL", numero: 2162, ano: 2023 },
    senado: { sigla: "PL", numero: 2162, ano: 2023 },
  },
  {
    id: "pec-seguranca-publica",
    titulo: "PEC da Segurança Pública",
    camara: { sigla: "PEC", numero: 18, ano: 2025 },
    senado: { sigla: "PEC", numero: 18, ano: 2025 },
  },
];

// Quem preside a sessão não vota (art. 17 do Regimento Interno). A Câmara costuma registrar isso como voto
// "Artigo 17"; quando não registra ninguém e o presidente da Casa não votou, supomos que era ele quem
// presidia, para que não apareça como ausente.
const PRESIDENTES_CAMARA = [
  { id: 160541, de: "2021-02-01", ate: "2025-02-01" }, // Arthur Lira
  { id: 160674, de: "2025-02-01", ate: "2027-02-01" }, // Hugo Motta
];

const VOTO_CAMARA = {
  Sim: "sim",
  Não: "nao",
  Abstenção: "abstencao",
  Obstrução: "obstrucao",
  "Artigo 17": "presidente",
};

// No Senado a lista traz os 81 senadores, inclusive os ausentes, com o motivo.
const VOTO_SENADO = {
  Sim: "sim",
  Não: "nao",
  Abstenção: "abstencao",
  "P-OD": "obstrucao",
  "Presidente (art. 51 RISF)": "presidente",
  "P-NRV": "presente",
};

const ORIENTACAO_SENADO = { SIM: "Sim", NÃO: "Não", LIVRE: "Liberado", ABSTENÇÃO: "Abstenção", OBSTRUÇÃO: "Obstrução" };

const PAUSA_MS = 150;
const TENTATIVAS = 5;

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function obter(url) {
  let ultimoErro;
  for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa++) {
    try {
      const res = await fetch(url, {
        headers: { Accept: "application/json", "User-Agent": "radar-do-governo/1.0" },
        signal: AbortSignal.timeout(60_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      await esperar(PAUSA_MS);
      return json;
    } catch (erro) {
      ultimoErro = erro;
      console.warn(`  tentativa ${tentativa} falhou em ${url} (${erro.message})`);
      await esperar(1000 * tentativa * 2);
    }
  }
  throw ultimoErro;
}

const identificacao = ({ sigla, numero, ano }) => `${sigla} ${numero}/${ano}`;
const slug = (cfg, casa) => `${cfg.sigla}-${cfg.numero}-${cfg.ano}-${casa}`.toLowerCase();

// Começo da descrição de uma votação do texto da proposição, e não de requerimento, destaque,
// emenda avulsa ou redação final. Câmara: "Aprovada, em segundo turno, a Proposta...", "Aprovado o
// Substitutivo...". Senado: "Votação nominal do Projeto...", "Votação nominal da Emenda nº 803 (Substitutivo)...".
const TEXTO_PRINCIPAL =
  /^(aprovad[oa]|rejeitad[oa]),? (em (primeiro|segundo) turno,? )?(o|a) (projeto|proposta|substitutivo|subemenda substitutiva|emenda substitutiva|medida provisória)|^votação nominal (do|da) (projeto|proposta|substitutivo|emenda n[ºo°] ?[\d.]+ ?\(substitutivo\))/i;
// Quando o projeto volta do Senado, a Câmara vota as emendas dele em bloco.
const EMENDAS_DO_SENADO = /^(aprovad|rejeitad)[oa]s as emendas do senado|^votação das emendas do senado/i;

/**
 * A última votação do texto (nas PECs, o último segundo turno): é a que decidiu o que a Casa aprovou.
 * Sem ela, a votação das emendas do Senado; sem esta, a última votação nominal.
 */
function escolherPrincipal(votacoes, fixa) {
  if (fixa && votacoes.some((v) => v.id === fixa)) return fixa;
  const candidatas = votacoes.filter((v) => TEXTO_PRINCIPAL.test(v.descricao));
  const segundoTurno = candidatas.filter((v) => /segundo turno/i.test(`${v.objeto ?? ""} ${v.descricao}`));
  const emendas = votacoes.filter((v) => EMENDAS_DO_SENADO.test(v.descricao) || EMENDAS_DO_SENADO.test(v.objeto ?? ""));
  return (segundoTurno.at(-1) ?? candidatas.at(-1) ?? emendas.at(-1) ?? votacoes.at(-1)).id;
}

// As Casas às vezes quebram linha no meio da descrição.
const limpar = (texto) => texto?.replace(/\s+/g, " ").trim() ?? "";

// ---------------------------------------------------------------- Câmara

const deputadosNaData = new Map();
const historicos = new Map();

/** Deputados no exercício do mandato numa data, com o partido de hoje (corrigido depois pelo histórico). */
async function emExercicio(data) {
  if (!deputadosNaData.has(data)) {
    const { dados } = await obter(`${CAMARA}/deputados?dataInicio=${data}&dataFim=${data}&itens=1000`);
    deputadosNaData.set(data, dados);
  }
  return deputadosNaData.get(data);
}

/** Partido do deputado num instante, pelo histórico de filiação da legislatura. */
async function partidoEm(deputado, dataHora) {
  if (!historicos.has(deputado.id)) {
    const { dados } = await obter(`${CAMARA}/deputados/${deputado.id}/historico`);
    historicos.set(deputado.id, dados);
  }
  const anteriores = historicos
    .get(deputado.id)
    .filter((h) => h.idLegislatura === LEGISLATURA_CAMARA && h.siglaPartido && h.dataHora <= dataHora)
    .sort((a, b) => a.dataHora.localeCompare(b.dataHora));
  return anteriores.at(-1)?.siglaPartido ?? deputado.siglaPartido;
}

const presidenteCamaraEm = (data) => PRESIDENTES_CAMARA.find((p) => data >= p.de && data < p.ate)?.id;

async function baixarCamara(cfg, parlamentares, antiga, nomesAnteriores = {}) {
  const { dados: encontradas } = await obter(
    `${CAMARA}/proposicoes?siglaTipo=${cfg.sigla}&numero=${cfg.numero}&ano=${cfg.ano}`,
  );
  if (encontradas.length === 0) throw new Error("proposição não encontrada");
  // Uma PEC que volta do Senado ganha um novo id na Câmara: juntamos as votações de todos.
  const ids = [...encontradas.map((p) => p.id), ...(cfg.outrosIds ?? [])];
  const { dados: ficha } = await obter(`${CAMARA}/proposicoes/${ids[0]}`);

  const lista = new Map();
  for (const id of ids) {
    const { dados } = await obter(`${CAMARA}/proposicoes/${id}/votacoes`);
    for (const v of dados) if (v.siglaOrgao === "PLEN" && v.data >= DATA_INICIAL) lista.set(v.id, v);
  }

  // Votação encerrada não muda. Se a lista de votações é a mesma da última vez, reaproveitamos
  // os votos já baixados (o grosso do tempo: votos, ausentes e histórico de partido de cada um).
  const consultados = [...lista.keys()].sort();
  if (antiga?.consultados?.join() === consultados.join()) {
    for (const v of antiga.votacoes) for (const [id] of v.votos) parlamentares[id] ??= nomesAnteriores[id];
    return {
      ...antiga,
      ementa: limpar(ficha.ementa),
      situacao: ficha.statusProposicao?.descricaoSituacao ?? undefined,
      reaproveitada: true,
    };
  }

  const votacoes = [];
  const vistas = new Set();
  for (const v of [...lista.values()].sort((a, b) => a.dataHoraRegistro.localeCompare(b.dataHoraRegistro))) {
    const { dados: votos } = await obter(`${CAMARA}/votacoes/${v.id}/votos`);
    if (votos.length === 0) continue; // votação simbólica: não há votos individuais

    const placar = votos.map((x) => x.tipoVoto).sort().join();
    // A mesma votação às vezes aparece duas vezes, ligada ao requerimento e à proposição.
    const assinatura = `${v.descricao}|${v.data}|${placar}`;
    if (vistas.has(assinatura)) continue;
    vistas.add(assinatura);

    const { dados: detalhe } = await obter(`${CAMARA}/votacoes/${v.id}`);
    const { dados: orientacoes } = await obter(`${CAMARA}/votacoes/${v.id}/orientacoes`);

    const linhas = [];
    const votaram = new Set();
    for (const x of votos) {
      const d = x.deputado_;
      const tipo = VOTO_CAMARA[x.tipoVoto];
      if (!tipo) console.warn(`  voto desconhecido na Câmara: "${x.tipoVoto}" (${v.id})`);
      votaram.add(d.id);
      parlamentares[d.id] = { nome: d.nome, uf: d.siglaUf };
      linhas.push([d.id, d.siglaPartido, tipo ?? "presente"]);
    }

    // Quem estava no exercício do mandato e não registrou voto.
    const dia = v.dataHoraRegistro.slice(0, 10);
    const presidente = linhas.some((l) => l[2] === "presidente") ? undefined : presidenteCamaraEm(dia);
    for (const d of await emExercicio(dia)) {
      if (votaram.has(d.id)) continue;
      parlamentares[d.id] = { nome: d.nome, uf: d.siglaUf };
      linhas.push([d.id, await partidoEm(d, v.dataHoraRegistro), d.id === presidente ? "presidente" : "ausente"]);
    }

    votacoes.push({
      id: v.id,
      data: v.dataHoraRegistro,
      objeto: limpar(detalhe.descUltimaAberturaVotacao) || undefined,
      descricao: limpar(v.descricao),
      aprovada: v.aprovacao === 1 ? true : v.aprovacao === 0 ? false : null,
      orientacoes: orientacoes
        .filter((o) => o.orientacaoVoto)
        .map((o) => ({ lideranca: o.siglaPartidoBloco, voto: o.orientacaoVoto })),
      votos: linhas.sort((a, b) => a[0] - b[0]),
    });
  }

  if (votacoes.length === 0) throw new Error("nenhuma votação nominal em plenário desde 2023");

  return {
    casa: "camara",
    slug: slug(cfg, "camara"),
    identificacao: identificacao(cfg),
    ementa: limpar(ficha.ementa),
    situacao: ficha.statusProposicao?.descricaoSituacao ?? undefined,
    url: `https://www.camara.leg.br/propostas-legislativas/${ids[0]}`,
    dados: `${CAMARA}/proposicoes/${ids[0]}/votacoes`,
    principal: escolherPrincipal(votacoes, cfg.principal),
    votacoes,
    consultados,
  };
}

// ---------------------------------------------------------------- Senado

const orientacoesNaData = new Map();

/** Orientações das lideranças em todas as votações de um dia, por número sequencial da votação. */
async function orientacoesSenado(data) {
  if (!orientacoesNaData.has(data)) {
    const porSequencial = new Map();
    try {
      const { votacoes } = await obter(`${SENADO}/plenario/votacao/orientacaoBancada/${data.replaceAll("-", "")}`);
      for (const v of votacoes ?? []) porSequencial.set(v.sequencialVotacao, v);
    } catch (erro) {
      console.warn(`  sem orientações do Senado em ${data} (${erro.message})`);
    }
    orientacoesNaData.set(data, porSequencial);
  }
  return orientacoesNaData.get(data);
}

async function baixarSenado(cfg, parlamentares) {
  const processos = await obter(`${SENADO}/processo?sigla=${cfg.sigla}&numero=${cfg.numero}&ano=${cfg.ano}`);
  const doSenado = processos.filter((p) => p.casaIdentificadora === "SF");
  if (doSenado.length === 0) throw new Error("proposição não encontrada");
  const ficha = doSenado[0];

  const votacoes = [];
  for (const p of doSenado) {
    for (const v of await obter(`${SENADO}/votacao?idProcesso=${p.id}`)) {
      if (!v.votos?.length || v.votacaoSecreta === "S" || v.dataSessao < DATA_INICIAL) continue;

      const orientacao = (await orientacoesSenado(v.dataSessao)).get(v.sequencialVotacao);
      const linhas = v.votos.map((x) => {
        parlamentares[x.codigoParlamentar] = { nome: x.nomeParlamentar, uf: x.siglaUFParlamentar };
        const tipo = VOTO_SENADO[x.siglaVotoParlamentar];
        if (tipo) return [x.codigoParlamentar, x.siglaPartidoParlamentar, tipo];
        // Os demais códigos são ausências (AP, LS, MIS, NCom...); guardamos a descrição oficial do motivo.
        const motivo = x.descricaoVotoParlamentar?.trim() || x.siglaVotoParlamentar;
        return [x.codigoParlamentar, x.siglaPartidoParlamentar, "ausente", motivo.charAt(0).toLowerCase() + motivo.slice(1)];
      });

      votacoes.push({
        id: String(v.codigoSessaoVotacao),
        data: orientacao?.dataTerminoVotacao ?? v.dataSessao,
        sequencial: v.sequencialVotacao,
        descricao: limpar(v.descricaoVotacao),
        aprovada: v.resultadoVotacao === "A" ? true : v.resultadoVotacao === "R" ? false : null,
        orientacoes: (orientacao?.orientacoesLideranca ?? [])
          .filter((o) => o.voto)
          .map((o) => ({ lideranca: o.partido, voto: ORIENTACAO_SENADO[o.voto] ?? o.voto })),
        votos: linhas.sort((a, b) => a[0] - b[0]),
      });
    }
  }

  if (votacoes.length === 0) throw new Error("nenhuma votação nominal em plenário desde 2023");
  votacoes.sort((a, b) => a.data.slice(0, 10).localeCompare(b.data.slice(0, 10)) || a.sequencial - b.sequencial);
  for (const v of votacoes) delete v.sequencial;

  return {
    casa: "senado",
    slug: slug(cfg, "senado"),
    identificacao: identificacao(cfg),
    ementa: limpar(ficha.ementa),
    situacao: ficha.normaGerada ?? ficha.situacaoAtual ?? undefined,
    url: `https://www25.senado.leg.br/web/atividade/materias/-/materia/${ficha.codigoMateria}`,
    dados: `${SENADO}/votacao?idProcesso=${ficha.id}`,
    principal: escolherPrincipal(votacoes, cfg.principal),
    votacoes,
  };
}

// ---------------------------------------------------------------- Gravação

const VAZIO = { proposicoes: [], parlamentares: { camara: {}, senado: {} } };

// Um voto e uma orientação por linha: o arquivo fica legível e o diff do git mostra só o que mudou.
export function serializarVotacoes(saida) {
  const texto = "\"(?:[^\"\\\\]|\\\\.)*\"";
  const tupla = new RegExp(`\\[\\s+(\\d+),\\s+(${texto}),\\s+(${texto})(?:,\\s+(${texto}))?\\s+\\]`, "g");
  const orientacao = new RegExp(`\\{\\s+"lideranca": (${texto}),\\s+"voto": (${texto})\\s+\\}`, "g");
  return JSON.stringify(saida, null, 2)
    .replace(tupla, (_, id, partido, voto, motivo) => `[${id}, ${partido}, ${voto}${motivo ? `, ${motivo}` : ""}]`)
    .replace(orientacao, (_, lideranca, voto) => `{ "lideranca": ${lideranca}, "voto": ${voto} }`)
    .replace(/"consultados": \[([^\]]*)\]/g, (_, ids) => `"consultados": [${ids.trim().split(/,\s*/).join(", ")}]`);
}

/**
 * Baixa as votações de todas as proposições. Uma que falhar fica com a versão de `anterior`.
 * `log` recebe o andamento (console, por padrão).
 * @param {any} [anterior]
 * @param {Pick<Console, "log" | "warn" | "error">} [log]
 */
export async function baixarVotacoes(anterior = VAZIO, log = console) {
  const saida = {
    atualizado_em: new Date().toISOString(),
    proposicoes: [],
    parlamentares: { camara: {}, senado: {} },
  };
  let tentativas = 0;
  let falhas = 0;

  for (const p of PROPOSICOES) {
    const casas = [];
    for (const [casa, baixar] of [
      ["camara", baixarCamara],
      ["senado", baixarSenado],
    ]) {
      if (!p[casa]) continue;
      tentativas++;
      const rotulo = `${p.id} (${casa})`.padEnd(46);
      const antiga = anterior.proposicoes.find((x) => x.id === p.id)?.casas.find((c) => c.casa === casa);
      try {
        const { reaproveitada, ...dados } = await baixar(p[casa], saida.parlamentares[casa], antiga, anterior.parlamentares[casa]);
        casas.push(dados);
        const principal = dados.votacoes.find((v) => v.id === dados.principal);
        log.log(
          `ok  ${rotulo} ${dados.votacoes.length} votações${reaproveitada ? " (nenhuma nova)" : ""}; principal ${principal.id}: ${principal.descricao.slice(0, 70)}`,
        );
      } catch (erro) {
        if (antiga) {
          falhas++;
          casas.push(antiga);
          // Os nomes dos parlamentares dessa versão também precisam continuar no arquivo.
          for (const v of antiga.votacoes)
            for (const [id] of v.votos) saida.parlamentares[casa][id] ??= anterior.parlamentares[casa][id];
          log.error(`ERRO ${rotulo} ${erro.message}. Mantida a versão anterior.`);
        } else if (/não encontrada|nenhuma votação/.test(erro.message)) {
          log.warn(`--  ${rotulo} ${erro.message}.`);
        } else {
          falhas++;
          log.error(`ERRO ${rotulo} ${erro.message}. Ficará ausente.`);
        }
      }
    }
    if (casas.length > 0) saida.proposicoes.push({ id: p.id, titulo: p.titulo, casas });
  }
  return { saida, falhas, tentativas };
}

// Linha de comando: lê e grava data/votacoes.json.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arquivo = join(dirname(fileURLToPath(import.meta.url)), "..", "data", "votacoes.json");
  const anterior = await readFile(arquivo, "utf8").then(JSON.parse, () => VAZIO);
  const { saida, falhas, tentativas } = await baixarVotacoes(anterior);
  await writeFile(arquivo, serializarVotacoes(saida) + "\n", "utf8");
  console.log(`\nGravado em ${arquivo} (${saida.proposicoes.length} proposições, ${falhas} falhas em ${tentativas} consultas).`);
  if (falhas === tentativas) process.exit(1);
}
