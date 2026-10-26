import { Feitos } from "./Feitos";
import { ListaFontes } from "./ListaFontes";
import { PainelEconomico } from "./PainelEconomico";
import { PontoDePartida } from "./PontoDePartida";
import { Promessas } from "./Promessas";
import { Secao } from "./Secao";
import { ContagemPosse, ProgressoMandato } from "./Tempo";
import { feitosDo, promessaPorId, promessasDo } from "@/lib/dados";
import { dataLonga } from "@/lib/formato";
import { FONTE_EC111, MANDATOS, PRESIDENTE } from "@/lib/mandatos";
import type { MandatoId } from "@/lib/tipos";

export function PaginaMandato({ id }: { id: MandatoId }) {
  const m = MANDATOS[id];
  const futuro = id === "2027-2030";
  const lista = promessasDo(id);
  const feitos = feitosDo(m);

  const relacionadas = Object.fromEntries(
    lista
      .map((p) => (p.relacionada ? promessaPorId(p.relacionada) : undefined))
      .filter((r) => r !== undefined)
      .map((r) => [r.id, { id: r.id, titulo: r.titulo, status: r.status, mandato: r.mandato }]),
  );

  const secoes = futuro
    ? [
        { id: "promessas", rotulo: "Promessas de 2026" },
        { id: "ponto-de-partida", rotulo: "Ponto de partida" },
        { id: "feitos", rotulo: "Feitos" },
      ]
    : [
        { id: "promessas", rotulo: "Prometido × cumprido" },
        { id: "economia", rotulo: "Economia" },
        { id: "feitos", rotulo: "Feitos do governo" },
      ];

  return (
    <>
      <header className="mx-auto max-w-6xl px-5 pt-12 md:pt-16">
        <p className="text-sm font-medium text-ink-2">
          {PRESIDENTE.nome} · {m.ordinal}
        </p>
        <h1 className="mt-4 text-[48px] leading-none font-medium tracking-[-0.05em] text-ink md:text-[76px]">
          Mandato {m.rotulo}
        </h1>
        <div className="mt-10 grid gap-8 border-t border-linha pt-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-16">
          <div>
            <p className="text-[15px] text-ink">
              De {dataLonga(m.inicio)} a {dataLonga(m.fim)}
              {futuro && (
                <>
                  {" "}
                  ·{" "}
                  <strong className="font-semibold">
                    <ContagemPosse data={m.inicio} />
                  </strong>{" "}
                  para a posse
                </>
              )}
            </p>
            {!futuro && (
              <div className="mt-4">
                <ProgressoMandato inicio={m.inicio} fim={m.fim} />
              </div>
            )}
          </div>
          <div className="space-y-2 text-[15px] leading-relaxed text-ink-2">
            <p>
              {futuro ? "Reeleito" : "Eleito"} em {dataLonga(m.eleicao.data)} ({m.eleicao.turno}) com{" "}
              <strong className="font-semibold text-ink">{m.eleicao.votosValidos} dos votos válidos</strong>, contra{" "}
              {m.eleicao.adversario}. Vice: {m.vice}.
              {futuro && " Pela Emenda Constitucional 111/2021, a posse passa a ser em 5 de janeiro."}
            </p>
            <ListaFontes fontes={futuro ? [m.eleicao.fonte, FONTE_EC111] : [m.eleicao.fonte]} />
          </div>
        </div>
      </header>

      <nav
        aria-label="Nesta página"
        className="sticky top-0 z-20 mt-12 border-y border-linha bg-[color-mix(in_oklab,var(--plane)_88%,transparent)] backdrop-blur-md"
      >
        <ul className="mx-auto flex max-w-6xl gap-7 overflow-x-auto px-5">
          {secoes.map((s) => (
            <li key={s.id} className="shrink-0">
              <a href={`#${s.id}`} className="block py-3.5 text-sm text-ink-2 no-underline hover:text-ink">
                {s.rotulo}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mx-auto max-w-6xl px-5">
        <Secao
          id="promessas"
          titulo={futuro ? "O que foi prometido para 2027–2030" : "Prometido × cumprido"}
          texto={
            futuro
              ? "Promessas da campanha de 2026. Quando uma delas repete um compromisso de 2022, mostramos como o anterior terminou."
              : "As promessas da campanha de 2022 e o que aconteceu com cada uma até agora."
          }
        >
          <Promessas promessas={lista} relacionadas={relacionadas} />
        </Secao>

        {!futuro && (
          <Secao
            id="economia"
            titulo="Como estava ao assumir e como está agora"
            texto="Comparação com dezembro de 2022, mês anterior à posse. Dados do Banco Central e do IBGE; a linha tracejada nos gráficos marca a posse."
          >
            <PainelEconomico />
          </Secao>
        )}

        {futuro && (
          <Secao
            id="ponto-de-partida"
            titulo="Ponto de partida"
            texto="Os números mais recentes antes da posse. Dezembro de 2026 será a base de comparação do 4º mandato."
          >
            <PontoDePartida />
          </Secao>
        )}

        <Secao
          id="feitos"
          titulo="Feitos do governo"
          texto="Atos e acontecimentos do governo, com o principal argumento a favor e a principal crítica. Só marcamos positivo ou negativo quando há consenso amplo ou constatação oficial."
        >
          {feitos.length > 0 ? (
            <Feitos feitos={feitos} />
          ) : (
            <p className="rounded-2xl border border-dashed border-linha-forte px-6 py-10 text-center text-ink-2">
              {futuro
                ? `O mandato começa em ${dataLonga(m.inicio)}. Os feitos serão registrados aqui a partir da posse.`
                : "Os feitos deste mandato ainda estão sendo checados."}
            </p>
          )}
        </Secao>
      </div>
    </>
  );
}
