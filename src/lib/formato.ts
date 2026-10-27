// As datas dos dados são "AAAA-MM-DD" sem fuso; formatamos em UTC para não
// voltar um dia ao converter para o horário de Brasília.

const meses = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

function partes(iso: string) {
  const [a, m, d] = iso.slice(0, 10).split("-").map(Number);
  return { a, m, d };
}

export function mesAno(iso: string) {
  const { a, m } = partes(iso);
  return `${meses[m - 1]}/${a}`;
}

const mesesPorExtenso = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
/** "2026-09" (ou uma data ISO) → "setembro de 2026". */
export const mesPorExtenso = (am: string) => `${mesesPorExtenso[Number(am.slice(5, 7)) - 1]} de ${am.slice(0, 4)}`;

export function mesCurto(iso: string) {
  const { a, m } = partes(iso);
  return `${meses[m - 1]}/${String(a).slice(2)}`;
}

export function dataCurta(iso: string) {
  const { a, m, d } = partes(iso);
  return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${a}`;
}

/** "07/07/2023 às 01h39", no horário de Brasília em que as Casas registram; só a data se não houver hora. */
export function dataHora(iso: string) {
  return iso.length > 10 ? `${dataCurta(iso)} às ${iso.slice(11, 13)}h${iso.slice(14, 16)}` : dataCurta(iso);
}

export function dataLonga(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "UTC" }).format(new Date(iso));
}

export function numero(valor: number, casas = 1) {
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  })
    .format(valor)
    .replace("-", "−");
}

export function sinal(valor: number, casas = 1) {
  const texto = numero(Math.abs(valor), casas);
  if (valor > 0) return `+${texto}`;
  if (valor < 0) return `−${texto}`;
  return texto;
}

export type FormatoValor = { prefixo?: string; sufixo?: string; casas: number };

export function valorFormatado(valor: number, f: FormatoValor) {
  return `${f.prefixo ?? ""}${numero(valor, f.casas)}${f.sufixo ?? ""}`;
}

/** Separa o número (com "%" ou "R$") do resto da unidade, para mostrar "82,9%" grande e "do PIB" pequeno. */
export function partesValor(valor: number, f: FormatoValor) {
  const sufixo = f.sufixo ?? "";
  const pct = sufixo.startsWith("%");
  return {
    principal: `${f.prefixo ?? ""}${numero(valor, f.casas)}${pct ? "%" : ""}`,
    unidade: (pct ? sufixo.slice(1) : sufixo).trim(),
  };
}
