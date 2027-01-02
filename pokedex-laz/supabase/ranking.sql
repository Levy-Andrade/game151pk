-- Cadastro, ranking e busca de adversário da Pokédex LAZ.
-- As tabelas ficam num esquema que a API não enxerga. O site só chama as funções do fim do arquivo.
create extension if not exists pgcrypto with schema extensions;
create schema if not exists laz;
revoke all on schema laz from public, anon, authenticated;

create table laz.jogadores (
  id bigint generated always as identity primary key,
  nick text not null,
  senha text not null,
  mascote int not null default 25 check (mascote between 1 and 1025),
  pontos int not null default 1000 check (pontos >= 0),
  vitorias int not null default 0,
  derrotas int not null default 0,
  sequencia int not null default 0,
  erros int not null default 0,
  bloqueado_ate timestamptz,
  criado timestamptz not null default now()
);
create unique index jogadores_nick on laz.jogadores (lower(nick));
create index jogadores_pontos on laz.jogadores (pontos desc);
create index jogadores_criado on laz.jogadores (criado);

create table laz.sessoes (
  chave bytea primary key,
  jogador bigint not null references laz.jogadores on delete cascade,
  usada timestamptz not null default now()
);
create index sessoes_jogador on laz.sessoes (jogador);

create table laz.partidas (
  id uuid primary key default gen_random_uuid(),
  a bigint references laz.jogadores on delete set null,
  b bigint references laz.jogadores on delete set null,
  disse_a boolean,
  disse_b boolean,
  disse_em timestamptz,
  ganho int,
  venceu bigint,
  fim timestamptz,
  criada timestamptz not null default now()
);
create index partidas_a on laz.partidas (a, criada);
create index partidas_b on laz.partidas (b, criada);
create index partidas_abertas on laz.partidas (disse_em) where fim is null and disse_em is not null;

create table laz.fila (
  jogador bigint primary key references laz.jogadores on delete cascade,
  codigo text not null,
  visto timestamptz not null default now()
);
alter table laz.jogadores enable row level security;
alter table laz.sessoes enable row level security;
alter table laz.partidas enable row level security;
alter table laz.fila enable row level security;

-- ---------- Peças internas ----------
create function laz.quem(p_token text) returns bigint language sql stable set search_path = '' as $$
  select jogador from laz.sessoes where chave = extensions.digest(coalesce(p_token, ''), 'sha256') and usada > now() - interval '180 days'
$$;
create function laz.abrir_sessao(p_jogador bigint) returns text language plpgsql set search_path = '' as $$
declare t text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  delete from laz.sessoes s where s.jogador = p_jogador and s.chave not in (select x.chave from laz.sessoes x where x.jogador = p_jogador order by x.usada desc limit 4);
  insert into laz.sessoes (chave, jogador) values (extensions.digest(t, 'sha256'), p_jogador);
  return t;
end $$;
create function laz.cartao(p_jogador bigint) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('nick', j.nick, 'mascote', j.mascote, 'pontos', j.pontos, 'vitorias', j.vitorias, 'derrotas', j.derrotas, 'sequencia', j.sequencia,
    'posicao', case when j.vitorias + j.derrotas > 0 then (select count(*) + 1 from laz.jogadores o where o.pontos > j.pontos and o.vitorias + o.derrotas > 0) end)
  from laz.jogadores j where j.id = p_jogador
$$;

-- Fecha a partida quando dá para confiar no resultado:
--   alguém admitiu a derrota; os dois concordam; ou um venceu e o outro sumiu há mais de dez minutos.
-- Os dois dizendo que venceram anula a partida.
create function laz.acertar(p_id uuid) returns void language plpgsql set search_path = '' as $$
declare p laz.partidas; ganhou bigint; perdeu bigint; pg int; pp int; g int := 0;
begin
  select * into p from laz.partidas where id = p_id for update;
  if p.id is null or p.fim is not null or p.a is null or p.b is null then return; end if;
  if p.disse_a and p.disse_b then update laz.partidas set fim = now(), ganho = 0 where id = p_id; return; end if;
  if p.disse_a = false and p.disse_b = false then update laz.partidas set fim = now(), ganho = 0 where id = p_id; return; end if;
  if p.disse_b = false or (p.disse_a and p.disse_em < now() - interval '10 minutes') then ganhou := p.a; perdeu := p.b;
  elsif p.disse_a = false or (p.disse_b and p.disse_em < now() - interval '10 minutes') then ganhou := p.b; perdeu := p.a;
  else return; end if;
  perform 1 from laz.jogadores where id in (ganhou, perdeu) order by id for update;
  select pontos into pg from laz.jogadores where id = ganhou;
  select pontos into pp from laz.jogadores where id = perdeu;
  -- A mesma dupla só vale ponto cinco vezes por dia
  if (select count(*) from laz.partidas x where x.ganho > 0 and x.fim > now() - interval '1 day' and least(x.a, x.b) = least(p.a, p.b) and greatest(x.a, x.b) = greatest(p.a, p.b)) < 5 then
    g := greatest(1, round(32 * (1 - 1 / (1 + power(10::numeric, (pp - pg)::numeric / 400)))))::int;
  end if;
  update laz.jogadores set pontos = pontos + g, vitorias = vitorias + 1, sequencia = sequencia + 1 where id = ganhou;
  update laz.jogadores set pontos = greatest(0, pontos - g), derrotas = derrotas + 1, sequencia = 0 where id = perdeu;
  update laz.partidas set fim = now(), ganho = g, venceu = ganhou where id = p_id;
