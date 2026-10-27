// Baixa os dados abertos do Portal da Transparência (CGU) e do Tesouro Nacional e grava
// um resumo em data/transparencia.json, que a página "Dinheiro público" lê no build.
//
// Uso: npm run transparencia
//
// - Orçamento e receitas: um arquivo por ano, pequeno; baixado de novo a cada execução.
// - Emendas parlamentares: arquivo único com todos os anos.
// - Repasses a estados e municípios: um arquivo por mês em cada fonte. Os meses já
//   processados ficam em data/cache/transferencias.json e só os dois últimos são refeitos.
//
// Os arquivos são CSV em zip, em Latin-1, com ";" como separador. O unzip do sistema
// descompacta em fluxo, para não carregar arquivos de centenas de MB na memória.
// Se uma parte falhar, mantemos a versão anterior dela em vez de apagar o dado.

import { spawn } from "node:child_process";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

const ARQUIVO = fileURLToPath(new URL("../data/transparencia.json", import.meta.url));
const CACHE = fileURLToPath(new URL("../data/cache/transferencias.json", import.meta.url));
const PORTAL = "https://dadosabertos-download.cgu.gov.br/PortalDaTransparencia/saida";
const CKAN = "https://www.tesourotransparente.gov.br/ckan/api/3/action/package_show?id=";
const IBGE_POPULACAO =
  "https://servicodados.ibge.gov.br/api/v3/agregados/6579/periodos/-1/variaveis/9324?localidades=N3%5Ball%5D";

// Desde o início do 3º mandato.
const PRIMEIRO_ANO = 2023;
const ANO_ATUAL = new Date().getUTCFullYear();
const ANOS = Array.from({ length: ANO_ATUAL - PRIMEIRO_ANO + 1 }, (_, i) => PRIMEIRO_ANO + i);

const PAUSA_MS = 1500;
const TENTATIVAS = 6;
// O Tesouro limita a taxa de downloads (HTTP 429 ou conexão derrubada): vamos devagar.
const PAUSA_TESOURO_MS = 4000;
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

const UF_POR_CODIGO = {
  11: "RO", 12: "AC", 13: "AM", 14: "RR", 15: "PA", 16: "AP", 17: "TO",
  21: "MA", 22: "PI", 23: "CE", 24: "RN", 25: "PB", 26: "PE", 27: "AL", 28: "SE", 29: "BA",
  31: "MG", 32: "ES", 33: "RJ", 35: "SP", 41: "PR", 42: "SC", 43: "RS",
  50: "MS", 51: "MT", 52: "GO", 53: "DF",
};
const SIGLAS = new Set(Object.values(UF_POR_CODIGO));

// ---------------------------------------------------------------- download e leitura

async function baixar(url, destino) {
  let ultimoErro;
  for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "radar-do-governo/1.0" },
        signal: AbortSignal.timeout(600_000),
      });
      if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status });
      await pipeline(Readable.fromWeb(res.body), createWriteStream(destino));
      return res.headers.get("last-modified");
    } catch (erro) {
      ultimoErro = erro;
      // 403/404 no servidor da CGU quer dizer "arquivo ainda não publicado": não adianta insistir.
      if (erro.status === 403 || erro.status === 404) break;
      console.warn(`  tentativa ${tentativa} falhou para ${url} (${erro.message})`);
      await esperar([405, 429].includes(erro.status) || erro.message === "fetch failed" ? 15_000 * tentativa : PAUSA_MS * tentativa * 2);
    }
  }
  throw ultimoErro;
}

