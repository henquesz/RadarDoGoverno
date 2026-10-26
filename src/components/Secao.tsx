import type { ReactNode } from "react";

type Props = {
  id: string;
  titulo: string;
  texto?: ReactNode;
  children: ReactNode;
};

export function Secao({ id, titulo, texto, children }: Props) {
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="scroll-mt-20 pt-20 md:pt-28">
      <div className="mb-10 max-w-3xl">
        <h2
          id={`${id}-titulo`}
          className="text-[32px] leading-[1.1] font-medium tracking-[-0.035em] text-ink md:text-[44px]"
        >
          {titulo}
        </h2>
        {texto && <p className="mt-4 text-[17px] leading-relaxed text-ink-2">{texto}</p>}
      </div>
      {children}
    </section>
  );
}

/** Grade de números com divisórias finas, sem caixas individuais. */
export function GradeNumeros({ colunas = 4, children }: { colunas?: 3 | 4; children: ReactNode }) {
  return (
    <div
      className={`grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-linha bg-linha sm:grid-cols-2 ${
        colunas === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"
      }`}
    >
      {children}
    </div>
  );
}
