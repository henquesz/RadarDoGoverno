// Roda antes do build (prebuild): traz do Supabase o que o painel de admin e o cron gravaram
// (indicadores, votações, conferência com o IBGE e feitos publicados) para data/, que o site lê.
// Depois disso o verificador confere tudo, como sempre.
//
// Sem a URL (SUPABASE_URL ou NEXT_PUBLIC_SUPABASE_URL) e a chave secreta (SUPABASE_SECRET_KEY ou
// SUPABASE_SERVICE_ROLE_KEY), não faz nada: o build usa os arquivos do repositório.
// Com eles, um erro de leitura derruba o build. É melhor manter no ar a versão anterior do site
// do que publicar dados velhos do repositório por cima dos que estão no banco.

import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { serializarVotacoes } from "./atualizar-votacoes.mjs";

const URL_SUPABASE = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL)?.replace(/\/$/, "");
const CHAVE = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const DATA = join(dirname(fileURLToPath(import.meta.url)), "..", "data");

if (!URL_SUPABASE || !CHAVE) {
  console.log("Sem Supabase configurado: o build usa os arquivos de data/ do repositório.");
  process.exit(0);
}

async function rest(caminho) {
  const res = await fetch(`${URL_SUPABASE}/rest/v1/${caminho}`, {
    headers: { apikey: CHAVE, Authorization: `Bearer ${CHAVE}` },
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`Supabase respondeu ${res.status} em ${caminho}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

const gravar = (nome, texto) => writeFile(join(DATA, nome), texto + "\n", "utf8");

for (const { chave, conteudo, atualizado_em } of await rest("dados?select=chave,conteudo,atualizado_em")) {
  if (!["indicadores", "votacoes", "conferencia"].includes(chave)) continue;
  await gravar(`${chave}.json`, chave === "votacoes" ? serializarVotacoes(conteudo) : JSON.stringify(conteudo, null, 2));
  console.log(`ok  ${chave.padEnd(12)} do Supabase (gravado em ${atualizado_em.slice(0, 16)})`);
}

// Feitos: os do repositório mais os publicados pelo painel; no mesmo id, vale o do painel.
const doRepositorio = JSON.parse(await readFile(join(DATA, "feitos.json"), "utf8"));
const doPainel = (await rest("feitos?select=conteudo&order=publicado_em")).map((f) => f.conteudo);
const feitos = [...new Map([...doRepositorio, ...doPainel].map((f) => [f.id, f])).values()];
await gravar("feitos.json", JSON.stringify(feitos, null, 2));
console.log(`ok  feitos       ${doRepositorio.length} do repositório + ${doPainel.length} do painel`);
