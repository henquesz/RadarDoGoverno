"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { EM_BREVE } from "@/lib/em-breve";
import { caminhoMandato } from "@/lib/mandatos";

const ABAS = [
  { href: "/", rotulo: "Visão geral" },
  { href: caminhoMandato("2023-2026"), rotulo: "Mandato 2023–2026" },
  { href: caminhoMandato("2027-2030"), rotulo: "2027–2030" },
  { href: "/votacoes", rotulo: "Votações" },
  { href: "/dinheiro-publico", rotulo: "Dinheiro público", emBreve: EM_BREVE.dinheiroPublico },
  { href: "/metodologia", rotulo: "Metodologia" },
];

export function Abas() {
  const atual = usePathname();

  return (
    <nav aria-label="Seções" className="overflow-x-auto px-5 xl:px-0">
      <ul className="flex min-w-max gap-7 xl:gap-8">
        {ABAS.map((aba) => {
          const ativa = aba.href === "/" ? atual === "/" : atual.startsWith(aba.href);
          return (
            <li key={aba.href}>
              <Link
                href={aba.href}
                aria-current={ativa ? "page" : undefined}
                className={`relative block py-3 text-[15px] no-underline transition-colors xl:py-2.5 ${
                  ativa ? "font-medium text-ink" : "text-ink-2 hover:text-ink"
                }`}
              >
                {aba.rotulo}
                {"emBreve" in aba && aba.emBreve && <span className="ml-1.5 text-[12px] text-muted">em breve</span>}
                {/* Dentro da caixa do link: fora dela, o menu (que rola na horizontal) ganharia rolagem vertical. */}
                {ativa && <span aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-ink" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
