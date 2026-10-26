"use client";

import { useMemo, useState } from "react";
import { MapaEstados } from "./MapaEstados";
import {
  type LinhaUF,
  ORDEM_GRUPOS,
  ROTULO_GRUPO,
  faixas,
  linhasPorUF,
  mesPorExtenso,
  pct,
  reais,
  reaisInteiros,
  totalRepasse,
  transparencia,
} from "@/lib/dinheiro";
import { numero } from "@/lib/formato";

type Metrica = "repasses" | "emendas";
type Unidade = "habitante" | "total";

const valorDe = (u: LinhaUF, m: Metrica) => (m === "repasses" ? u.repasses : u.emendas.entregue);

export function EstadosEMunicipios({ ano }: { ano: string }) {
  const [metrica, setMetrica] = useState<Metrica>("repasses");
  const [unidade, setUnidade] = useState<Unidade>("habitante");
  const [selecionado, setSelecionado] = useState<string | null>(null);

  const linhas = useMemo(() => linhasPorUF(ano), [ano]);
  const medida = (u: LinhaUF) => {
    const v = valorDe(u, metrica);
    return unidade === "habitante" ? (u.populacao ? v / u.populacao : 0) : v;
  };
  const valores = Object.fromEntries(linhas.map((u) => [u.uf, medida(u)]));
  const ordenadas = [...linhas].sort((a, b) => medida(b) - medida(a));
  const formatar = unidade === "habitante" ? reaisInteiros : reais;
  const titulo = `${metrica === "repasses" ? "Repasses da União" : "Emendas parlamentares entregues"} ${
    unidade === "habitante" ? "por habitante" : "no total"
  }, ${ano}`;

  const cobertura = transparencia.repasses?.ultimo_mes?.[ano];
  const ultimo = [cobertura?.tesouro, cobertura?.portal].filter(Boolean).sort()[0];
  const lacunas = transparencia.repasses?.lacunas?.[ano] ?? [];

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Alternar
          rotulo="O que mostrar no mapa"
          opcoes={[
            ["repasses", "Repasses da União"],
            ["emendas", "Emendas parlamentares"],
          ]}
          valor={metrica}
          aoMudar={setMetrica}
        />
        <Alternar
          rotulo="Unidade"
          opcoes={[
            ["habitante", "Por habitante"],
            ["total", "Total"],
          ]}
          valor={unidade}
          aoMudar={setUnidade}
        />
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14">
        <MapaEstados
          valores={valores}
          limites={faixas(Object.values(valores))}
          formatar={formatar}
          titulo={titulo}
          selecionado={selecionado}
          aoSelecionar={setSelecionado}
        />
        <Painel
          linha={selecionado ? linhas.find((u) => u.uf === selecionado) : undefined}
          linhas={linhas}
          posicao={selecionado ? ordenadas.findIndex((u) => u.uf === selecionado) + 1 : 0}
          metrica={metrica}
          ano={ano}
          ultimoMes={ultimo}
          lacunas={lacunas}
          aoFechar={() => setSelecionado(null)}
        />
      </div>

      <details className="group mt-12">
        <summary className="cursor-pointer list-none text-[15px] font-medium text-ink">
          <span className="link-fino group-open:hidden">Ver todos os estados em tabela</span>
          <span className="link-fino hidden group-open:inline">Fechar a tabela</span>
        </summary>
        <div className="mt-5 overflow-x-auto rounded-2xl border border-linha bg-surface">
          <table className="tabular w-full min-w-[720px] text-left text-sm">
            <thead className="text-[13px] text-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Estado</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">População</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Repasses da União</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Por habitante</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Emendas destinadas</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Entregues</th>
              </tr>
            </thead>
            <tbody className="font-mono text-[13px]">
              {ordenadas.map((u) => (
                <tr
                  key={u.uf}
                  className={`border-t border-linha ${selecionado === u.uf ? "bg-[var(--wash)]" : ""}`}
                >
                  <th scope="row" className="px-4 py-2.5 font-sans font-normal text-ink">
                    <button type="button" className="link-fino text-left" onClick={() => setSelecionado(u.uf)}>
                      {u.nome}
                    </button>
                  </th>
                  <td className="px-4 py-2.5 text-right text-ink-2">{numero(u.populacao, 0)}</td>
                  <td className="px-4 py-2.5 text-right text-ink">{reais(u.repasses)}</td>
                  <td className="px-4 py-2.5 text-right text-ink">
                    {u.populacao ? reaisInteiros(u.repasses / u.populacao) : "–"}
                  </td>
                  <td className="px-4 py-2.5 text-right text-ink-2">{reais(u.emendas.destinado)}</td>
                  <td className="px-4 py-2.5 text-right text-ink">
                    {reais(u.emendas.entregue)}{" "}
                    <span className="text-muted">({pct(u.emendas.entregue, u.emendas.destinado)})</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

function Painel({
  linha,
  linhas,
  posicao,
  metrica,
  ano,
  ultimoMes,
  lacunas,
  aoFechar,
}: {
  linha?: LinhaUF;
  linhas: LinhaUF[];
  posicao: number;
  metrica: Metrica;
  ano: string;
  ultimoMes?: string;
  lacunas: { mes: string; falta: string }[];
  aoFechar: () => void;
}) {
  // Sem estado escolhido, o painel mostra a soma do país.
  const brasil: LinhaUF = {
    uf: "BR",
    nome: "Todos os estados",
    populacao: linhas.reduce((a, u) => a + u.populacao, 0),
    estado: somarRepasses(linhas.map((u) => u.estado)),
    municipios: somarRepasses(linhas.map((u) => u.municipios)),
    repasses: linhas.reduce((a, u) => a + u.repasses, 0),
    emendas: {
      destinado: linhas.reduce((a, u) => a + u.emendas.destinado, 0),
      entregue: linhas.reduce((a, u) => a + u.emendas.entregue, 0),
    },
  };
  const u = linha ?? brasil;
  const porGrupo = ORDEM_GRUPOS.map((g) => ({ g, v: (u.estado[g] ?? 0) + (u.municipios[g] ?? 0) })).filter((x) => x.v > 0);
  const maior = Math.max(...porGrupo.map((x) => x.v), 1);

  return (
    <aside aria-live="polite" className="rounded-2xl border border-linha bg-surface p-6 md:p-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-[22px] leading-tight font-medium tracking-[-0.02em] text-ink">{u.nome}</h3>
          <p className="mt-1 text-[13px] text-muted">
            {numero(u.populacao, 0)} habitantes (IBGE, {transparencia.populacao?.ano})
          </p>
        </div>
        {linha ? (
          <button type="button" onClick={aoFechar} className="link-fino shrink-0 text-[13px] text-ink-2">
            Ver o país todo
          </button>
        ) : (
          <p className="max-w-[11rem] text-right text-[13px] text-muted">Clique num estado para ver os números dele.</p>
        )}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-linha pt-5">
        <Numero rotulo={`Repasses da União em ${ano}`} valor={reais(u.repasses)} />
        <Numero
          rotulo="Por habitante"
          valor={u.populacao ? reaisInteiros(u.repasses / u.populacao) : "–"}
          detalhe={linha && metrica === "repasses" && posicao ? `${posicao}º entre os 27 estados` : undefined}
        />
        <Numero rotulo="Ao governo estadual" valor={reais(totalRepasse(u.estado))} />
        <Numero rotulo="Às prefeituras" valor={reais(totalRepasse(u.municipios))} />
      </div>

      {porGrupo.length > 0 && (
        <ul className="mt-6 space-y-2.5 border-t border-linha pt-5">
          {porGrupo.map(({ g, v }) => (
            <li key={g} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1">
              <span className="text-[13px] text-ink-2">{ROTULO_GRUPO[g]}</span>
              <span className="tabular font-mono text-[13px] text-ink">{reais(v)}</span>
              <span aria-hidden className="col-span-2 block h-1.5 rounded-full bg-[var(--grid)]">
                <span className="block h-full rounded-full bg-series-1" style={{ width: `${(v / maior) * 100}%` }} />
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-6 border-t border-linha pt-5">
        <p className="text-[13px] font-medium text-ink-2">Emendas parlamentares de {ano}</p>
        <p className="mt-2 text-[15px] text-ink">
          <span className="tabular font-mono">{reais(u.emendas.entregue)}</span> entregues de{" "}
          <span className="tabular font-mono">{reais(u.emendas.destinado)}</span> destinados{" "}
          <span className="text-muted">({pct(u.emendas.entregue, u.emendas.destinado)})</span>
        </p>
      </div>

      {ultimoMes && (
        <p className="mt-5 text-xs text-muted">Repasses contados até {mesPorExtenso(ultimoMes)}.</p>
      )}
      {lacunas.map((l) => (
        <p key={l.mes} className="mt-1 text-xs text-muted">
          Falta {l.falta} em {mesPorExtenso(l.mes)}: o Tesouro não publicou o arquivo desse mês.
        </p>
      ))}
    </aside>
  );
}

function somarRepasses(rs: LinhaUF["estado"][]) {
  const saida: LinhaUF["estado"] = {};
  for (const r of rs) for (const g of ORDEM_GRUPOS) if (r[g]) saida[g] = (saida[g] ?? 0) + r[g]!;
  return saida;
}

function Numero({ rotulo, valor, detalhe }: { rotulo: string; valor: string; detalhe?: string }) {
  return (
    <div>
      <p className="text-[13px] text-ink-2">{rotulo}</p>
      <p className="tabular mt-1.5 font-mono text-[22px] leading-none font-medium tracking-[-0.03em] text-ink">{valor}</p>
      {detalhe && <p className="mt-1.5 text-xs text-muted">{detalhe}</p>}
    </div>
  );
}

function Alternar<T extends string>({
  rotulo,
  opcoes,
  valor,
  aoMudar,
}: {
  rotulo: string;
  opcoes: [T, string][];
  valor: T;
  aoMudar: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={rotulo} className="inline-flex rounded-full border border-linha-forte bg-surface p-1">
      {opcoes.map(([v, texto]) => (
        <button
          key={v}
          type="button"
          aria-pressed={valor === v}
          onClick={() => aoMudar(v)}
          className={`rounded-full px-4 py-1.5 text-sm transition-colors ${
            valor === v ? "bg-ink font-medium text-white" : "text-ink-2 hover:text-ink"
          }`}
        >
          {texto}
        </button>
      ))}
    </div>
  );
}
