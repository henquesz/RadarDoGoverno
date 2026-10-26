import type { EstiloSelo, Glifo } from "@/lib/status";

/** Selo de status: glifo (forma + cor) e rótulo, para nunca depender só da cor. */
export function Selo({ estilo, tamanho = "md" }: { estilo: EstiloSelo; tamanho?: "sm" | "md" }) {
  const pequeno = tamanho === "sm";
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 font-medium whitespace-nowrap text-ink ${
        pequeno ? "text-xs" : "text-[13px]"
      }`}
    >
      <GlifoStatus glifo={estilo.glifo} cor={estilo.cor} tamanho={pequeno ? 10 : 12} />
      {estilo.rotulo}
    </span>
  );
}

export function GlifoStatus({ glifo, cor, tamanho = 12 }: { glifo: Glifo; cor: string; tamanho?: number }) {
  const contorno = { fill: "none", stroke: cor, strokeWidth: 1.5 };
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 12 12" aria-hidden className="shrink-0">
      {glifo === "cheio" && <rect x="0.75" y="0.75" width="10.5" height="10.5" rx="2.75" fill={cor} />}
      {glifo === "metade" && (
        <>
          <rect x="1" y="1" width="10" height="10" rx="2.5" {...contorno} />
          <path d="M1 6H11V8.5A2.5 2.5 0 0 1 8.5 11H3.5A2.5 2.5 0 0 1 1 8.5Z" fill={cor} />
        </>
      )}
      {glifo === "ponto" && (
        <>
          <rect x="1" y="1" width="10" height="10" rx="2.5" {...contorno} />
          <rect x="4" y="4" width="4" height="4" rx="1" fill={cor} />
        </>
      )}
      {glifo === "vazio" && <rect x="1" y="1" width="10" height="10" rx="2.5" {...contorno} />}
      {glifo === "x" && (
        <>
          <rect x="0.75" y="0.75" width="10.5" height="10.5" rx="2.75" fill={cor} />
          <path d="M4 4L8 8M8 4L4 8" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
      {glifo === "tracejado" && (
        <rect x="1" y="1" width="10" height="10" rx="2.5" {...contorno} strokeDasharray="2.2 1.6" />
      )}
    </svg>
  );
}
