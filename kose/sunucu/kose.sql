-- KÖŞEYİ DÖN · şehirler. Nitro Tayfa'nın "kart" şemasına dokunmaz. Tekrar çalıştırmak zararsızdır.
-- Telefonlar yalnız kose_oku'yu çağırabilir. Yazma işlemleri "kose" Edge Function üzerinden, service_role ile yapılır.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema if not exists kose;
revoke all on schema kose from public;

create table if not exists kose.oda (
  kod text primary key check (kod ~ '^[A-Z]{5}$'),
  surum int not null default 1,
  durum jsonb not null,
  acildi timestamptz not null default now(),
  degisti timestamptz not null default now()
);
create table if not exists kose.oyuncu (
  kod text not null references kose.oda (kod) on delete cascade,
  pid text not null,
  norm text not null,
  pin_hash text not null,
  anahtar uuid not null unique default gen_random_uuid(),
  yanlis int not null default 0,
  kilit timestamptz,
  goruldu timestamptz not null default now(),
  primary key (kod, pid),
  unique (kod, norm)
);
alter table kose.oda enable row level security;
alter table kose.oyuncu enable row level security;
revoke all on all tables in schema kose from public;

create or replace function kose.norm(p text) returns text language sql immutable set search_path = pg_catalog, pg_temp as $$
  select translate(regexp_replace(btrim(coalesce(p, '')), '\s+', ' ', 'g'), 'ABCDEFGHIJKLMNOPQRSTUVWXYZÇĞİÖŞÜı', 'abcdefghijklmnopqrstuvwxyzçğiöşüi') $$;
create or replace function kose.burada(p_kod text) returns jsonb language sql stable set search_path = pg_catalog, pg_temp as $$
  select coalesce(jsonb_agg(pid order by pid), '[]') from kose.oyuncu where kod = p_kod and goruldu > now() - interval '30 seconds' $$;

-- Telefonun yoklaması: durum yalnız değiştiyse gönderilir
create or replace function public.kose_oku(p_kod text, p_anahtar uuid, p_surum int) returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare v_pid text; v_gor timestamptz; o kose.oda;
begin
  select pid, goruldu into v_pid, v_gor from kose.oyuncu where kod = p_kod and anahtar = p_anahtar;
  if not found then return jsonb_build_object('hata', 'yok'); end if;
  if v_gor < now() - interval '10 seconds' then update kose.oyuncu set goruldu = now() where kod = p_kod and pid = v_pid; end if;
  select * into o from kose.oda where kod = p_kod;
  return jsonb_build_object('pid', v_pid, 'surum', o.surum, 'durum', case when o.surum is distinct from p_surum then o.durum - 'gizli' end,
    'burada', kose.burada(p_kod), 'simdi', floor(extract(epoch from clock_timestamp()) * 1000)::bigint);
end $$;

create or replace function public.kose_ac(p_kod text, p_durum jsonb) returns text language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
begin
  if (select count(*) from kose.oda where acildi > now() - interval '1 hour') >= 40 or (select count(*) from kose.oda) >= 2000 then return 'dolu'; end if;
  insert into kose.oda (kod, durum) values (p_kod, p_durum) on conflict do nothing;
  return case when found then 'tamam' else 'var' end;
end $$;

-- Odaya giriş: ad varsa PIN denetlenir, yoksa yeni oyuncu kaydedilir
create or replace function public.kose_giris(p_kod text, p_ad text, p_pin text) returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare o kose.oyuncu; v_pid text;
begin
  perform 1 from kose.oda where kod = p_kod for update;
  if not found then return jsonb_build_object('hata', 'oda'); end if;
  select * into o from kose.oyuncu where kod = p_kod and norm = kose.norm(p_ad);
  if found then
    if o.kilit > now() then return jsonb_build_object('hata', 'kilit'); end if;
    if extensions.crypt(p_pin, o.pin_hash) <> o.pin_hash then
      update kose.oyuncu set yanlis = yanlis + 1, kilit = case when (yanlis + 1) % 5 = 0 then now() + interval '5 minutes' * least((yanlis + 1) / 5, 100) end where kod = p_kod and pid = o.pid;
      return jsonb_build_object('hata', 'pin');
    end if;
    update kose.oyuncu set yanlis = 0, kilit = null, goruldu = now() where kod = p_kod and pid = o.pid;
    return jsonb_build_object('pid', o.pid, 'anahtar', o.anahtar, 'yeni', false);
  end if;
  if (select count(*) from kose.oyuncu where kod = p_kod) >= 8 then return jsonb_build_object('hata', 'dolu'); end if;
  v_pid := 'o' || (select count(*) + 1 from kose.oyuncu where kod = p_kod);
  insert into kose.oyuncu (kod, pid, norm, pin_hash) values (p_kod, v_pid, kose.norm(p_ad), extensions.crypt(p_pin, extensions.gen_salt('bf', 8))) returning * into o;
  return jsonb_build_object('pid', o.pid, 'anahtar', o.anahtar, 'yeni', true);
end $$;
create or replace function public.kose_getir(p_kod text, p_anahtar uuid) returns jsonb language sql security definer set search_path = pg_catalog, pg_temp as $$
  select jsonb_build_object('pid', y.pid, 'surum', o.surum, 'durum', o.durum, 'burada', kose.burada(p_kod))
  from kose.oyuncu y join kose.oda o using (kod) where y.kod = p_kod and y.anahtar = p_anahtar $$;
create or replace function public.kose_yaz(p_kod text, p_surum int, p_durum jsonb) returns boolean language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
begin
  update kose.oda set durum = p_durum, surum = surum + 1, degisti = now() where kod = p_kod and surum = p_surum;
  return found;
end $$;

revoke all on all functions in schema kose from public;
revoke all on function public.kose_oku(text, uuid, int), public.kose_ac(text, jsonb), public.kose_giris(text, text, text), public.kose_getir(text, uuid), public.kose_yaz(text, int, jsonb) from public, anon, authenticated;
grant execute on function public.kose_oku(text, uuid, int) to anon, authenticated;
grant execute on function public.kose_ac(text, jsonb), public.kose_giris(text, text, text), public.kose_getir(text, uuid), public.kose_yaz(text, int, jsonb) to service_role;
notify pgrst, 'reload schema';
