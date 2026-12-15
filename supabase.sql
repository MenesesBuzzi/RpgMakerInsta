-- Grimório: tabelas no Supabase (rode uma vez no SQL Editor)
create table if not exists fichas (
  slug text primary key,
  titulo text not null default '',
  publicado boolean not null default false,
  dados jsonb not null
);
create table if not exists estado (id bigint primary key, e jsonb not null default '{}'::jsonb);
create table if not exists pessoas (id bigint primary key, dados jsonb not null);
create table if not exists imagens (slug text primary key, dados text not null);
create table if not exists updates (id bigint primary key, criado timestamptz not null default now());

-- só o servidor (chave service_role) acessa; ninguém de fora lê pela chave pública
alter table fichas enable row level security;
alter table estado enable row level security;
alter table pessoas enable row level security;
alter table imagens enable row level security;
alter table updates enable row level security;