end $$;

-- ---------- O que o site pode chamar ----------
create function public.laz_cadastrar(p_nick text, p_senha text, p_mascote int default 25) returns jsonb language plpgsql security definer set search_path = '' as $$
declare n text := btrim(regexp_replace(coalesce(p_nick, ''), '\s+', ' ', 'g')); j bigint;
begin
  if n !~ '^[[:alnum:]À-ÿ _.-]{3,12}$' then return jsonb_build_object('erro', 'O nome precisa ter de 3 a 12 letras ou números.'); end if;
  if coalesce(length(p_senha), 0) < 6 or octet_length(p_senha) > 72 then return jsonb_build_object('erro', 'A senha precisa ter de 6 a 72 caracteres.'); end if;
  if coalesce(p_mascote, 0) not between 1 and 1025 then return jsonb_build_object('erro', 'Escolha um Pokémon da lista.'); end if;
  if (select count(*) from laz.jogadores where criado > now() - interval '1 hour') >= 100 then return jsonb_build_object('erro', 'Muitos cadastros agora. Tente de novo daqui a pouco.'); end if;
  insert into laz.jogadores (nick, senha, mascote) values (n, extensions.crypt(p_senha, extensions.gen_salt('bf', 10)), p_mascote) on conflict do nothing returning id into j;
  if j is null then return jsonb_build_object('erro', 'Esse nome já tem dono. Escolha outro.'); end if;
  return jsonb_build_object('token', laz.abrir_sessao(j), 'eu', laz.cartao(j));
end $$;

