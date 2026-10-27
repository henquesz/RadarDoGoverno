"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type KeyboardEvent, type ReactNode, useEffect, useRef, useSyncExternalStore } from "react";
import { Marca } from "../Marca";
import { ROTAS_LIVRES, aceitarTermos, aceitoAgora, assinarTermos } from "@/lib/termos";

const noServidor = () => null;

/**
 * Pede o aceite dos termos de uso antes de mostrar o site. O aviso sai no HTML do servidor;
 * para quem já aceitou, o script do <head> marca o <html> e o CSS o esconde antes de pintar.
 */
export function PortaoTermos({ children }: { children: ReactNode }) {
  const caminho = usePathname();
  const aceito = useSyncExternalStore(assinarTermos, aceitoAgora, noServidor);
  const livre = ROTAS_LIVRES.includes(caminho);

  return (
    <>
      {/* Inerte só quando já sabemos que não houve aceite, para não travar quem aceitou antes da hidratação. */}
      <div inert={!livre && aceito === false} className="flex min-h-full flex-1 flex-col">
        {children}
      </div>
      {!livre && aceito !== true && <AvisoTermos />}
    </>
  );
}

const RESUMO = [
  "Não temos vínculo com partidos, candidatos, governos ou grupos políticos, e não tomamos lado.",
  "Reunimos o que circula na imprensa e nos dados oficiais. Checamos e citamos a fonte de cada informação, mas podemos errar: a fonte original vale mais do que o nosso resumo.",
  "Gastos, repasses e votações vêm direto das bases públicas do governo federal e do Congresso.",
  "Não pedimos cadastro. O único dado pessoal que recebemos é o e-mail de quem assina a newsletter; fora isso, só guardamos a sua resposta a este aviso, neste navegador.",
];

function AvisoTermos() {
  const router = useRouter();
  const caixa = useRef<HTMLDivElement>(null);
  const botaoAceitar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    botaoAceitar.current?.focus();
    const html = document.documentElement;
    const antes = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = antes;
    };
  }, []);

  // Mantém o Tab dentro do aviso. Esc não fecha: é preciso escolher.
  const prenderFoco = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab") return;
    const focaveis = caixa.current?.querySelectorAll<HTMLElement>("a[href], button");
    if (!focaveis?.length) return;
    const primeiro = focaveis[0];
    const ultimo = focaveis[focaveis.length - 1];
    if (e.shiftKey && document.activeElement === primeiro) {
      e.preventDefault();
      ultimo.focus();
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault();
      primeiro.focus();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[rgba(12,19,34,0.3)] p-3 backdrop-blur-md sm:items-center sm:p-6 [:root[data-termos=aceitos]_&]:hidden">
      <div
        ref={caixa}
        role="dialog"
        aria-modal="true"
        aria-labelledby="termos-titulo"
        aria-describedby="termos-resumo"
        onKeyDown={prenderFoco}
        className="max-h-[calc(100dvh-24px)] w-full max-w-lg overflow-y-auto rounded-[28px] bg-surface p-7 shadow-[0_30px_80px_rgba(12,19,34,0.28)] sm:p-9"
      >
        <Marca tamanho={34} />
        <h2 id="termos-titulo" className="mt-5 text-[28px] leading-tight font-medium tracking-[-0.03em] text-ink">
          Termos de uso
        </h2>
        <p id="termos-resumo" className="mt-3 text-[15px] leading-relaxed text-ink-2">
          O Radar do Governo é um site informativo e independente. Para continuar, leia e aceite os termos de uso. Em
          resumo:
        </p>
        <ul className="mt-5 space-y-3 border-t border-linha pt-5">
          {RESUMO.map((t) => (
            <li key={t} className="flex gap-3 text-[14.5px] leading-relaxed text-ink-2">
              <span aria-hidden className="mt-[9px] size-1.5 shrink-0 rounded-full bg-ink" />
              {t}
            </li>
          ))}
        </ul>
        <Link href="/termos" className="link-fino mt-5 inline-block text-[14.5px] font-medium text-ink">
          Ler os termos completos
        </Link>
        <div className="mt-7 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
          <button
            type="button"
            onClick={() => router.push("/termos/recusados")}
            className="rounded-full px-5 py-3 text-[15px] font-medium text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
          >
            Não aceito
          </button>
          <button
            ref={botaoAceitar}
            type="button"
            onClick={aceitarTermos}
            className="rounded-full bg-ink px-6 py-3 text-[15px] font-semibold text-white transition-opacity hover:opacity-85"
          >
            Aceitar e continuar
          </button>
        </div>
      </div>
    </div>
  );
}
