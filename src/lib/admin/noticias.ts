// Coleta de candidatos a feito: atos oficiais (leis, decretos e MPs, pela API do Senado) e
// notícias de fontes cadastradas em data/fontes.json. Nada aqui vai ao ar: os candidatos
// entram na fila do painel de admin e só viram feito quando alguém revisa e publica.

import "server-only";
import { createHash } from "node:crypto";
import { type RegistroFonte, classificarFonte } from "../verificacao";
import type { Noticia } from "./comum";

// ---------------------------------------------------------------- fontes

/** `nome` vai no título da fonte do feito ("g1: ..."). */
const FEEDS: { url: string; nome: string; tudoSobreOGoverno?: boolean }[] = [
  { url: "https://www.gov.br/planalto/pt-br/acompanhe-o-planalto/noticias/RSS", nome: "Planalto", tudoSobreOGoverno: true },
  { url: "https://agenciabrasil.ebc.com.br/rss/politica/feed.xml", nome: "Agência Brasil" },
  { url: "https://www.camara.leg.br/noticias/rss/ultimas-noticias", nome: "Agência Câmara" },
  { url: "https://www12.senado.leg.br/noticias/feed/todasnoticias/RSS", nome: "Agência Senado" },
  { url: "https://g1.globo.com/rss/g1/politica/", nome: "g1" },
  { url: "https://feeds.folha.uol.com.br/poder/rss091.xml", nome: "Folha de S.Paulo" },
  { url: "https://www.poder360.com.br/feed/", nome: "Poder360" },
  { url: "https://www.estadao.com.br/arc/outboundfeeds/feeds/rss/sections/politica/", nome: "Estadão" },
  { url: "https://www.metropoles.com/brasil/politica-brasil/feed", nome: "Metrópoles" },
  { url: "https://www.correiobraziliense.com.br/politica/rss.xml", nome: "Correio Braziliense" },
];

/** Tipos de norma na API de legislação do Senado e como aparecem nos feitos. */
const NORMAS: { tipo: string; rotulo: string }[] = [
  { tipo: "LEI", rotulo: "Lei" },
  { tipo: "LCP", rotulo: "Lei" },
  { tipo: "MPV", rotulo: "Medida provisória" },
  { tipo: "DEC", rotulo: "Decreto" },
  { tipo: "EMC", rotulo: "Emenda constitucional" },
];

// Atos de rotina que não são "feito do governo": créditos, nomes de vias, datas comemorativas,
// promulgação de tratados, estrutura de ministérios.
const ROTINA =
  /^(Abre|Reabre)\b|crédito (extraordinário|suplementar|especial)|^(Dá|Confere) (a )?denomina|^Denomina|^Inscreve|^Institui (o Dia|a Semana|o Mês|o Ano)|^Declara\b|^Confere (o )?título|^Promulga\b|^Dispõe sobre a execução|Estrutura Regimental|^Remaneja|cargos em comissão|^Altera o Anexo|^Convoca|^Revoga (o|os) Decreto|^Aprova o Estatuto|^Autoriza a doação/i;

// Notícia de imprensa só entra se trouxer alguém do governo federal fazendo algo concreto
// (sancionar, decretar, lançar, cortar...). Cobertura eleitoral e opinião ficam de fora.
const ATOR =
  /\b(Lula|governo federal|governo Lula|Planalto|presidente da República|Executivo federal|Esplanada|Minist[ée]rio d[aeo]s?|ministr[oa] d[aeo]s? (?!STF|Supremo|TCU|TSE)|Haddad|Alckmin|Casa Civil|Petrobras|BNDES|Ibama|INSS|Receita Federal|medida provisória)\b/i;
const ACAO =
  /\b(sancion\w+|vet(a|ou|ad[ao])|decret(o|a|ou)|medida provisória|lan[çc](a|ou|ad[ao]|amento)|anunci(a|ou|ad[ao])|institu(i|iu)|regulament\w+|assin(a|ou)|liber(a|ou|ação)|bloque(ia|ou|io)|cort(a|ou|e)|reajust\w+|isen(ta|tou|ção)|contingenci\w+|nomei(a|ou)|demit(e|iu)|exoner\w+|edital|leilão|concurso|programa|envi(a|ou) ao Congresso|prop(õe|ôs)|cri(a|ou)|ampli(a|ou)|suspend(e|eu)|revog(a|ou)|autoriz(a|ou)|inaugur(a|ou)|entreg(a|ou)|zer(a|ou)|ele(va|vou)|reduz(iu)?|aument(a|ou))\b/i;
const ELEICAO =
  /\b(eleiç\w*|eleit\w*|reeleiç\w*|reeleit\w*|candidat\w*|campanha|pesquisa eleitoral|turno|urnas?|apuração|votos válidos|AIJE|TSE)\b/i;

const sobreOGoverno = (t: string) => ATOR.test(t) && ACAO.test(t) && !ELEICAO.test(t);

const JANELA_DIAS = 14;

// ---------------------------------------------------------------- sugestões

