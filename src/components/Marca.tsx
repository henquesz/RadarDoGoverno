/** Logotipo: um olho de Hórus simplificado, com a pupila no azul do site. */
export function Marca({ tamanho = 24 }: { tamanho?: number }) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 32 32"
      fill="none"
      stroke="var(--ink)"
      strokeWidth={2.1}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="shrink-0"
    >
      <path d="M4.5 9.5C10.5 5.6 19.5 5 27.5 8.2" />
      <path d="M5.5 15.2C10 10.6 18 10.2 23.6 14.2H28.2" />
      <path d="M5.5 15.2C10.6 18.8 18.2 18.6 23.6 14.2" />
      <circle cx="14.6" cy="14.3" r="2.4" fill="var(--st-cumprida)" stroke="none" />
      <path d="M11.6 18.2L10.4 26.2" />
      <path d="M17.2 18.1C18.4 21.9 21.1 24.9 24.4 24.9C27 24.9 27.8 22 25.7 21.1C24.2 20.5 22.8 21.8 23.6 23.1" />
    </svg>
  );
}