async function baixarJson(url) {
  let ultimoErro;
  for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa++) {
    try {
      const res = await fetch(url, {
        headers: { Accept: "application/json", "User-Agent": "radar-do-governo/1.0" },
        signal: AbortSignal.timeout(120_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (erro) {
      ultimoErro = erro;
      console.warn(`  tentativa ${tentativa} falhou para ${url} (${erro.message})`);
      await esperar(PAUSA_MS * tentativa * 2);
    }
  }
  throw ultimoErro;
}

/** Lê um CSV em Latin-1 linha a linha, de dentro de um zip (via unzip -p) ou de um arquivo solto. */
function lerCsv({ zip, membro, arquivo }, separador, aoLer) {
  return new Promise((ok, falha) => {
    const proc = zip ? spawn("unzip", ["-p", zip, ...(membro ? [membro] : [])]) : null;
    const fluxo = proc ? proc.stdout : createReadStream(arquivo);
    const dec = new TextDecoder("latin1");
    let resto = "";
    let cabecalho = null;
    const linha = (l) => {
      if (!l) return;
      const campos = separador === '";"' ? l.slice(1, l.endsWith('"') ? -1 : undefined).split('";"') : l.split(";");
      if (!cabecalho) {
        cabecalho = Object.fromEntries(campos.map((c, i) => [c.trim(), i]));
        return;
      }
      aoLer(campos, cabecalho);
    };
    fluxo.on("data", (b) => {
      const ls = (resto + dec.decode(b, { stream: true })).split(/\r?\n/);
      resto = ls.pop();
      ls.forEach(linha);
    });
    (proc ?? fluxo).on("error", falha);
    const fim = (codigo = 0) => {
      linha(resto);
      if (codigo === 0) ok();
      else falha(new Error(`leitura terminou com código ${codigo}`));
    };
    if (proc) proc.on("close", fim);
    else fluxo.on("end", () => fim());
  });
}

// O Portal escreve "1234567,89"; o Tesouro, "1234567.89".
const reais = (s) => Number((s || "0").replace(/\./g, "").replace(",", ".")) || 0;
const pontoDecimal = (s) => Number(s || "0") || 0;
const arredondar = (v) => Math.round(v * 100) / 100;
// Last-Modified do servidor ("Fri, 23 Oct 2026 08:05:00 GMT") → "2026-10-23".
const dia = (http) => (http ? new Date(http).toISOString().slice(0, 10) : null);

function somar(alvo, chave, valores) {
  const a = (alvo[chave] ??= {});
  for (const [k, v] of Object.entries(valores)) a[k] = (a[k] ?? 0) + v;
  return a;
}

function arredondarTudo(o) {
  if (typeof o === "number") return arredondar(o);
  if (Array.isArray(o)) return o.map(arredondarTudo);
  if (o && typeof o === "object") return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, arredondarTudo(v)]));
  return o;
}

// ---------------------------------------------------------------- orçamento da despesa

// "Encargos especiais" mistura a rolagem da dívida, os juros e os repasses obrigatórios;
// separamos pela subfunção para a conta fazer sentido para quem lê.
function areaDaDespesa(funcao, subfuncao) {
  if (funcao !== "Encargos especiais") return funcao;
  if (subfuncao.startsWith("Refinanciamento da dívida")) return "Rolagem da dívida";
  if (subfuncao.startsWith("Serviço da dívida")) return "Juros e amortização da dívida";
  if (subfuncao === "Outras transferências" || subfuncao === "Transferências para a educação básica")
    return "Repasses obrigatórios a estados e municípios";
  return "Outros encargos especiais";
}

async function orcamento(ano, pasta) {
  const zip = join(pasta, `orcamento-${ano}.zip`);
  const atualizado = await baixar(`${PORTAL}/orcamento-despesa/${ano}_OrcamentoDespesa.zip`, zip);
  const areas = {};
  await lerCsv({ zip }, '";"', (f, c) => {
    const area = areaDaDespesa(f[c["NOME FUNÇÃO"]], f[c["NOME SUBFUNÇÃO"]]);
    if (area === "Reserva de contingência") return;
    somar(areas, area, {
      inicial: reais(f[c["ORÇAMENTO INICIAL (R$)"]]),
      autorizado: reais(f[c["ORÇAMENTO ATUALIZADO (R$)"]]),
      empenhado: reais(f[c["ORÇAMENTO EMPENHADO (R$)"]]),
      // Conferido com a execução mensal: "realizado" é o valor pago.
      pago: reais(f[c["ORÇAMENTO REALIZADO (R$)"]]),
    });
  });
  return { dados_ate: dia(atualizado), areas };
}

