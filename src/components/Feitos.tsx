"use client";

import { type ReactNode, useMemo, useState } from "react";
import { ListaFontes } from "./ListaFontes";
import { GlifoStatus, Selo, TagVerificada } from "./Selo";
import { dataCurta } from "@/lib/formato";
import { AVALIACAO, ORDEM_AVALIACAO } from "@/lib/status";
import type { Avaliacao, Feito } from "@/lib/tipos";

export function Feitos({ feitos }: { feitos: Feito[] }) {
  const [avaliacao, setAvaliacao] = useState<Avaliacao | "todos">("todos");
  const [area, setArea] = useState("todas");

  const areas = useMemo(() => [...new Set(feitos.map((f) => f.area))].sort(), [feitos]);
  const contagem = useMemo(
    () => ORDEM_AVALIACAO.map((a) => ({ avaliacao: a, total: feitos.filter((f) => f.avaliacao === a).length })),
    [feitos],
  );

  const visiveis = feitos.filter(
    (f) => (avaliacao === "todos" || f.avaliacao === avaliacao) && (area === "todas" || f.area === area),
  );

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-linha pb-4">
        <div role="group" aria-label="Filtrar por avaliação" className="flex flex-wrap gap-x-5 gap-y-2">
          <BotaoFiltro ativo={avaliacao === "todos"} aoClicar={() => setAvaliacao("todos")}>
            Todos <Contagem n={feitos.length} />
          </BotaoFiltro>
          {contagem.map(({ avaliacao: a, total }) => (
            <BotaoFiltro key={a} ativo={avaliacao === a} aoClicar={() => setAvaliacao(avaliacao === a ? "todos" : a)}>
              <GlifoStatus glifo={AVALIACAO[a].glifo} cor={AVALIACAO[a].cor} />
              {AVALIACAO[a].rotulo} <Contagem n={total} />
            </BotaoFiltro>
          ))}
        </div>
        <select
          aria-label="Filtrar por área"
          value={area}
          onChange={(e) => setArea(e.target.value)}
          className="h-10 rounded-full border border-linha-forte bg-surface pr-8 pl-4 text-sm text-ink"
        >
          <option value="todas">Todas as áreas</option>
          {areas.map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
        <p className="ml-auto text-sm text-muted" aria-live="polite">
          <span className="tabular font-mono text-ink">{visiveis.length}</span> de {feitos.length}
        </p>
      </div>

      <ol>
        {visiveis.map((f) => (
          <li
            key={f.id}
            id={`feito-${f.id}`}
            className="grid scroll-mt-24 gap-x-12 gap-y-3 border-b border-linha py-8 md:grid-cols-[150px_minmax(0,1fr)]"
          >
            <div className="flex items-baseline gap-3 md:block">
              <time dateTime={f.data} className="tabular font-mono text-sm text-ink">
                {dataCurta(f.data)}
              </time>
              <p className="text-[13px] text-muted md:mt-1.5">
                {f.tipo} · {f.area}
              </p>
            </div>
            <article>
              {f.verificada && (
                <div className="mb-3">
                  <TagVerificada />
                </div>
              )}
              <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
                <h3 className="max-w-2xl text-[19px] leading-snug font-semibold tracking-[-0.015em] text-ink">
                  {f.titulo}
                </h3>
                <Selo estilo={AVALIACAO[f.avaliacao]} />
              </div>
              <p className="mt-2.5 max-w-3xl text-[15px] leading-relaxed text-ink-2">{f.resumo}</p>
              <dl className="mt-6 grid gap-x-10 gap-y-5 sm:grid-cols-2">
                <div className="border-t border-linha-forte pt-3">
                  <dt className="text-[13px] font-semibold text-ink">A favor</dt>
                  <dd className="mt-1.5 text-[14.5px] leading-relaxed text-ink-2">{f.a_favor}</dd>
                </div>
                <div className="border-t border-linha-forte pt-3">
                  <dt className="text-[13px] font-semibold text-ink">Contra</dt>
                  <dd className="mt-1.5 text-[14.5px] leading-relaxed text-ink-2">{f.contra}</dd>
                </div>
              </dl>
              <div className="mt-5">
                <ListaFontes fontes={f.fontes} />
              </div>
            </article>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Contagem({ n }: { n: number }) {
  return <span className="tabular font-mono text-xs text-muted">{n}</span>;
}

function BotaoFiltro({ ativo, aoClicar, children }: { ativo: boolean; aoClicar: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={aoClicar}
      aria-pressed={ativo}
      className={`relative flex items-center gap-1.5 py-2 text-sm transition-colors ${
        ativo ? "font-medium text-ink" : "text-ink-2 hover:text-ink"
      }`}
    >
      {children}
      {ativo && <span aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-ink" />}
    </button>
  );
}
