"use server";

import { refresh } from "next/cache";
import { armazem } from "@/lib/admin/armazem";
import { entrar, exigirAdmin, sair } from "@/lib/admin/sessao";
import { ehTarefa, publicarFeito, publicarSite, rodarTarefa } from "@/lib/admin/tarefas";
import { AVALIACAO } from "@/lib/status";
import type { Avaliacao, Fonte } from "@/lib/tipos";

export type EstadoLogin = { erro?: string };

export async function acaoEntrar(_: EstadoLogin, form: FormData): Promise<EstadoLogin> {
  if (!(await entrar(String(form.get("senha") ?? "")))) return { erro: "Senha incorreta." };
  refresh();
  return {};
}

export async function acaoSair() {
  await sair();
  refresh();
}

export async function acaoRodar(id: string) {
  await exigirAdmin();
  if (!ehTarefa(id)) throw new Error(`Tarefa desconhecida: ${id}`);
  const resultado = await rodarTarefa(id);
  refresh();
  return resultado;
}

export async function acaoPublicarSite() {
  await exigirAdmin();
  return publicarSite();
}

export async function acaoDescartar(ids: string[]) {
  await exigirAdmin();
  await armazem().marcarNoticias(ids.map(String), "descartada");
  refresh();
}

export type EstadoFeito = { erros?: string[]; publicado?: { id: string; avisos: string[]; site: string } };

/** Fontes vêm marcadas na lista ("Título|URL") e, à mão, uma por linha ("Título | URL"). */
function lerFontes(form: FormData): Fonte[] {
  const marcadas = form.getAll("fonte").map(String);
  const extras = String(form.get("fontes_extra") ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const fontes = [...marcadas, ...extras].map((linha) => {
    const i = linha.lastIndexOf("|");
    return i < 0 ? { titulo: "", url: linha.trim() } : { titulo: linha.slice(0, i).trim(), url: linha.slice(i + 1).trim() };
  });
  return [...new Map(fontes.map((f) => [f.url, f])).values()];
}

export async function acaoPublicarFeito(_: EstadoFeito, form: FormData): Promise<EstadoFeito> {
  await exigirAdmin();
  const campo = (nome: string) => String(form.get(nome) ?? "").trim();
  const avaliacao = campo("avaliacao");
  if (!(avaliacao in AVALIACAO)) return { erros: ["Escolha a avaliação."] };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(campo("data"))) return { erros: ["Data inválida."] };

  const r = await publicarFeito({
    noticias: form.getAll("noticia").map(String),
    titulo: campo("titulo"),
    data: campo("data"),
    area: campo("area"),
    tipo: campo("tipo"),
    avaliacao: avaliacao as Avaliacao,
    resumo: campo("resumo"),
    a_favor: campo("a_favor"),
    contra: campo("contra"),
    fontes: lerFontes(form),
  });
  if (!r.ok) return { erros: r.erros };
  refresh();
  return { publicado: { id: r.id, avisos: r.avisos, site: r.site } };
}
