"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { caminhoMandato } from "@/lib/mandatos";

const ABAS = [
  { href: "/", rotulo: "Visão geral" },
  { href: caminhoMandato("2023-2026"), rotulo: "Mandato 2023–2026" },
  { href: caminhoMandato("2027-2030"), rotulo: "2027–2030" },
  { href: "/votacoes", rotulo: "Votações" },
  { href: "/metodologia", rotulo: "Metodologia" },
];

export function Abas() {
  const atual = usePathname();

  return (
    <nav aria-label="Seções" className="overflow-x-auto px-5 md:px-0">
      <ul className="flex min-w-max gap-7 md:gap-8">
        {ABAS.map((aba) => {
          const ativa = aba.href === "/" ? atual === "/" : atual.startsWith(aba.href);
          return (
            <li key={aba.href}>
              <Link
                href={aba.href}
                aria-current={ativa ? "page" : undefined}
                className={`relative block py-3 text-[15px] no-underline transition-colors md:py-1 ${
                  ativa ? "font-medium text-ink" : "text-ink-2 hover:text-ink"
                }`}
              >
                {aba.rotulo}
                {ativa && <span aria-hidden className="absolute inset-x-0 -bottom-px h-px bg-ink md:-bottom-1.5" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