const AREAS: [string, RegExp][] = [
  ["Impostos", /imposto|tribut|\bIR\b|IOF|isenção|Receita Federal/i],
  ["Previdência", /INSS|previd|aposentad/i],
  ["Saúde", /saúde|\bSUS\b|hospital|vacina|médic|Farmácia Popular|medicament/i],
  ["Educação", /educa|escola|ensino|universidad|Enem|Pé-de-Meia|professor/i],
  ["Segurança", /seguran|polícia|\bPF\b|crime|facç|presídio|armas?\b/i],
  ["Meio ambiente", /ambient|desmat|Amazônia|clima|Ibama|\bCOP\b|floresta|queimada/i],
  ["Trabalho", /trabalh|emprego|salário|\bCLT\b|6x1|aplicativo/i],
  ["Assistência social", /Bolsa Família|fome|assistência|\bBPC\b|Desenrola|vulnerab/i],
  ["Moradia", /Minha Casa|moradia|habita/i],
  ["Infraestrutura", /obra|rodovia|ferrovia|\bPAC\b|energia|saneamento|aeroporto|porto|petróleo|Petrobras/i],
  ["Relações exteriores", /Itamaraty|exterior|diplomac|Trump|\bEUA\b|tarifa|Mercosul|China|\bONU\b|embaixad/i],
  ["Economia", /econom|\bPIB\b|inflação|juros|Selic|dólar|Fazenda|crédito|dívida|fiscal|orçament|arcabouço/i],
];

const sugerirArea = (texto: string) => AREAS.find(([, re]) => re.test(texto))?.[0] ?? "Outra";

// ---------------------------------------------------------------- leitura de RSS

const ENTIDADES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function textoLimpo(bruto: string | undefined) {
  if (!bruto) return "";
  return bruto
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e: string) =>
      e[0] === "#" ? String.fromCodePoint(parseInt(e.slice(e[1] === "x" ? 2 : 1), e[1] === "x" ? 16 : 10)) : ENTIDADES[e] ?? m,
    )
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const tag = (bloco: string, nome: string) =>
  bloco.match(new RegExp(`<${nome}(?:\\s[^>]*)?>([\\s\\S]*?)</${nome}>`, "i"))?.[1];

/** Itens de RSS 2.0, RSS 1.0 (RDF, como o do Planalto) ou Atom. */
export function lerFeed(xml: string) {
  return (xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/g) ?? []).map((b) => ({
    titulo: textoLimpo(tag(b, "title")),
    link: textoLimpo(tag(b, "link")) || (b.match(/<link[^>]*href="([^"]+)"/)?.[1] ?? b.match(/rdf:about="([^"]+)"/)?.[1] ?? ""),
    data: textoLimpo(tag(b, "pubDate") ?? tag(b, "dc:date") ?? tag(b, "published") ?? tag(b, "updated")),
    resumo: textoLimpo(tag(b, "description") ?? tag(b, "summary")),
  }));
}

function dataIso(texto: string) {
  const br = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (br) return `${br[3]}-${br[2]}-${br[1]}`;
  const t = Date.parse(texto);
  return Number.isNaN(t) ? "" : new Date(t).toISOString().slice(0, 10);
}

/**
 * URL sem parâmetros de rastreio, para não duplicar a mesma notícia. Desfaz redirecionadores
 * de feed ("redir.folha.com.br/...*https://www1.folha.uol.com.br/...") para a fonte ser a real.
 */
export function normalizarUrl(url: string) {
  const real = url.trim().match(/\*(https?:\/\/.+)$/)?.[1] ?? url.trim();
  try {
    const u = new URL(real);
    u.hash = "";
    for (const p of [...u.searchParams.keys()]) if (/^(utm_|fbclid|gclid|ref$|origem)/i.test(p)) u.searchParams.delete(p);
    return u.toString();
  } catch {
    return real;
  }
}

export const idDaUrl = (url: string) => createHash("sha1").update(normalizarUrl(url)).digest("hex").slice(0, 12);

const resumir = (texto: string, max = 420) => (texto.length > max ? `${texto.slice(0, max).replace(/\s+\S*$/, "")}…` : texto);

