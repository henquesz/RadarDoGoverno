// Baixa as séries oficiais do SGS (Sistema Gerenciador de Séries Temporais do
// Banco Central) e grava um retrato em data/indicadores.json, que o site lê no build.
//
// Uso: npm run dados
// O painel de admin e o cron semanal chamam baixarIndicadores() direto.
//
// A API do BCB bloqueia rajadas de requisições, então as séries são baixadas uma
// por vez, com pausa e novas tentativas. Se uma série falhar, mantemos a versão
// anterior dela no arquivo em vez de apagar o dado.

import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Dez/2022 entra como "ponto de partida" do mandato que começou em 01/01/2023.
const DATA_INICIAL = "01/01/2022";

/**
 * inverter: a série vem na convenção NFSP (positivo = déficit); guardamos positivo = superávit.
 * mesFechado: média ou acumulado do mês; o mês corrente é parcial e só entra quando terminar.
 */
const SERIES = [
  {
    id: "pib_crescimento",
    codigo: 7326,
    nome: "PIB: crescimento real no ano",
    unidade: "%",
    periodicidade: "anual",
    fonte: "IBGE, Contas Nacionais (série 7326 do SGS/Banco Central)",
  },
  {
    id: "ibc_br",
    codigo: 24364,
    nome: "IBC-Br, prévia mensal da atividade econômica (dessazonalizado)",
    unidade: "índice",
    periodicidade: "mensal",
    fonte: "Banco Central (série 24364 do SGS)",
  },
  {
    id: "pib_12m",
    codigo: 4382,
    nome: "PIB acumulado em 12 meses, valores correntes",
    unidade: "R$ milhões",
    periodicidade: "mensal",
    fonte: "Banco Central (série 4382 do SGS)",
  },
  {
    id: "ipca_12m",
    codigo: 13522,
    nome: "Inflação: IPCA acumulado em 12 meses",
    unidade: "%",
    periodicidade: "mensal",
    fonte: "IBGE (série 13522 do SGS/Banco Central)",
  },
  {
    id: "ipca_mensal",
    codigo: 433,
    nome: "Inflação: IPCA mensal",
    unidade: "%",
    periodicidade: "mensal",
    fonte: "IBGE (série 433 do SGS/Banco Central)",
  },
  {
    id: "desemprego",
    codigo: 24369,
    nome: "Taxa de desocupação (PNAD Contínua)",
    unidade: "%",
    periodicidade: "mensal",
    fonte: "IBGE, PNAD Contínua (série 24369 do SGS/Banco Central)",
  },
  {
    id: "divida_bruta",
    codigo: 13762,
    nome: "Dívida bruta do governo geral (DBGG)",
    unidade: "% do PIB",
    periodicidade: "mensal",
    fonte: "Banco Central, Estatísticas fiscais (série 13762 do SGS)",
  },
  {
    id: "divida_liquida",
    codigo: 4513,
    nome: "Dívida líquida do setor público (DLSP)",
    unidade: "% do PIB",
    periodicidade: "mensal",
    fonte: "Banco Central, Estatísticas fiscais (série 4513 do SGS)",
  },
  {
    id: "resultado_primario",
    codigo: 5793,
    nome: "Resultado primário do setor público, acumulado em 12 meses",
    unidade: "% do PIB",
    periodicidade: "mensal",
    fonte: "Banco Central, Estatísticas fiscais (série 5793 do SGS, sinal invertido)",
    inverter: true,
  },
  {
    id: "selic",
    codigo: 4189,
    nome: "Taxa Selic acumulada no mês, anualizada",
    unidade: "% ao ano",
    periodicidade: "mensal",
    fonte: "Banco Central (série 4189 do SGS)",
    mesFechado: true,
  },
  {
    id: "dolar",
    codigo: 3698,
    nome: "Dólar comercial (venda), média do mês",
    unidade: "R$",
    periodicidade: "mensal",
    fonte: "Banco Central (série 3698 do SGS)",
    mesFechado: true,
  },
  {
    id: "salario_minimo",
    codigo: 1619,
    nome: "Salário mínimo",
    unidade: "R$",
    periodicidade: "mensal",
    fonte: "Banco Central (série 1619 do SGS)",
  },
];

