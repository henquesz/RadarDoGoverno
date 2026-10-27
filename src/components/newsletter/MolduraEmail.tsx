"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Mostra uma edição como ela chega na caixa de entrada. O e-mail tem HTML e estilo próprios, por isso
 * vai num iframe, que cresce até a altura do conteúdo em vez de rolar por dentro.
 */
export function MolduraEmail({ src, titulo }: { src: string; titulo: string }) {
  const moldura = useRef<HTMLIFrameElement>(null);
  const observador = useRef<ResizeObserver | null>(null);
  const [altura, setAltura] = useState(2400);

  const medir = () => {
    const doc = moldura.current?.contentDocument;
    if (!doc?.body || doc.location.href === "about:blank") return;
    const ajustar = () => setAltura(doc.documentElement.scrollHeight);
    ajustar();
    observador.current?.disconnect();
    observador.current = new ResizeObserver(ajustar);
    observador.current.observe(doc.body);
  };

  useEffect(() => {
    // O iframe pode terminar de carregar antes da hidratação, sem disparar o onLoad do React.
    if (moldura.current?.contentDocument?.readyState === "complete") medir();
    return () => observador.current?.disconnect();
  }, []);

  return (
    <iframe
      ref={moldura}
      src={src}
      title={titulo}
      onLoad={medir}
      style={{ height: altura }}
      className="block w-full max-w-[680px] rounded-[28px] border border-linha bg-plane"
    />
  );
}
