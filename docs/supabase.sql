-- NİTRO TAYFA · ortak rekor tablosu
-- Supabase > SQL Editor'a tamamını yapıştırıp "Run" deyin. Tekrar çalıştırmak zararsızdır (kayıtlar silinmez).
-- Güvenlik: tablolar dışarıya açılmayan "kart" şemasında; RLS açık, hiçbir politika yok. Oyun yalnız aşağıdaki
-- dört işlevi çağırabilir. PIN bcrypt ile özetlenir, düz hâli hiçbir yere yazılmaz.
-- Bir pistin yolu değişirse eski süreleri silmek için:  delete from kart.runs where track = 'col';

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema if not exists kart;
revoke all on schema kart from public;

create table if not exists kart.players (
  id           bigint generated always as identity primary key,
  name         text not null check (char_length(name) between 2 and 14),
  norm         text not null unique,                 -- büyük/küçük harf ve İ/I/ı farkı olmadan ad
  pin_hash     text not null,
  fails        int  not null default 0,              -- üst üste yanlış PIN sayısı
  locked_until timestamptz,
  created_at   timestamptz not null default now()
);
create table if not exists kart.tracks (             -- geçerli pistler ve akla yatkın en kısa yarış süresi
  id     text primary key,
  min_ms int not null
);
insert into kart.tracks (id, min_ms) values ('col', 45000), ('dag', 45000), ('neon', 45000), ('kar', 45000)
  on conflict (id) do nothing;
create table if not exists kart.runs (               -- oyuncu + pist + mod başına yalnız en iyi koşu
  player_id  bigint not null references kart.players (id) on delete cascade,
  track      text   not null references kart.tracks (id),
  mode       text   not null check (mode in ('race', 'time')),
  time_ms    int    not null check (time_ms > 0),
  laps       int[]  not null,
  character  text   not null,
  ghost      text   check (ghost is null or octet_length(ghost) <= 61440),
  created_at timestamptz not null default now(),
  primary key (player_id, track, mode)
);
create index if not exists runs_board on kart.runs (track, mode, time_ms, created_at);

alter table kart.players enable row level security;
alter table kart.tracks  enable row level security;
alter table kart.runs    enable row level security;
revoke all on all tables in schema kart from public;
do $$ declare r text; begin
  foreach r in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('revoke all on schema kart from %I', r);
      execute format('revoke all on all tables in schema kart from %I', r);
    end if;
  end loop;
end $$;

-- Ad karşılaştırma biçimi (sunucunun dil ayarından bağımsız)
create or replace function kart.norm_name(p text) returns text language sql immutable set search_path = pg_catalog, pg_temp as $$
  select translate(regexp_replace(btrim(coalesce(p, '')), '\s+', ' ', 'g'),
    'ABCDEFGHIJKLMNOPQRSTUVWXYZÇĞİÖŞÜı', 'abcdefghijklmnopqrstuvwxyzçğiöşüi') $$;

-- PIN denetimi. Sonuç: null = doğru, aksi hâlde hata kodu. Satırı kilitler, böylece eşzamanlı denemeler sayılır.
create or replace function kart.check_pin(p_id bigint, p_pin text) returns text language plpgsql
  set search_path = pg_catalog, pg_temp as $$
declare v kart.players;
begin
  select * into v from kart.players where id = p_id for update;
  if v.locked_until > now() then return 'locked'; end if;
  if extensions.crypt(coalesce(p_pin, ''), v.pin_hash) = v.pin_hash then
    if v.fails > 0 then update kart.players set fails = 0, locked_until = null where id = p_id; end if;
    return null;
  end if;
  -- Her 5 yanlışta kilit: 5 dk, 10 dk, 20 dk ... en çok 1 gün
  update kart.players set fails = fails + 1,
    locked_until = case when (fails + 1) % 5 = 0 then now() + least(5 * power(2, least((fails + 1) / 5 - 1, 9)), 1440) * interval '1 minute' end
    where id = p_id;
  return 'pin';
end $$;

-- Giriş ya da ilk kez geliyorsa kayıt. Dönüş: {ok, name, new, bests:[...]} ya da {ok:false, error}
create or replace function public.login_or_register(p_name text, p_pin text) returns jsonb language plpgsql security definer
  set search_path = pg_catalog, pg_temp as $$
declare v_name text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g'); v kart.players; v_new boolean := false; e text;
begin
  if char_length(v_name) not between 2 and 14 or v_name !~ '^[A-Za-z0-9ÇĞİÖŞÜçğıöşü ._-]+$' then return jsonb_build_object('ok', false, 'error', 'name'); end if;
  if kart.norm_name(v_name) = 'usta' then return jsonb_build_object('ok', false, 'error', 'reserved'); end if;  -- hazır hayaletin adı
  if coalesce(p_pin, '') !~ '^[0-9]{4}$' then return jsonb_build_object('ok', false, 'error', 'pin_format'); end if;
  select * into v from kart.players where norm = kart.norm_name(v_name);
  if not found then
    -- Kötüye kullanım freni: saatte en çok 40 yeni oyuncu, toplamda 1000
    if (select count(*) from kart.players where created_at > now() - interval '1 hour') >= 40
      or (select count(*) from kart.players) >= 1000 then return jsonb_build_object('ok', false, 'error', 'busy'); end if;
    insert into kart.players (name, norm, pin_hash) values (v_name, kart.norm_name(v_name), extensions.crypt(p_pin, extensions.gen_salt('bf', 8)))
      on conflict (norm) do nothing returning * into v;
    v_new := found;
    if not v_new then select * into v from kart.players where norm = kart.norm_name(v_name); end if;
  end if;
  if not v_new then
    e := kart.check_pin(v.id, p_pin);
    if e is not null then return jsonb_build_object('ok', false, 'error', e); end if;
  end if;
  return jsonb_build_object('ok', true, 'name', v.name, 'new', v_new, 'bests', coalesce((
    select jsonb_agg(jsonb_build_object('track', r.track, 'mode', r.mode, 'time', r.time_ms, 'laps', r.laps, 'character', r.character))
    from kart.runs r where r.player_id = v.id), '[]'::jsonb));
