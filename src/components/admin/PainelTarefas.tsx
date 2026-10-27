"use client";

import { useState } from "react";
import { acaoPublicarSite, acaoRodar } from "@/app/admin/acoes";
import type { Execucao } from "@/lib/admin/armazem";
import type { IdTarefa, Resultado } from "@/lib/admin/tarefas";

type Props = {
  tarefas: { id: IdTarefa; nome: string; descricao: string }[];
  ultimas: Record<string, Execucao | undefined>;
  modo: "local" | "supabase";
};

const quando = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" }).format(new Date(iso));

export function PainelTarefas({ tarefas, ultimas, modo }: Props) {
  const [rodando, setRodando] = useState<IdTarefa | null>(null);
  const [resultados, setResultados] = useState<Partial<Record<IdTarefa, Resultado>>>({});
  const [publicacao, setPublicacao] = useState<string>();

  async function rodar(ids: IdTarefa[]) {
    setPublicacao(undefined);
    let mudouDados = false;
    for (const id of ids) {
      setRodando(id);
      try {
        const r = await acaoRodar(id);
        setResultados((antes) => ({ ...antes, [id]: r }));
        if (r.ok && id !== "noticias") mudouDados = true;
      } catch (erro) {
        const agora = new Date().toISOString();
        const resumo = `Falhou: ${erro instanceof Error ? erro.message : String(erro)}`;
        setResultados((antes) => ({ ...antes, [id]: { tarefa: id, inicio: agora, fim: agora, ok: false, resumo, detalhes: [] } }));
      }
    }
    setRodando(null);
    // Dados novos só aparecem no site no ar depois de um deploy.
    if (mudouDados && modo === "supabase") await publicar();
  }

  async function publicar() {
    try {
      setPublicacao(await acaoPublicarSite());
    } catch (erro) {
      setPublicacao(`Falhou: ${erro instanceof Error ? erro.message : String(erro)}`);
    }
  }

  return (
    <div className="space-y-4">
      <ul className="divide-y divide-linha overflow-hidden rounded-2xl border border-linha bg-surface">
        {tarefas.map((t) => {
          const r = resultados[t.id];
          const ultima = r ?? ultimas[t.id];
          return (
            <li key={t.id} className="grid gap-3 p-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
              <div className="min-w-0">
                <p className="text-[16px] font-semibold text-ink">{t.nome}</p>
                <p className="mt-1 text-sm leading-relaxed text-ink-2">{t.descricao}</p>
                <p className="mt-2 text-[13px]" aria-live="polite">
                  {rodando === t.id ? (
                    <span className="text-ink">Rodando… pode levar alguns minutos.</span>
                  ) : ultima ? (
                    <span className={ultima.ok ? "text-ink-2" : "text-delta-bad"}>
                      <span className="tabular font-mono text-muted">{quando(ultima.inicio)}</span> · {ultima.resumo}
                    </span>
                  ) : (
                    <span className="text-muted">Nunca rodou por aqui.</span>
                  )}
                </p>
                {r && r.detalhes.length > 0 && (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-[13px] text-ink-2">Ver o andamento ({r.detalhes.length} linhas)</summary>
                    <pre className="mt-2 max-h-64 overflow-auto rounded-xl bg-surface-2 p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap text-ink-2">
                      {r.detalhes.join("\n")}
                    </pre>
                  </details>
                )}
              </div>
              <button
                type="button"
                onClick={() => rodar([t.id])}
                disabled={rodando !== null}
                className="justify-self-start rounded-full border border-linha-forte px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-surface-2 disabled:opacity-50"
              >
                Rodar agora
              </button>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <button
          type="button"
          onClick={() => rodar(tarefas.map((t) => t.id))}
          disabled={rodando !== null}
          className="rounded-full bg-ink px-6 py-3 text-[15px] font-semibold text-white transition-opacity hover:opacity-85 disabled:opacity-50"
        >
          {rodando ? "Rodando…" : "Rodar tudo"}
        </button>
        {modo === "supabase" && (
          <button
            type="button"
            onClick={publicar}
            disabled={rodando !== null}
            className="text-[15px] font-medium text-ink underline decoration-[var(--border-strong)] underline-offset-[3px] disabled:opacity-50"
          >
            Publicar no site agora
          </button>
        )}
        {publicacao && (
          <p className="text-sm text-ink-2" aria-live="polite">
            {publicacao}
          </p>
        )}
      </div>
    </div>
  );
}
