"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BarraStatus, type ContagemStatus } from "./BarraStatus";
import { ListaFontes } from "./ListaFontes";
import { GlifoStatus, Selo, TagVerificada } from "./Selo";
import { dataCurta } from "@/lib/formato";
import { ORDEM_STATUS, STATUS, contarStatus } from "@/lib/status";
import type { Promessa, StatusPromessa } from "@/lib/tipos";

type Relacionada = Pick<Promessa, "id" | "titulo" | "status" | "mandato">;

type Props = {
  promessas: Promessa[];
  /** Promessas de outro mandato citadas em `relacionada`, para comparar. */
  relacionadas: Record<string, Relacionada>;
};

const ordem = (s: StatusPromessa) => ORDEM_STATUS.indexOf(s);

export function Promessas({ promessas, relacionadas }: Props) {
  const [status, setStatus] = useState<StatusPromessa | "todos">("todos");
  const [area, setArea] = useState("todas");
  const [busca, setBusca] = useState("");

  const areas = useMemo(() => [...new Set(promessas.map((p) => p.area))].sort(), [promessas]);
  const contagem = useMemo(() => contarStatus(promessas), [promessas]);
  // Mesma ordem do placar e do mosaico: do mais entregue ao descumprido.
  const ordenadas = useMemo(
    () => [...promessas].sort((a, b) => ordem(a.status) - ordem(b.status) || a.area.localeCompare(b.area)),
    [promessas],
  );

  const termo = busca.trim().toLocaleLowerCase("pt-BR");
  const visiveis = ordenadas.filter(
    (p) =>
      (status === "todos" || p.status === status) &&
      (area === "todas" || p.area === area) &&
      (!termo || `${p.titulo} ${p.descricao} ${p.evidencia}`.toLocaleLowerCase("pt-BR").includes(termo)),
  );

  if (promessas.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-linha-forte px-6 py-10 text-center text-ink-2">
        As promessas deste mandato ainda estão sendo checadas.
      </p>
    );
  }

  const futuro = promessas.every((p) => p.status === "aguardando-posse");

  return (
    <div>
      {!futuro && <Placar contagem={contagem} total={promessas.length} selecionado={status} aoSelecionar={setStatus} />}

      <div className="mt-10 flex flex-wrap items-center gap-3 border-b border-linha pb-4">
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
        <input
          type="search"
          aria-label="Buscar promessa"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar, ex.: imposto de renda"
          className="h-10 min-w-0 flex-1 rounded-full border border-linha-forte bg-surface px-4 text-sm text-ink placeholder:text-muted sm:max-w-sm"
        />
        {(status !== "todos" || area !== "todas" || termo) && (
          <button
            type="button"
            onClick={() => {
              setStatus("todos");
              setArea("todas");
              setBusca("");
            }}
            className="text-sm text-ink-2 underline decoration-[var(--border-strong)] underline-offset-[3px] hover:text-ink"
          >
            Limpar filtros
          </button>
        )}
        <p className="ml-auto text-sm text-muted" aria-live="polite">
          <span className="tabular font-mono text-ink">{visiveis.length}</span> de {promessas.length}
        </p>
      </div>

      <div className="hidden grid-cols-2 gap-x-12 pt-5 pb-1 text-[13px] font-medium text-muted md:grid">
        <span>Prometido</span>
        <span className="pl-12">{futuro ? "Em que pé está" : "O que aconteceu"}</span>
      </div>

      {visiveis.length === 0 ? (
        <p className="py-10 text-ink-2">Nenhuma promessa com esses filtros.</p>
      ) : (
        <ul>
          {visiveis.map((p) => (
            <LinhaPromessa
              key={p.id}
              promessa={p}
              futuro={futuro}
              relacionada={p.relacionada ? relacionadas[p.relacionada] : undefined}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function Placar({
  contagem,
  total,
  selecionado,
  aoSelecionar,
}: {
  contagem: ContagemStatus[];
  total: number;
  selecionado: StatusPromessa | "todos";
  aoSelecionar: (s: StatusPromessa | "todos") => void;
}) {
  return (
    <div>
      <BarraStatus contagem={contagem} altura={14} />
      <ul
        className="mt-5 flex flex-wrap gap-px overflow-hidden rounded-2xl border border-linha bg-linha"
        aria-label={`Placar das ${total} promessas; clique para filtrar`}
      >
        {contagem.map(({ status, total: n }) => {
          const ativo = selecionado === status;
          return (
            <li key={status} className="flex flex-[1_1_150px]">
              <button
                type="button"
                onClick={() => aoSelecionar(ativo ? "todos" : status)}
                aria-pressed={ativo}
                className={`flex w-full flex-col items-start gap-3 p-4 text-left transition-colors ${
                  ativo ? "bg-ink text-white" : "bg-surface text-ink hover:bg-[#fafaf8]"
                }`}
              >
                <span className={`flex items-center gap-1.5 text-[13px] font-medium ${ativo ? "text-white" : "text-ink-2"}`}>
                  <GlifoStatus glifo={STATUS[status].glifo} cor={ativo ? "#fff" : STATUS[status].cor} />
                  {STATUS[status].rotulo}
                </span>
                <span className="flex items-baseline gap-2">
                  <span className="tabular font-mono text-[34px] leading-none font-medium tracking-[-0.04em]">{n}</span>
                  <span className={`tabular font-mono text-xs ${ativo ? "text-white/60" : "text-muted"}`}>
                    {Math.round((n / total) * 100)}%
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function LinhaPromessa({
  promessa: p,
  futuro,
  relacionada,
}: {
  promessa: Promessa;
  futuro: boolean;
  relacionada?: Relacionada;
}) {
  return (
    <li
      id={`promessa-${p.id}`}
      className="grid scroll-mt-24 gap-x-12 gap-y-5 border-b border-linha py-8 target:bg-[var(--wash)] md:grid-cols-2"
    >
      <div>
        {p.verificada && (
          <div className="mb-3">
            <TagVerificada />
          </div>
        )}
        <p className="text-[13px] text-muted md:hidden">Prometido · {p.area}</p>
        <p className="hidden text-[13px] text-muted md:block">{p.area}</p>
        <h3 className="mt-1.5 text-[19px] leading-snug font-semibold tracking-[-0.015em] text-ink">{p.titulo}</h3>
        <p className="mt-2.5 text-[15px] leading-relaxed text-ink-2">{p.descricao}</p>
        {p.origem && (
          <p className="mt-3 text-[13px] text-muted">
            Onde:{" "}
            <a href={p.origem.url} target="_blank" rel="noopener noreferrer" className="link-fino text-ink-2">
              {p.origem.titulo}
            </a>
          </p>
        )}
      </div>

      <div className="border-t border-dashed border-linha-forte pt-5 md:border-t-0 md:border-l md:border-solid md:border-linha md:pt-0 md:pl-12">
        <p className="mb-2 text-[13px] text-muted md:hidden">{futuro ? "Em que pé está" : "O que aconteceu"}</p>
        <Selo estilo={STATUS[p.status]} />
        <p className="mt-2.5 text-[15px] leading-relaxed text-ink">{p.evidencia}</p>
        {relacionada && (
          <p className="mt-3 text-sm text-ink-2">
            Já prometido em 2022:{" "}
            <Link href={`/mandato/${relacionada.mandato}#promessa-${relacionada.id}`} className="link-fino text-ink">
              {relacionada.titulo}
            </Link>{" "}
            <span className="inline-flex translate-y-0.5">
              <Selo estilo={STATUS[relacionada.status]} tamanho="sm" />
            </span>
          </p>
        )}
        <div className="mt-4 space-y-1">
          <ListaFontes fontes={p.fontes} />
          <p className="text-xs text-muted">
            Revisado em <span className="tabular font-mono">{dataCurta(p.atualizado_em)}</span>
          </p>
        </div>
      </div>
    </li>
  );
}
