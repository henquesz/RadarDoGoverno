import Link from "next/link";
import { GlifoVoto } from "./GlifoVoto";
import { Etiqueta } from "./Etiqueta";
import { dataHora } from "@/lib/formato";
import type { ResumoVotacao } from "@/lib/votacoes";

export function ListaVotacoes({ votacoes, idAtual }: { votacoes: ResumoVotacao[]; idAtual: string }) {
  return (
    <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {votacoes.map((v) => {
        const atual = v.id === idAtual;
        return (
          <li key={v.id} className="flex">
            <Link
              href={v.href}
              aria-current={atual ? "page" : undefined}
              className={`flex w-full flex-col rounded-2xl border bg-surface p-5 text-ink no-underline transition-colors ${
                atual ? "border-ink shadow-[inset_0_0_0_1px_var(--ink)]" : "border-linha hover:border-linha-forte"
              }`}
            >
              <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
                {v.principal && <Etiqueta destaque>Principal</Etiqueta>}
                {v.aprovada !== null && <Etiqueta>{v.aprovada ? "Aprovada" : "Rejeitada"}</Etiqueta>}
                <time dateTime={v.data} className="tabular ml-auto font-mono text-xs text-muted">
                  {dataHora(v.data)}
                </time>
              </span>
              {v.objeto && (
                <span title={v.objeto} className="mt-3 line-clamp-3 font-semibold tracking-[-0.01em]">
                  {v.objeto}
                </span>
              )}
              <span className={`line-clamp-2 text-sm leading-relaxed text-ink-2 ${v.objeto ? "mt-1" : "mt-3"}`}>
                {v.descricao}
              </span>
              <span className="mt-auto flex flex-wrap gap-x-3 gap-y-1 pt-4 text-[13px] text-ink-2">
                <Contagem grupo="sim" rotulo="Sim" n={v.contagem.sim} />
                <Contagem grupo="nao" rotulo="Não" n={v.contagem.nao} />
                {v.contagem.outros > 0 && <Contagem grupo="outros" rotulo="Outros" n={v.contagem.outros} />}
                {atual && <span className="ml-auto font-medium text-ink">Você está vendo esta</span>}
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

function Contagem({ grupo, rotulo, n }: { grupo: "sim" | "nao" | "outros"; rotulo: string; n: number }) {
  return (
    <span className="flex items-center gap-1.5">
      <GlifoVoto grupo={grupo} tamanho={9} />
      {rotulo}
      <span className="tabular font-mono text-ink">{n}</span>
    </span>
  );
}
