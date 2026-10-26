"use client";

import { useRouter } from "next/navigation";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";
import { numero } from "@/lib/formato";
import { CaixaTooltip, EIXO, GRADE, ROTULO } from "./comum";

export type PontoPresenca = {
  id: string;
  rotulo: string;
  presentes: number;
  total: number;
  descricao: string;
  href: string;
  atual: boolean;
};

type Props = {
  pontos: PontoPresenca[];
  altura?: number;
  descricao: string;
};

/** Presentes em cada votação, na ordem em que aconteceram. A votação da página fica em destaque. */
export function GraficoPresenca({ pontos, altura = 240, descricao }: Props) {
  const router = useRouter();
  const indiceAtual = pontos.findIndex((p) => p.atual);

  const conteudoTooltip = ({ active, payload }: TooltipContentProps) => {
    if (!active || !payload?.length) return null;
    const p = payload[0].payload as PontoPresenca;
    return (
      <CaixaTooltip titulo={p.rotulo}>
        <li>
          <strong className="font-mono font-medium">{p.presentes}</strong>{" "}
          <span className="text-white/70">
            de {p.total} presentes ({numero((p.presentes / p.total) * 100, 0)}%)
          </span>
        </li>
        <li className="max-w-64 pt-1 text-[13px] leading-snug text-white/70">{p.descricao}</li>
      </CaixaTooltip>
    );
  };

  return (
    <figure aria-label={descricao} className="m-0">
      <BarChart
        responsive
        style={{ width: "100%", height: altura }}
        data={pontos}
        margin={{ top: 20, right: 8, bottom: 0, left: 0 }}
        accessibilityLayer
      >
        <CartesianGrid vertical={false} {...GRADE} />
        <XAxis dataKey="rotulo" minTickGap={20} {...EIXO} axisLine={{ stroke: "var(--axis)" }} />
        <YAxis width={40} domain={[0, Math.max(...pontos.map((p) => p.total))]} {...EIXO} axisLine={false} />
        <Tooltip content={conteudoTooltip} cursor={{ fill: "var(--wash)" }} isAnimationActive={false} />
        <Bar
          dataKey="presentes"
          maxBarSize={24}
          radius={[4, 4, 0, 0]}
          isAnimationActive={false}
          cursor="pointer"
          onClick={(_, i) => {
            if (!pontos[i].atual) router.push(pontos[i].href, { scroll: false });
          }}
        >
          {pontos.map((p) => (
            <Cell key={p.id} fill={p.atual ? "var(--ink)" : "var(--series-muted)"} />
          ))}
          <LabelList
            dataKey="presentes"
            content={({ index, x, y, width, value }) =>
              index === indiceAtual ? (
                <text x={Number(x) + Number(width) / 2} y={Number(y) - 6} textAnchor="middle" {...ROTULO}>
                  {String(value)}
                </text>
              ) : null
            }
          />
        </Bar>
      </BarChart>
    </figure>
  );
}
