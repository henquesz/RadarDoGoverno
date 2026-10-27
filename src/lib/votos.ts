// Rótulos, cores e contagens de votos. Sem dados: pode ser importado por componentes de cliente.
import type { Casa, ProposicaoNaCasa, TipoVoto, Votacao, Voto } from "./tipos";

export const CASAS: Record<Casa, { nome: string; curto: string; da: string; na: string; plural: string }> = {
  camara: { nome: "Câmara dos Deputados", curto: "Câmara", da: "da Câmara", na: "na Câmara", plural: "deputados" },
  senado: { nome: "Senado Federal", curto: "Senado", da: "do Senado", na: "no Senado", plural: "senadores" },
};

/** "da PEC 45/2019", "do PL 1087/2025": PEC e medida provisória são femininas; projetos, masculinos. */
export function comArtigo(identificacao: string, preposicao: "de" | "em") {
  const feminino = /^(PEC|MPV?) /.test(identificacao);
  const artigo = preposicao === "de" ? (feminino ? "da" : "do") : feminino ? "na" : "no";
  return `${artigo} ${identificacao}`;
}

/** Os gráficos juntam os votos em quatro grupos: Sim e Não como polos, o resto em cinza. */
export type GrupoVoto = "sim" | "nao" | "outros" | "ausente";

export const GRUPOS: { id: GrupoVoto; rotulo: string; cor: string }[] = [
  { id: "sim", rotulo: "Sim", cor: "var(--voto-sim)" },
  { id: "nao", rotulo: "Não", cor: "var(--voto-nao)" },
  { id: "outros", rotulo: "Outros", cor: "var(--voto-outros)" },
  { id: "ausente", rotulo: "Ausente", cor: "var(--voto-ausente)" },
];

export const COR_GRUPO = Object.fromEntries(GRUPOS.map((g) => [g.id, g.cor])) as Record<GrupoVoto, string>;

export const VOTO: Record<TipoVoto, { rotulo: string; grupo: GrupoVoto }> = {
  sim: { rotulo: "Sim", grupo: "sim" },
  nao: { rotulo: "Não", grupo: "nao" },
  abstencao: { rotulo: "Abstenção", grupo: "outros" },
  obstrucao: { rotulo: "Obstrução", grupo: "outros" },
  presidente: { rotulo: "Presidindo a sessão", grupo: "outros" },
  presente: { rotulo: "Presente, sem voto", grupo: "outros" },
  ausente: { rotulo: "Ausente", grupo: "ausente" },
};

export const ORDEM_VOTO: TipoVoto[] = ["sim", "nao", "abstencao", "obstrucao", "presidente", "presente", "ausente"];

export function rotuloVoto(tipo: TipoVoto, motivo?: string) {
  return motivo ? `${VOTO[tipo].rotulo} (${motivo})` : VOTO[tipo].rotulo;
}

export function fotoParlamentar(casa: Casa, id: number) {
  return casa === "camara"
    ? `https://www.camara.leg.br/internet/deputado/bandep/${id}.jpg`
    : `https://legis.senado.leg.br/senadores/fotos-oficiais/${id}`;
}

/** A votação principal fica no endereço da proposição; as demais, num subcaminho. */
export function caminhoVotacao(p: ProposicaoNaCasa, v: Votacao) {
  return v.id === p.principal ? `/votacoes/${p.slug}` : `/votacoes/${p.slug}/${v.id}`;
}

export type Contagem = Record<GrupoVoto, number> & { total: number; presentes: number };

export function contar(votos: Voto[]): Contagem {
  const c: Contagem = { sim: 0, nao: 0, outros: 0, ausente: 0, total: votos.length, presentes: 0 };
  for (const [, , tipo] of votos) c[VOTO[tipo].grupo]++;
  c.presentes = c.total - c.ausente;
  return c;
}

/** Orientação do líder do governo, quando ele mandou votar Sim ou Não. */
export function orientacaoGoverno(v: Votacao): "sim" | "nao" | undefined {
  const voto = v.orientacoes.find((o) => o.lideranca.toLowerCase() === "governo")?.voto.toLowerCase();
  if (voto === "sim") return "sim";
  if (voto === "não" || voto === "nao") return "nao";
  return undefined;
}

/** Entre quem votou Sim ou Não, quantos seguiram a orientação do governo. */
export function alinhamento(votos: Voto[], governo: "sim" | "nao" | undefined) {
  if (!governo) return undefined;
  let com = 0;
  let contra = 0;
  for (const [, , tipo] of votos) {
    if (tipo === governo) com++;
    else if (tipo === "sim" || tipo === "nao") contra++;
  }
  return { com, contra };
}

/** Votos desta votação na API de dados abertos (no Senado, a lista vem com todas as votações da matéria). */
export function dadosBrutos(p: ProposicaoNaCasa, v: Votacao) {
  return p.casa === "camara" ? `https://dadosabertos.camara.leg.br/api/v2/votacoes/${v.id}/votos` : p.dados;
}
