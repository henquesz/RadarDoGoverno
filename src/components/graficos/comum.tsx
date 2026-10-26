import type { ReactNode } from "react";

// Estilo comum dos gráficos: grade e eixos discretos, para os dados serem o destaque.
export const EIXO = {
  tick: { fill: "var(--muted)", fontSize: 11, fontFamily: "var(--font-jetbrains), ui-monospace, monospace" },
  tickLine: false,
  className: "tabular",
} as const;

export const GRADE = { stroke: "var(--grid)" } as const;

export const TOOLTIP_CURSOR = { stroke: "var(--axis)", strokeWidth: 1 };

/** Texto dos rótulos diretos no gráfico. */
export const ROTULO = { fontSize: 12, fontWeight: 500, fill: "var(--ink)", fontFamily: "var(--font-jetbrains), ui-monospace, monospace" } as const;

export function CaixaTooltip({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="rounded-lg bg-ink px-3 py-2 text-sm text-white shadow-lg">
      <p className="mb-1 font-mono text-[11px] text-white/60">{titulo}</p>
      <ul className="space-y-0.5">{children}</ul>
    </div>
  );
}

export function Legenda({ itens }: { itens: { nome: string; cor: string; forma: "linha" | "barra" }[] }) {
  return (
    <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink-2">
      {itens.map((i) => (
        <li key={i.nome} className="flex items-center gap-1.5">
          <span
            aria-hidden
            className={i.forma === "linha" ? "h-0.5 w-4 rounded-full" : "size-2.5 rounded-[3px]"}
            style={{ background: i.cor }}
          />
          {i.nome}
        </li>
      ))}
    </ul>
  );
}
