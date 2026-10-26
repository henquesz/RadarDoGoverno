import type { Metadata } from "next";
import { CabecalhoVotacoes, ConteudoVotacao } from "@/components/votacoes/PaginaVotacao";
import { listaProposicoes } from "@/lib/votacoes";

export const metadata: Metadata = {
  title: "Votações no Congresso",
  description:
    "Como cada deputado e senador votou nas propostas que marcaram o governo Lula, com presença e votos por partido. Dados oficiais da Câmara e do Senado.",
};

// Abre na proposição com a votação principal mais recente.
export default function Page() {
  const p = listaProposicoes[0];
  return (
    <>
      <CabecalhoVotacoes />
      <ConteudoVotacao proposicao={p} votacao={p.votacoes.find((v) => v.id === p.principal)!} />
    </>
  );
}
