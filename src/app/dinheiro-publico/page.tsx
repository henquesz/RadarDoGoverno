import type { Metadata } from "next";
import { PainelDinheiro } from "@/components/dinheiro/PainelDinheiro";
import { EmBreve } from "@/components/EmBreve";
import { EM_BREVE } from "@/lib/em-breve";
import { ListaFontes } from "@/components/ListaFontes";
import { Secao } from "@/components/Secao";
import { transparencia } from "@/lib/dinheiro";
import { dataCurta } from "@/lib/formato";

export const metadata: Metadata = {
  title: "Dinheiro público",
  description:
    "Quanto o governo federal arrecada, onde gasta, quanto repassa a cada estado e município e para onde vão as emendas parlamentares. Dados do Portal da Transparência e do Tesouro Nacional.",
};

const FONTES = [
  { titulo: "CGU, Portal da Transparência: orçamento da despesa", url: "https://portaldatransparencia.gov.br/download-de-dados/orcamento-despesa" },
  { titulo: "CGU, Portal da Transparência: receitas", url: "https://portaldatransparencia.gov.br/download-de-dados/receitas" },
  { titulo: "CGU, Portal da Transparência: emendas parlamentares", url: "https://portaldatransparencia.gov.br/download-de-dados/emendas-parlamentares" },
  { titulo: "CGU, Portal da Transparência: transferências", url: "https://portaldatransparencia.gov.br/download-de-dados/transferencias" },
  {
    titulo: "Tesouro Nacional: transferências constitucionais para estados",
    url: "https://www.tesourotransparente.gov.br/ckan/dataset/transferencias-constitucionais-para-estados",
  },
  {
    titulo: "Tesouro Nacional: transferências constitucionais para municípios",
    url: "https://www.tesourotransparente.gov.br/ckan/dataset/transferencias-constitucionais-para-municipios",
  },
  { titulo: "IBGE: população estimada por estado (tabela 6579)", url: "https://sidra.ibge.gov.br/tabela/6579" },
  { titulo: "IBGE: malha das unidades da federação", url: "https://servicodados.ibge.gov.br/api/docs/malhas?versao=3" },
];

export default function DinheiroPublico() {
  if (EM_BREVE.dinheiroPublico) {
    return (
      <EmBreve
        titulo="Dinheiro público"
        texto="Quanto a União arrecada, onde gasta, quanto repassa a cada estado e prefeitura e para onde vão as emendas parlamentares, com dados do Portal da Transparência e do Tesouro Nacional. A seção está em revisão e entra no ar em breve."
      />
    );
  }
  return (
    <>
      <header className="mx-auto max-w-6xl px-5 pt-12 md:pt-16">
        <p className="text-sm font-medium text-ink-2">Governo federal · dados abertos</p>
        <h1 className="mt-4 text-[48px] leading-none font-medium tracking-[-0.05em] text-ink md:text-[76px]">
          Dinheiro público
        </h1>
        <p className="mt-6 max-w-2xl text-[17px] leading-relaxed text-ink-2">
          Quanto a União arrecada, onde gasta, quanto repassa a cada estado e prefeitura e para onde vão as emendas
          parlamentares. Números do Portal da Transparência e do Tesouro Nacional, atualizados em{" "}
          <span className="tabular font-mono text-[15px] text-ink">{dataCurta(transparencia.atualizado_em)}</span>.
        </p>
      </header>

      <PainelDinheiro />

      <div className="mx-auto max-w-6xl px-5">
        <Secao id="notas" titulo="Fontes e notas">
          <div className="grid gap-10 md:grid-cols-2">
            <ul className="space-y-3 text-[15px] leading-relaxed text-ink-2">
              <li>
                <strong className="font-semibold text-ink">Valores nominais.</strong> Não corrigimos pela inflação; para
                comparar anos, considere que os preços subiram no período.
              </li>
              <li>
                <strong className="font-semibold text-ink">Pago</strong> é o que saiu do caixa no próprio ano. Restos a
                pagar de anos anteriores não entram nas barras do orçamento.
              </li>
              <li>
                <strong className="font-semibold text-ink">Repasses a estados e municípios</strong> somam os fundos de
                participação (FPE e FPM), royalties, IPI-Exportação e ITR (Tesouro) às transferências legais e voluntárias
                para governos estaduais e prefeituras (Portal da Transparência). Do Fundeb, contamos só a complementação
                da União; o resto do fundo é imposto dos próprios estados e municípios. Subsídios a empresas e repasses
                a entidades privadas ficam de fora.
              </li>
            </ul>
            <ul className="space-y-3 text-[15px] leading-relaxed text-ink-2">
              <li>
                <strong className="font-semibold text-ink">Emendas</strong> são contadas pelo ano do orçamento em que foram
                feitas. O estado é o local de aplicação informado; emendas de alcance nacional não aparecem no mapa.
              </li>
              <li>
                <strong className="font-semibold text-ink">Licitações ainda não estão aqui.</strong> O Portal da
                Transparência publicou licitações até abril de 2024; desde então, as compras públicas ficam no Portal
                Nacional de Contratações Públicas (PNCP), que reúne União, estados e municípios em dezenas de milhares de
                registros por mês.
              </li>
            </ul>
          </div>
          <div className="mt-10">
            <ListaFontes fontes={FONTES} />
          </div>
        </Secao>
      </div>
    </>
  );
}
