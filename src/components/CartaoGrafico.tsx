import type { ReactNode } from "react";
import type { Serie } from "@/lib/tipos";

type Props = {
  titulo: string;
  explicacao: string;
  series: Serie[];
  /** Tabela com os mesmos números do gráfico, para quem não usa o mouse ou leitor de tela. */
  tabela: { colunas: string[]; linhas: string[][] };
  children: ReactNode;
};

export function CartaoGrafico({ titulo, explicacao, series, tabela, children }: Props) {
  return (
    <article className="flex flex-col rounded-2xl border border-linha bg-surface p-5 md:p-6">
      <h3 className="text-base font-semibold tracking-[-0.01em] text-ink">{titulo}</h3>
      <p className="mt-1 mb-5 text-[13.5px] leading-relaxed text-ink-2">{explicacao}</p>
      <div className="flex-1">{children}</div>

      <div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 border-t border-linha pt-3">
        <p className="text-xs text-muted">
          Fonte:{" "}
          {series.map((s, i) => (
            <span key={s.id}>
              {i > 0 && "; "}
              {s.fonte} (
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="link-fino text-ink-2">
                dados brutos
              </a>
              )
            </span>
          ))}
        </p>
        <details className="group w-full text-sm sm:w-auto sm:open:w-full">
          <summary className="cursor-pointer list-none text-xs text-ink-2 hover:text-ink sm:text-right">
            <span className="group-open:hidden">Ver em tabela</span>
            <span className="hidden group-open:inline">Fechar tabela</span>
          </summary>
          <div className="mt-3 max-h-64 overflow-auto rounded-lg border border-linha">
            <table className="tabular w-full text-left font-mono text-[13px]">
              <thead className="sticky top-0 bg-surface-2">
                <tr>
                  {tabela.colunas.map((c) => (
                    <th key={c} scope="col" className="px-3 py-1.5 font-sans font-medium text-ink-2">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tabela.linhas.map((l) => (
                  <tr key={l[0]} className="border-t border-linha">
                    {l.map((celula, i) => (
                      <td key={i} className="px-3 py-1 text-ink">
                        {celula}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </div>
    </article>
  );
}
