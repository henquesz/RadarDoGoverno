import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { CartaoIndicador } from "@/components/CartaoIndicador";
import { ListaFontes } from "@/components/ListaFontes";
import { Promessas } from "@/components/Promessas";
import { GradeNumeros, Secao } from "@/components/Secao";
import { GlifoStatus } from "@/components/Selo";
import { DiasAte } from "@/components/Tempo";
import { BASE_3_MANDATO, CONFIG, pontoAte, promessasDo, serie, ultimo } from "@/lib/dados";
import { dataCurta, dataLonga } from "@/lib/formato";
import { MANDATOS, PRESIDENTE, caminhoMandato } from "@/lib/mandatos";
import { STATUS } from "@/lib/status";
import type { StatusPromessa } from "@/lib/tipos";

export default function Home() {
  const atual = MANDATOS["2023-2026"];
  const proximo = MANDATOS["2027-2030"];
  const promessas = promessasDo(atual.id);
  const promessasProximo = promessasDo(proximo.id);
  const repetidas = promessasProximo.filter((p) => p.relacionada).length;

  const n = (s: StatusPromessa) => promessas.filter((p) => p.status === s).length;
  const total = promessas.length;

  return (
    <>
      <section className="px-3 sm:px-5">
        <div className="relative mx-auto max-w-[1400px] overflow-hidden rounded-[28px] bg-[radial-gradient(120%_100%_at_80%_20%,#f1f2f5_0%,#e4e6eb_55%,#d9dce3_100%)] md:rounded-[36px]">
          <div className="relative grid min-h-[600px] md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            <div className="relative z-10 flex flex-col justify-center px-7 pt-14 pb-6 sm:px-12 md:py-20 lg:pl-20">
              <p className="mb-5 text-sm font-medium text-ink-2">
                Governo {PRESIDENTE.nomeCurto} · {atual.rotulo}
              </p>
              <h1 className="max-w-xl text-[40px] leading-[1.04] font-medium tracking-[-0.04em] text-ink sm:text-[52px] lg:text-[60px]">
                {total > 0
                  ? `Das ${total} promessas de 2022, ${n("cumprida")} foram cumpridas.`
                  : "As promessas de Lula na campanha de 2022."}
              </h1>
              <p className="mt-6 max-w-md text-[17px] leading-relaxed text-ink-2">
                {total > 0 && `Outras ${n("parcial")} foram cumpridas em parte e ${n("descumprida")}, descumpridas. `}O
                mandato termina em {dataLonga(atual.fim)}.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">
                <Link
                  href="#promessas"
                  className="rounded-full bg-ink px-6 py-3.5 text-[15px] font-semibold text-white no-underline transition-opacity hover:opacity-85"
                >
                  {total > 0 ? `Ver as ${total} promessas` : "Ver as promessas"}
                </Link>
                <Link href="/metodologia" className="link-fino text-[15px] font-medium text-ink">
                  Metodologia
                </Link>
              </div>
            </div>

            <div className="relative h-[360px] sm:h-[440px] md:h-auto">
              <Image
                src="/lula.png"
                alt={`Retrato oficial de ${PRESIDENTE.nome} com a faixa presidencial`}
                width={886}
                height={1200}
                preload
                sizes="(min-width: 768px) 560px, 80vw"
                className="absolute right-0 bottom-0 h-full w-auto max-w-none md:-bottom-[20%] md:h-[113%]"
              />
              <p className="absolute right-4 bottom-3 text-[11px] text-white/75 md:right-6 md:bottom-5">
                Foto oficial: Ricardo Stuckert/PR ·{" "}
                <a
                  href="https://commons.wikimedia.org/wiki/File:Foto_oficial_de_Luiz_In%C3%A1cio_Lula_da_Silva_(2023%E2%80%932027).jpg"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-white/75 underline decoration-white/30 underline-offset-2 hover:text-white"
                >
                  CC BY 2.0
                </a>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Placar resumido" className="mt-14 border-y border-linha">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-y-10 px-5 py-12 lg:grid-cols-4">
          <Numero
            valor={total ? `${n("cumprida")}/${total}` : "–"}
            rotulo="promessas cumpridas"
            detalhe="da campanha de 2022"
            status="cumprida"
          />
          <Numero
            valor={total ? n("parcial") : "–"}
            rotulo="cumpridas em parte"
            detalhe="menores ou diferentes do prometido"
            status="parcial"
          />
          <Numero
            valor={total ? n("descumprida") : "–"}
            rotulo="descumpridas"
            detalhe="desistência ou prazo vencido"
            status="descumprida"
          />
          <Numero
            valor={<DiasAte data={atual.fim} />}
            rotulo="dias para o fim do mandato"
            detalhe={`posse do sucessor em ${dataCurta(atual.fim)}`}
          />
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5">
        <Secao
          id="promessas"
          titulo="Prometido × cumprido"
          texto="As promessas que Lula fez na campanha de 2022 e o que aconteceu com cada uma até agora."
        >
          <Promessas promessas={promessas} relacionadas={{}} />
        </Secao>

        <Secao id="economia" titulo="Economia" texto="Último dado oficial comparado com dezembro de 2022, mês anterior à posse.">
          <GradeNumeros>
            {["ipca_12m", "desemprego", "divida_bruta", "resultado_primario"].map((id) => (
              <CartaoIndicador
                key={id}
                cfg={CONFIG[id]}
                atual={ultimo(serie(id))}
                base={pontoAte(serie(id), BASE_3_MANDATO)}
                rotuloBase="em dez/2022"
              />
            ))}
          </GradeNumeros>
          <Link
            href={`${caminhoMandato(atual.id)}#economia`}
            className="link-fino mt-6 inline-block text-[15px] font-medium text-ink"
          >
            Todos os indicadores e gráficos
          </Link>
        </Secao>

        <Secao id="proximo-mandato" titulo={`Mandato ${proximo.rotulo}`}>
          <div className="max-w-3xl space-y-4 text-[17px] leading-relaxed text-ink-2">
            <p>
              Lula foi reeleito em {dataLonga(proximo.eleicao.data)}, com {proximo.eleicao.votosValidos} dos votos válidos
              no {proximo.eleicao.turno}, contra {proximo.eleicao.adversario}. A posse é em {dataLonga(proximo.inicio)}.
              {promessasProximo.length > 0 &&
                ` Registramos ${promessasProximo.length} promessas da campanha de 2026${
                  repetidas > 0 ? `, ${repetidas} delas repetindo compromissos de 2022` : ""
                }.`}
            </p>
            <Link href={caminhoMandato(proximo.id)} className="link-fino inline-block text-[15px] font-medium text-ink">
              Ver as promessas de 2026
            </Link>
            <ListaFontes fontes={[atual.eleicao.fonte, proximo.eleicao.fonte]} rotulo="Resultados eleitorais" />
          </div>
        </Secao>
      </div>
    </>
  );
}

function Numero({
  valor,
  rotulo,
  detalhe,
  status,
}: {
  valor: ReactNode;
  rotulo: string;
  detalhe: string;
  status?: StatusPromessa;
}) {
  return (
    <div className="pr-4">
      <p className="tabular font-mono text-[40px] leading-none font-medium tracking-[-0.05em] text-ink md:text-[52px]">
        {valor}
      </p>
      <p className="mt-4 flex items-center gap-1.5 text-[15px] text-ink">
        {status && <GlifoStatus glifo={STATUS[status].glifo} cor={STATUS[status].cor} tamanho={11} />}
        {rotulo}
      </p>
      <p className="mt-0.5 text-[13px] text-muted">{detalhe}</p>
    </div>
  );
}
