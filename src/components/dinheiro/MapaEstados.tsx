"use client";

import { type PointerEvent, useRef, useState } from "react";
import { ESCALA_MAPA, faixaDe, mapaUF } from "@/lib/dinheiro";

type Props = {
  valores: Record<string, number>;
  limites: number[];
  formatar: (v: number) => string;
  /** Texto da legenda, ex.: "Repasses por habitante". */
  titulo: string;
  selecionado: string | null;
  aoSelecionar: (uf: string | null) => void;
};

const SEM_DADO = "#e6e6e0";

export function MapaEstados({ valores, limites, formatar, titulo, selecionado, aoSelecionar }: Props) {
  const caixa = useRef<HTMLDivElement>(null);
  const [dica, setDica] = useState<{ uf: string; x: number; y: number } | null>(null);
  const [foco, setFoco] = useState<string | null>(null);
  const cor = (uf: string) => {
    const v = valores[uf] ?? 0;
    return v > 0 ? ESCALA_MAPA[faixaDe(v, limites)] : SEM_DADO;
  };
  const escuro = (uf: string) => (valores[uf] ?? 0) > 0 && faixaDe(valores[uf], limites) >= 3;
  const destaque = dica?.uf ?? foco ?? selecionado;
  const estado = (uf: string) => mapaUF.ufs.find((u) => u.uf === uf);

  const moverDica = (uf: string, e: PointerEvent) => {
    const r = caixa.current?.getBoundingClientRect();
    if (r) setDica({ uf, x: e.clientX - r.left, y: e.clientY - r.top });
  };

  return (
    <figure className="m-0">
      <div ref={caixa} className="relative">
        <svg
          viewBox={`0 0 ${mapaUF.largura} ${mapaUF.altura}`}
          className="mx-auto block h-auto w-full max-w-[620px]"
          role="group"
          aria-label={`Mapa do Brasil por estado: ${titulo}. Os mesmos números estão na tabela abaixo.`}
        >
          {mapaUF.ufs.map((u) => (
            <path
              key={u.uf}
              d={u.d}
              fill={cor(u.uf)}
              stroke="#fff"
              strokeWidth={1.5}
              strokeLinejoin="round"
              tabIndex={0}
              role="button"
              aria-pressed={selecionado === u.uf}
              aria-label={`${u.nome}: ${valores[u.uf] ? formatar(valores[u.uf]) : "sem dado"}`}
              className="cursor-pointer outline-none"
              onPointerMove={(e) => moverDica(u.uf, e)}
              onPointerLeave={() => setDica(null)}
              onFocus={() => setFoco(u.uf)}
              onBlur={() => setFoco(null)}
              onClick={() => aoSelecionar(selecionado === u.uf ? null : u.uf)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  aoSelecionar(selecionado === u.uf ? null : u.uf);
                }
              }}
            />
          ))}
          {/* Contorno do estado em foco por cima dos vizinhos, para não sumir sob as bordas brancas. */}
          {destaque && (
            <path
              d={estado(destaque)?.d}
              fill="none"
              stroke="var(--ink)"
              strokeWidth={3}
              strokeLinejoin="round"
              pointerEvents="none"
            />
          )}
          {mapaUF.ufs.map(
            (u) =>
              u.rotulo && (
                <text
                  key={u.uf}
                  x={u.rotulo.x}
                  y={u.rotulo.y}
                  dy="0.35em"
                  textAnchor="middle"
                  pointerEvents="none"
                  fontSize={20}
                  fontWeight={600}
                  fill={escuro(u.uf) ? "#fff" : "var(--ink)"}
                  style={{ fontFamily: "var(--font-jetbrains), ui-monospace, monospace" }}
                >
                  {u.uf}
                </text>
              ),
          )}
        </svg>

        {dica && (
          <div
            className="pointer-events-none absolute z-10 rounded-lg bg-ink px-3 py-2 text-sm whitespace-nowrap text-white shadow-lg"
            style={{ left: dica.x + 14, top: dica.y + 14 }}
          >
            <p className="text-[11px] text-white/60">{estado(dica.uf)?.nome}</p>
            <p className="tabular font-mono font-medium">{valores[dica.uf] ? formatar(valores[dica.uf]) : "sem dado"}</p>
          </div>
        )}
      </div>

      <figcaption className="mt-4">
        <p className="mb-2 text-[13px] font-medium text-ink-2">{titulo}</p>
        <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-2">
          {ESCALA_MAPA.map((c, i) => (
            <li key={c} className="flex items-center gap-1.5">
              <span aria-hidden className="h-2.5 w-5 rounded-[3px]" style={{ background: c }} />
              <span className="tabular font-mono">
                {i === 0
                  ? `até ${formatar(limites[0] ?? 0)}`
                  : i === ESCALA_MAPA.length - 1
                    ? `${formatar(limites[i - 1] ?? 0)} ou mais`
                    : `${formatar(limites[i - 1] ?? 0)} a ${formatar(limites[i] ?? 0)}`}
              </span>
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}
