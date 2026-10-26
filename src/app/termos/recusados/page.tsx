import type { Metadata } from "next";
import Link from "next/link";
import { AceitarEEntrar } from "@/components/termos/ControleAceite";

export const metadata: Metadata = {
  title: "Por que aceitar os termos de uso",
  description: "O que os termos de uso do Radar do Governo garantem a quem lê, e por que o site só abre com o aceite.",
};

const MOTIVOS = [
  {
    titulo: "Você sabe quem está falando",
    texto:
      "Os termos deixam claro que o site é independente, sem vínculo com partidos, candidatos ou governos. Isso muda a forma de ler qualquer informação política, e precisa estar dito antes.",
  },
  {
    titulo: "Você sabe o peso de cada informação",
    texto:
      "O status de uma promessa ou a avaliação de um ato é um juízo editorial baseado em fontes, não uma decisão oficial. Os dados do governo podem ser revisados pelos próprios órgãos. Os termos explicam esses limites.",
  },
  {
    titulo: "Você sabe o que fazemos com os seus dados",
    texto:
      "Nada: o site não tem cadastro e não coleta dados pessoais. A única coisa guardada é a sua resposta a este aviso, no seu próprio navegador, e você pode revogá-la quando quiser.",
  },
];

export default function TermosRecusados() {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-12 md:pt-16">
      <div className="max-w-3xl">
        <h1 className="text-[44px] leading-[1.02] font-medium tracking-[-0.045em] text-ink md:text-[60px]">
          Sem o aceite dos termos, o conteúdo fica fechado.
        </h1>
        <p className="mt-6 text-[17px] leading-relaxed text-ink-2">
          O Radar do Governo trata de política, e informação política só é útil quando quem lê sabe de onde ela vem e
          quais são os seus limites. Os termos de uso dizem isso de forma curta; aceitá-los é a condição para usar o site.
        </p>

        <ul className="mt-12 border-t border-linha">
          {MOTIVOS.map((m) => (
            <li key={m.titulo} className="border-b border-linha py-6">
              <h2 className="text-[19px] font-semibold tracking-[-0.015em] text-ink">{m.titulo}</h2>
              <p className="mt-2 text-[15.5px] leading-relaxed text-ink-2">{m.texto}</p>
            </li>
          ))}
        </ul>

        <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
          <AceitarEEntrar />
          <Link href="/termos" className="link-fino text-[15px] font-medium text-ink">
            Ler os termos de uso
          </Link>
        </div>
      </div>
    </div>
  );
}