// ---------------------------------------------------------------- receitas

function grupoDaReceita(origem) {
  if (origem === "Impostos, Taxas e Contribuições de Melhoria") return "Impostos e taxas";
  if (origem === "Contribuições") return "Contribuições sociais e previdenciárias";
  if (origem === "Receita Patrimonial") return "Petróleo, dividendos e concessões";
  if (origem === "Operações de Crédito") return "Empréstimos (venda de títulos da dívida)";
  return "Outras receitas";
}

// Os principais tributos, pelo nome do detalhamento ("IRRF-TRABALHO-PRINCIPAL" etc.).
function tributo(origem, detalhe) {
  if (origem !== "Impostos, Taxas e Contribuições de Melhoria" && origem !== "Contribuições") return null;
  if (/^IR(PJ|PF|RF)|RENDA/.test(detalhe)) return "Imposto de Renda";
  if (/^COFINS/.test(detalhe)) return "Cofins";
  if (/PREV|SEGURADO|EMPREGADOR|SERVIDOR|PATRONAL/.test(detalhe)) return "Contribuições à Previdência";
  if (/^CSLL/.test(detalhe)) return "CSLL";
  if (/^CONTRIB\.PIS|PIS\/PASEP/.test(detalhe)) return "PIS/Pasep";
  if (/^IPI/.test(detalhe)) return "IPI";
  if (/^IOF/.test(detalhe)) return "IOF";
  if (/IMPORTACAO/.test(detalhe)) return "Imposto de Importação";
  return "Outros impostos e contribuições";
}

async function receitas(ano, pasta) {
  const zip = join(pasta, `receitas-${ano}.zip`);
  const atualizado = await baixar(`${PORTAL}/receitas/${ano}_Receitas.zip`, zip);
  const grupos = {};
  const tributos = {};
  await lerCsv({ zip }, '";"', (f, c) => {
    const categoria = f[c["CATEGORIA ECONÔMICA"]];
    // Receitas intra-orçamentárias são repasses entre órgãos federais: contariam o mesmo dinheiro duas vezes.
    if (!categoria.startsWith("Receitas") || categoria.includes("intra")) return;
    const origem = f[c["ORIGEM RECEITA"]];
    const valores = { previsto: reais(f[c["VALOR PREVISTO ATUALIZADO"]]), arrecadado: reais(f[c["VALOR REALIZADO"]]) };
    somar(grupos, grupoDaReceita(origem), valores);
    const t = tributo(origem, f[c["DETALHAMENTO"]] ?? "");
    if (t) somar(tributos, t, valores);
  });
  return { dados_ate: dia(atualizado), grupos, tributos };
}

// ---------------------------------------------------------------- emendas parlamentares

function tipoDaEmenda(t) {
  if (t.includes("Transferências Especiais")) return "Individual: transferência especial (“emenda Pix”)";
  if (t.startsWith("Emenda Individual")) return "Individual: com finalidade definida";
  if (t.startsWith("Emenda de Bancada")) return "De bancada estadual";
  if (t.startsWith("Emenda de Comissão")) return "De comissão";
  if (t.startsWith("Emenda de Relator")) return "De relator";
  return "Outras";
}

