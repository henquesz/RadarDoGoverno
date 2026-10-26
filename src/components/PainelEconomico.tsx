import { CartaoGrafico } from "./CartaoGrafico";
import { CartaoIndicador } from "./CartaoIndicador";
import { GradeNumeros } from "./Secao";
import { GraficoBarras } from "./graficos/GraficoBarras";
import { GraficoLinha, type SerieGrafico } from "./graficos/GraficoLinha";
import {
  BASE_3_MANDATO,
  CONFIG,
  crescimentoMedio,
  inflacaoAcumulada,
  pontoAte,
  serie,
  ultimo,
} from "@/lib/dados";
import { mesAno, numero, sinal, valorFormatado } from "@/lib/formato";
import type { Ponto, Serie } from "@/lib/tipos";

const POSSE = [{ data: "2023-01-01", rotulo: "posse" }];

function tabelaMensal(series: Serie[], ids: string[]) {
  const datas = [...new Set(series.flatMap((s) => s.dados.map((p) => p.data)))].sort().reverse();
  return {
    colunas: ["Mês", ...series.map((s) => s.nome)],
    linhas: datas.map((d) => [
      mesAno(d),
      ...series.map((s, i) => {
        const p = s.dados.find((x) => x.data === d);
        return p ? valorFormatado(p.valor, CONFIG[ids[i]].formato) : "–";
      }),
    ]),
  };
}

function graficoSimples(id: string, opcoes: Partial<Parameters<typeof GraficoLinha>[0]> = {}) {
  const s = serie(id);
  if (!s) return null;
  const cfg = CONFIG[id];
  const atual = ultimo(s);
  return (
    <CartaoGrafico
      key={id}
      titulo={cfg.titulo}
      explicacao={cfg.explicacao}
      series={[s]}
      tabela={tabelaMensal([s], [id])}
    >
      <GraficoLinha
        series={[{ id, nome: cfg.titulo, cor: "var(--series-1)", dados: s.dados }]}
        formato={cfg.formato}
        marcos={POSSE}
        descricao={`${cfg.titulo} de ${mesAno(s.dados[0].data)} a ${atual ? mesAno(atual.data) : ""}. Último valor: ${
          atual ? valorFormatado(atual.valor, cfg.formato) : "indisponível"
        }.`}
        {...opcoes}
      />
    </CartaoGrafico>
  );
}

