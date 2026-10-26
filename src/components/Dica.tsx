"use client";

import { type ReactNode, useId, useLayoutEffect, useRef, useState } from "react";

// Distância mínima entre o balão e a borda da tela.
const MARGEM = 12;

type Props = {
  titulo?: string;
  texto: string;
  children: ReactNode;
};

/**
 * Explicação curta sobre um elemento: aparece ao passar o mouse, ao focar com o teclado ou ao
 * tocar (no celular) e fecha com Esc. O balão abre acima e, perto das bordas, se ajusta para
 * não sair da tela. Complementa a página de metodologia, onde o mesmo texto está por extenso.
 */
export function Dica({ titulo, texto, children }: Props) {
  const id = useId();
  const [aberta, setAberta] = useState(false);
  const raiz = useRef<HTMLSpanElement>(null);
  const balao = useRef<HTMLSpanElement>(null);

  // Posiciona direto no DOM, antes da pintura, para o balão não aparecer fora do lugar.
  useLayoutEffect(() => {
    const alvo = raiz.current?.getBoundingClientRect();
    const b = balao.current;
    if (!aberta || !alvo || !b) return;
    const largura = b.offsetWidth;
    const centro = alvo.left + alvo.width / 2;
    const esquerda = Math.min(Math.max(centro - largura / 2, MARGEM), window.innerWidth - MARGEM - largura);
    b.style.left = `${esquerda - alvo.left}px`;
    // Sem espaço acima (topo da tela), abre embaixo.
    const embaixo = alvo.top < b.offsetHeight + MARGEM;
    b.style.top = embaixo ? "100%" : "";
    b.style.bottom = embaixo ? "" : "100%";
    b.style.padding = embaixo ? "8px 0 0" : "0 0 8px";
  }, [aberta]);

  return (
    <span
      ref={raiz}
      className="relative inline-flex"
      onMouseEnter={() => setAberta(true)}
      onMouseLeave={() => setAberta(false)}
      onFocus={() => setAberta(true)}
      onBlur={() => setAberta(false)}
      onKeyDown={(e) => {
        if (e.key === "Escape") setAberta(false);
      }}
    >
      <span tabIndex={0} aria-describedby={id} className="inline-flex cursor-help rounded-sm">
        {children}
      </span>
      {/*
        Fechado, fica fora do layout (display: none): invisível mas presente, empurraria a página para
        o lado nos selos perto da borda. Leitores de tela continuam lendo o texto pelo aria-describedby.
        O preenchimento transparente liga o balão ao elemento: o mouse pode ir até ele sem fechá-lo.
      */}
      <span
        ref={balao}
        id={id}
        role="tooltip"
        className={`absolute bottom-full left-0 z-30 w-max max-w-[17rem] pb-2 ${aberta ? "block" : "hidden"}`}
      >
        <span className="block rounded-lg bg-ink px-3 py-2 text-left text-[13px] leading-snug font-normal whitespace-normal text-white shadow-lg">
          {titulo && <span className="mb-0.5 block font-mono text-[11px] text-white/60">{titulo}</span>}
          {texto}
        </span>
      </span>
    </span>
  );
}
