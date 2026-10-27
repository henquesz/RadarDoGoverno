-- Tabelas do painel de admin do Radar do Governo. Rode uma vez no SQL Editor do Supabase.
-- Só a chave de serviço (service_role) acessa: RLS ligado e nenhuma policy, então a chave
-- pública (anon) não lê nem grava nada.

-- Dados baixados pelo cron e pelo painel; o build os traz para data/ (scripts/baixar-dados.mjs).
create table if not exists dados (
  chave text primary key check (chave in ('indicadores', 'votacoes', 'conferencia')),
  conteudo jsonb not null,
  atualizado_em timestamptz not null default now()
);

-- Fila de atos oficiais e notícias para analisar.
create table if not exists noticias (
  id text primary key,
  url text not null unique,
  titulo text not null,
  resumo text not null default '',
  fonte text not null,
  tipo_fonte text not null,
  origem text not null check (origem in ('ato', 'noticia')),
  tipo_sugerido text not null,
  area_sugerida text not null,
  publicado_em date not null,
  coletado_em timestamptz not null default now(),
  status text not null default 'pendente' check (status in ('pendente', 'publicada', 'descartada')),
  feito_id text
);
create index if not exists noticias_status on noticias (status, publicado_em desc);

-- Feitos publicados pelo painel (os do repositório continuam em data/feitos.json).
create table if not exists feitos (
  id text primary key,
  conteudo jsonb not null,
  publicado_em timestamptz not null default now()
);

-- Histórico de execuções das tarefas.
create table if not exists execucoes (
  id bigint generated always as identity primary key,
  tarefa text not null,
  inicio timestamptz not null,
  fim timestamptz not null,
  ok boolean not null,
  resumo text not null
);

alter table dados enable row level security;
alter table noticias enable row level security;
alter table feitos enable row level security;
alter table execucoes enable row level security;
