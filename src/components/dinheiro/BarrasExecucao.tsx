import { pct, reais } from "@/lib/dinheiro";

export type ItemExecucao = { nome: string; total: number; parte: number };

type Props = {
  itens: ItemExecucao[];
  /** Nomes do que cada barra mede, ex.: "pago" e "autorizado". */
  rotuloParte: string;
  rotuloTotal: string;
};

// Barra clara = o previsto (autorizado, previsto, destinado); barra escura por cima = o que aconteceu.
const COR_TOTAL = "color-mix(in oklab, var(--series-1) 16%, var(--surface))";
const COR_PARTE = "var(--series-1)";

export function BarrasExecucao({ itens, rotuloParte, rotuloTotal }: Props) {
  const maximo = Math.max(...itens.map((i) => Math.max(i.total, i.parte)), 1);
  return (
    <div>
      <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-ink-2">
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: COR_PARTE }} />
          {rotuloParte}
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: COR_TOTAL }} />
          {rotuloTotal}
        </li>
      </ul>
      <ul className="border-t border-linha">
        {itens.map((i) => (
          <li
            key={i.nome}
            className="grid items-center gap-x-6 gap-y-2 border-b border-linha py-3.5 md:grid-cols-[minmax(0,260px)_minmax(0,1fr)_minmax(0,230px)]"
          >
            <span className="text-[15px] leading-snug text-ink">{i.nome}</span>
            <span aria-hidden className="relative block h-3">
              <span
                className="absolute inset-y-0 left-0 rounded-[3px]"
                style={{ width: `${(i.total / maximo) * 100}%`, background: COR_TOTAL }}
              />
              <span
                className="absolute inset-y-0 left-0 rounded-[3px]"
                style={{ width: `${(i.parte / maximo) * 100}%`, background: COR_PARTE }}
              />
            </span>
            <span className="tabular font-mono text-[13px] whitespace-nowrap text-ink md:text-right">
              {reais(i.parte)} <span className="text-muted">de {reais(i.total)}</span>{" "}
              <span className="text-ink-2">· {pct(i.parte, i.total)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
