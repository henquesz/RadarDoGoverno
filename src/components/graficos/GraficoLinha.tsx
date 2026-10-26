"use client";

import {
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import { type FormatoValor, mesAno, mesCurto, numero, valorFormatado } from "@/lib/formato";
import type { Ponto } from "@/lib/tipos";
import { CaixaTooltip, EIXO, GRADE, Legenda, ROTULO, TOOLTIP_CURSOR } from "./comum";

export type SerieGrafico = { id: string; nome: string; cor: string; dados: Ponto[] };

type Props = {
  series: SerieGrafico[];
  formato: FormatoValor;
  /** Linhas verticais de marco, ex.: posse. A data precisa existir nos dados. */
  marcos?: { data: string; rotulo: string }[];
  faixaY?: { de: number; ate: number; rotulo: string };
  linhaY?: { valor: number; rotulo: string };
  degrau?: boolean;
  altura?: number;
  descricao: string;
};

type Linha = { data: string } & Record<string, number | string | undefined>;

function juntar(series: SerieGrafico[]): Linha[] {
  const porData = new Map<string, Linha>();
  for (const s of series) {
    for (const p of s.dados) {
      const linha = porData.get(p.data) ?? { data: p.data };
      linha[s.id] = p.valor;
      porData.set(p.data, linha);
    }
  }
  return [...porData.values()].sort((a, b) => a.data.localeCompare(b.data));
}

export function GraficoLinha({ series, formato, marcos = [], faixaY, linhaY, degrau, altura = 240, descricao }: Props) {
  const dados = juntar(series);
  const ultimoIndice = Object.fromEntries(
    series.map((s) => [s.id, dados.findLastIndex((l) => typeof l[s.id] === "number")]),
  );
  const casasEixo = formato.casas > 1 ? 1 : formato.casas;

  const conteudoTooltip = ({ active, payload, label }: TooltipContentProps) => {
    if (!active || !payload?.length) return null;
    return (
      <CaixaTooltip titulo={mesAno(String(label))}>
        {payload.map((item) => (
          <li key={String(item.dataKey)} className="flex items-center gap-2">
            <span aria-hidden className="h-0.5 w-3 rounded-full" style={{ background: item.color }} />
            <strong className="font-mono font-medium">{valorFormatado(Number(item.value), formato)}</strong>
            {series.length > 1 && <span className="text-white/70">{item.name}</span>}
          </li>
        ))}
      </CaixaTooltip>
    );
  };

  return (
    <figure aria-label={descricao} className="m-0">
      {series.length > 1 && <Legenda itens={series.map((s) => ({ nome: s.nome, cor: s.cor, forma: "linha" }))} />}
      <LineChart
        responsive
        style={{ width: "100%", height: altura }}
        data={dados}
        margin={{ top: 16, right: 56, bottom: 0, left: 0 }}
        accessibilityLayer
      >
        <CartesianGrid vertical={false} {...GRADE} />
        {faixaY && (
          <ReferenceArea
            y1={faixaY.de}
            y2={faixaY.ate}
            fill="var(--surface-2)"
            fillOpacity={1}
            ifOverflow="extendDomain"
            label={{ value: faixaY.rotulo, position: "insideBottomRight", fill: "var(--ink-2)", fontSize: 11 }}
          />
        )}
        {linhaY && (
          <ReferenceLine
            y={linhaY.valor}
            stroke="var(--axis)"
            ifOverflow="extendDomain"
            label={{ value: linhaY.rotulo, position: "insideBottomLeft", fill: "var(--ink-2)", fontSize: 11 }}
          />
        )}
        {marcos.map((m) => (
          <ReferenceLine
            key={m.data}
            x={m.data}
            stroke="var(--ink-2)"
            strokeWidth={1}
            strokeDasharray="3 3"
            label={{ value: m.rotulo, position: "insideTopRight", fill: "var(--ink-2)", fontSize: 11 }}
          />
        ))}
        <XAxis dataKey="data" tickFormatter={mesCurto} minTickGap={28} {...EIXO} axisLine={{ stroke: "var(--axis)" }} />
        <YAxis
          width={48}
          domain={["auto", "auto"]}
          tickFormatter={(v: number) => numero(v, casasEixo)}
          tickCount={5}
          {...EIXO}
          axisLine={false}
        />
        <Tooltip content={conteudoTooltip} cursor={TOOLTIP_CURSOR} isAnimationActive={false} />
        {series.map((s) => (
          <Line
            key={s.id}
            dataKey={s.id}
            name={s.nome}
            type={degrau ? "stepAfter" : "monotone"}
            stroke={s.cor}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            dot={false}
            activeDot={{ r: 4, stroke: "var(--surface)", strokeWidth: 2, fill: s.cor }}
            connectNulls
            isAnimationActive={false}
          >
            <LabelList
              dataKey={s.id}
              content={({ index, x, y, value }) =>
                index === ultimoIndice[s.id] ? (
                  <text x={Number(x) + 8} y={Number(y)} dy={4} {...ROTULO}>
                    {numero(Number(value), formato.casas)}
                  </text>
                ) : null
              }
            />
          </Line>
        ))}
      </LineChart>
    </figure>
  );
}
