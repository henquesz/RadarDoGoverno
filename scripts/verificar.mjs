// Roda o motor de verificação (src/lib/verificacao.ts) sobre os dados do site.
//
// Uso: npm run verificar                checagens locais (rodam antes de todo build)
//      npm run verificar -- --online    também confere Banco Central x IBGE e grava data/conferencia.json
//      npm run verificar -- --links     também testa se os links das fontes ainda respondem
//
// Sai com código 1 se houver erro: o build falha e o robô diário não publica os dados.

import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import {
  CONFERENCIAS_IBGE,
  conferirComIbge,
  urlSidra,
  verificarConferencias,
  verificarFeitos,
  verificarFontes,
  verificarIndicadores,
  verificarPromessas,
} from "../src/lib/verificacao.ts";
import { BASE_3_MANDATO, FONTE_EC111, MANDATOS } from "../src/lib/mandatos.ts";

const args = new Set(process.argv.slice(2));
const hoje = new Date().toISOString().slice(0, 10);
const caminho = (nome) => fileURLToPath(new URL(`../data/${nome}`, import.meta.url));
const ler = async (nome, padrao) => {
  try {
    return JSON.parse(await readFile(caminho(nome), "utf8"));
  } catch (erro) {
    if (padrao !== undefined && erro.code === "ENOENT") return padrao;
    throw erro;
  }
};
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

const [indicadores, promessas, feitos, registro, conferencias] = await Promise.all([
  ler("indicadores.json"),
  ler("promessas.json"),
  ler("feitos.json"),
  ler("fontes.json"),
  ler("conferencia.json", { series: {} }),
]);
const mandatos = Object.values(MANDATOS);

const problemas = [
  ...verificarIndicadores(indicadores, { hoje, base: BASE_3_MANDATO }),
  ...verificarPromessas(promessas, mandatos, registro, hoje),
  ...verificarFeitos(feitos, mandatos, registro, hoje),
  ...verificarFontes(
    [...mandatos.map((m) => ({ onde: `mandato ${m.id}`, fonte: m.eleicao.fonte })), { onde: "EC 111/2021", fonte: FONTE_EC111 }],
    registro,
  ),
];

if (args.has("--online")) problemas.push(...(await conferirIbge()));
else problemas.push(...verificarConferencias(conferencias, indicadores, hoje));
if (args.has("--links")) problemas.push(...(await testarLinks()));

relatar();

// ---------------------------------------------------------------- IBGE

async function baixarSidra(url) {
  let ultimoErro;
  for (let tentativa = 1; tentativa <= 3; tentativa++) {
    try {
      const res = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(60_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const [cabecalho, ...linhas] = await res.json();
      // As dimensões vêm na ordem da URL; a do período é a que o cabeçalho chama de mês, trimestre ou ano.
      const dim = Object.keys(cabecalho).find((k) => /^D\dN$/.test(k) && /^(Mês|Trimestre|Trimestre Móvel|Ano)$/.test(cabecalho[k]));
      if (!dim) throw new Error("resposta do Sidra sem dimensão de período");
      const codigo = dim.replace(/N$/, "C");
      // "..." e "-" são dado inexistente.
      return new Map(linhas.map((l) => [l[codigo], /^-?\d/.test(l.V) ? Number(l.V) : null]));
    } catch (erro) {
      ultimoErro = erro;
      await esperar(2000 * tentativa);
    }
  }
  throw ultimoErro;
}

async function conferirIbge() {
  const saida = { series: { ...conferencias.series } };
  const achados = [];
  for (const c of CONFERENCIAS_IBGE) {
    const s = indicadores.series[c.serie];
    if (!s) continue;
    try {
      const r = conferirComIbge(c, s, await baixarSidra(urlSidra(c, s)));
      achados.push(...r.problemas);
      const ok = !r.problemas.some((p) => p.nivel === "erro") && r.conferidos === s.dados.length;
      // Só registra conferência completa e sem divergência; senão fica a anterior, com a data dela.
      if (ok) {
        saida.series[c.serie] = {
          conferido_em: new Date().toISOString(),
          fonte: `IBGE, tabela ${c.tabela} do Sidra`,
          url: `https://sidra.ibge.gov.br/tabela/${c.tabela}`,
          pontos: r.conferidos,
        };
      }
      console.log(`${ok ? "ok " : "ERRO"} ${c.serie.padEnd(18)} ${r.conferidos}/${s.dados.length} pontos conferidos com a tabela ${c.tabela}`);
    } catch (erro) {
      achados.push({
        nivel: "aviso",
        regra: "conferencia-ibge",
        onde: `série ${c.serie}`,
        mensagem: `não foi possível consultar o IBGE (${erro.message}).`,
      });
    }
  }
  await writeFile(caminho("conferencia.json"), JSON.stringify(saida, null, 2) + "\n", "utf8");
  return achados;
}

// ---------------------------------------------------------------- links

async function testarLinks() {
  const urls = [
    ...new Set([
      ...promessas.flatMap((p) => [p.origem, ...p.fontes]),
      ...feitos.flatMap((f) => f.fontes),
      ...mandatos.map((m) => m.eleicao.fonte),
      FONTE_EC111,
    ].map((f) => f.url)),
  ];
  const fora = [];
  let inacessiveis = 0;
  const fila = [...urls];
  async function trabalhador() {
    for (let url = fila.shift(); url; url = fila.shift()) {
      try {
        const res = await fetch(url, {
          redirect: "follow",
          headers: { "User-Agent": "radar-do-governo/1.0 (verificador de links)" },
          signal: AbortSignal.timeout(20_000),
        });
        await res.body?.cancel();
        // 404 e 410 dizem que a página não existe mais; 403 e 5xx costumam ser bloqueio de robô.
        if (res.status === 404 || res.status === 410) fora.push({ url, motivo: `HTTP ${res.status}` });
        else if (!res.ok) inacessiveis++;
      } catch {
        inacessiveis++;
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, trabalhador));
  console.log(`Links: ${urls.length} testados, ${fora.length} fora do ar, ${inacessiveis} sem resposta conclusiva (bloqueio ou tempo esgotado).`);
  return fora.map(({ url, motivo }) => ({
    nivel: "aviso",
    regra: "link-no-ar",
    onde: usosDe(url).join(", "),
    mensagem: `${url} respondeu ${motivo}.`,
  }));
}

function usosDe(url) {
  return [
    ...promessas.filter((p) => [p.origem, ...p.fontes].some((f) => f.url === url)).map((p) => `promessa ${p.id}`),
    ...feitos.filter((f) => f.fontes.some((x) => x.url === url)).map((f) => `feito ${f.id}`),
  ];
}

// ---------------------------------------------------------------- relatório

function relatar() {
  const erros = problemas.filter((p) => p.nivel === "erro");
  const avisos = problemas.filter((p) => p.nivel === "aviso");
  const linha = (p) => `${p.nivel === "erro" ? "ERRO " : "aviso"} [${p.regra}] ${p.onde}: ${p.mensagem}`;

  console.log(
    `\nVerificação de ${hoje}: ${Object.keys(indicadores.series).length} séries, ${promessas.length} promessas, ${feitos.length} feitos, ${registro.length} domínios cadastrados.`,
  );
  if (avisos.length) console.log(`\nPara revisar (não trava a publicação):\n${avisos.map(linha).join("\n")}`);
  if (erros.length) console.error(`\nTravam a publicação:\n${erros.map(linha).join("\n")}`);
  console.log(`\n${erros.length} erro(s), ${avisos.length} aviso(s).`);
  if (erros.length) process.exit(1);
}
