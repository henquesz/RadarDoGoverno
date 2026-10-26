import type { ReactNode } from "react";
import { ListaFontes } from "@/components/ListaFontes";
import { Secao } from "@/components/Secao";
import { Etiqueta } from "./Etiqueta";
import { GlifoVoto } from "./GlifoVoto";
import { ListaVotacoes } from "./ListaVotacoes";
import { Presenca } from "./Presenca";
import { SeletorProposicao } from "./SeletorProposicao";
import { TabelaVotos } from "./TabelaVotos";
import { VotosPorPartido } from "./VotosPorPartido";
import { dataCurta, dataHora } from "@/lib/formato";
import type { Votacao } from "@/lib/tipos";
import {
  type ProposicaoListada,
  baseVotacoes,
  grupos,
  linhasParlamentares,
  porPartido,
  resumoVotacoes,
} from "@/lib/votacoes";
import { CASAS, type GrupoVoto, alinhamento, comArtigo, contar, dadosBrutos, orientacaoGoverno } from "@/lib/votos";

const SELETOR = grupos.map((g) => ({
  id: g.id,
  titulo: g.titulo,
  casas: g.casas.map((c) => ({ slug: c.slug, identificacao: c.identificacao, casa: c.casa })),
}));

/** Título da página. Não depende da votação: fica fora do Suspense e aparece na hora ao navegar. */
export function CabecalhoVotacoes() {
  return (
    <header className="mx-auto max-w-6xl px-5 pt-12 md:pt-16">
      <p className="text-sm font-medium text-ink-2">Congresso Nacional · votações nominais em plenário</p>
      <h1 className="mt-4 text-[48px] leading-none font-medium tracking-[-0.05em] text-ink md:text-[76px]">Votações</h1>
      <p className="mt-6 max-w-2xl text-[17px] leading-relaxed text-ink-2">
        Como cada deputado e senador votou nas propostas que marcaram o governo, quem estava presente e quem seguiu a
        orientação do governo. Dados oficiais da Câmara e do Senado, atualizados em{" "}
        <span className="tabular font-mono text-[15px] text-ink">{dataCurta(baseVotacoes.atualizado_em)}</span>.
      </p>
    </header>
  );
}

export function CarregandoVotacao() {
  return (
    <div className="mx-auto max-w-6xl px-5">
      <p className="mt-12 min-h-[60vh] border-t border-linha pt-8 text-[15px] text-ink-2" aria-busy>
        Carregando a votação…
      </p>
    </div>
  );
}

