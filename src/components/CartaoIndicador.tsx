import { type ConfigIndicador, tom, variacao, variacaoReal } from "@/lib/dados";
import { mesAno, numero, partesValor, sinal, valorFormatado } from "@/lib/formato";
import type { Ponto } from "@/lib/tipos";

type Props = {
  cfg: ConfigIndicador;
  atual?: Ponto;
  /** Valor de referência (ex.: dez/2022, antes da posse). Sem ele, mostra só o valor atual. */
  base?: Ponto;
  /** Padrão: o mês do próprio ponto-base, para o rótulo nunca divergir do dado. */
  rotuloBase?: string;
  /** Linha extra de contexto, ex.: ganho real do salário mínimo. */
  nota?: string;
  /** Rótulo de período quando o dado não é mensal (ex.: "média 2023–2025"). */
  periodo?: string;
};

const COR_TOM = { bom: "text-delta-good", ruim: "text-delta-bad", neutro: "text-ink-2" };
const DESCR_TOM = { bom: "melhora", ruim: "piora", neutro: "" };

/** Célula de número. Sem borda própria: fica dentro de uma GradeNumeros. */
export function CartaoIndicador({ cfg, atual, base, rotuloBase, nota, periodo }: Props) {
  if (!atual) {
    return (
      <div className="bg-surface p-5">
        <p className="text-[13px] font-medium text-ink-2">{cfg.titulo}</p>
        <p className="mt-3 text-sm text-muted">Dado indisponível no momento.</p>
      </div>
    );
  }

  const delta = base ? variacao(cfg, base.valor, atual.valor) : undefined;
  const { principal, unidade } = partesValor(atual.valor, cfg.formato);
  // Reajuste em reais sem descontar a inflação engana; para esses valores, o ganho real vem junto.
  const real = cfg.deflacionar && base ? variacaoReal(base, atual) : undefined;
  const notas = [
    real &&
      `Ganho real de ${sinal(real.real, 1)}% descontada a inflação (IPCA de ${mesAno(real.de)} a ${mesAno(real.ate)}: ${numero(real.inflacao, 1)}%).`,
    nota,
  ].filter((n): n is string => Boolean(n));

  return (
    <div className="flex flex-col bg-surface p-5">
      <p className="text-[13px] font-medium text-ink-2">{cfg.titulo}</p>
      <p className="mt-4 flex items-baseline gap-1.5 text-ink">
        <span className="tabular font-mono text-[30px] leading-none font-medium tracking-[-0.04em]">{principal}</span>
        {unidade && <span className="text-sm text-ink-2">{unidade}</span>}
      </p>
      <p className="mt-2 text-xs text-muted">{periodo ?? mesAno(atual.data)}</p>
      {base && delta !== undefined && (
        <Variacao cfg={cfg} delta={delta} base={base} rotuloBase={rotuloBase ?? `em ${mesAno(base.data)}`} />
      )}
      {notas.map((n) => (
        <p key={n} className="mt-2 text-xs leading-relaxed text-ink-2">
          {n}
        </p>
      ))}
    </div>
  );
}

function Variacao({ cfg, delta, base, rotuloBase }: { cfg: ConfigIndicador; delta: number; base: Ponto; rotuloBase: string }) {
  const casas = cfg.variacao === "pp" && cfg.formato.casas > 1 ? 2 : 1;
  const unidade = cfg.variacao === "pp" ? " p.p." : "%";
  // Uma variação que some no arredondamento não deve aparecer como piora ou melhora.
  const estavel = Number(delta.toFixed(casas)) === 0;
  const t = estavel ? "neutro" : tom(cfg, delta);
  const seta = estavel ? "" : delta > 0 ? "↑ " : "↓ ";

  return (
    <p className="mt-auto pt-4 text-[13px] leading-snug">
      <span className={`font-mono font-medium ${COR_TOM[t]}`}>
        <span aria-hidden>{seta}</span>
        {estavel ? "estável" : `${sinal(delta, casas)}${unidade}`}
      </span>
      {DESCR_TOM[t] && <span className="sr-only"> ({DESCR_TOM[t]})</span>}
      <span className="text-muted">
        {" "}
        vs. {valorFormatado(base.valor, cfg.formato)} {rotuloBase}
      </span>
    </p>
  );
}