/** Painel do 3º mandato: "como estava ao assumir" (dez/2022) x "como está agora". */
export function PainelEconomico() {
  const pib = serie("pib_crescimento");
  const anosMandato = pib?.dados.filter((p) => p.data >= "2023-01-01") ?? [];
  const pib2022 = pib?.dados.find((p) => p.data.startsWith("2022"));
  const mediaPib = crescimentoMedio(anosMandato);
  const ultimoAnoPib = anosMandato.at(-1)?.data.slice(0, 4);

  const salario = serie("salario_minimo");
  const salarioBase = pontoAte(salario, BASE_3_MANDATO);
  const salarioAtual = ultimo(salario);
  const ipcaMensal = serie("ipca_mensal");
  const ultimoIpca = ultimo(ipcaMensal);
  const inflacaoPeriodo = ultimoIpca ? inflacaoAcumulada(BASE_3_MANDATO, ultimoIpca.data) : undefined;
  const ganhoReal =
    salarioBase && salarioAtual && inflacaoPeriodo !== undefined
      ? ((salarioAtual.valor / salarioBase.valor) / (1 + inflacaoPeriodo / 100) - 1) * 100
      : undefined;

  const cartoes: { id: string; atual?: Ponto; base?: Ponto; nota?: string; periodo?: string; rotuloBase?: string }[] = [
    {
      id: "pib_crescimento",
      atual: mediaPib !== undefined && ultimoAnoPib ? { data: `${ultimoAnoPib}-01-01`, valor: mediaPib } : undefined,
      base: pib2022,
      periodo: `média anual de 2023 a ${ultimoAnoPib}`,
      rotuloBase: "em 2022",
    },
    ...["ipca_12m", "desemprego", "divida_bruta", "resultado_primario", "selic", "dolar"].map((id) => ({
      id,
      atual: ultimo(serie(id)),
      base: pontoAte(serie(id), BASE_3_MANDATO),
      rotuloBase: "em dez/2022",
    })),
    {
      id: "salario_minimo",
      atual: salarioAtual,
      base: salarioBase,
      rotuloBase: "em 2022",
      nota:
        ganhoReal !== undefined && ultimoIpca
          ? `Ganho real de ${sinal(ganhoReal, 1)}% descontada a inflação (IPCA de jan/2023 a ${mesAno(ultimoIpca.data)}: ${numero(inflacaoPeriodo!, 1)}%).`
          : undefined,
    },
  ];

  const bruta = serie("divida_bruta");
  const liquida = serie("divida_liquida");
  const seriesDivida: SerieGrafico[] = [
    bruta && { id: "divida_bruta", nome: "Dívida bruta (DBGG)", cor: "var(--series-1)", dados: bruta.dados },
    liquida && { id: "divida_liquida", nome: "Dívida líquida (DLSP)", cor: "var(--series-2)", dados: liquida.dados },
  ].filter((s): s is SerieGrafico => Boolean(s));

  return (
    <div className="space-y-4">
      <GradeNumeros>
        {cartoes.map((c) => (
          <CartaoIndicador key={c.id} cfg={CONFIG[c.id]} {...c} />
        ))}
      </GradeNumeros>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {pib && (
          <CartaoGrafico
            titulo="Crescimento do PIB por ano"
            explicacao={`${CONFIG.pib_crescimento.explicacao} O resultado de 2026 sai em março de 2027.`}
            series={[pib]}
            tabela={{
              colunas: ["Ano", "Crescimento real"],
              linhas: [...pib.dados].reverse().map((p) => [p.data.slice(0, 4), `${numero(p.valor, 2)}%`]),
            }}
          >
            <GraficoBarras
              barras={pib.dados.map((p) => ({
                rotulo: p.data.slice(0, 4),
                valor: p.valor,
                destaque: p.data >= "2023-01-01",
              }))}
              formato={CONFIG.pib_crescimento.formato}
              legendaDestaque="Durante o mandato"
              legendaOutros="Ano anterior à posse"
              descricao={`Crescimento real do PIB: ${pib.dados
                .map((p) => `${p.data.slice(0, 4)}: ${numero(p.valor, 1)}%`)
                .join("; ")}.`}
            />
          </CartaoGrafico>
        )}

        {graficoSimples("ibc_br")}

        {graficoSimples("ipca_12m", {
          faixaY: { de: 1.5, ate: 4.5, rotulo: "tolerância da meta" },
          linhaY: { valor: 3, rotulo: "meta 3%" },
        })}

        {graficoSimples("desemprego")}

        {seriesDivida.length > 0 && (
          <CartaoGrafico
            titulo="Dívida pública"
            explicacao="Dívida bruta (tudo o que o governo deve) e líquida (descontados os ativos), em % do PIB."
            series={[bruta, liquida].filter((s): s is Serie => Boolean(s))}
            tabela={tabelaMensal(
              [bruta, liquida].filter((s): s is Serie => Boolean(s)),
              seriesDivida.map((s) => s.id),
            )}
          >
            <GraficoLinha
              series={seriesDivida}
              formato={CONFIG.divida_bruta.formato}
              marcos={POSSE}
              descricao="Dívida bruta e líquida do setor público em % do PIB desde janeiro de 2022."
            />
          </CartaoGrafico>
        )}

        {graficoSimples("resultado_primario", { linhaY: { valor: 0, rotulo: "equilíbrio" } })}
        {graficoSimples("selic")}
        {graficoSimples("dolar")}
        {graficoSimples("salario_minimo", { degrau: true })}
      </div>
    </div>
  );
}
