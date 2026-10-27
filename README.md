# Radar do Governo

Site que acompanha o presidente Luiz Inácio Lula da Silva: promessas de campanha e o que foi entregue, feitos positivos, negativos e controversos, e a evolução da economia (PIB, inflação, desemprego, dívida pública, juros, dólar, salário mínimo). As informações ficam separadas por mandato:

- **2023–2026** (3º mandato, em curso até a posse de 5/1/2027): promessas de 2022 com status, feitos e o painel "como estava ao assumir × como está agora".
- **2027–2030** (4º mandato, reeleito em 25/10/2026): promessas da campanha de 2026 e o ponto de partida dos indicadores.
- **Votações**: como cada deputado e senador votou nas propostas que marcaram o governo, com presença e votos por partido.
- **Dinheiro público**: quanto a União arrecada, onde gasta, quanto repassa a cada estado e às prefeituras (com mapa) e o destino das emendas parlamentares.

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
| `data/transparencia.json` | Orçamento, receitas, emendas e repasses a estados e municípios, de 2023 em diante (Portal da Transparência, Tesouro Nacional e IBGE) | `npm run transparencia` (automático todo dia pelo GitHub Actions) |
| `data/mapa-uf.json` | Contorno dos estados em SVG, da malha do IBGE | `node scripts/gerar-mapa-uf.mjs` (só se a malha mudar) |
| `data/promessas.json` | Promessas de campanha, status e fontes | Edição manual |
| `data/feitos.json` | Atos e acontecimentos do governo, com argumentos a favor e contra | Painel `/admin` (fila de notícias) ou edição manual |
| `data/newsletter.json` | Edições da newsletter já enviadas, com o retrato dos dados de cada uma | Automático, a cada envio |

O script `scripts/atualizar-indicadores.mjs` baixa uma série por vez, com pausas, porque a API do Banco Central bloqueia rajadas de requisições. Se uma série falhar, a versão anterior é mantida.

