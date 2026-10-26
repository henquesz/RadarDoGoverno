import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CabecalhoVotacoes, CarregandoVotacao, ConteudoVotacao } from "@/components/votacoes/PaginaVotacao";
import { listaProposicoes, proposicaoPorSlug } from "@/lib/votacoes";
import { CASAS, comArtigo } from "@/lib/votos";

export function generateStaticParams() {
  return listaProposicoes.map((p) => ({ proposicao: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/votacoes/[proposicao]">): Promise<Metadata> {
  const p = proposicaoPorSlug((await params).proposicao);
  if (!p) return {};
  return {
    title: `${p.titulo}: ${p.identificacao} ${CASAS[p.casa].na}`,
    description: `Como votou cada ${p.casa === "camara" ? "deputado" : "senador"} ${comArtigo(p.identificacao, "em")}. ${p.ementa}`,
  };
}

// O cabeçalho não depende da URL e aparece na hora; a votação, que depende, entra no Suspense.
export default function Page({ params }: PageProps<"/votacoes/[proposicao]">) {
  return (
    <>
      <CabecalhoVotacoes />
      <Suspense fallback={<CarregandoVotacao />}>
        <VotacaoPrincipal params={params} />
      </Suspense>
    </>
  );
}

async function VotacaoPrincipal({ params }: Pick<PageProps<"/votacoes/[proposicao]">, "params">) {
  const p = proposicaoPorSlug((await params).proposicao);
  if (!p) notFound();
  return <ConteudoVotacao proposicao={p} votacao={p.votacoes.find((v) => v.id === p.principal)!} />;
}
