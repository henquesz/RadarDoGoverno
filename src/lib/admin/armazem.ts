// Onde o painel de admin guarda dados baixados, notícias em análise, feitos publicados e o
// histórico de execuções. Dois modos com a mesma interface:
//
// - local: arquivos de data/ (os mesmos que o site lê) e .admin/ (fila e histórico, fora do git).
//   É o modo de quem roda `npm run dev` sem configurar nada.
// - supabase: tabelas de supabase/schema.sql, via API REST, com a chave de serviço. É o modo
//   do site no ar: o build baixa o que estiver lá (scripts/baixar-dados.mjs).

import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { serializarVotacoes } from "../../../scripts/atualizar-votacoes.mjs";
import type { Feito } from "../tipos";
import type { Noticia, StatusNoticia } from "./comum";

export type ChaveDados = "indicadores" | "votacoes" | "conferencia";

export type Execucao = { tarefa: string; inicio: string; fim: string; ok: boolean; resumo: string };

export interface Armazem {
  modo: "local" | "supabase";
  lerDados<T>(chave: ChaveDados): Promise<T | undefined>;
  gravarDados(chave: ChaveDados, conteudo: unknown): Promise<void>;
  noticias(status?: StatusNoticia): Promise<Noticia[]>;
  urlsConhecidas(): Promise<Set<string>>;
  adicionarNoticias(novas: Noticia[]): Promise<void>;
  marcarNoticias(ids: string[], status: StatusNoticia, feitoId?: string): Promise<void>;
  /** Feitos publicados pelo painel (no modo local, todos os de data/feitos.json). */
  feitosPublicados(): Promise<Feito[]>;
  publicarFeito(feito: Feito): Promise<void>;
  registrarExecucao(e: Execucao): Promise<void>;
  execucoes(limite: number): Promise<Execucao[]>;
}

const HISTORICO_MAX = 200;

// A URL é pública (a mesma do NEXT_PUBLIC_SUPABASE_URL). A chave tem de ser a secreta
// (sb_secret_..., ou a service_role antiga): a publicável não passa pelo RLS das tabelas.
const urlSupabase = () => process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const chaveSupabase = () => process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

export function supabaseConfigurado() {
  return Boolean(urlSupabase() && chaveSupabase());
}

export function armazem(): Armazem {
  if (supabaseConfigurado()) return armazemSupabase(urlSupabase()!, chaveSupabase()!);
  // Na Vercel o disco é só leitura: sem Supabase, o painel não tem onde gravar.
  if (process.env.VERCEL) throw new Error("Configure NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY para usar o painel no site no ar.");
  return armazemLocal(process.cwd());
}

// ---------------------------------------------------------------- local

function armazemLocal(raiz: string): Armazem {
  const dados = (nome: string) => join(raiz, "data", nome);
  const admin = (nome: string) => join(raiz, ".admin", nome);
  const ler = <T>(arquivo: string, padrao: T): Promise<T> => readFile(arquivo, "utf8").then((t) => JSON.parse(t) as T, () => padrao);
  const gravar = async (arquivo: string, conteudo: unknown, texto?: string) => {
    await mkdir(join(arquivo, ".."), { recursive: true });
    await writeFile(arquivo, (texto ?? JSON.stringify(conteudo, null, 2)) + "\n", "utf8");
  };
  const fila = () => ler<Noticia[]>(admin("noticias.json"), []);

  return {
    modo: "local",
    lerDados: (chave) => ler(dados(`${chave}.json`), undefined),
    gravarDados: (chave, conteudo) =>
      gravar(dados(`${chave}.json`), conteudo, chave === "votacoes" ? serializarVotacoes(conteudo) : undefined),
    noticias: async (status) => (await fila()).filter((n) => !status || n.status === status),
    urlsConhecidas: async () => new Set((await fila()).map((n) => n.url)),
    adicionarNoticias: async (novas) => gravar(admin("noticias.json"), [...(await fila()), ...novas]),
    marcarNoticias: async (ids, status, feitoId) => {
      const lista = (await fila()).map((n) => (ids.includes(n.id) ? { ...n, status, feito_id: feitoId ?? n.feito_id } : n));
      await gravar(admin("noticias.json"), lista);
    },
    feitosPublicados: () => ler<Feito[]>(dados("feitos.json"), []),
    publicarFeito: async (feito) => {
      const feitos = await ler<Feito[]>(dados("feitos.json"), []);
      await gravar(dados("feitos.json"), [...feitos, feito]);
    },
    registrarExecucao: async (e) => {
      const lista = await ler<Execucao[]>(admin("execucoes.json"), []);
      await gravar(admin("execucoes.json"), [e, ...lista].slice(0, HISTORICO_MAX));
    },
    execucoes: async (limite) => (await ler<Execucao[]>(admin("execucoes.json"), [])).slice(0, limite),
  };
}

// ---------------------------------------------------------------- Supabase

function armazemSupabase(url: string, chave: string): Armazem {
  async function rest<T>(caminho: string, init: RequestInit & { prefer?: string } = {}): Promise<T> {
    const { prefer, ...resto } = init;
    const res = await fetch(`${url.replace(/\/$/, "")}/rest/v1/${caminho}`, {
      ...resto,
      cache: "no-store",
      headers: {
        apikey: chave,
        Authorization: `Bearer ${chave}`,
        "Content-Type": "application/json",
        ...(prefer ? { Prefer: prefer } : {}),
      },
    });
    if (!res.ok) throw new Error(`Supabase respondeu ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const texto = await res.text();
    return (texto ? JSON.parse(texto) : null) as T;
  }
  const lista = (ids: string[]) => `(${ids.map((i) => `"${i.replace(/"/g, "")}"`).join(",")})`;

  return {
    modo: "supabase",
    lerDados: async <T,>(c: ChaveDados) =>
      (await rest<{ conteudo: T }[]>(`dados?chave=eq.${c}&select=conteudo`))[0]?.conteudo,
    gravarDados: (c, conteudo) =>
      rest("dados", {
        method: "POST",
        prefer: "resolution=merge-duplicates",
        body: JSON.stringify({ chave: c, conteudo, atualizado_em: new Date().toISOString() }),
      }),
    noticias: (status) =>
      rest<Noticia[]>(`noticias?select=*&order=publicado_em.desc&limit=1000${status ? `&status=eq.${status}` : ""}`),
    urlsConhecidas: async () => new Set((await rest<{ url: string }[]>("noticias?select=url&limit=20000")).map((n) => n.url)),
    adicionarNoticias: async (novas) => {
      if (novas.length > 0)
        await rest("noticias?on_conflict=url", { method: "POST", prefer: "resolution=ignore-duplicates", body: JSON.stringify(novas) });
    },
    marcarNoticias: (ids, status, feitoId) =>
      rest(`noticias?id=in.${lista(ids)}`, {
        method: "PATCH",
        body: JSON.stringify(feitoId ? { status, feito_id: feitoId } : { status }),
      }),
    feitosPublicados: async () => (await rest<{ conteudo: Feito }[]>("feitos?select=conteudo&order=publicado_em")).map((f) => f.conteudo),
    publicarFeito: (feito) => rest("feitos", { method: "POST", body: JSON.stringify({ id: feito.id, conteudo: feito }) }),
    registrarExecucao: (e) => rest("execucoes", { method: "POST", body: JSON.stringify(e) }),
    execucoes: (limite) => rest<Execucao[]>(`execucoes?select=tarefa,inicio,fim,ok,resumo&order=inicio.desc&limit=${limite}`),
  };
}
