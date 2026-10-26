"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { CASAS } from "@/lib/votos";
import type { Casa } from "@/lib/tipos";

export type GrupoSeletor = {
  id: string;
  titulo: string;
  casas: { slug: string; identificacao: string; casa: Casa }[];
};

export function SeletorProposicao({ grupos, atual }: { grupos: GrupoSeletor[]; atual: string }) {
  const router = useRouter();
  const [carregando, iniciar] = useTransition();

  return (
    <div>
      <label htmlFor="seletor-proposicao" className="text-sm font-medium text-ink">
        Escolha a votação para acompanhar
      </label>
      <select
        id="seletor-proposicao"
        value={atual}
        onChange={(e) => {
          const slug = e.target.value;
          iniciar(() => router.push(`/votacoes/${slug}`));
        }}
        aria-busy={carregando}
        className="mt-2 h-12 w-full rounded-xl border border-linha-forte bg-surface pr-8 pl-4 text-[15px] text-ink aria-busy:opacity-60"
      >
        {grupos.map((g) => (
          <optgroup key={g.id} label={g.titulo}>
            {g.casas.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.identificacao} ({CASAS[c.casa].curto})
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}
