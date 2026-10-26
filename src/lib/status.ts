import type { Avaliacao, StatusPromessa } from "./tipos";

/** Forma do glifo: a segunda pista, além do rótulo, para o status nunca depender só da cor. */
export type Glifo = "cheio" | "metade" | "ponto" | "vazio" | "x" | "tracejado";

export type EstiloSelo = {
  rotulo: string;
  glifo: Glifo;
  cor: string;
  descricao: string;
};

// Escala divergente: azul do mais entregue ao menos, cinza no meio, vermelho para descumprida.
// A ordem é a da barra do placar, validada para contraste e daltonismo entre vizinhos.
export const ORDEM_STATUS: StatusPromessa[] = [
  "cumprida",
  "parcial",
  "em-andamento",
  "nao-iniciada",
  "descumprida",
  "aguardando-posse",
];

export const STATUS: Record<StatusPromessa, EstiloSelo> = {
  cumprida: {
    rotulo: "Cumprida",
    glifo: "cheio",
    cor: "var(--st-cumprida)",
    descricao: "Entregue como foi anunciada.",
  },
  parcial: {
    rotulo: "Cumprida em parte",
    glifo: "metade",
    cor: "var(--st-parcial)",
    descricao: "Entregue de forma incompleta, menor ou diferente do prometido.",
  },
  "em-andamento": {
    rotulo: "Em andamento",
    glifo: "ponto",
    cor: "var(--st-andamento)",
    descricao: "Há medida concreta em curso (projeto, programa lançado), mas ainda sem entrega.",
  },
  "nao-iniciada": {
    rotulo: "Não iniciada",
    glifo: "vazio",
    cor: "var(--st-nao-iniciada)",
    descricao: "Nenhuma medida concreta conhecida até agora.",
  },
  descumprida: {
    rotulo: "Descumprida",
    glifo: "x",
    cor: "var(--st-descumprida)",
    descricao: "O governo desistiu, fez o contrário ou o prazo venceu sem entrega.",
  },
  "aguardando-posse": {
    rotulo: "Aguardando posse",
    glifo: "tracejado",
    cor: "var(--st-aguardando)",
    descricao: "Promessa da campanha de 2026. O mandato começa em 5/1/2027.",
  },
};

/** Quantas promessas há em cada status, na ordem do placar (omitindo status vazios). */
export function contarStatus(promessas: { status: StatusPromessa }[]) {
  const c = new Map<StatusPromessa, number>();
  for (const p of promessas) c.set(p.status, (c.get(p.status) ?? 0) + 1);
  return ORDEM_STATUS.filter((s) => c.has(s)).map((s) => ({ status: s, total: c.get(s)! }));
}

export const ORDEM_AVALIACAO: Avaliacao[] = ["positivo", "controverso", "negativo"];

export const AVALIACAO: Record<Avaliacao, EstiloSelo> = {
  positivo: {
    rotulo: "Positivo",
    glifo: "cheio",
    cor: "var(--st-cumprida)",
    descricao: "Resultado reconhecido de forma ampla, inclusive por críticos do governo.",
  },
  controverso: {
    rotulo: "Controverso",
    glifo: "metade",
    cor: "var(--st-nao-iniciada)",
    descricao: "Há argumentos sólidos dos dois lados; mostramos ambos.",
  },
  negativo: {
    rotulo: "Negativo",
    glifo: "x",
    cor: "var(--st-descumprida)",
    descricao: "Falha, escândalo ou piora com constatação oficial ou consenso amplo.",
  },
};