O script `scripts/atualizar-votacoes.mjs` usa as APIs de dados abertos da [Câmara](https://dadosabertos.camara.leg.br/swagger/api.html) e do [Senado](https://legis.senado.leg.br/dadosabertos/api-docs/swagger-ui/index.html). As proposições acompanhadas ficam na lista `PROPOSICOES`, no começo do script: para incluir uma, informe o nome pelo qual ficou conhecida e a sigla, o número e o ano em cada Casa (a numeração pode mudar de uma para a outra). Se parte das votações da Câmara foi registrada em outra proposição (como a PEC à qual ela estava apensada), acrescente o id dela em `outrosIds`. A votação em destaque é escolhida pela descrição (a última votação do texto; nas PECs, o último segundo turno); para fixar outra, use `principal`. Entram só votações nominais em plenário a partir de 1/2/2023. Na Câmara, votação já baixada é reaproveitada: só a proposição com votação nova é baixada de novo (a primeira execução leva uns 10 minutos; as seguintes, menos de meio minuto). Na Câmara, a API lista apenas quem votou; os ausentes saem da lista de deputados em exercício na data, com o partido da época tirado do histórico de cada um. Se uma proposição falhar, a versão anterior dela é mantida.

O script `scripts/atualizar-transparencia.mjs` usa os downloads abertos do [Portal da Transparência](https://portaldatransparencia.gov.br/download-de-dados), sem chave de API, e as transferências constitucionais do [Tesouro Transparente](https://www.tesourotransparente.gov.br/ckan/dataset). Precisa do `unzip` instalado (já vem no GitHub Actions e no Git Bash). Os repasses saem de um arquivo por mês em cada fonte; os meses já processados ficam em `data/cache/transferencias.json`, e a primeira execução, que baixa tudo desde 2023, leva alguns minutos. O Tesouro limita a taxa de downloads, por isso o script vai devagar com ele. As regras de cálculo (o que entra nos repasses, a rolagem da dívida fora dos gastos etc.) estão comentadas no script e explicadas no fim da página.

### Regras editoriais

- **Toda promessa e todo feito precisa de pelo menos uma fonte** (`fontes: [{ titulo, url }]`). Promessas também levam `origem: { titulo, url }`, de onde ela foi feita (plano de governo, debate, discurso); `descricao` é o que foi prometido e `evidencia`, o que aconteceu. Prefira fontes primárias (Planalto, Diário Oficial, TSE, IBGE, Banco Central, Câmara, Senado, ministérios) e use imprensa profissional para contexto.
- Status de promessa: `cumprida`, `parcial`, `em-andamento`, `nao-iniciada`, `descumprida` ou `aguardando-posse`, sempre com `evidencia` explicando o porquê e `atualizado_em`.
- Use `relacionada: "<id>"` numa promessa de 2027–2030 que repete uma de 2023–2026, para o site mostrar como a anterior terminou.
- Feitos: `positivo` ou `negativo` só com consenso amplo ou constatação oficial; o resto é `controverso`. Preencha sempre `a_favor` e `contra`.

As definições completas estão na página **Metodologia e fontes** do site.

## Newsletter

Uma edição por semana, aos sábados às 9h de Brasília (`.github/workflows/newsletter.yml`), montada com os mesmos dados do site por `src/lib/newsletter.ts`. Entra o que aconteceu depois da edição anterior: feitos novos em `data/feitos.json`, votações na Câmara e no Senado, promessas que mudaram de status, dados novos de PIB e dívida pública, a arrecadação federal no período (diferença entre o total do ano agora e o da edição anterior, pelo Portal da Transparência) e uma tabela com o último dado de cada indicador. A primeira edição cobre os 30 dias anteriores. Para ter notícias na edição, cadastre os feitos da semana em `data/feitos.json` antes de sábado.

```bash
npm run newsletter                          # grava a prévia em HTML e mostra o caminho
npm run newsletter -- --teste voce@email    # manda a edição só para você
npm run newsletter -- --enviar              # manda para todos e grava em data/newsletter.json
```

No site, `/newsletter` tem o formulário e a prévia; `/newsletter/AAAA-MM-DD` é a versão online de cada edição. A inscrição é em duas etapas: o formulário manda um link de confirmação e só entra na lista quem clica nele.

Os envios e a lista de inscritos ficam no [Resend](https://resend.com), que também cuida do link de cancelar. Para ligar:

1. Crie a conta, verifique o domínio do remetente (registros DNS) e crie um segmento para os inscritos.
2. Na Vercel, cadastre `RESEND_API_KEY`, `RESEND_SEGMENT_ID`, `NEWSLETTER_REMETENTE` (ex.: `Radar do Governo <newsletter@seudominio.com.br>`), `NEWSLETTER_SEGREDO` (texto aleatório longo, que assina os links de confirmação) e `SITE_URL` (endereço público do site).
3. No GitHub, em Settings → Secrets and variables → Actions, cadastre os segredos `RESEND_API_KEY` e `RESEND_SEGMENT_ID` e as variáveis `SITE_URL` e `NEWSLETTER_REMETENTE`.

## Painel de admin

Em `/admin`, protegido por senha. Tem três partes:

- **Atualizar dados**: botões para buscar notícias e atos oficiais, baixar os indicadores (conferidos com o IBGE e pelo motor de verificação antes de gravar) e as votações. "Rodar tudo" faz as três em sequência.
- **Para analisar**: a fila de candidatos a feito. Leis, decretos, MPs e emendas constitucionais vêm da API de legislação do Senado (sem os atos de rotina, como créditos e nomes de rodovias); notícias vêm dos feeds de Planalto, Agência Brasil, Câmara, Senado, g1, Folha, Poder360, Estadão, Metrópoles e Correio Braziliense, só quando trazem alguém do governo federal fazendo algo concreto. Notícias do mesmo fato aparecem juntas. Ao publicar, você escreve o argumento a favor e a crítica; o motor de verificação barra o que não cumprir as regras.
- **Histórico** das execuções.

Sem configurar nada, `npm run dev` já roda o painel em modo local: grava em `data/` e guarda a fila em `.admin/` (fora do git). Basta definir `ADMIN_SENHA` no `.env.local`.

No site no ar, o disco da Vercel é só leitura, então o painel grava no Supabase e o build traz de lá os dados (`scripts/baixar-dados.mjs`, no `prebuild`). Para ligar:

1. Crie um projeto no [Supabase](https://supabase.com) e rode `supabase/schema.sql` no SQL Editor.
2. Na Vercel, crie um Deploy Hook (Settings → Git → Deploy Hooks, branch `main`).
3. Cadastre nas variáveis de ambiente da Vercel: `ADMIN_SENHA`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SECRET_KEY` (a chave secreta `sb_secret_...`, nunca a publicável), `VERCEL_DEPLOY_HOOK_URL` e `CRON_SECRET` (veja `.env.example`).

Os cron jobs de `vercel.json` coletam notícias todo dia às 7h e atualizam notícias, indicadores e votações toda quinta às 8h (horário de Brasília); no plano gratuito da Vercel, o horário pode variar dentro da hora. Cada feito publicado e cada atualização de dados dispara um novo deploy. A página Dinheiro público continua fora do painel: o download leva dezenas de minutos e precisa do `unzip`, o que não cabe numa função da Vercel; rode `npm run transparencia` no computador.

## Publicando

O jeito mais simples é a [Vercel](https://vercel.com): suba o repositório no GitHub, importe o projeto na Vercel e pronto. Com o workflow `.github/workflows/atualizar-dados.yml`, cada atualização diária dos indicadores gera um commit e um novo deploy.