end $$;

-- Koşu gönder; yalnız daha iyiyse yazılır. Dönüş: {ok, improved, best, rank, total, leader}
create or replace function public.submit_run(p_name text, p_pin text, p_track text, p_mode text, p_time int, p_laps int[], p_character text, p_ghost text default null)
  returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare v_id bigint; e text; v_min int; v_sum bigint; v_old int; v_up boolean := false; v_ghost text := p_ghost;
begin
  if p_mode is null or p_mode not in ('race', 'time') then return jsonb_build_object('ok', false, 'error', 'mode'); end if;
  select min_ms into v_min from kart.tracks where id = p_track;
  if not found then return jsonb_build_object('ok', false, 'error', 'track'); end if;
  if p_character is null or p_character not in ('zipir','pofuduk','nine','marti','riza','mirnav','ferit','golyat') then return jsonb_build_object('ok', false, 'error', 'character'); end if;
  if p_time is null or p_time < v_min or p_time > 1200000 then return jsonb_build_object('ok', false, 'error', 'time'); end if;
  if p_laps is null or array_ndims(p_laps) is distinct from 1 or cardinality(p_laps) <> 3 or array_position(p_laps, null) is not null
    then return jsonb_build_object('ok', false, 'error', 'laps'); end if;
  select sum(x::bigint) into v_sum from unnest(p_laps) x;
  if (select min(x) from unnest(p_laps) x) < v_min / 4 or abs(v_sum - p_time) > 60 then return jsonb_build_object('ok', false, 'error', 'laps'); end if;
  if v_ghost is not null and (octet_length(v_ghost) > 61440 or v_ghost !~ '^[A-Za-z0-9+/]+={0,2}$') then v_ghost := null; end if;
  select id into v_id from kart.players where norm = kart.norm_name(p_name);
  if not found then return jsonb_build_object('ok', false, 'error', 'player'); end if;
  e := kart.check_pin(v_id, p_pin);  -- satır kilidi aynı oyuncunun eşzamanlı gönderimlerini de sıraya sokar
  if e is not null then return jsonb_build_object('ok', false, 'error', e); end if;
  select time_ms into v_old from kart.runs where player_id = v_id and track = p_track and mode = p_mode;
  if v_old is null or p_time < v_old then
    v_up := true;
    insert into kart.runs as r (player_id, track, mode, time_ms, laps, character, ghost)
      values (v_id, p_track, p_mode, p_time, p_laps, p_character, v_ghost)
      on conflict (player_id, track, mode) do update set time_ms = excluded.time_ms, laps = excluded.laps,
        character = excluded.character, ghost = excluded.ghost, created_at = now();
  end if;
  return (with b as (select r.player_id, r.time_ms, rank() over (order by r.time_ms, r.created_at) rk from kart.runs r where r.track = p_track and r.mode = p_mode)
    select jsonb_build_object('ok', true, 'improved', v_up, 'best', me.time_ms, 'rank', me.rk, 'total', (select count(*) from b), 'leader', (select min(time_ms) from b))
    from b me where me.player_id = v_id);
end $$;

-- Tablo: ilk 50 kişi
create or replace function public.get_leaderboard(p_track text, p_mode text) returns jsonb language sql stable security definer
  set search_path = pg_catalog, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', q.name, 'time', q.time_ms, 'character', q.character, 'laps', q.laps) order by q.time_ms, q.created_at), '[]'::jsonb)
  from (select p.name, r.time_ms, r.character, r.laps, r.created_at from kart.runs r join kart.players p on p.id = r.player_id
        where r.track = p_track and r.mode = p_mode order by r.time_ms, r.created_at limit 50) q $$;

-- Hayalet: p_name boşsa tablonun lideri, doluysa o oyuncunun en iyi koşusu
create or replace function public.get_ghost(p_track text, p_mode text, p_name text default null) returns jsonb language sql stable security definer
  set search_path = pg_catalog, pg_temp as $$
  select jsonb_build_object('name', p.name, 'character', r.character, 'time', r.time_ms, 'laps', r.laps, 'ghost', r.ghost)
  from kart.runs r join kart.players p on p.id = r.player_id
  where r.track = p_track and r.mode = p_mode and r.ghost is not null and (p_name is null or p.norm = kart.norm_name(p_name))
  order by r.time_ms, r.created_at limit 1 $$;

-- Yetkiler: iç işlevler kimseye, dört oyun işlevi anon'a açık
revoke all on all functions in schema kart from public;
revoke all on function public.login_or_register(text, text), public.submit_run(text, text, text, text, int, int[], text, text),
  public.get_leaderboard(text, text), public.get_ghost(text, text, text) from public;
do $$ declare r text; begin
  foreach r in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('grant execute on function public.login_or_register(text, text), public.submit_run(text, text, text, text, int, int[], text, text), public.get_leaderboard(text, text), public.get_ghost(text, text, text) to %I', r);
    end if;
  end loop;
end $$;
notify pgrst, 'reload schema';
