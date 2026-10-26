/** Logotipo: quatro peças do mosaico de promessas, uma delas entregue. */
export function Marca({ tamanho = 22 }: { tamanho?: number }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" aria-hidden className="shrink-0">
      <g transform="rotate(45 12 12)">
        <rect x="4" y="4" width="7" height="7" rx="2" fill="var(--st-cumprida)" />
        <rect x="13" y="4" width="7" height="7" rx="2" fill="var(--ink)" />
        <rect x="4" y="13" width="7" height="7" rx="2" fill="var(--ink)" />
        <rect x="13" y="13" width="7" height="7" rx="2" fill="none" stroke="var(--ink)" strokeWidth="1.6" />
      </g>
    </svg>
  );
}