create function public.laz_entrar(p_nick text, p_senha text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare j laz.jogadores; certo boolean;
begin
  select * into j from laz.jogadores where lower(nick) = lower(btrim(coalesce(p_nick, ''))) for update;
  if j.bloqueado_ate > now() then return jsonb_build_object('erro', 'Muitas tentativas. Espere cinco minutos.'); end if;
  -- Nome que não existe gasta o mesmo tempo de um que existe
  certo := extensions.crypt(left(coalesce(p_senha, ''), 72), coalesce(j.senha, '$2a$10$abcdefghijklmnopqrstuuMqIvhlQBiRIzLxnpIIFJ9HI2ERoBl6y')) = j.senha;
  if certo is not true then
    update laz.jogadores set erros = case when erros >= 4 then 0 else erros + 1 end, bloqueado_ate = case when erros >= 4 then now() + interval '5 minutes' end where id = j.id;
    return jsonb_build_object('erro', 'Nome ou senha não conferem.');
  end if;
  update laz.jogadores set erros = 0, bloqueado_ate = null where id = j.id;
  return jsonb_build_object('token', laz.abrir_sessao(j.id), 'eu', laz.cartao(j.id));
end $$;

create function public.laz_eu(p_token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare j bigint := laz.quem(p_token);
begin
  if j is null then return jsonb_build_object('erro', 'Entre de novo.', 'saiu', true); end if;
  update laz.sessoes set usada = now() where chave = extensions.digest(p_token, 'sha256') and usada < now() - interval '1 day';
  return jsonb_build_object('eu', laz.cartao(j));
end $$;

create function public.laz_mascote(p_token text, p_mascote int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare j bigint := laz.quem(p_token);
begin
  if j is null then return jsonb_build_object('erro', 'Entre de novo.', 'saiu', true); end if;
  if coalesce(p_mascote, 0) not between 1 and 1025 then return jsonb_build_object('erro', 'Escolha um Pokémon da lista.'); end if;
  update laz.jogadores set mascote = p_mascote where id = j;
  return jsonb_build_object('eu', laz.cartao(j));
end $$;

create function public.laz_sair(p_token text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  delete from laz.sessoes where chave = extensions.digest(coalesce(p_token, ''), 'sha256');
  return '{}'::jsonb;
end $$;

create function public.laz_apagar_conta(p_token text, p_senha text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare j bigint := laz.quem(p_token); nome text; r jsonb;
begin
  if j is null then return jsonb_build_object('erro', 'Entre de novo.', 'saiu', true); end if;
  select nick into nome from laz.jogadores where id = j;
  r := public.laz_entrar(nome, p_senha);
  if r ? 'erro' then return r; end if;
  delete from laz.jogadores where id = j;
  return '{}'::jsonb;
end $$;

create function public.laz_ranking(p_token text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare j bigint := laz.quem(p_token); x uuid;
begin
  for x in select id from laz.partidas where fim is null and disse_em < now() - interval '10 minutes' order by disse_em limit 20 loop perform laz.acertar(x); end loop;
  return jsonb_build_object(
    'topo', coalesce((select jsonb_agg(laz.cartao(t.id) order by t.pontos desc, t.vitorias desc, t.id) from (select id, pontos, vitorias from laz.jogadores where vitorias + derrotas > 0 order by pontos desc, vitorias desc, id limit 50) t), '[]'::jsonb),
    'jogadores', (select count(*) from laz.jogadores),
    'eu', case when j is not null then laz.cartao(j) end);
end $$;

-- Fila: quem chega primeiro espera; quem chega depois recebe o código de quem estava esperando.
create function public.laz_procurar(p_token text, p_codigo text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare j bigint := laz.quem(p_token); outro laz.fila;
begin
  if j is null then return jsonb_build_object('erro', 'Entre de novo.', 'saiu', true); end if;
  if coalesce(p_codigo, '') !~ '^[A-Z2-9]{5}$' then return jsonb_build_object('erro', 'Código inválido.'); end if;
  perform pg_advisory_xact_lock(724001);
  delete from laz.fila where visto < now() - interval '15 seconds';
  -- Alguém já me chamou: saí da fila e devo só esperar
  select f.* into outro from laz.fila f join laz.jogadores o on o.id = f.jogador where f.jogador <> j order by abs(o.pontos - (select pontos from laz.jogadores where id = j)), f.visto limit 1;
  if outro.jogador is not null then
    delete from laz.fila where jogador in (outro.jogador, j);
    return jsonb_build_object('achou', outro.codigo);
  end if;
  insert into laz.fila (jogador, codigo) values (j, p_codigo) on conflict (jogador) do update set codigo = excluded.codigo, visto = now();
  return jsonb_build_object('esperando', true);
end $$;
create function public.laz_parar(p_token text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  delete from laz.fila where jogador = laz.quem(p_token);
  return '{}'::jsonb;
end $$;

create function public.laz_partida_criar(p_token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare j bigint := laz.quem(p_token); x uuid;
begin
  if j is null then return jsonb_build_object('erro', 'Entre de novo.', 'saiu', true); end if;
  delete from laz.partidas where a = j and b is null and criada < now() - interval '1 hour';
  if (select count(*) from laz.partidas where a = j and criada > now() - interval '1 hour') >= 60 then return jsonb_build_object('erro', 'Muitas partidas seguidas.'); end if;
  insert into laz.partidas (a) values (j) returning id into x;
  return jsonb_build_object('id', x);
end $$;
create function public.laz_partida_entrar(p_token text, p_id uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare j bigint := laz.quem(p_token); ok boolean;
begin
  if j is null then return jsonb_build_object('erro', 'Entre de novo.', 'saiu', true); end if;
  update laz.partidas set b = j where id = p_id and b is null and a <> j and fim is null and criada > now() - interval '1 hour' returning true into ok;
  if ok is null then return jsonb_build_object('erro', 'Essa partida não está valendo.'); end if;
  return '{}'::jsonb;
end $$;
-- Sem p_venceu, só consulta como ficou.
create function public.laz_partida_fim(p_token text, p_id uuid, p_venceu boolean default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare j bigint := laz.quem(p_token); p laz.partidas;
begin
  if j is null then return jsonb_build_object('erro', 'Entre de novo.', 'saiu', true); end if;
  if p_venceu is not null then
    update laz.partidas set disse_a = case when a = j then coalesce(disse_a, p_venceu) else disse_a end, disse_b = case when b = j then coalesce(disse_b, p_venceu) else disse_b end, disse_em = coalesce(disse_em, now())
      where id = p_id and fim is null and a is not null and b is not null and j in (a, b);
    perform laz.acertar(p_id);
  end if;
  select * into p from laz.partidas where id = p_id and j in (a, b);
  if p.id is null then return jsonb_build_object('erro', 'Partida não encontrada.'); end if;
  if p.fim is null then return jsonb_build_object('pendente', true); end if;
  return jsonb_build_object('mudou', case when p.venceu = j then p.ganho when p.venceu is null then 0 else -p.ganho end, 'anulada', p.venceu is null, 'eu', laz.cartao(j));
end $$;

revoke all on all tables in schema laz from public, anon, authenticated;
revoke all on all functions in schema laz from public, anon, authenticated;
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'laz\_%' loop
    execute format('revoke all on function %s from public', f);
    execute format('grant execute on function %s to anon, authenticated', f);
  end loop;
end $$;
