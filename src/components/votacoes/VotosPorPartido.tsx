import { Legenda } from "@/components/graficos/comum";
import type { LinhaPartido } from "@/lib/votacoes";
import { GRUPOS } from "@/lib/votos";

/**
 * Barra empilhada por partido, na escala da maior bancada: o comprimento mostra o tamanho
 * do partido e as cores, como ele votou. Os números ao lado são a versão em tabela do gráfico.
 */
export function VotosPorPartido({ partidos, governo }: { partidos: LinhaPartido[]; governo?: "sim" | "nao" }) {
  const maior = Math.max(...partidos.map((p) => p.total));

  return (
    <figure className="m-0">
      <Legenda itens={GRUPOS.map((g) => ({ nome: g.rotulo, cor: g.cor, forma: "barra" }))} />
      <div className="overflow-x-auto rounded-2xl border border-linha bg-surface">
        <table className="w-full min-w-[44rem] text-left text-sm">
          <caption className="sr-only">
            Votos de cada partido. Colunas: Sim, Não, outros votos, ausentes
            {governo && " e parcela dos votos Sim ou Não que seguiram a orientação do governo"}.
          </caption>
          <thead className="text-[13px] text-muted">
            <tr>
              <th scope="col" className="py-3 pr-3 pl-4 font-medium">
                Partido
              </th>
              <th scope="col" className="w-[36%] py-3 pr-4 font-medium">
                <span className="sr-only">Distribuição dos votos</span>
              </th>
              {GRUPOS.map((g) => (
                <th key={g.id} scope="col" className="px-2 py-3 text-right font-medium">
                  {g.id === "ausente" ? "Ausentes" : g.rotulo}
                </th>
              ))}
              {governo && (
                <th scope="col" className="py-3 pr-4 pl-3 text-right font-medium">
                  Com o governo
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {partidos.map((p) => (
              <tr key={p.partido} className="border-t border-linha hover:bg-[var(--wash)]">
                <th scope="row" className="py-2.5 pr-3 pl-4 font-semibold whitespace-nowrap text-ink">
                  {p.partido}
                  <span className="tabular ml-1.5 font-mono text-xs font-normal text-muted">{p.total}</span>
                </th>
                <td className="py-2.5 pr-4">
                  <div className="flex h-3.5 gap-[2px]" style={{ width: `${(p.total / maior) * 100}%` }}>
                    {GRUPOS.filter((g) => p[g.id] > 0).map((g) => (
                      <div
                        key={g.id}
                        title={`${p.partido} · ${g.rotulo}: ${p[g.id]}`}
                        className="h-full min-w-[2px] last:rounded-r-[4px]"
                        style={{ flex: `${p[g.id]} 1 0`, background: g.cor }}
                      />
                    ))}
                  </div>
                </td>
                {GRUPOS.map((g) => (
                  <td
                    key={g.id}
                    className={`tabular px-2 py-2.5 text-right font-mono text-[13px] ${p[g.id] ? "text-ink" : "text-muted"}`}
                  >
                    {p[g.id]}
                  </td>
                ))}
                {governo && <CelulaAlinhamento alinhamento={p.alinhamento} />}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

function CelulaAlinhamento({ alinhamento }: { alinhamento?: { com: number; contra: number } }) {
  const total = alinhamento ? alinhamento.com + alinhamento.contra : 0;
  return (
    <td className="tabular py-2.5 pr-4 pl-3 text-right font-mono text-[13px] whitespace-nowrap">
      {alinhamento && total > 0 ? (
        <>
          <span className="text-ink">{Math.round((alinhamento.com / total) * 100)}%</span>
          <span className="text-muted">
            {" "}
            ({alinhamento.com}/{total})
          </span>
        </>
      ) : (
        <span className="text-muted">–</span>
      )}
    </td>
  );
}