async function emendas(pasta) {
  const zip = join(pasta, "emendas.zip");
  const atualizado = await baixar(`${PORTAL}/emendas-parlamentares/EmendasParlamentares.zip`, zip);
  const porAno = {};
  await lerCsv({ zip, membro: "EmendasParlamentares.csv" }, '";"', (f, c) => {
    const ano = Number(f[c["Ano da Emenda"]]);
    if (!ANOS.includes(ano)) return;
    const destinado = reais(f[c["Valor Empenhado"]]);
    // Entregue: pago no próprio ano mais o que ficou em restos a pagar e foi pago depois.
    const entregue = reais(f[c["Valor Pago"]]) + reais(f[c["Valor Restos A Pagar Pagos"]]);
    const v = { destinado, entregue };
    const a = (porAno[ano] ??= { total: {}, tipos: {}, areas: {}, ufs: {} });
    somar(a, "total", v);
    somar(a.tipos, tipoDaEmenda(f[c["Tipo de Emenda"]]), v);
    somar(a.areas, f[c["Nome Função"]], v);
    const uf = UF_POR_CODIGO[Number(String(f[c["Código UF IBGE"]]).slice(0, 2))];
    somar(a.ufs, uf ?? "nacional", v);
  });
  return { dados_ate: dia(atualizado), por_ano: porAno };
}

// ---------------------------------------------------------------- repasses a estados e municípios

/** Grava o cache a cada arquivo processado: se a execução cair no meio, o que já veio não se perde. */
async function salvarCache(cache) {
  await mkdir(fileURLToPath(new URL("../data/cache/", import.meta.url)), { recursive: true });
  await writeFile(CACHE, JSON.stringify(cache) + "\n", "utf8");
}

// Tesouro: só o que tem origem federal. Do Fundeb, entra apenas a complementação da União
// (VAAF, VAAT, VAAR); o resto do fundo é ICMS, IPVA etc. dos próprios estados e municípios.
// AFM/AFE e as compensações de ICMS (LCs 176, 194 e 201) ficam de fora aqui: são despesas do
// orçamento e já aparecem nos dados do Portal.
function grupoDoTesouro(transferencia, item) {
  if (/^FP[EM]/.test(transferencia)) return "fundos";
  if (/FUNDEB/.test(transferencia)) return /VAA[FRT]/.test(item) ? "fundeb" : null;
  if (transferencia === "Royalties" || transferencia.startsWith("IOF")) return "royalties";
  if (transferencia.startsWith("IPI") || transferencia === "ITR" || transferencia.startsWith("CIDE"))
    return "outros_constitucionais";
  return null;
}

// Alguns meses não estão em nenhum arquivo mensal (o de novembro é substituído pelo de dezembro).
// Para esses, usamos a API do Tesouro. Ela detalha os itens dos estados, mas não os dos municípios:
// nesses meses falta a complementação do Fundeb às prefeituras, e registramos a lacuna.
const API_TESOURO = "https://apiapex.tesouro.gov.br/aria/v1/transferencias_constitucionais/custom";

async function lacunasDoTesouro(cache) {
  cache.tesouro.lacunas ??= {};
  const ultimo = Object.keys(cache.tesouro.meses).sort().at(-1);
  if (!ultimo) return;
  for (let a = PRIMEIRO_ANO; a <= Number(ultimo.slice(0, 4)); a++)
    for (let m = 1; m <= 12; m++) {
      const mes = `${a}-${String(m).padStart(2, "0")}`;
      if (mes > ultimo) return;
      const existente = cache.tesouro.meses[mes] ?? {};
      if (!existente.estado) {
        const { registros } = await baixarJson(`${API_TESOURO}/por_estados_detalhe?p_ano=${a}&p_mes=${m}`);
        const ufs = {};
        for (const r of registros) {
          const [transferencia, item = ""] = r.detalhe.split("/");
          const grupo = grupoDoTesouro(transferencia, item);
          if (!grupo || !SIGLAS.has(r.uf)) continue;
          (ufs[r.uf] ??= {})[grupo] = (ufs[r.uf][grupo] ?? 0) + Number(r.total);
        }
        if (Object.keys(ufs).length) {
          (cache.tesouro.meses[mes] ??= {}).estado = arredondarTudo(ufs);
          console.log(`ok  Tesouro estado     API → ${mes}`);
        }
      }
      if (!existente.municipios) {
        const ufs = {};
        let url = `${API_TESOURO}/por_estado_municipio?p_ano=${a}&p_mes=${m}&pageSize=5000`;
        while (url) {
          const pagina = await baixarJson(url);
          for (const r of pagina.registros) {
            const grupo = grupoDoTesouro(r.TRANSFERENCIA, "");
            if (!grupo || !SIGLAS.has(r.UF)) continue;
            (ufs[r.UF] ??= {})[grupo] = (ufs[r.UF][grupo] ?? 0) + Number(r.VALOR);
          }
          url = pagina.next ? pagina.next.replace("/aria//v1/", "/aria/v1/") : null;
          await esperar(PAUSA_MS);
        }
        if (Object.keys(ufs).length) {
          (cache.tesouro.meses[mes] ??= {}).municipios = arredondarTudo(ufs);
          cache.tesouro.lacunas[mes] = "complementação do Fundeb às prefeituras";
          console.log(`ok  Tesouro municipios API → ${mes} (sem a complementação do Fundeb)`);
        }
      }
      await salvarCache(cache);
    }
}

