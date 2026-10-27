"use client";

import { type FormEvent, useMemo, useState, useTransition } from "react";
import { type EstadoFeito, acaoDescartar, acaoPublicarFeito } from "@/app/admin/acoes";
import { type Noticia, tituloDeFonte } from "@/lib/admin/comum";
import { dataCurta } from "@/lib/formato";
import { AVALIACAO, ORDEM_AVALIACAO } from "@/lib/status";
import { TIPOS_FONTE } from "@/lib/verificacao";

type Props = {
  fila: Noticia[];
  /** id → ids de outras notícias da fila sobre o mesmo assunto. */
  parecidas: Record<string, string[]>;
  areas: string[];
  tipos: string[];
};

type Filtro = "todas" | "ato" | "noticia";
const FILTROS: { id: Filtro; rotulo: string }[] = [
  { id: "todas", rotulo: "Tudo" },
  { id: "ato", rotulo: "Atos oficiais" },
  { id: "noticia", rotulo: "Notícias" },
];

// Quem lidera o grupo: ato oficial primeiro, depois fonte independente, depois a mais antiga.
const PRIORIDADE_FONTE = ["oficial", "imprensa", "checagem", "governo", "interessada", "agregador"];
const prioridade = (n: Noticia) => (n.origem === "ato" ? 0 : 1) * 10 + PRIORIDADE_FONTE.indexOf(n.tipo_fonte);

/** Junta notícias sobre o mesmo fato (ligadas por `parecidas`, de forma transitiva). */
function agrupar(fila: Noticia[], parecidas: Record<string, string[]>) {
  const raiz = new Map(fila.map((n) => [n.id, n.id]));
  const achar = (id: string): string => (raiz.get(id) === id ? id : achar(raiz.get(id)!));
  for (const n of fila) for (const p of parecidas[n.id] ?? []) if (raiz.has(p)) raiz.set(achar(p), achar(n.id));
  const grupos = new Map<string, Noticia[]>();
  for (const n of fila) grupos.set(achar(n.id), [...(grupos.get(achar(n.id)) ?? []), n]);
  return [...grupos.values()]
    .map((g) => g.sort((a, b) => prioridade(a) - prioridade(b) || a.publicado_em.localeCompare(b.publicado_em)))
    .sort((a, b) => b[0].publicado_em.localeCompare(a[0].publicado_em));
}

const campo = "mt-1.5 w-full rounded-xl border border-linha-forte bg-surface px-3 py-2 text-[15px] text-ink";
const rotuloCampo = "text-[13px] font-medium text-ink-2";

