// O que o painel de admin e o cron rodam: baixar dados, conferir, gravar e publicar.
// Indicadores só são gravados se passarem no motor de verificação; feitos também.

import "server-only";
import { baixarIndicadores } from "../../../scripts/atualizar-indicadores.mjs";
import { baixarVotacoes } from "../../../scripts/atualizar-votacoes.mjs";
import { baixarSidra } from "../../../scripts/sidra.mjs";
import { conferencias as conferenciasDoBuild, feitos as feitosDoBuild, indicadores as indicadoresDoBuild, registroFontes } from "../dados";
import { BASE_3_MANDATO, LISTA_MANDATOS } from "../mandatos";
import type { Avaliacao, BaseVotacoes, Feito, Fonte, Indicadores } from "../tipos";
import { type Conferencias, type Problema, conferirComIbgeTudo, verificarFeitos, verificarIndicadores } from "../verificacao";
import { baseVotacoes } from "../votacoes";
import { type Execucao, armazem } from "./armazem";
import { coletarNoticias, normalizarUrl } from "./noticias";

export type IdTarefa = "noticias" | "indicadores" | "votacoes";

export const TAREFAS: { id: IdTarefa; nome: string; descricao: string }[] = [
  {
    id: "noticias",
    nome: "Notícias e atos oficiais",
    descricao: "Leis, decretos e MPs da API do Senado e notícias de 10 veículos e órgãos. Entram na fila abaixo; nada vai ao ar sem você publicar.",
  },
  {
    id: "indicadores",
    nome: "Indicadores econômicos",
    descricao: "12 séries do Banco Central, conferidas com o IBGE e pelo motor de verificação. Se reprovarem, nada é gravado.",
  },
  {
    id: "votacoes",
    nome: "Votações no Congresso",
    descricao: "Votações nominais das proposições acompanhadas, na Câmara e no Senado.",
  },
];

export const ehTarefa = (id: unknown): id is IdTarefa => TAREFAS.some((t) => t.id === id);

export type Resultado = Execucao & { detalhes: string[] };

/** Junta o andamento que os scripts escreveriam no terminal. */
function registro() {
  const linhas: string[] = [];
  const anotar = (...partes: unknown[]) => void linhas.push(partes.map(String).join(" "));
  return { linhas, log: { log: anotar, warn: anotar, error: anotar } };
}

const hoje = () => new Date().toISOString().slice(0, 10);
const listarErros = (ps: Problema[]) => ps.filter((p) => p.nivel === "erro").map((p) => `[${p.regra}] ${p.onde}: ${p.mensagem}`);

export async function rodarTarefa(id: IdTarefa): Promise<Resultado> {
  const a = armazem();
  const inicio = new Date().toISOString();
  const { linhas, log } = registro();
  let ok = true;
  let resumo = "";

  try {
    if (id === "noticias") {
      const conhecidas = await a.urlsConhecidas();
      // Notícia já citada num feito não volta para a fila.
      for (const f of [...feitosDoBuild, ...(await a.feitosPublicados())]) for (const fonte of f.fontes) conhecidas.add(normalizarUrl(fonte.url));
      const novas = await coletarNoticias({ registro: registroFontes, conhecidas, log });
      await a.adicionarNoticias(novas);
      const atos = novas.filter((n) => n.origem === "ato").length;
      resumo = `${novas.length} novos na fila (${atos} atos oficiais, ${novas.length - atos} notícias).`;
    }

    if (id === "indicadores") {
      const anterior = (await a.lerDados<Indicadores>("indicadores")) ?? indicadoresDoBuild;
      const { saida, falhas, total } = await baixarIndicadores(anterior, log);
      if (falhas === total) throw new Error("nenhuma série foi baixada.");
      const conf = await conferirComIbgeTudo(saida, (await a.lerDados<Conferencias>("conferencia")) ?? conferenciasDoBuild, baixarSidra);
      linhas.push(...conf.linhas);
      const erros = listarErros([...verificarIndicadores(saida, { hoje: hoje(), base: BASE_3_MANDATO }), ...conf.problemas]);
      if (erros.length > 0) {
        linhas.push(...erros);
        throw new Error(`reprovado pelo motor de verificação (${erros.length} erro(s)); os dados anteriores foram mantidos.`);
      }
      await a.gravarDados("indicadores", saida);
      await a.gravarDados("conferencia", conf.conferencias);
      resumo = `${total - falhas} de ${total} séries atualizadas, conferidas com o IBGE e aprovadas pelo motor.`;
    }

    if (id === "votacoes") {
      const anterior = (await a.lerDados<BaseVotacoes>("votacoes")) ?? baseVotacoes;
      const { saida, falhas, tentativas } = await baixarVotacoes(anterior, log);
      if (falhas === tentativas) throw new Error("nenhuma proposição foi baixada.");
      await a.gravarDados("votacoes", saida);
      resumo = `${saida.proposicoes.length} proposições, ${falhas} falha(s) em ${tentativas} consultas.`;
    }
  } catch (erro) {
    ok = false;
    resumo = `Falhou: ${erro instanceof Error ? erro.message : String(erro)}`;
  }

  const execucao: Execucao = { tarefa: id, inicio, fim: new Date().toISOString(), ok, resumo };
  await a.registrarExecucao(execucao);
  return { ...execucao, detalhes: linhas };
}

