"use client";

import { Bar, BarChart, CartesianGrid, Cell, LabelList, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";
import { type FormatoValor, numero, valorFormatado } from "@/lib/formato";
import { CaixaTooltip, EIXO, GRADE, Legenda, ROTULO } from "./comum";

export type Barra = { rotulo: string; valor: number; destaque: boolean };

type Props = {
  barras: Barra[];
  formato: FormatoValor;
  legendaDestaque: string;
  legendaOutros: string;
  altura?: number;
  descricao: string;
};

export function GraficoBarras({ barras, formato, legendaDestaque, legendaOutros, altura = 240, descricao }: Props) {
  const conteudoTooltip = ({ active, payload, label }: TooltipContentProps) => {
    if (!active || !payload?.length) return null;
    const item = payload[0];
    return (
      <CaixaTooltip titulo={String(label)}>
        <li className="flex items-center gap-2">
          <strong className="font-mono font-medium">{valorFormatado(Number(item.value), formato)}</strong>
        </li>
      </CaixaTooltip>
    );
  };

  return (
    <figure aria-label={descricao} className="m-0">
      <Legenda
        itens={[
          { nome: legendaDestaque, cor: "var(--series-1)", forma: "barra" },
          { nome: legendaOutros, cor: "var(--series-muted)", forma: "barra" },
        ]}
      />
      <BarChart
        responsive
        style={{ width: "100%", height: altura }}
        data={barras}
        margin={{ top: 20, right: 8, bottom: 0, left: 0 }}
        accessibilityLayer
      >
        <CartesianGrid vertical={false} {...GRADE} />
        <XAxis dataKey="rotulo" {...EIXO} axisLine={{ stroke: "var(--axis)" }} />
        <YAxis width={48} tickFormatter={(v: number) => numero(v, 0)} {...EIXO} axisLine={false} />
        <Tooltip content={conteudoTooltip} cursor={{ fill: "var(--wash)" }} isAnimationActive={false} />
        <Bar dataKey="valor" maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false}>
          {barras.map((b) => (
            <Cell key={b.rotulo} fill={b.destaque ? "var(--series-1)" : "var(--series-muted)"} />
          ))}
          <LabelList
            dataKey="valor"
            position="top"
            formatter={(v) => valorFormatado(Number(v), formato)}
            {...ROTULO}
          />
        </Bar>
      </BarChart>
    </figure>
  );
}
