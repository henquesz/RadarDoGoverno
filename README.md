# Radar do Governo

Site que acompanha o presidente Luiz Inácio Lula da Silva: promessas de campanha e o que foi entregue, feitos positivos, negativos e controversos, e a evolução da economia (PIB, inflação, desemprego, dívida pública, juros, dólar, salário mínimo). As informações ficam separadas por mandato:

- **2023–2026** (3º mandato, em curso até a posse de 5/1/2027): promessas de 2022 com status, feitos e o painel "como estava ao assumir × como está agora".
- **2027–2030** (4º mandato, reeleito em 25/10/2026): promessas da campanha de 2026 e o ponto de partida dos indicadores.
- **Votações**: como cada deputado e senador votou nas propostas que marcaram o governo, com presença e votos por partido.

Feito com Next.js 16 (App Router), React 19, Tailwind CSS 4 e Recharts.

## Rodando localmente

```bash
npm install
npm run dev
```

Abra http://localhost:3000.

## De onde vêm os dados

| Arquivo | Conteúdo | Como atualizar |
| --- | --- | --- |
| `data/indicadores.json` | Séries oficiais do Banco Central (SGS), incluindo as do IBGE | `npm run dados` (automático todo dia pelo GitHub Actions) |
| `data/votacoes.json` | Votações nominais em plenário da Câmara e do Senado, voto a voto | `npm run votacoes` (automático todo dia pelo GitHub Actions) |
| `data/promessas.json` | Promessas de campanha, status e fontes | Edição manual |
| `data/feitos.json` | Atos e acontecimentos do governo, com argumentos a favor e contra | Edição manual |

O script `scripts/atualizar-indicadores.mjs` baixa uma série por vez, com pausas, porque a API do Banco Central bloqueia rajadas de requisições. Se uma série falhar, a versão anterior é mantida.

O script `scripts/atualizar-votacoes.mjs` usa as APIs de dados abertos da [Câmara](https://dadosabertos.camara.leg.br/swagger/api.html) e do [Senado](https://legis.senado.leg.br/dadosabertos/api-docs/swagger-ui/index.html). As proposições acompanhadas ficam na lista `PROPOSICOES`, no começo do script: para incluir uma, informe o nome pelo qual ficou conhecida e a sigla, o número e o ano em cada Casa (a numeração pode mudar de uma para a outra). Se parte das votações da Câmara foi registrada em outra proposição (como a PEC à qual ela estava apensada), acrescente o id dela em `outrosIds`. A votação em destaque é escolhida pela descrição (a última votação do texto; nas PECs, o último segundo turno); para fixar outra, use `principal`. Entram só votações nominais em plenário a partir de 1/2/2023. Na Câmara, a API lista apenas quem votou; os ausentes saem da lista de deputados em exercício na data, com o partido da época tirado do histórico de cada um. Se uma proposição falhar, a versão anterior dela é mantida.

### Regras editoriais

- **Toda promessa e todo feito precisa de pelo menos uma fonte** (`fontes: [{ titulo, url }]`). Promessas também levam `origem: { titulo, url }`, de onde ela foi feita (plano de governo, debate, discurso); `descricao` é o que foi prometido e `evidencia`, o que aconteceu. Prefira fontes primárias (Planalto, Diário Oficial, TSE, IBGE, Banco Central, Câmara, Senado, ministérios) e use imprensa profissional para contexto.
- Status de promessa: `cumprida`, `parcial`, `em-andamento`, `nao-iniciada`, `descumprida` ou `aguardando-posse`, sempre com `evidencia` explicando o porquê e `atualizado_em`.
- Use `relacionada: "<id>"` numa promessa de 2027–2030 que repete uma de 2023–2026, para o site mostrar como a anterior terminou.
- Feitos: `positivo` ou `negativo` só com consenso amplo ou constatação oficial; o resto é `controverso`. Preencha sempre `a_favor` e `contra`.

As definições completas estão na página **Metodologia e fontes** do site.

## Publicando

O jeito mais simples é a [Vercel](https://vercel.com): suba o repositório no GitHub, importe o projeto na Vercel e pronto. Com o workflow `.github/workflows/atualizar-dados.yml`, cada atualização diária dos indicadores gera um commit e um novo deploy.