export function FilaNoticias({ fila, parecidas, areas, tipos }: Props) {
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [busca, setBusca] = useState("");
  const [aberta, setAberta] = useState<string | null>(null);
  const [publicados, setPublicados] = useState<NonNullable<EstadoFeito["publicado"]>[]>([]);
  const [descartando, iniciar] = useTransition();

  const grupos = useMemo(() => agrupar(fila, parecidas), [fila, parecidas]);
  const termo = busca.trim().toLocaleLowerCase("pt-BR");
  const visiveis = grupos.filter((g) =>
    g.some(
      (n) =>
        (filtro === "todas" || n.origem === filtro) &&
        (!termo || `${n.titulo} ${n.resumo} ${n.fonte}`.toLocaleLowerCase("pt-BR").includes(termo)),
    ),
  );

  const descartar = (ids: string[]) => iniciar(() => acaoDescartar(ids));

  return (
    <div>
      {publicados.length > 0 && (
        <ul className="mb-6 space-y-2" aria-live="polite">
          {publicados.map((p) => (
            <li key={p.id} className="rounded-xl bg-[var(--verificada-fundo)] px-4 py-3 text-sm text-[var(--verificada)]">
              <strong className="font-semibold">Publicado: {p.id}.</strong> {p.site}
              {p.avisos.length > 0 && <span className="block text-ink-2">Para revisar depois: {p.avisos.join(" ")}</span>}
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-3 border-b border-linha pb-4">
        <div role="group" aria-label="Filtrar por origem" className="flex gap-1 rounded-full border border-linha-forte p-1">
          {FILTROS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filtro === f.id}
              onClick={() => setFiltro(f.id)}
              className={`rounded-full px-3.5 py-1.5 text-sm ${filtro === f.id ? "bg-ink text-white" : "text-ink-2 hover:text-ink"}`}
            >
              {f.rotulo}
            </button>
          ))}
        </div>
        <input
          type="search"
          aria-label="Buscar na fila"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar, ex.: decreto, Haddad"
          className="h-10 min-w-0 flex-1 rounded-full border border-linha-forte bg-surface px-4 text-sm text-ink placeholder:text-muted sm:max-w-xs"
        />
        <p className="ml-auto text-sm text-muted">
          <span className="tabular font-mono text-ink">{visiveis.length}</span> de {grupos.length} assuntos
        </p>
        {visiveis.length > 0 && (
          <button
            type="button"
            disabled={descartando}
            onClick={() => {
              if (confirm(`Descartar os ${visiveis.length} assuntos visíveis?`)) descartar(visiveis.flat().map((n) => n.id));
            }}
            className="text-sm text-ink-2 underline decoration-[var(--border-strong)] underline-offset-[3px] hover:text-ink disabled:opacity-50"
          >
            Descartar as visíveis
          </button>
        )}
      </div>

      {visiveis.length === 0 ? (
        <p className="py-10 text-ink-2">
          {fila.length === 0 ? "Fila vazia. Rode “Notícias e atos oficiais” acima para buscar." : "Nada com esses filtros."}
        </p>
      ) : (
        <ul>
          {visiveis.map(([n, ...outras]) => {
            return (
              <li key={n.id} className="border-b border-linha py-6">
                <p className="text-[13px] text-muted">
                  {n.fonte} · {TIPOS_FONTE[n.tipo_fonte].rotulo} · <span className="tabular font-mono">{dataCurta(n.publicado_em)}</span>
                </p>
                <h3 className="mt-1.5 text-[18px] leading-snug font-semibold tracking-[-0.015em] text-ink">
                  <a href={n.url} target="_blank" rel="noopener noreferrer" className="link-fino text-ink">
                    {n.titulo}
                  </a>
                </h3>
                {n.resumo && <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-ink-2">{n.resumo}</p>}
                {outras.length > 0 && (
                  <p className="mt-2 text-[13px] text-ink-2">Também noticiado por: {outras.map((o) => o.fonte).join(", ")}</p>
                )}
                <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
                  <button
                    type="button"
                    onClick={() => setAberta(aberta === n.id ? null : n.id)}
                    aria-expanded={aberta === n.id}
                    className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-85"
                  >
                    {aberta === n.id ? "Fechar" : "Analisar e publicar"}
                  </button>
                  <button
                    type="button"
                    disabled={descartando}
                    onClick={() => descartar([n, ...outras].map((x) => x.id))}
                    className="text-sm text-ink-2 underline decoration-[var(--border-strong)] underline-offset-[3px] hover:text-ink disabled:opacity-50"
                  >
                    Descartar
                  </button>
                </div>
                {aberta === n.id && (
                  <FormFeito
                    noticia={n}
                    outras={outras}
                    areas={areas}
                    tipos={tipos}
                    aoPublicar={(p) => {
                      setPublicados((antes) => [p, ...antes]);
                      setAberta(null);
                    }}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function FormFeito({
  noticia: n,
  outras,
  areas,
  tipos,
  aoPublicar,
}: {
  noticia: Noticia;
  outras: Noticia[];
  areas: string[];
  tipos: string[];
  aoPublicar: (p: NonNullable<EstadoFeito["publicado"]>) => void;
}) {
  const [estado, setEstado] = useState<EstadoFeito>({});
  const [enviando, iniciar] = useTransition();
  // Notícias usadas como fonte saem da fila junto com a principal. Começam todas marcadas:
  // são o mesmo fato em veículos diferentes.
  const [marcadas, setMarcadas] = useState(() => new Set([n.id, ...outras.map((o) => o.id)]));

  // onSubmit em vez de <form action>: o React limpa o formulário ao fim de uma action, e quem
  // levou um erro do motor perderia o que escreveu em "a favor" e "contra".
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    iniciar(async () => {
      const r = await acaoPublicarFeito({}, form);
      setEstado(r);
      if (r.publicado) aoPublicar(r.publicado);
    });
  }

  const alternar = (id: string) =>
    setMarcadas((antes) => {
      const novo = new Set(antes);
      if (!novo.delete(id)) novo.add(id);
      return novo;
    });

  return (
    <form onSubmit={enviar} className="mt-5 grid gap-5 rounded-2xl border border-linha bg-surface p-5 md:grid-cols-2">
      {[...marcadas].map((id) => (
        <input key={id} type="hidden" name="noticia" value={id} />
      ))}

      <label className="md:col-span-2">
        <span className={rotuloCampo}>Título do feito</span>
        <input name="titulo" required defaultValue={n.titulo} className={campo} />
      </label>
      <label>
        <span className={rotuloCampo}>Data</span>
        <input type="date" name="data" required defaultValue={n.publicado_em} className={campo} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label>
          <span className={rotuloCampo}>Área</span>
          <select name="area" defaultValue={n.area_sugerida} className={campo}>
            {areas.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
        <label>
          <span className={rotuloCampo}>Tipo</span>
          <select name="tipo" defaultValue={n.tipo_sugerido} className={campo}>
            {tipos.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
      </div>

      <label className="md:col-span-2">
        <span className={rotuloCampo}>Resumo: o que aconteceu, com números e datas</span>
        <textarea name="resumo" required rows={3} defaultValue={n.resumo} className={campo} />
      </label>
      <label>
        <span className={rotuloCampo}>A favor: quem defende e por quê</span>
        <textarea name="a_favor" required rows={4} placeholder="Ex.: Para o Ministério da Fazenda, a medida…" className={campo} />
      </label>
      <label>
        <span className={rotuloCampo}>Contra: quem critica e por quê</span>
        <textarea name="contra" required rows={4} placeholder="Ex.: Economistas da oposição, como…, afirmam que…" className={campo} />
      </label>

      <fieldset className="md:col-span-2">
        <legend className={rotuloCampo}>Avaliação</legend>
        <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
          {ORDEM_AVALIACAO.map((a) => (
            <label key={a} className="flex items-center gap-2 text-[15px] text-ink" title={AVALIACAO[a].descricao}>
              <input type="radio" name="avaliacao" value={a} defaultChecked={a === "controverso"} />
              {AVALIACAO[a].rotulo}
            </label>
          ))}
        </div>
        <p className="mt-1.5 text-[13px] text-muted">Positivo ou negativo exige ato oficial ou duas fontes independentes.</p>
      </fieldset>

      <fieldset className="md:col-span-2">
        <legend className={rotuloCampo}>Fontes</legend>
        <ul className="mt-2 space-y-1.5">
          {[n, ...outras].map((f) => (
            <li key={f.id}>
              <label className="flex items-start gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  name="fonte"
                  value={`${tituloDeFonte(f)}|${f.url}`}
                  checked={marcadas.has(f.id)}
                  onChange={() => alternar(f.id)}
                  className="mt-1"
                />
                <span>
                  {tituloDeFonte(f)} <span className="text-muted">({TIPOS_FONTE[f.tipo_fonte].rotulo})</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
        <label className="mt-3 block">
          <span className="text-[13px] text-ink-2">Outras fontes, uma por linha: Veículo: Título | https://…</span>
          <textarea name="fontes_extra" rows={2} className={campo} />
        </label>
      </fieldset>

      {estado.erros && (
        <div role="alert" className="rounded-xl border border-delta-bad px-4 py-3 text-sm text-delta-bad md:col-span-2">
          <p className="font-semibold">O motor de verificação barrou a publicação:</p>
          <ul className="mt-1 list-disc pl-5">
            {estado.erros.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="md:col-span-2">
        <button
          type="submit"
          disabled={enviando}
          className="rounded-full bg-[var(--verificada)] px-6 py-3 text-[15px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {enviando ? "Publicando…" : "Publicar no site"}
        </button>
      </div>
    </form>
  );
}
