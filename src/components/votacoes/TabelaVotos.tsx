"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { GlifoVoto } from "./GlifoVoto";
import type { LinhaParlamentar } from "@/lib/votacoes";
import type { Casa } from "@/lib/tipos";
import { CASAS, GRUPOS, type GrupoVoto, ORDEM_VOTO, VOTO, fotoParlamentar } from "@/lib/votos";

type Coluna = "nome" | "partido" | "uf" | "voto";
type Filtro = "todos" | GrupoVoto | "contra-governo";

const COLUNAS: { id: Coluna; rotulo: string; classe: string }[] = [
  { id: "nome", rotulo: "Nome", classe: "pl-4" },
  { id: "partido", rotulo: "Partido", classe: "" },
  { id: "uf", rotulo: "UF", classe: "" },
  { id: "voto", rotulo: "Voto", classe: "pr-4" },
];

const colecao = new Intl.Collator("pt-BR", { sensitivity: "base" });

// "acacio" encontra "Acácio".
const normalizar = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

function comparar(coluna: Coluna, asc: boolean) {
  const sentido = asc ? 1 : -1;
  return (a: LinhaParlamentar, b: LinhaParlamentar) => {
    const primeiro =
      coluna === "voto" ? ORDEM_VOTO.indexOf(a.voto) - ORDEM_VOTO.indexOf(b.voto) : colecao.compare(a[coluna], b[coluna]);
    return primeiro * sentido || colecao.compare(a.nome, b.nome);
  };
}

/** Votou Sim ou Não ao contrário do que o governo orientou. */
function contraGoverno(l: LinhaParlamentar, governo?: "sim" | "nao") {
  return governo !== undefined && (l.voto === "sim" || l.voto === "nao") && l.voto !== governo;
}

type Props = {
  linhas: LinhaParlamentar[];
  casa: Casa;
  /** Orientação do governo, quando foi Sim ou Não. */
  governo?: "sim" | "nao";
};

export function TabelaVotos({ linhas, casa, governo }: Props) {
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [ordem, setOrdem] = useState<{ coluna: Coluna; asc: boolean }>({ coluna: "nome", asc: true });

  const filtros = useMemo(() => {
    const n = (f: (l: LinhaParlamentar) => boolean) => linhas.filter(f).length;
    return [
      { id: "todos" as const, rotulo: "Todos", total: linhas.length },
      ...GRUPOS.map((g) => ({
        id: g.id,
        rotulo: g.id === "ausente" ? "Ausentes" : g.rotulo,
        total: n((l) => VOTO[l.voto].grupo === g.id),
      })),
      ...(governo
        ? [{ id: "contra-governo" as const, rotulo: "Contra o governo", total: n((l) => contraGoverno(l, governo)) }]
        : []),
    ].filter((f) => f.id === "todos" || f.total > 0);
  }, [linhas, governo]);

  const ordenadas = useMemo(() => [...linhas].sort(comparar(ordem.coluna, ordem.asc)), [linhas, ordem]);

  // Um filtro que não existe nesta votação (ex.: sem orientação do governo) volta a "Todos".
  const ativo = filtros.some((f) => f.id === filtro) ? filtro : "todos";
  const termo = normalizar(busca);
  const visiveis = ordenadas.filter(
    (l) =>
      (ativo === "todos" || (ativo === "contra-governo" ? contraGoverno(l, governo) : VOTO[l.voto].grupo === ativo)) &&
      (!termo || normalizar(`${l.nome} ${l.partido} ${l.uf}`).includes(termo)),
  );

  return (
    <div>
      <div className="flex flex-col gap-3">
        <input
          type="search"
          aria-label="Buscar parlamentar"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por nome, partido ou estado"
          className="h-11 w-full rounded-full border border-linha-forte bg-surface px-4 text-sm text-ink placeholder:text-muted"
        />
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar por voto">
          {filtros.map((f) => {
            const selecionado = ativo === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={selecionado}
                onClick={() => setFiltro(selecionado ? "todos" : f.id)}
                className={`flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors ${
                  selecionado ? "border-ink bg-ink text-white" : "border-linha-forte bg-surface text-ink-2 hover:text-ink"
                }`}
              >
                {f.id !== "todos" && f.id !== "contra-governo" && <GlifoVoto grupo={f.id} tamanho={9} />}
                {f.rotulo}
                <span className={`tabular font-mono text-xs ${selecionado ? "text-white/70" : "text-muted"}`}>
                  {f.total}
                </span>
              </button>
            );
          })}
          <p className="ml-auto text-sm text-muted" aria-live="polite">
            <span className="tabular font-mono text-ink">{visiveis.length}</span> de {linhas.length}
          </p>
        </div>
      </div>

      <div className="mt-4 max-h-[40rem] overflow-auto rounded-2xl border border-linha bg-surface">
        <table className="w-full min-w-[32rem] text-left text-[15px]">
          <caption className="sr-only">
            Voto de cada um dos {linhas.length} {CASAS[casa].plural} em exercício. Clique no título de uma coluna para
            ordenar.
          </caption>
          <thead>
            <tr>
              {COLUNAS.map((c) => {
                const ativa = ordem.coluna === c.id;
                return (
                  <th
                    key={c.id}
                    scope="col"
                    aria-sort={ativa ? (ordem.asc ? "ascending" : "descending") : undefined}
                    className={`sticky top-0 z-10 bg-surface py-0 shadow-[inset_0_-1px_0_var(--border)] ${c.classe}`}
                  >
                    <button
                      type="button"
                      onClick={() => setOrdem({ coluna: c.id, asc: ativa ? !ordem.asc : true })}
                      className={`flex h-11 items-center gap-1 text-[13px] font-semibold ${ativa ? "text-ink" : "text-ink-2 hover:text-ink"}`}
                    >
                      {c.rotulo}
                      <span aria-hidden className={`text-xs ${ativa ? "" : "opacity-0"}`}>
                        {ativa && !ordem.asc ? "↓" : "↑"}
                      </span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visiveis.map((l) => (
              <tr key={l.id} className="border-t border-linha first:border-t-0">
                <td className="py-2 pr-3 pl-4">
                  <div className="flex items-center gap-3">
                    <Image
                      src={fotoParlamentar(casa, l.id)}
                      alt=""
                      width={36}
                      height={36}
                      unoptimized={casa === "camara"}
                      loading="lazy"
                      className="size-9 shrink-0 rounded-full bg-surface-2 object-cover object-top"
                    />
                    <span className="font-semibold text-ink">{l.nome}</span>
                  </div>
                </td>
                <td className="py-2 pr-3 text-ink-2">{l.partido}</td>
                <td className="py-2 pr-3 text-ink-2">{l.uf}</td>
                <td className="py-2 pr-4">
                  <span className="flex items-center gap-2 text-ink">
                    <GlifoVoto grupo={VOTO[l.voto].grupo} />
                    {VOTO[l.voto].rotulo}
                  </span>
                  {(l.motivo || contraGoverno(l, governo)) && (
                    <span className="mt-0.5 block pl-[18px] text-xs text-muted">
                      {l.motivo ?? "contra a orientação do governo"}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {visiveis.length === 0 && <p className="px-4 py-10 text-center text-ink-2">Ninguém com esses filtros.</p>}
      </div>
    </div>
  );
}
