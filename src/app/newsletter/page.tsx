import type { Metadata } from "next";
import Link from "next/link";
import { EmBreve } from "@/components/EmBreve";
import { FormularioNewsletter } from "@/components/newsletter/Inscricao";
import { MolduraEmail } from "@/components/newsletter/MolduraEmail";
import { Secao } from "@/components/Secao";
import { dataDaPrevia, edicoes } from "@/lib/edicoes";
import { EM_BREVE } from "@/lib/em-breve";
import { dataCurta, dataLonga } from "@/lib/formato";

export const metadata: Metadata = {
  title: "Newsletter",
  description:
    "Toda semana, por e-mail: o que o governo fez, as votações no Congresso, PIB, dívida pública e quanto a União arrecadou em impostos, com a fonte de cada informação.",
};

export default function Newsletter() {
  if (EM_BREVE.newsletter) {
    return (
      <EmBreve
        titulo="Newsletter"
        texto="Toda semana, por e-mail: o que o governo fez, como votaram a Câmara e o Senado e os números novos da economia, com a fonte de cada informação. As inscrições abrem em breve."
      />
    );
  }
  const ultima = edicoes.at(-1);
  const anteriores = edicoes.slice(0, -1).reverse();

  return (
    <>
      <header className="mx-auto max-w-6xl px-5 pt-12 md:pt-16">
        <p className="text-sm font-medium text-ink-2">Aos sábados, por e-mail</p>
        <h1 className="mt-4 text-[48px] leading-none font-medium tracking-[-0.05em] text-ink md:text-[76px]">
          Newsletter
        </h1>
        <p className="mt-6 max-w-2xl text-[17px] leading-relaxed text-ink-2">
          O que o governo fez na semana, como votaram a Câmara e o Senado, os números novos de PIB e dívida pública e
          quanto a União arrecadou em impostos. Cada notícia vem com a fonte, e os números saem das mesmas bases
          oficiais do site.
        </p>
        <div className="mt-8 max-w-lg">
          <FormularioNewsletter />
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5">
        <Secao
          id="edicao"
          titulo={ultima ? `Edição nº ${ultima.numero}` : "A primeira edição"}
          texto={
            ultima
              ? `Enviada em ${dataLonga(ultima.data)}.`
              : `Prévia montada com os dados de ${dataLonga(dataDaPrevia)}. A edição enviada traz os números do dia do envio.`
          }
        >
          <MolduraEmail
            src={`/newsletter/${ultima?.data ?? "previa"}`}
            titulo={ultima ? `Edição nº ${ultima.numero} da newsletter` : "Prévia da newsletter"}
          />
        </Secao>

        {anteriores.length > 0 && (
          <Secao id="anteriores" titulo="Edições anteriores">
            <ol className="max-w-3xl border-t border-linha">
              {anteriores.map((e) => (
                <li key={e.data} className="flex flex-wrap items-baseline gap-x-6 gap-y-1 border-b border-linha py-4">
                  <span className="tabular w-24 shrink-0 font-mono text-sm text-muted">{dataCurta(e.data)}</span>
                  <Link href={`/newsletter/${e.data}`} className="link-fino text-[15px] text-ink">
                    Nº {e.numero}: {e.assunto}
                  </Link>
                </li>
              ))}
            </ol>
          </Secao>
        )}
      </div>
    </>
  );
}
