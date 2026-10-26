"use client";

import { useSyncExternalStore } from "react";

const DIA_MS = 86_400_000;
// Posse às 15h de Brasília é detalhe de cerimônia; contamos em dias corridos (UTC-3).
const FUSO_BRASILIA_MS = -3 * 3_600_000;

const nada = () => () => {};
// O valor muda só uma vez por dia, então é estável entre renderizações.
const diaDeHoje = () => Math.floor((Date.now() + FUSO_BRASILIA_MS) / DIA_MS);
const semDia = () => null;

/** Dia atual (horário de Brasília); null no servidor, para não congelar a data no build. */
function useHoje() {
  return useSyncExternalStore(nada, diaDeHoje, semDia);
}

const diaDe = (iso: string) => Math.floor(Date.parse(`${iso}T00:00:00Z`) / DIA_MS);

export function ContagemPosse({ data }: { data: string }) {
  const hoje = useHoje();
  if (hoje === null) return <span className="text-ink-2">…</span>;
  const faltam = diaDe(data) - hoje;
  if (faltam > 1) return <>faltam {faltam} dias</>;
  if (faltam === 1) return <>falta 1 dia</>;
  if (faltam === 0) return <>é hoje</>;
  return <>mandato em curso</>;
}

/** Só o número de dias até `data` (0 se já passou). */
export function DiasAte({ data }: { data: string }) {
  const hoje = useHoje();
  if (hoje === null) return <>–</>;
  return <>{Math.max(diaDe(data) - hoje, 0)}</>;
}

export function ProgressoMandato({ inicio, fim }: { inicio: string; fim: string }) {
  const hoje = useHoje();
  const total = diaDe(fim) - diaDe(inicio);
  const passados = hoje === null ? null : Math.min(Math.max(hoje - diaDe(inicio), 0), total);
  const pct = passados === null ? 0 : (passados / total) * 100;
  const restantes = passados === null ? null : total - passados;

  return (
    <div>
      <div
        className="h-1 overflow-hidden rounded-full bg-[var(--grid)]"
        role="progressbar"
        aria-label="Tempo de mandato decorrido"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
      >
        <div className="h-full rounded-full bg-ink" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 flex justify-between text-[13px] text-ink-2">
        {restantes === null ? (
          <span> </span>
        ) : restantes > 0 ? (
          <>
            <span>
              <span className="tabular font-mono text-ink">{Math.round(pct)}%</span> do mandato decorrido
            </span>
            <span>
              <span className="tabular font-mono text-ink">{restantes}</span> dias restantes
            </span>
          </>
        ) : (
          <span>Mandato encerrado</span>
        )}
      </p>
    </div>
  );
}