export function ConteudoVotacao({ proposicao: p, votacao: v }: { proposicao: ProposicaoListada; votacao: Votacao }) {
  const casa = CASAS[p.casa];
  const contagem = contar(v.votos);
  const governo = orientacaoGoverno(v);
  const orientacaoDoGoverno = v.orientacoes.find((o) => o.lideranca.toLowerCase() === "governo")?.voto;
  const comGoverno = alinhamento(v.votos, governo);
  const partidos = porPartido(v);
  const resumo = resumoVotacoes(p);
  const brutos = dadosBrutos(p, v);

  return (
    <div className="mx-auto max-w-6xl px-5">
      <div className="mt-12 grid gap-10 border-t border-linha pt-8 lg:grid-cols-[minmax(0,21rem)_minmax(0,1fr)] lg:gap-12">
        <aside className="space-y-4">
          <SeletorProposicao grupos={SELETOR} atual={p.slug} />

          <section aria-labelledby="proposicao-titulo" className="rounded-2xl border border-linha bg-surface p-5">
            <p className="text-[13px] text-muted">{casa.nome}</p>
            <h2 id="proposicao-titulo" className="mt-1 text-[24px] leading-tight font-semibold tracking-[-0.025em] text-ink">
              {p.identificacao}
            </h2>
            <p className="mt-0.5 text-[15px] font-medium text-ink">{p.titulo}</p>
            <dl className="mt-4 space-y-3 text-sm leading-relaxed">
              <Item termo="Ementa">{p.ementa}</Item>
              {p.situacao && <Item termo="Situação">{p.situacao}</Item>}
            </dl>
            <a href={p.url} target="_blank" rel="noopener noreferrer" className="link-fino mt-4 inline-block text-sm text-ink">
              Ficha no site {casa.da} ↗
            </a>
          </section>

          <section aria-labelledby="votacao-titulo" className="rounded-2xl border border-linha bg-surface p-5">
            <h2 id="votacao-titulo" className="sr-only">
              Esta votação
            </h2>
            <div className="flex flex-wrap gap-2">
              <Etiqueta>Votação nominal</Etiqueta>
              {v.id === p.principal && <Etiqueta destaque>Votação principal</Etiqueta>}
            </div>
            <dl className="mt-4 space-y-3 text-sm leading-relaxed">
              {v.objeto && <Item termo="O que foi votado">{v.objeto}</Item>}
              <Item termo="Resultado">{v.descricao}</Item>
              <Item termo="Data">{dataHora(v.data)}</Item>
              {orientacaoDoGoverno && (
                <Item termo="Orientação do governo">
                  {orientacaoDoGoverno}
                  {comGoverno && (
                    <span className="block text-ink-2">
                      {comGoverno.com} votos seguiram, {comGoverno.contra} contrariaram
                    </span>
                  )}
                </Item>
              )}
            </dl>
            <p className="mt-4 text-sm font-medium text-ink">Placar</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              <Placar grupo="sim" rotulo="Sim" n={contagem.sim} />
              <Placar grupo="nao" rotulo="Não" n={contagem.nao} />
              <Placar grupo="outros" rotulo="Outros" n={contagem.outros} />
              <Placar grupo="ausente" rotulo="Ausentes" n={contagem.ausente} />
            </ul>
            <a href={brutos} target="_blank" rel="noopener noreferrer" className="link-fino mt-4 inline-block text-sm text-ink">
              Registro oficial da votação ↗
            </a>
          </section>
        </aside>

        <section aria-labelledby="votos-titulo" className="min-w-0">
          <h2 id="votos-titulo" className="text-[28px] leading-tight font-medium tracking-[-0.03em] text-ink">
            Como votou cada um
          </h2>
          <p className="mt-2 mb-5 text-[15px] text-ink-2">
            Os {contagem.total} {casa.plural} no exercício do mandato em {dataCurta(v.data)}, com o partido da época.
          </p>
          <TabelaVotos linhas={linhasParlamentares(p, v)} casa={p.casa} governo={governo} />
        </section>
      </div>

      <Secao
        id="partidos"
        titulo="Como cada bancada votou"
        texto={
          <>
            O comprimento da barra é o tamanho da bancada em exercício; as cores, como ela votou.
            {governo &&
              " “Com o governo” é a parcela dos votos Sim ou Não que seguiram a orientação do líder do governo."}
          </>
        }
      >
        <VotosPorPartido partidos={partidos} governo={governo} />
      </Secao>

      <Secao
        id="presenca"
        titulo="Quem estava lá"
        texto="Conta como presente quem registrou voto (Sim, Não, abstenção ou obstrução), quem presidia a sessão e, no Senado, quem estava em plenário sem votar."
      >
        <Presenca
          contagem={contagem}
          partidos={partidos}
          votacoes={resumo}
          idAtual={v.id}
          plural={casa.plural}
          daProposicao={comArtigo(p.identificacao, "de")}
          notaAusentes={
            p.casa === "camara"
              ? "em exercício e sem voto registrado"
              : "licença, missão, atividade fora do plenário ou falta"
          }
        />
      </Secao>

      <Secao
        id="votacoes"
        titulo={`Votações nominais ${comArtigo(p.identificacao, "de")} ${casa.na} (${resumo.length})`}
        texto="Além do texto principal, o plenário vota requerimentos, destaques e emendas. Votações simbólicas, sem registro de cada voto, não aparecem."
      >
        <ListaVotacoes votacoes={resumo} idAtual={v.id} />
        <div className="mt-8">
          <ListaFontes
            fontes={[
              { titulo: `${casa.nome}: ficha ${comArtigo(p.identificacao, "de")}`, url: p.url },
              { titulo: `Dados abertos ${casa.da}: votos desta votação`, url: brutos },
            ]}
          />
        </div>
      </Secao>
    </div>
  );
}

function Item({ termo, children }: { termo: string; children: ReactNode }) {
  return (
    <div>
      <dt className="font-medium text-ink">{termo}</dt>
      <dd className="text-ink-2">{children}</dd>
    </div>
  );
}

function Placar({ grupo, rotulo, n }: { grupo: GrupoVoto; rotulo: string; n: number }) {
  return (
    <li className="flex items-center gap-1.5 rounded-full border border-linha px-3 py-1 text-[13px] text-ink">
      <GlifoVoto grupo={grupo} tamanho={9} />
      <span className="tabular font-mono font-medium">{n}</span>
      <span className="text-ink-2">{rotulo}</span>
    </li>
  );
}
