import type { ReactNode } from "react";
import { GraficoPresenca } from "@/components/graficos/GraficoPresenca";
import { GradeNumeros } from "@/components/Secao";
import { dataCurta, numero } from "@/lib/formato";
import type { LinhaPartido, ResumoVotacao } from "@/lib/votacoes";
import type { Contagem } from "@/lib/votos";

type Props = {
  contagem: Contagem;
  partidos: LinhaPartido[];
  votacoes: ResumoVotacao[];
  idAtual: string;
  /** "deputados" ou "senadores". */
  plural: string;
  /** "da PEC 45/2019", "do PL 1087/2025". */
  daProposicao: string;
  /** O que conta como ausência nesta Casa. */
  notaAusentes: string;
};

const pct = (parte: number, todo: number) => (todo ? (parte / todo) * 100 : 0);

export function Presenca({ contagem: c, partidos, votacoes, idAtual, plural, daProposicao, notaAusentes }: Props) {
  // Do partido mais presente ao menos presente; empate, o maior primeiro.
  const ordenados = [...partidos].sort(
    (a, b) => pct(b.presentes, b.total) - pct(a.presentes, a.total) || b.total - a.total,
  );

  return (
    <div className="space-y-12">
      <GradeNumeros colunas={3}>
        <Numero valor={c.presentes} rotulo="presentes" detalhe={`de ${c.total} ${plural} no exercício do mandato`} />
        <Numero valor={c.ausente} rotulo="ausentes" detalhe={notaAusentes} />
        <Numero valor={`${numero(pct(c.presentes, c.total), 1)}%`} rotulo="de presença" detalhe="presentes ÷ em exercício" />
      </GradeNumeros>

      <div className="grid gap-x-12 gap-y-14 lg:grid-cols-2">
        <article>
          <h3 className="text-base font-semibold tracking-[-0.01em] text-ink">Presença por partido</h3>
          <p className="mt-1 mb-5 text-[13.5px] leading-relaxed text-ink-2">
            Parcela da bancada que estava presente nesta votação.
          </p>
          <ul className="space-y-2">
            {ordenados.map((p) => {
              const taxa = pct(p.presentes, p.total);
              return (
                <li
                  key={p.partido}
                  className="grid grid-cols-[8.5rem_minmax(0,1fr)_6.5rem] items-center gap-3 text-sm"
                  title={`${p.partido}: ${p.presentes} de ${p.total} presentes`}
                >
                  <span className="truncate font-semibold text-ink">{p.partido}</span>
                  <span aria-hidden className="h-2.5 overflow-hidden rounded-r-[4px] bg-[var(--grid)]">
                    <span className="block h-full rounded-r-[4px] bg-ink-2" style={{ width: `${taxa}%` }} />
                  </span>
                  <span className="tabular text-right font-mono text-[13px] text-ink">
                    {numero(taxa, 0)}%{" "}
                    <span className="text-muted">
                      {p.presentes}/{p.total}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </article>

        {votacoes.length > 1 && (
          <article>
            <h3 className="text-base font-semibold tracking-[-0.01em] text-ink">
              Presença em cada votação {daProposicao}
            </h3>
            <p className="mt-1 mb-5 text-[13.5px] leading-relaxed text-ink-2">
              Em destaque, a votação desta página. Clique numa barra para abrir outra votação.
            </p>
            <GraficoPresenca
              descricao={`Número de presentes em cada uma das ${votacoes.length} votações nominais ${daProposicao}`}
              pontos={votacoes.map((v) => ({
                id: v.id,
                rotulo: rotuloData(v.data),
                presentes: v.contagem.presentes,
                total: v.contagem.total,
                descricao: v.objeto ?? v.descricao,
                href: v.href,
                atual: v.id === idAtual,
              }))}
            />
          </article>
        )}
      </div>
    </div>
  );
}

/** "06/07 21h49", ou só a data quando a hora não é informada. */
function rotuloData(iso: string) {
  const dia = dataCurta(iso).slice(0, 5);
  return iso.length > 10 ? `${dia} ${iso.slice(11, 13)}h${iso.slice(14, 16)}` : dia;
}

function Numero({ valor, rotulo, detalhe }: { valor: ReactNode; rotulo: string; detalhe: string }) {
  return (
    <div className="bg-surface p-5">
      <p className="tabular font-mono text-[40px] leading-none font-medium tracking-[-0.05em] text-ink">{valor}</p>
      <p className="mt-3 text-[15px] text-ink">{rotulo}</p>
      <p className="mt-0.5 text-[13px] text-muted">{detalhe}</p>
    </div>
  );
}