/** Dispara um deploy na Vercel, cujo build baixa do Supabase o que foi gravado. */
export async function publicarSite() {
  const hook = process.env.VERCEL_DEPLOY_HOOK_URL;
  if (!hook) {
    return armazem().modo === "local"
      ? "Modo local: o npm run dev já mostra os arquivos atualizados."
      : "Sem VERCEL_DEPLOY_HOOK_URL configurado: as mudanças só aparecem no próximo deploy.";
  }
  const res = await fetch(hook, { method: "POST", cache: "no-store" });
  if (!res.ok) throw new Error(`O deploy hook da Vercel respondeu ${res.status}.`);
  return "Deploy disparado na Vercel: o site atualiza em 1 a 2 minutos.";
}

// ---------------------------------------------------------------- feitos

export type EntradaFeito = {
  noticias: string[];
  titulo: string;
  data: string;
  area: string;
  tipo: string;
  avaliacao: Avaliacao;
  resumo: string;
  a_favor: string;
  contra: string;
  fontes: Fonte[];
};

function slug(t: string) {
  const s = t
    .toLocaleLowerCase("pt-BR")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  // Até 60 caracteres, sem cortar palavra no meio.
  return s.length <= 60 ? s : s.slice(0, 61).replace(/-[^-]*$/, "");
}

/**
 * Publica um feito a partir das notícias em análise. Passa pelo motor de verificação com as
 * mesmas regras do build: erro impede a publicação; aviso volta para quem está publicando.
 */
export async function publicarFeito(e: EntradaFeito): Promise<{ ok: true; id: string; avisos: string[]; site: string } | { ok: false; erros: string[] }> {
  const a = armazem();
  const existentes = new Map([...feitosDoBuild, ...(await a.feitosPublicados())].map((f) => [f.id, f]));
  const base = slug(e.titulo) || "feito";
  let id = base;
  for (let n = 2; existentes.has(id); n++) id = `${base}-${n}`;

  const feito: Feito = {
    id,
    data: e.data,
    titulo: e.titulo.trim(),
    resumo: e.resumo.trim(),
    area: e.area,
    tipo: e.tipo,
    avaliacao: e.avaliacao,
    a_favor: e.a_favor.trim(),
    contra: e.contra.trim(),
    fontes: e.fontes,
  };

  const problemas = verificarFeitos([feito], LISTA_MANDATOS, registroFontes, hoje());
  const frase = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  const erros = [
    ...(!feito.titulo || !feito.resumo ? ["Falta título ou resumo."] : []),
    ...problemas.filter((p) => p.nivel === "erro").map((p) => frase(p.mensagem)),
  ];
  if (erros.length > 0) return { ok: false, erros };

  await a.publicarFeito(feito);
  await a.marcarNoticias(e.noticias, "publicada", id);
  const site = await publicarSite();
  const avisos = problemas.filter((p) => p.nivel === "aviso").map((p) => frase(p.mensagem));
  return { ok: true, id, avisos, site };
}