async function tesouroMensal(cache, pasta) {
  const desconhecidos = new Map();
  for (const [pacote, esfera] of [
    ["transferencias-constitucionais-para-estados", "estado"],
    ["transferencias-constitucionais-para-municipios", "municipios"],
  ]) {
    const { result } = await baixarJson(CKAN + pacote);
    const recursos = result.resources.filter((r) => /_(20\d\d)(\d\d)/.test(r.name) && Number(/_(20\d\d)/.exec(r.name)[1]) >= PRIMEIRO_ANO);
    for (const r of recursos) {
      const chave = `${esfera}:${r.id}`;
      const versao = r.last_modified ?? r.created;
      if (cache.tesouro.processados[chave] === versao) continue;
      const arquivo = join(pasta, `tesouro-${r.id}.csv`);
      try {
        await baixar(r.url, arquivo);
      } catch (erro) {
        console.warn(`  Tesouro ${r.name}: ${erro.message}`);
        continue;
      }
      const meses = {};
      // Há arquivos com os valores em centavos, sem separador decimal (ex.: set/2024).
      let temDecimal = false;
      await lerCsv({ arquivo }, ";", (f, c) => {
        const uf = f[c["UF"]];
        const mes = `${f[c["ANO"]]}-${String(f[c["Mês"]]).padStart(2, "0")}`;
        if (!SIGLAS.has(uf) || mes < `${PRIMEIRO_ANO}-01`) return;
        const transferencia = f[c["Transferência"]] ?? "";
        const item = f[c["Item transferência"]] ?? "";
        const decendios = [f[c["1º Decêndio"]], f[c["2º Decêndio"]], f[c["3º Decêndio"]]];
        if (decendios.some((d) => d?.includes("."))) temDecimal = true;
        const valor = decendios.reduce((a, d) => a + pontoDecimal(d), 0);
        const grupo = grupoDoTesouro(transferencia, item);
        if (!grupo) {
          const k = `${transferencia} / ${item}`;
          desconhecidos.set(k, (desconhecidos.get(k) ?? 0) + valor);
          return;
        }
        const m = (meses[mes] ??= {});
        const u = (m[uf] ??= {});
        u[grupo] = (u[grupo] ?? 0) + valor;
      });
      if (!temDecimal) for (const ufs of Object.values(meses)) for (const u of Object.values(ufs)) for (const g of Object.keys(u)) u[g] /= 100;
      // Um mês pode aparecer em mais de um arquivo (republicações): vale o último processado.
      for (const [mes, ufs] of Object.entries(meses)) {
        (cache.tesouro.meses[mes] ??= {})[esfera] = arredondarTudo(ufs);
        // O arquivo traz o detalhe do Fundeb: some a lacuna que a API tinha deixado.
        if (esfera === "municipios") delete cache.tesouro.lacunas?.[mes];
      }
      cache.tesouro.processados[chave] = versao;
      await salvarCache(cache);
      console.log(`ok  Tesouro ${esfera.padEnd(10)} ${r.name} → ${Object.keys(meses).join(", ")}`);
      await rm(arquivo, { force: true });
      await esperar(PAUSA_TESOURO_MS);
    }
  }
  const ignorados = [...desconhecidos].filter(([, v]) => Math.abs(v) > 1e8).map(([k]) => k);
  if (ignorados.length) console.log(`    (fora da conta: ${ignorados.join("; ")})`);
}

