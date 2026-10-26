"use client";

import { type ReactNode, useState } from "react";
import { BarrasExecucao, type ItemExecucao } from "./BarrasExecucao";
import { EstadosEMunicipios } from "./EstadosEMunicipios";
import { GradeNumeros, Secao } from "../Secao";
import { EMPRESTIMOS, ROLAGEM, pct, reais, reaisInteiros, resumoDoAno, transparencia } from "@/lib/dinheiro";
import { dataCurta } from "@/lib/formato";

// Áreas pequenas demais para uma barra própria entram em "Outras áreas".
const FATIA_MINIMA = 0.004;

export function PainelDinheiro() {
  const anos = (transparencia.anos ?? []).map(String);
  const [ano, setAno] = useState(anos.at(-1) ?? "");
  const atual = ano === anos.at(-1);
  const r = resumoDoAno(ano);
  const orc = transparencia.orcamento?.[ano];
  const rec = transparencia.receitas?.[ano];
  const emendasAno = transparencia.emendas?.por_ano?.[ano];
  const rolagem = orc?.areas[ROLAGEM];
  const emprestimos = rec?.grupos[EMPRESTIMOS];
  const ate = (d?: string | null) => (atual && d ? ` até ${dataCurta(d)}` : "");

  return (
    <>
      <nav
        aria-label="Ano e seções"
        className="sticky top-0 z-20 mt-12 border-y border-linha bg-[color-mix(in_oklab,var(--plane)_88%,transparent)] backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-2.5">
          <div role="group" aria-label="Ano" className="flex gap-1">
            {anos.map((a) => (
              <button
                key={a}
                type="button"
                aria-pressed={a === ano}
                onClick={() => setAno(a)}
                className={`tabular rounded-full px-3.5 py-1.5 font-mono text-sm transition-colors ${
                  a === ano ? "bg-ink text-white" : "text-ink-2 hover:text-ink"
                }`}
              >
                {a}
              </button>
            ))}
          </div>
          <ul className="flex gap-6 overflow-x-auto text-sm text-ink-2">
            {[
              ["gastos", "Para onde vai"],
              ["receitas", "De onde vem"],
              ["estados", "Estados e municípios"],
              ["emendas", "Emendas"],
            ].map(([id, rotulo]) => (
              <li key={id} className="shrink-0">
                <a href={`#${id}`} className="no-underline text-ink-2 hover:text-ink">
                  {rotulo}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      <div className="mx-auto max-w-6xl px-5">
        <section aria-label={`Resumo de ${ano}`} className="pt-12">
          <GradeNumeros>
            <Resumo
              rotulo="Arrecadado"
              valor={reais(r.arrecadado)}
              detalhe={`${pct(r.arrecadado, r.previsto)} dos ${reais(r.previsto)} previstos`}
            />
            <Resumo
              rotulo="Gasto (pago)"
              valor={reais(r.pago)}
              detalhe={`${pct(r.pago, r.autorizado)} dos ${reais(r.autorizado)} autorizados`}
            />
            <Resumo
              rotulo="Repassado a estados e municípios"
              valor={reais(r.repasses)}
              detalhe={`${reaisInteiros(r.repassesPorHabitante)} por habitante`}
            />
            <Resumo
              rotulo="Emendas parlamentares entregues"
              valor={reais(r.emendas.entregue)}
              detalhe={`${pct(r.emendas.entregue, r.emendas.destinado)} dos ${reais(r.emendas.destinado)} destinados`}
            />
          </GradeNumeros>
          <p className="mt-4 text-[13px] text-muted">
            Valores de {ano}
            {atual ? ", ano ainda em curso" : ""}, sem correção pela inflação. Gastos e arrecadação não incluem a rolagem
            da dívida (explicada abaixo).
          </p>
        </section>

        <Secao
          id="gastos"
          titulo="Para onde vai o dinheiro"
          texto={`Quanto o orçamento federal de ${ano} autorizou gastar em cada área e quanto já foi pago${ate(orc?.dados_ate)}.`}
        >
          {orc ? (
            <>
              <BarrasExecucao itens={areasDoOrcamento(orc.areas)} rotuloParte="Pago" rotuloTotal="Autorizado no orçamento" />
              {rolagem && (
                <Nota titulo="Fora desta conta: a rolagem da dívida">
                  O orçamento de {ano} autorizou {reais(rolagem.autorizado)} para trocar títulos da dívida que vencem por
                  títulos novos ({reais(rolagem.pago)} pagos). É dinheiro que entra com a venda de títulos e sai quase ao
                  mesmo tempo para pagar os antigos. Se entrasse na conta, a rolagem seria{" "}
                  {pct(rolagem.autorizado, rolagem.autorizado + r.autorizado)} de tudo o que o orçamento autorizou. Os juros e
                  as amortizações pagas com outras receitas estão na barra &ldquo;Juros e amortização da dívida&rdquo;.
                </Nota>
              )}
            </>
          ) : (
            <SemDado />
          )}
        </Secao>

        <Secao
          id="receitas"
          titulo="De onde vem o dinheiro"
          texto={`Quanto a União previa arrecadar em ${ano} e quanto entrou${ate(rec?.dados_ate)}.`}
        >
          {rec ? (
            <div className="space-y-12">
              <BarrasExecucao
                itens={itensDe(rec.grupos, "previsto", "arrecadado", [EMPRESTIMOS])}
                rotuloParte="Arrecadado"
                rotuloTotal="Previsto"
              />
              <div>
                <h3 className="mb-4 text-lg font-semibold tracking-[-0.01em] text-ink">Os principais tributos</h3>
                <BarrasExecucao
                  itens={itensDe(rec.tributos, "previsto", "arrecadado", [], ["Outros impostos e contribuições"])}
                  rotuloParte="Arrecadado"
                  rotuloTotal="Previsto"
                />
              </div>
              {emprestimos && (
                <Nota titulo="Fora desta conta: os empréstimos">
                  Em {ano}, a União levantou {reais(emprestimos.arrecadado)} vendendo títulos da dívida (previsão de{" "}
                  {reais(emprestimos.previsto)}). A maior parte serve para pagar títulos que vencem, a rolagem da dívida.
                  Por isso esse dinheiro não aparece como arrecadação.
                </Nota>
              )}
            </div>
          ) : (
            <SemDado />
          )}
        </Secao>

        <Secao
          id="estados"
          titulo="Estados e municípios"
          texto="Quanto o governo federal repassou a cada estado e às suas prefeituras: os fundos de participação, a complementação do Fundeb, royalties e as transferências do SUS, da educação e de convênios."
        >
          <EstadosEMunicipios ano={ano} />
        </Secao>

        <Secao
          id="emendas"
          titulo="Emendas parlamentares"
          texto="Dinheiro do orçamento cujo destino é indicado por deputados e senadores. Destinado é o valor empenhado; entregue é o que foi efetivamente pago, inclusive em anos seguintes."
        >
          <div className="space-y-12">
            <div>
              <h3 className="mb-4 text-lg font-semibold tracking-[-0.01em] text-ink">Ano a ano</h3>
              <BarrasExecucao
                itens={anos
                  .filter((a) => transparencia.emendas?.por_ano?.[a])
                  .map((a) => ({
                    nome: a,
                    total: transparencia.emendas.por_ano[a].total.destinado,
                    parte: transparencia.emendas.por_ano[a].total.entregue,
                  }))}
                rotuloParte="Entregue"
                rotuloTotal="Destinado"
              />
              <p className="mt-3 text-[13px] text-muted">
                Emendas de anos anteriores têm mais tempo para serem pagas, por isso a fatia entregue cai nos anos mais
                recentes.
              </p>
            </div>
            {emendasAno && (
              <>
                <div>
                  <h3 className="mb-4 text-lg font-semibold tracking-[-0.01em] text-ink">Por tipo, em {ano}</h3>
                  <BarrasExecucao
                    itens={itensDe(emendasAno.tipos, "destinado", "entregue")}
                    rotuloParte="Entregue"
                    rotuloTotal="Destinado"
                  />
                  <p className="mt-3 text-[13px] text-muted">
                    Na transferência especial, a &ldquo;emenda Pix&rdquo;, o dinheiro vai direto para o caixa do estado ou
                    da prefeitura, sem projeto definido de antemão.
                  </p>
                </div>
                <div>
                  <h3 className="mb-4 text-lg font-semibold tracking-[-0.01em] text-ink">Por área, em {ano}</h3>
                  <BarrasExecucao
                    itens={agruparPequenos(itensDe(emendasAno.areas, "destinado", "entregue"), 8)}
                    rotuloParte="Entregue"
                    rotuloTotal="Destinado"
                  />
                </div>
              </>
            )}
          </div>
        </Secao>
      </div>
    </>
  );
}

function areasDoOrcamento(areas: Record<string, { autorizado: number; pago: number }>): ItemExecucao[] {
  const itens = Object.entries(areas)
    .filter(([n]) => n !== ROLAGEM)
    .map(([nome, v]) => ({ nome, total: v.autorizado, parte: v.pago }));
  const total = itens.reduce((a, i) => a + i.total, 0);
  const grandes = itens.filter((i) => i.total >= total * FATIA_MINIMA);
  const pequenos = itens.filter((i) => i.total < total * FATIA_MINIMA);
  return [
    ...grandes.sort((a, b) => b.total - a.total),
    ...(pequenos.length ? [somarItens("Outras áreas", pequenos)] : []),
  ];
}

/** Converte um mapa { nome: { previsto, arrecadado } } em itens de barra, do maior para o menor. */
function itensDe<K extends string>(
  mapa: Record<string, Record<K, number>>,
  chaveTotal: K,
  chaveParte: K,
  excluir: string[] = [],
  noFim: string[] = [],
): ItemExecucao[] {
  const itens = Object.entries(mapa)
    .filter(([n]) => !excluir.includes(n))
    .map(([nome, v]) => ({ nome, total: v[chaveTotal], parte: v[chaveParte] }))
    .sort((a, b) => b.total - a.total || b.parte - a.parte);
  return [...itens.filter((i) => !noFim.includes(i.nome)), ...itens.filter((i) => noFim.includes(i.nome))];
}

function agruparPequenos(itens: ItemExecucao[], quantos: number) {
  if (itens.length <= quantos + 1) return itens;
  return [...itens.slice(0, quantos), somarItens("Outras áreas", itens.slice(quantos))];
}

const somarItens = (nome: string, itens: ItemExecucao[]): ItemExecucao => ({
  nome,
  total: itens.reduce((a, i) => a + i.total, 0),
  parte: itens.reduce((a, i) => a + i.parte, 0),
});

function Resumo({ rotulo, valor, detalhe }: { rotulo: string; valor: string; detalhe: string }) {
  return (
    <div className="bg-surface p-5">
      <p className="text-[13px] font-medium text-ink-2">{rotulo}</p>
      <p className="tabular mt-4 font-mono text-[30px] leading-none font-medium tracking-[-0.04em] text-ink">{valor}</p>
      <p className="mt-3 text-[13px] text-muted">{detalhe}</p>
    </div>
  );
}

function Nota({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="mt-8 max-w-3xl border-l-2 border-linha-forte pl-5">
      <p className="text-[15px] font-semibold text-ink">{titulo}</p>
      <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">{children}</p>
    </div>
  );
}

function SemDado() {
  return <p className="text-ink-2">Os dados deste ano ainda não foram baixados.</p>;
}