const PAUSA_MS = 2500;
const TENTATIVAS = 5;

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

function urlDaSerie(codigo) {
  return `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${codigo}/dados?formato=json&dataInicial=${DATA_INICIAL}`;
}

// "01/12/2022" -> "2022-12-01"
function dataIso(br) {
  const [d, m, a] = br.split("/");
  return `${a}-${m}-${d}`;
}

async function baixar(serie, log) {
  const url = urlDaSerie(serie.codigo);
  let ultimoErro;
  for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa++) {
    try {
      const res = await fetch(url, {
        headers: { Accept: "application/json", "User-Agent": "radar-do-governo/1.0" },
        signal: AbortSignal.timeout(60_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const texto = await res.text();
      // Quando bloqueia, o BCB responde 200 com uma página HTML de erro.
      if (!texto.trimStart().startsWith("[")) throw new Error("resposta não é JSON (bloqueio temporário?)");
      const linhas = JSON.parse(texto);
      // Algumas séries (ex.: salário mínimo) já trazem meses futuros com o valor decretado.
      const hoje = new Date().toISOString().slice(0, 10);
      const mesAtual = `${hoje.slice(0, 7)}-01`;
      return linhas
        .map((l) => {
          const valor = Number(l.valor);
          return { data: dataIso(l.data), valor: serie.inverter ? -valor : valor };
        })
        .filter((p) => (serie.mesFechado ? p.data < mesAtual : p.data <= hoje));
    } catch (erro) {
      ultimoErro = erro;
      log.warn(`  ${serie.id}: tentativa ${tentativa} falhou (${erro.message})`);
      await esperar(PAUSA_MS * tentativa * 2);
    }
  }
  throw ultimoErro;
}

/**
 * Baixa todas as séries. Uma série que falhar fica com a versão de `anterior`.
 * `log` recebe o andamento (console, por padrão).
 * @param {any} anterior
 * @param {Pick<Console, "log" | "warn" | "error">} [log]
 */
export async function baixarIndicadores(anterior, log = console) {
  const saida = { atualizado_em: new Date().toISOString(), series: {} };
  let falhas = 0;

  for (const serie of SERIES) {
    const meta = { ...serie };
    delete meta.inverter;
    delete meta.mesFechado;
    try {
      const dados = await baixar(serie, log);
      saida.series[serie.id] = { ...meta, url: urlDaSerie(serie.codigo), baixado_em: saida.atualizado_em, dados };
      const ultimo = dados.at(-1);
      log.log(`ok  ${serie.id.padEnd(20)} ${dados.length} pontos, último ${ultimo?.data} = ${ultimo?.valor}`);
    } catch (erro) {
      falhas++;
      if (anterior?.series?.[serie.id]) {
        saida.series[serie.id] = anterior.series[serie.id];
        log.error(`ERRO ${serie.id}: ${erro.message}. Mantida a versão de ${anterior.series[serie.id].baixado_em}.`);
      } else {
        log.error(`ERRO ${serie.id}: ${erro.message}. Série ficará ausente.`);
      }
    }
    await esperar(PAUSA_MS);
  }
  return { saida, falhas, total: SERIES.length };
}

// Linha de comando: lê e grava data/indicadores.json.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arquivo = join(dirname(fileURLToPath(import.meta.url)), "..", "data", "indicadores.json");
  const anterior = await readFile(arquivo, "utf8").then(JSON.parse, () => ({ series: {} }));
  const { saida, falhas, total } = await baixarIndicadores(anterior);
  await writeFile(arquivo, JSON.stringify(saida, null, 2) + "\n", "utf8");
  console.log(`\nGravado em ${arquivo} (${total - falhas}/${total} séries atualizadas).`);
  if (falhas === total) process.exit(1);
}