// Portal: transferências legais, voluntárias e específicas a governos estaduais e municipais.
// As "constitucionais e royalties" vêm do Tesouro, acima; subsídios a empresas e repasses a
// entidades privadas não entram, porque não são dinheiro do estado ou da prefeitura.
function esferaDoFavorecido(tipo, nome) {
  if (tipo.startsWith("Administração Pública Estadual")) return "estado";
  if (tipo === "Administração Pública Municipal") return "municipios";
  if (tipo !== "Administração Pública") return null;
  if (/MUNICIP|PREFEIT|CIDADE/.test(nome)) return "municipios";
  if (/ESTAD|DISTRITO FEDERAL|GOVERNO DO/.test(nome)) return "estado";
  return null;
}

function grupoDoPortal(funcao) {
  if (funcao === "Saúde") return "saude";
  if (funcao === "Educação") return "educacao";
  return "outros";
}

async function portalMensal(cache, pasta) {
  const hoje = new Date();
  const meses = [];
  for (let a = PRIMEIRO_ANO; a <= ANO_ATUAL; a++)
    for (let m = 1; m <= 12; m++) {
      const chave = `${a}-${String(m).padStart(2, "0")}`;
      // Só meses encerrados: o arquivo do mês corrente é parcial.
      if (new Date(Date.UTC(a, m, 1)) <= hoje) meses.push(chave);
    }
  const jaTem = Object.keys(cache.portal.meses).sort();
  // Refaz os dois últimos meses já baixados, que ainda recebem correções.
  const refazer = new Set(jaTem.slice(-2));
  for (const mes of meses) {
    if (cache.portal.meses[mes] && !refazer.has(mes)) continue;
    const zip = join(pasta, `transferencias-${mes}.zip`);
    try {
      await baixar(`${PORTAL}/transferencias/${mes.replace("-", "")}_Transferencias.zip`, zip);
    } catch (erro) {
      // 403/404: mês ainda não publicado. Outros erros: tentamos de novo na próxima execução.
      if (erro.status !== 403 && erro.status !== 404) console.warn(`  Portal transferências ${mes}: ${erro.message}`);
      continue;
    }
    const ufs = {};
    await lerCsv({ zip }, '";"', (f, c) => {
      if (f[c["TIPO TRANSFERÊNCIA"]] !== "Legais, Voluntárias e Específicas") return;
      const uf = f[c["UF"]];
      if (!SIGLAS.has(uf)) return;
      const esfera = esferaDoFavorecido(f[c["TIPO FAVORECIDO"]], f[c["NOME FAVORECIDO"]] ?? "");
      if (!esfera) return;
      const u = ((ufs[uf] ??= {})[esfera] ??= {});
      const g = grupoDoPortal(f[c["NOME FUNÇÃO"]]);
      u[g] = (u[g] ?? 0) + reais(f[c["VALOR TRANSFERIDO"]]);
    });
    cache.portal.meses[mes] = arredondarTudo(ufs);
    await salvarCache(cache);
    console.log(`ok  Portal transferências ${mes}`);
    await rm(zip, { force: true });
    // A CGU passa a responder 405 quando os downloads vêm em sequência rápida.
    await esperar(PAUSA_TESOURO_MS);
  }
}