async function obterTexto(url: string) {
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; radar-do-governo/1.0)", Accept: "application/rss+xml, application/xml, text/xml, */*" },
    signal: AbortSignal.timeout(25_000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  // Alguns feeds (Folha) ainda vêm em Latin-1: vale o charset do cabeçalho ou do <?xml ?>.
  const bytes = await res.arrayBuffer();
  const prologo = new TextDecoder("latin1").decode(bytes.slice(0, 200));
  const charset =
    res.headers.get("content-type")?.match(/charset=([\w-]+)/i)?.[1] ?? prologo.match(/encoding="([\w-]+)"/i)?.[1] ?? "utf-8";
  try {
    return new TextDecoder(charset).decode(bytes);
  } catch {
    return new TextDecoder("utf-8").decode(bytes);
  }
}

// ---------------------------------------------------------------- coleta

type Log = Pick<Console, "log" | "warn" | "error">;

async function coletarFeeds(registro: RegistroFonte[], desde: string, agora: string, log: Log) {
  const achadas: Noticia[] = [];
  for (const feed of FEEDS) {
    try {
      const itens = lerFeed(await obterTexto(feed.url));
      let aceitos = 0;
      for (const item of itens) {
        const url = normalizarUrl(item.link);
        const fonte = classificarFonte(url, registro);
        const data = dataIso(item.data) || agora.slice(0, 10);
        if (!item.titulo || !fonte || data < desde) continue;
        if (!feed.tudoSobreOGoverno && !sobreOGoverno(`${item.titulo} ${item.resumo}`)) continue;
        aceitos++;
        achadas.push({
          id: idDaUrl(url),
          url,
          titulo: item.titulo,
          resumo: resumir(item.resumo),
          fonte: feed.nome,
          tipo_fonte: fonte.tipo,
          origem: "noticia",
          tipo_sugerido: "Acontecimento",
          area_sugerida: sugerirArea(`${item.titulo} ${item.resumo}`),
          publicado_em: data,
          coletado_em: agora,
          status: "pendente",
        });
      }
      log.log(`ok  ${new URL(feed.url).hostname.padEnd(32)} ${aceitos} de ${itens.length} itens sobre o governo`);
    } catch (erro) {
      log.warn(`--  ${feed.url}: ${erro instanceof Error ? erro.message : erro}`);
    }
  }
  return achadas;
}

type DocumentoSenado = { id: string; normaNome: string; ementa: string; dataassinatura: string };

async function coletarAtos(registro: RegistroFonte[], desde: string, agora: string, log: Log) {
  const achados: Noticia[] = [];
  const anos = [...new Set([desde.slice(0, 4), agora.slice(0, 4)])];
  for (const { tipo, rotulo } of NORMAS) {
    for (const ano of anos) {
      try {
        const res = await fetch(`https://legis.senado.leg.br/dadosabertos/legislacao/lista?tipo=${tipo}&ano=${ano}`, {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(30_000),
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const docs: DocumentoSenado[] = [].concat(json?.ListaDocumento?.documentos?.documento ?? []);
        let aceitos = 0;
        for (const d of docs) {
          const data = dataIso(d.dataassinatura);
          if (data < desde || ROTINA.test(d.ementa)) continue;
          const url = `https://legis.senado.leg.br/norma/${d.id}`;
          const fonte = classificarFonte(url, registro);
          if (!fonte) continue;
          aceitos++;
          achados.push({
            id: idDaUrl(url),
            url,
            titulo: d.normaNome,
            resumo: resumir(textoLimpo(d.ementa)),
            fonte: "Senado Federal",
            tipo_fonte: fonte.tipo,
            origem: "ato",
            tipo_sugerido: rotulo,
            area_sugerida: sugerirArea(d.ementa),
            publicado_em: data,
            coletado_em: agora,
            status: "pendente",
          });
        }
        log.log(`ok  Senado: ${tipo} ${ano}`.padEnd(38) + ` ${aceitos} de ${docs.length} atos (sem os de rotina)`);
      } catch (erro) {
        log.warn(`--  Senado: ${tipo} ${ano}: ${erro instanceof Error ? erro.message : erro}`);
      }
    }
  }
  return achados;
}

/**
 * Busca atos e notícias dos últimos dias que ainda não estão na fila nem citados num feito.
 * `conhecidas`: URLs (normalizadas) já vistas.
 */
export async function coletarNoticias({
  registro,
  conhecidas,
  log = console,
}: {
  registro: RegistroFonte[];
  conhecidas: Set<string>;
  log?: Log;
}) {
  const agora = new Date().toISOString();
  const desde = new Date(Date.now() - JANELA_DIAS * 86_400_000).toISOString().slice(0, 10);
  const todas = [...(await coletarAtos(registro, desde, agora, log)), ...(await coletarFeeds(registro, desde, agora, log))];
  const vistas = new Set(conhecidas);
  const novas: Noticia[] = [];
  for (const n of todas) {
    if (vistas.has(n.url)) continue;
    vistas.add(n.url);
    novas.push(n);
  }
  return novas;
}

// ---------------------------------------------------------------- agrupamento

const PALAVRAS_VAZIAS = new Set(
  "a o as os de da do das dos e em no na nos nas um uma para por com sem que se ao à é diz após sobre mais contra entre como".split(" "),
);

const palavras = (t: string) =>
  new Set(
    t
      .toLocaleLowerCase("pt-BR")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .split(/[^a-z0-9]+/)
      .filter((p) => p.length > 2 && !PALAVRAS_VAZIAS.has(p)),
  );

/** Outras notícias da fila sobre o mesmo assunto (título parecido, até 3 dias de distância). */
export function parecidas(alvo: Noticia, fila: Noticia[]) {
  const a = palavras(alvo.titulo);
  return fila.filter((n) => {
    if (n.id === alvo.id || n.fonte === alvo.fonte) return false;
    if (Math.abs(Date.parse(n.publicado_em) - Date.parse(alvo.publicado_em)) > 3 * 86_400_000) return false;
    const b = palavras(n.titulo);
    const comuns = [...a].filter((p) => b.has(p)).length;
    return comuns >= 3 && comuns / Math.min(a.size, b.size) >= 0.5;
  });
}
