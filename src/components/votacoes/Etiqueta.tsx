import type { ReactNode } from "react";

/** Etiqueta curta, ex.: "Votação nominal", "Principal". */
export function Etiqueta({ destaque, children }: { destaque?: boolean; children: ReactNode }) {
  return (
    <span
      className={`inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-semibold tracking-[0.04em] uppercase ${
        destaque ? "bg-ink text-white" : "bg-surface-2 text-ink-2"
      }`}
    >
      {children}
    </span>
  );
}
