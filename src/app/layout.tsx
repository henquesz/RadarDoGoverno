import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import { Abas } from "@/components/Abas";
import { Marca } from "@/components/Marca";
import { ChamadaNewsletter } from "@/components/newsletter/Inscricao";
import { EM_BREVE } from "@/lib/em-breve";
import { PortaoTermos } from "@/components/termos/PortaoTermos";
import { indicadores } from "@/lib/dados";
import { dataCurta } from "@/lib/formato";
import { PRESIDENTE } from "@/lib/mandatos";
import { SCRIPT_TERMOS } from "@/lib/termos";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], display: "swap", variable: "--font-jakarta" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], display: "swap", variable: "--font-jetbrains" });

export const metadata: Metadata = {
  title: {
    default: "Radar do Governo: promessas, feitos e números do governo Lula",
    template: "%s · Radar do Governo",
  },
  description:
    "Acompanhamento do governo federal com dados oficiais: promessas de campanha e o que foi entregue, feitos positivos e negativos, PIB, inflação, desemprego e dívida pública.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-termos muda antes da hidratação (script abaixo), daí o suppressHydrationWarning.
    <html
      lang="pt-BR"
      data-termos="pendentes"
      suppressHydrationWarning
      className={`${jakarta.variable} ${jetbrains.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TERMOS }} />
      </head>
      <body className="flex min-h-full flex-col">
        <PortaoTermos>
          <header>
            <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between gap-6 px-5">
              <Link href="/" className="flex shrink-0 items-center gap-2.5 text-ink no-underline">
                <Marca />
                <span className="text-[17px] font-semibold tracking-[-0.02em]">Radar do Governo</span>
              </Link>
              {/* Com sete itens, o menu só cabe ao lado do logo em telas largas; abaixo disso vai para a linha de baixo. */}
              <div className="hidden xl:block">
                <Abas />
              </div>
              <Link
                href="/#promessas"
                className="hidden shrink-0 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white no-underline transition-opacity hover:opacity-85 xl:inline-block"
              >
                Prometido × cumprido
              </Link>
            </div>
            <div className="border-b border-linha xl:hidden">
              <div className="mx-auto max-w-6xl">
                <Abas />
              </div>
            </div>
          </header>

          <main className="flex-1">{children}</main>

          <footer className="mt-24 border-t border-linha">
            {!EM_BREVE.newsletter && <ChamadaNewsletter />}
            <div className="mx-auto grid max-w-6xl gap-6 px-5 py-10 text-sm text-ink-2 md:grid-cols-[1fr_auto]">
              <div className="max-w-xl space-y-2">
                <p className="flex items-center gap-2 font-semibold text-ink">
                  <Marca tamanho={20} /> Radar do Governo
                </p>
                <p>
                  Acompanhamento do governo de {PRESIDENTE.nome}. Site informativo e independente, sem afiliação com
                  partidos, candidatos ou governos. Gastos e votações vêm direto das bases públicas do governo e do
                  Congresso.
                </p>
              </div>
              <div className="space-y-2 md:text-right">
                <p>
                  Indicadores do Banco Central e do IBGE, atualizados em{" "}
                  <span className="tabular font-mono text-[13px] text-ink">{dataCurta(indicadores.atualizado_em)}</span>
                </p>
                <p className="flex gap-5 md:justify-end">
                  {!EM_BREVE.newsletter && (
                    <Link href="/newsletter" className="link-fino text-ink">
                      Newsletter
                    </Link>
                  )}
                  <Link href="/metodologia" className="link-fino text-ink">
                    Metodologia e fontes
                  </Link>
                  <Link href="/termos" className="link-fino text-ink">
                    Termos de uso
                  </Link>
                </p>
              </div>
            </div>
          </footer>
        </PortaoTermos>
      </body>
    </html>
  );
}
