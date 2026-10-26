import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CabecalhoVotacoes, CarregandoVotacao, ConteudoVotacao } from "@/components/votacoes/PaginaVotacao";
import { dataCurta } from "@/lib/formato";
import { listaProposicoes, proposicaoPorSlug } from "@/lib/votacoes";
import { CASAS } from "@/lib/votos";

type Params = PageProps<"/votacoes/[proposicao]/[votacao]">["params"];

// A votação principal tem endereço próprio (/votacoes/[proposicao]); aqui ficam as demais.
export function generateStaticParams() {
  return listaProposicoes.flatMap((p) =>
    p.votacoes.filter((v) => v.id !== p.principal).map((v) => ({ proposicao: p.slug, votacao: v.id })),
  );
}

async function buscar(params: Params) {
  const { proposicao, votacao } = await params;
  const p = proposicaoPorSlug(proposicao);
  const v = p?.votacoes.find((x) => x.id === votacao);
  return p && v ? { p, v } : undefined;
}

export async function generateMetadata({ params }: PageProps<"/votacoes/[proposicao]/[votacao]">): Promise<Metadata> {
  const achado = await buscar(params);
  if (!achado) return {};
  const { p, v } = achado;
  return {
    title: `${p.identificacao} ${CASAS[p.casa].na}: votação de ${dataCurta(v.data)}`,
    description: v.descricao,
  };
}

export default function Page({ params }: PageProps<"/votacoes/[proposicao]/[votacao]">) {
  return (
    <>
      <CabecalhoVotacoes />
      <Suspense fallback={<CarregandoVotacao />}>
        <Votacao params={params} />
      </Suspense>
    </>
  );
}

async function Votacao({ params }: { params: Params }) {
  const achado = await buscar(params);
  if (!achado) notFound();
  return <ConteudoVotacao proposicao={achado.p} votacao={achado.v} />;
}