/** Soma os meses do cache em totais por ano e UF, separando estado e municípios. */
function repassesPorAno(cache) {
  const porAno = {};
  const cobertura = {};
  for (const [fonte, meses] of [
    ["tesouro", cache.tesouro.meses],
    ["portal", Object.fromEntries(Object.entries(cache.portal.meses).map(([m, ufs]) => [m, inverter(ufs)]))],
  ]) {
    for (const [mes, esferas] of Object.entries(meses)) {
      const ano = mes.slice(0, 4);
      const cob = (cobertura[ano] ??= {});
      if (!cob[fonte] || mes > cob[fonte]) cob[fonte] = mes;
      for (const [esfera, ufs] of Object.entries(esferas))
        for (const [uf, grupos] of Object.entries(ufs)) {
          const destino = (((porAno[ano] ??= {})[uf] ??= {})[esfera] ??= {});
          for (const [g, v] of Object.entries(grupos)) destino[g] = (destino[g] ?? 0) + v;
        }
    }
  }
  const lacunas = {};
  for (const [mes, oQue] of Object.entries(cache.tesouro.lacunas ?? {})) (lacunas[mes.slice(0, 4)] ??= []).push({ mes, falta: oQue });
  return { por_ano: arredondarTudo(porAno), ultimo_mes: cobertura, lacunas };
}

// O cache do Portal guarda UF → esfera; o do Tesouro, esfera → UF. Normalizamos para esfera → UF.
function inverter(ufs) {
  const saida = {};
  for (const [uf, esferas] of Object.entries(ufs))
    for (const [esfera, grupos] of Object.entries(esferas)) (saida[esfera] ??= {})[uf] = grupos;
  return saida;
}

// ---------------------------------------------------------------- população (IBGE)

async function populacao() {
  const [variavel] = await baixarJson(IBGE_POPULACAO);
  const serie = variavel.resultados[0].series;
  const ano = Object.keys(serie[0].serie)[0];
  const ufs = Object.fromEntries(serie.map((s) => [UF_POR_CODIGO[Number(s.localidade.id)], Number(s.serie[ano])]));
  return { ano: Number(ano), ufs };
}

// ---------------------------------------------------------------- execução

async function lerJson(arquivo, padrao) {
  try {
    return JSON.parse(await readFile(arquivo, "utf8"));
  } catch {
    return padrao;
  }
}

const anterior = await lerJson(ARQUIVO, {});
const cache = await lerJson(CACHE, {});
cache.tesouro ??= { processados: {}, meses: {} };
cache.portal ??= { meses: {} };

const pasta = await mkdtemp(join(tmpdir(), "radar-transparencia-"));
const saida = { atualizado_em: new Date().toISOString(), anos: ANOS };
let falhas = 0;
const PARTES = 5;

async function parte(nome, fn) {
  try {
    saida[nome] = await fn();
    console.log(`ok  ${nome}`);
  } catch (erro) {
    falhas++;
    saida[nome] = anterior[nome];
    console.error(`ERRO ${nome}: ${erro.message}. ${anterior[nome] ? "Mantida a versão anterior." : "Ficará ausente."}`);
  }
}

try {
  await parte("orcamento", async () => {
    const r = {};
    for (const ano of ANOS) {
      r[ano] = arredondarTudo(await orcamento(ano, pasta));
      await esperar(PAUSA_MS);
    }
    return r;
  });
  await parte("receitas", async () => {
    const r = {};
    for (const ano of ANOS) {
      r[ano] = arredondarTudo(await receitas(ano, pasta));
      await esperar(PAUSA_MS);
    }
    return r;
  });
  await parte("emendas", async () => arredondarTudo(await emendas(pasta)));
  await parte("repasses", async () => {
    await tesouroMensal(cache, pasta);
    await lacunasDoTesouro(cache);
    await portalMensal(cache, pasta);
    return repassesPorAno(cache);
  });
  await parte("populacao", populacao);
} finally {
  await rm(pasta, { recursive: true, force: true });
}

await writeFile(ARQUIVO, JSON.stringify(saida, null, 2) + "\n", "utf8");
console.log(`\nGravado em ${ARQUIVO} (${PARTES - falhas}/${PARTES} partes atualizadas).`);
if (falhas === PARTES) process.exit(1);
