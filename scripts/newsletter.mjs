// Monta a edição semanal da newsletter (src/lib/newsletter.ts) e a envia pelo Resend.
//
// Uso: npm run newsletter                          grava a prévia do e-mail em HTML e mostra onde
//      npm run newsletter -- --teste voce@email    manda a edição só para esse endereço
//      npm run newsletter -- --enviar              manda para todos os inscritos e grava a edição em
//                                                   data/newsletter.json, que é a base da próxima
//
// Variáveis: SITE_URL, o endereço público do site (links e logotipo do e-mail), e, para enviar,
// RESEND_API_KEY, RESEND_SEGMENT_ID e NEWSLETTER_REMETENTE (veja src/lib/resend.ts).

import { readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { LINK_CANCELAR, htmlDaEdicao, montarEdicao } from "../src/lib/newsletter.ts";
import { enviarEmail, transmitir } from "../src/lib/resend.ts";
import { EM_BREVE } from "../src/lib/em-breve.ts";

const args = process.argv.slice(2);
const enviar = args.includes("--enviar");
// Newsletter ainda fora do ar: o envio semanal termina sem erro e sem mandar nada.
// A prévia e o --teste continuam funcionando, para preparar a estreia.
if (enviar && EM_BREVE.newsletter) {
  console.log("Newsletter marcada como em breve (src/lib/em-breve.ts): nada foi enviado.");
  process.exit(0);
}
const teste = args.includes("--teste") ? args[args.indexOf("--teste") + 1] : undefined;
if (args.includes("--teste") && !teste?.includes("@")) sair("Informe o e-mail depois de --teste.");

const caminho = (nome) => fileURLToPath(new URL(`../data/${nome}`, import.meta.url));
const ler = async (nome) => JSON.parse(await readFile(caminho(nome), "utf8"));

function sair(mensagem) {
  console.error(mensagem);
  process.exit(1);
}

// Data e hora de Brasília, não as do servidor (o GitHub Actions roda em UTC).
const agora = new Date();
const emBrasilia = (opcoes) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", ...opcoes }).format(agora);
const hoje = emBrasilia({ year: "numeric", month: "2-digit", day: "2-digit" });
const hora = Number(emBrasilia({ hour: "2-digit", hourCycle: "h23" }));

const site = (process.env.SITE_URL ?? "").replace(/\/$/, "");
if ((enviar || teste) && !site) sair("Defina SITE_URL com o endereço público do site, como https://radardogoverno.com.br.");

const [indicadores, promessas, feitos, votacoes, transparencia, arquivo] = await Promise.all([
  ler("indicadores.json"),
  ler("promessas.json"),
  ler("feitos.json"),
  ler("votacoes.json"),
  ler("transparencia.json"),
  ler("newsletter.json"),
]);

if (enviar && arquivo.edicoes.some((e) => e.data === hoje)) {
  console.log(`A edição de ${hoje} já foi enviada.`);
  process.exit(0);
}

const edicao = montarEdicao(
  { indicadores, promessas, feitos, votacoes, transparencia },
  { data: hoje, hora, anterior: arquivo.edicoes.filter((e) => e.data < hoje).at(-1) },
);
const html = htmlDaEdicao(edicao, { site: site || "http://localhost:3000", versao: "email" });

console.log(`Edição nº ${edicao.numero}, de ${hoje}: o que aconteceu depois de ${edicao.desde}`);
console.log(`Assunto: ${edicao.assunto}`);
for (const b of edicao.blocos) console.log(`  · ${b.titulo}`);

if (enviar) {
  const { id } = await transmitir({ nome: `Newsletter nº ${edicao.numero} (${hoje})`, assunto: edicao.assunto, html });
  arquivo.edicoes.push(edicao);
  await writeFile(caminho("newsletter.json"), JSON.stringify(arquivo, null, 2) + "\n", "utf8");
  console.log(`\nEnviada (broadcast ${id}) e gravada em data/newsletter.json.`);
} else if (teste) {
  // Fora de um broadcast o Resend não troca o link de cancelar: no teste, ele leva à página da newsletter.
  const { id } = await enviarEmail(teste, `[Teste] ${edicao.assunto}`, html.replaceAll(LINK_CANCELAR, `${site}/newsletter`));
  console.log(`\nTeste enviado para ${teste} (e-mail ${id}).`);
} else {
  const saida = join(tmpdir(), `radar-newsletter-${hoje}.html`);
  await writeFile(saida, html, "utf8");
  console.log(`\nPrévia gravada em ${saida}`);
}
