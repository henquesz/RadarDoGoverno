import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ControleAceite } from "@/components/termos/ControleAceite";
import { dataLonga } from "@/lib/formato";
import { VERSAO_TERMOS } from "@/lib/termos";

export const metadata: Metadata = {
  title: "Termos de uso",
  description: "O que o Radar do Governo é, de onde vêm as informações, os limites da checagem e como tratamos seus dados.",
};

export default function Termos() {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-12 md:pt-16">
      <div className="max-w-3xl">
        <h1 className="text-[48px] leading-none font-medium tracking-[-0.05em] text-ink md:text-[68px]">Termos de uso</h1>
        <p className="mt-6 text-[17px] leading-relaxed text-ink-2">
          Versão de {dataLonga(VERSAO_TERMOS)}. Ao usar o Radar do Governo, você concorda com o que está abaixo.
        </p>

        <div className="mt-14 space-y-12">
          <Bloco n={1} titulo="O que é o Radar do Governo">
            <p>
              É um site informativo. A ideia é reunir num só lugar, e mostrar de forma simples, o que acontece no dia a dia
              do governo federal: as promessas de campanha e o que foi feito com elas, atos e decisões do governo, votações
              no Congresso, a economia, os gastos públicos e os repasses a estados e municípios.
            </p>
            <p>
              O conteúdo trata de fatos que circulam na imprensa e de dados oficiais. O site não é um órgão público, não
              fala em nome de nenhum governo e não substitui as fontes oficiais.
            </p>
          </Bloco>

          <Bloco n={2} titulo="Independência e neutralidade">
            <p>
              O Radar do Governo não tem afiliação com nenhum partido, candidato, governo, órgão público ou grupo político, e
              não defende posicionamento político. Não apoiamos nem nos opomos a ninguém.
            </p>
            <p>
              Buscamos ser neutros em tudo o que publicamos: os mesmos critérios valem para qualquer governo, e cada ato
              relevante é apresentado com o principal argumento a favor e a principal crítica, dizendo quem defende cada
              um. Os critérios estão descritos na página de{" "}
              <Link href="/metodologia" className="link-fino text-ink">
                metodologia
              </Link>
              .
            </p>
          </Bloco>

          <Bloco n={3} titulo="De onde vêm as informações">
            <p>
              Os dados de gastos, receitas, repasses, emendas parlamentares e votações vêm diretamente das bases e APIs
              públicas do governo e do Congresso: Portal da Transparência (CGU), Tesouro Nacional, Banco Central, IBGE,
              Câmara dos Deputados e Senado Federal. São baixados automaticamente e resumidos, sem alteração dos valores.
            </p>
            <p>
              Promessas e atos do governo são levantados em fontes primárias (leis, decretos, Diário Oficial, órgãos
              públicos) e na imprensa profissional. Cada informação traz o link da fonte, para que qualquer pessoa possa
              conferir.
            </p>
          </Bloco>

          <Bloco n={4} titulo="Checagem e limites">
            <p>
              Fazemos o possível para checar e apurar os fatos antes de publicar, mas não garantimos que o conteúdo esteja
              sempre completo, atualizado ou livre de erros. Os órgãos públicos revisam seus próprios dados, e uma
              atualização pode demorar a chegar aqui.
            </p>
            <p>
              Em caso de divergência, vale a fonte original. Classificações como o status de uma promessa ou a avaliação
              de um ato são juízos editoriais baseados em fontes e em critérios públicos, não decisões oficiais.
            </p>
          </Bloco>

          <Bloco n={5} titulo="Uso das informações">
            <p>
              Você pode consultar, citar e compartilhar o conteúdo, desde que indique o Radar do Governo e, sempre que
              possível, a fonte original. Não use o conteúdo para fins ilegais, para enganar outras pessoas nem fora do
              contexto em que foi publicado.
            </p>
            <p>
              O site não se responsabiliza por decisões tomadas com base no seu conteúdo nem pelo que é publicado em sites
              de terceiros para os quais há links.
            </p>
          </Bloco>

          <Bloco n={6} titulo="Privacidade" id="privacidade">
            <p>
              Fora a newsletter, o site não tem cadastro e não coleta dados pessoais. A única informação guardada é a sua
              resposta a estes termos (a versão aceita e a data), no armazenamento do seu próprio navegador; ela não é
              enviada para nós e pode ser revogada no fim desta página. As fontes e imagens são servidas pelo próprio
              site, sem rastreadores de terceiros. O serviço de hospedagem pode registrar dados técnicos de acesso, como
              o endereço IP, conforme a política dele e a lei.
            </p>
            <p>
              Quem assina a newsletter informa um e-mail. Ele fica no Resend, o serviço que faz os envios, e serve só para
              mandar a newsletter: não é vendido, cedido nem usado para outro fim. A inscrição só vale depois de
              confirmada pelo link enviado ao próprio endereço, e todo e-mail traz um link para cancelar, que interrompe
              os envios na hora.
            </p>
          </Bloco>

          <Bloco n={7} titulo="Imagens e dados de terceiros">
            <p>
              Os dados públicos são reproduzidos com base na Lei de Acesso à Informação (Lei 12.527/2011) e nas políticas
              de dados abertos dos órgãos. O retrato oficial do presidente é de Ricardo Stuckert/Presidência da República,
              sob a licença Creative Commons CC BY 2.0. Marcas e nomes citados pertencem aos seus titulares.
            </p>
          </Bloco>

          <Bloco n={8} titulo="Mudanças nestes termos">
            <p>
              Os termos podem ser atualizados. Quando isso acontecer, a data da versão muda e o aceite é pedido de novo.
            </p>
          </Bloco>

          <Bloco n={9} titulo="Legislação">
            <p>
              Estes termos seguem as leis brasileiras, entre elas o Marco Civil da Internet (Lei 12.965/2014) e a Lei
              Geral de Proteção de Dados (Lei 13.709/2018).
            </p>
          </Bloco>
        </div>

        <div className="mt-14 border-t border-linha pt-8">
          <ControleAceite />
        </div>
      </div>
    </div>
  );
}

function Bloco({ n, titulo, id, children }: { n: number; titulo: string; id?: string; children: ReactNode }) {
  return (
    <section id={id} className="grid scroll-mt-24 gap-x-8 gap-y-3 md:grid-cols-[48px_minmax(0,1fr)]">
      <p className="tabular pt-1 font-mono text-sm text-muted">{String(n).padStart(2, "0")}</p>
      <div>
        <h2 className="text-[22px] leading-tight font-medium tracking-[-0.02em] text-ink">{titulo}</h2>
        <div className="mt-3 space-y-3 text-[15.5px] leading-relaxed text-ink-2">{children}</div>
      </div>
    </section>
  );
}
