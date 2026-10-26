import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Selo } from "@/components/Selo";
import { CONFIG, conferencias, indicadores, registroFontes, ultimo } from "@/lib/dados";
import { dataCurta, mesAno } from "@/lib/formato";
import { AVALIACAO, ORDEM_AVALIACAO, ORDEM_STATUS, STATUS } from "@/lib/status";
import { GRUPOS, REGRAS, TIPOS_FONTE } from "@/lib/verificacao";
import { baseVotacoes } from "@/lib/votacoes";

export const metadata: Metadata = {
  title: "Metodologia e fontes",
  description: "De onde vêm os dados do Radar do Governo e como classificamos promessas e feitos.",
};

export default function Metodologia() {
  const series = Object.values(indicadores.series);

  return (
    <div className="mx-auto max-w-6xl px-5 pt-12 md:pt-16">
      <div className="max-w-3xl space-y-16">
      <header>
        <h1 className="text-[48px] leading-none font-medium tracking-[-0.05em] text-ink md:text-[68px]">Metodologia e fontes</h1>
        <p className="mt-6 text-[17px] leading-relaxed text-ink-2">
          De onde vêm os dados e como classificamos promessas e feitos.
        </p>
      </header>

      <Bloco titulo="Princípios">
        <ul className="space-y-4 text-[15px] leading-relaxed text-ink-2 [&_strong]:font-semibold [&_strong]:text-ink">
          <li>
            <strong>Fontes primárias primeiro:</strong> Banco Central, IBGE, TSE, Diário Oficial, Planalto, Câmara, Senado
            e ministérios. Imprensa profissional entra para contexto e para o andamento das promessas.
          </li>
          <li>
            <strong>Nada sem fonte:</strong> uma informação que não conseguimos verificar não é publicada.
          </li>
          <li>
            <strong>Os dois lados:</strong> cada feito traz o principal argumento a favor e a principal crítica, dizendo quem
            defende cada um.
          </li>
          <li>
            <strong>Correlação não é causa:</strong> o presidente não controla sozinho a economia. O Congresso aprova as leis,
            o Banco Central é autônomo e o cenário externo pesa. Os indicadores mostram o que aconteceu durante o mandato,
            não quem causou.
          </li>
        </ul>
      </Bloco>

      <Bloco titulo="Indicadores econômicos">
        <p className="text-[15px] leading-relaxed text-ink-2">
          Baixados do SGS, o Sistema Gerenciador de Séries Temporais do Banco Central, que também publica as séries do
          IBGE. Última atualização: {dataCurta(indicadores.atualizado_em)}. O link de cada série abre os dados brutos
          direto na API oficial.
        </p>
        <div className="overflow-x-auto rounded-2xl border border-linha bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">Indicador</th>
                <th scope="col" className="px-3 py-2 font-medium">Fonte</th>
                <th scope="col" className="px-3 py-2 font-medium">Código SGS</th>
                <th scope="col" className="px-3 py-2 font-medium">Último dado</th>
                <th scope="col" className="px-3 py-2 font-medium">Conferido com</th>
              </tr>
            </thead>
            <tbody>
              {series.map((s) => (
                <tr key={s.id} className="border-t border-linha">
                  <td className="px-3 py-2 text-ink">{CONFIG[s.id]?.titulo ?? s.nome}</td>
                  <td className="px-3 py-2 text-ink-2">{s.fonte}</td>
                  <td className="tabular px-3 py-2 font-mono text-[13px]">
                    <a href={s.url} target="_blank" rel="noopener noreferrer">
                      {s.codigo}
                    </a>
                  </td>
                  <td className="tabular px-3 py-2 font-mono text-[13px] text-ink-2">
                    {s.periodicidade === "anual" ? ultimo(s)?.data.slice(0, 4) : mesAno(ultimo(s)?.data ?? "")}
                  </td>
                  <td className="px-3 py-2 text-[13px] text-ink-2">
                    {conferencias.series[s.id] ? (
                      <a href={conferencias.series[s.id].url} target="_blank" rel="noopener noreferrer">
                        IBGE em {dataCurta(conferencias.series[s.id].conferido_em)}
                      </a>
                    ) : (
                      "–"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm leading-relaxed text-ink-2">
          O resultado primário vem na convenção do Banco Central (positivo = déficit); invertemos o sinal para que
          positivo signifique superávit. A comparação do mandato atual usa dezembro de 2022, último mês antes da posse.
          Só pintamos a variação de verde ou vermelho quando há consenso sobre o que é melhora, e valores em reais, como
          o salário mínimo, vêm também com a variação descontada a inflação. IPCA, desemprego e PIB, que o Banco Central
          republica do IBGE, são conferidos ponto a ponto com a tabela original do IBGE.
        </p>
      </Bloco>

      <Bloco titulo="Votações no Congresso">
        <p className="text-[15px] leading-relaxed text-ink-2">
          Baixadas das APIs de dados abertos da{" "}
          <a href="https://dadosabertos.camara.leg.br/swagger/api.html" target="_blank" rel="noopener noreferrer">
            Câmara dos Deputados
          </a>{" "}
          e do{" "}
          <a href="https://legis.senado.leg.br/dadosabertos/api-docs/swagger-ui/index.html" target="_blank" rel="noopener noreferrer">
            Senado Federal
          </a>
          . Última atualização: {dataCurta(baseVotacoes.atualizado_em)}.
        </p>
        <ul className="space-y-4 text-[15px] leading-relaxed text-ink-2 [&_strong]:font-semibold [&_strong]:text-ink">
          <li>
            <strong>O que entra:</strong> votações nominais em plenário desde 1º de fevereiro de 2023, início da primeira
            legislatura com Lula no governo. Votações simbólicas não registram o voto de cada parlamentar e ficam de fora.
          </li>
          <li>
            <strong>Votação principal:</strong> a última votação do texto da proposta (nas PECs, o segundo turno).
            Requerimentos, destaques e emendas aparecem como as demais votações da proposta.
          </li>
          <li>
            <strong>Presença:</strong> conta como presente quem registrou voto (Sim, Não, abstenção ou obstrução), quem
            presidia a sessão e, no Senado, quem estava em plenário sem votar. Na Câmara, a API lista só quem votou: é
            ausente quem estava no exercício do mandato e não registrou voto, mesmo que estivesse na sessão. No Senado, a
            própria Casa informa o motivo da ausência (licença, missão oficial, atividade parlamentar ou falta).
          </li>
          <li>
            <strong>Quem preside a sessão:</strong> não vota (art. 17 do Regimento da Câmara e art. 51 do Regimento do
            Senado) e aparece como “Presidindo a sessão”, não como ausente. Quando a Câmara não registra quem presidia e o
            presidente da Casa não votou, consideramos que era ele.
          </li>
          <li>
            <strong>Partido:</strong> o da data da votação. Na Câmara, para quem não votou, ele sai do histórico de filiação
            do deputado.
          </li>
          <li>
            <strong>Orientação do governo:</strong> a do líder do governo, como registrada pela Casa. “Com o governo” conta
            só votos Sim ou Não quando a orientação foi Sim ou Não; abstenção, obstrução e voto liberado ficam de fora.
          </li>
        </ul>
      </Bloco>

      <Bloco titulo="Como classificamos as promessas">
        <dl className="divide-y divide-linha border-y border-linha">
          {ORDEM_STATUS.map((s) => (
            <div key={s} className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-baseline sm:gap-4">
              <dt className="sm:w-48">
                <Selo estilo={STATUS[s]} dica={false} />
              </dt>
              <dd className="text-[15px] text-ink-2">{STATUS[s].descricao}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm leading-relaxed text-ink-2">
          Cada promessa tem duas fontes: a de onde ela foi feita (plano de governo registrado no TSE, debate, discurso) e
          a do que aconteceu depois (lei, decreto, dado oficial, reportagem). O status vem com a justificativa e a data da
          última revisão. Quando uma promessa da campanha de 2026 repete uma de 2022, as duas aparecem ligadas.
        </p>
      </Bloco>

      <Bloco titulo="Como avaliamos os feitos">
        <dl className="divide-y divide-linha border-y border-linha">
          {ORDEM_AVALIACAO.map((a) => (
            <div key={a} className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-baseline sm:gap-4">
              <dt className="sm:w-48">
                <Selo estilo={AVALIACAO[a]} dica={false} />
              </dt>
              <dd className="text-[15px] text-ink-2">{AVALIACAO[a].descricao}</dd>
            </div>
          ))}
        </dl>
      </Bloco>

      <Bloco titulo="Checagens antes de publicar">
        <p className="text-[15px] leading-relaxed text-ink-2">
          Um verificador automático confere os dados a cada atualização do site e no robô que baixa os números todo dia.
          Uma falha nas regras abaixo impede a publicação até ser corrigida; itens com problema menor, como lei citada
          sem link próprio, entram numa fila de revisão.
        </p>
        {Object.entries(GRUPOS).map(([grupo, rotulo]) => (
          <div key={grupo}>
            <h3 className="text-[15px] font-semibold text-ink">{rotulo}</h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-ink-2">
              {Object.values(REGRAS)
                .filter((r) => r.grupo === grupo)
                .map((r) => (
                  <li key={r.texto}>{r.texto}</li>
                ))}
            </ul>
          </div>
        ))}
      </Bloco>

      <Bloco titulo="Tipos de fonte">
        <p className="text-[15px] leading-relaxed text-ink-2">
          Cada um dos {registroFontes.length} domínios citados no site está cadastrado num destes tipos. Comunicação do
          governo mostra o que o governo diz, mas não basta para marcar uma promessa como cumprida.
        </p>
        <dl className="divide-y divide-linha border-y border-linha">
          {Object.values(TIPOS_FONTE).map((t) => (
            <div key={t.rotulo} className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-baseline sm:gap-4">
              <dt className="text-[15px] font-medium text-ink sm:w-48 sm:shrink-0">{t.rotulo}</dt>
              <dd className="text-[15px] text-ink-2">{t.descricao}</dd>
            </div>
          ))}
        </dl>
      </Bloco>
      </div>
    </div>
  );
}

function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="space-y-5">
      <h2 className="text-[28px] leading-tight font-medium tracking-[-0.03em] text-ink">{titulo}</h2>
      {children}
    </section>
  );
}
