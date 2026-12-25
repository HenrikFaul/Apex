-- ROSSA RACING: versenyzői profil, felhőmentés, többjátékos szobák, vásárlások.
-- A böngésző csak a "public" sémát éri el, ott minden táblán sorszintű védelem (RLS) van.
-- A "belso" séma függvényei a böngészőből közvetlenül nem hívhatók.

create schema if not exists belso;
revoke all on schema belso from public;
grant usage on schema belso to authenticated, service_role;

create function belso.most_modosult() returns trigger language plpgsql set search_path = '' as $$
begin new.modositva := now(); return new; end $$;

-- ---------- versenyzői profil ----------
create table public.profil (
  id uuid primary key references auth.users (id) on delete cascade,
  nev text not null check (nev = btrim(nev) and char_length(nev) between 3 and 14 and nev !~ '[^[:alnum:] .-]'),
  letrehozva timestamptz not null default now(),
  modositva timestamptz not null default now()
);
create unique index profil_nev_egyedi on public.profil (lower(nev));
create trigger profil_modosult before update on public.profil for each row execute function belso.most_modosult();

alter table public.profil enable row level security;
revoke all on public.profil from anon, authenticated;
grant select on public.profil to authenticated;
grant insert (id, nev), update (nev) on public.profil to authenticated;
grant all on public.profil to service_role;
create policy "a sajátját látja" on public.profil for select to authenticated using ((select auth.uid()) = id);
create policy "a sajátját hozza létre" on public.profil for insert to authenticated with check ((select auth.uid()) = id);
create policy "a sajátját írja át" on public.profil for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- ---------- felhőmentés: karrier, félbehagyott versenyek, beállítások ----------
create table public.mentes (
  felhasznalo uuid not null references auth.users (id) on delete cascade,
  kulcs text not null check (kulcs in ('karrier', 'futam', 'beallitas')),
  adat jsonb not null check (jsonb_typeof(adat) = 'object' and octet_length(adat::text) <= 2000000),
  valtozat integer not null default 1 check (valtozat > 0),
  modositva timestamptz not null default now(),
  primary key (felhasznalo, kulcs)
);
alter table public.mentes enable row level security;
revoke all on public.mentes from anon, authenticated;
grant select, insert, update, delete on public.mentes to authenticated;
grant all on public.mentes to service_role;
create policy "a saját mentését látja" on public.mentes for select to authenticated using ((select auth.uid()) = felhasznalo);
create policy "a saját mentését hozza létre" on public.mentes for insert to authenticated with check ((select auth.uid()) = felhasznalo);
create policy "a saját mentését írja át" on public.mentes for update to authenticated using ((select auth.uid()) = felhasznalo) with check ((select auth.uid()) = felhasznalo);
create policy "a saját mentését törli" on public.mentes for delete to authenticated using ((select auth.uid()) = felhasznalo);

-- Csak akkor ír, ha a hívó a legutóbbi felhőváltozatból indult ki (p_alap; első mentésnél 0).
-- Így egy másik gépen szerzett eredményt nem lehet észrevétlenül felülírni. Ütközéskor null a válasz.
create function public.mentes_fel(p_kulcs text, p_adat jsonb, p_alap integer) returns integer
language plpgsql security invoker set search_path = '' as $$
declare v integer;
begin
  if p_alap = 0 then
    insert into public.mentes (felhasznalo, kulcs, adat) values ((select auth.uid()), p_kulcs, p_adat)
      on conflict (felhasznalo, kulcs) do nothing returning valtozat into v;
  else
    update public.mentes set adat = p_adat, valtozat = valtozat + 1, modositva = now()
      where felhasznalo = (select auth.uid()) and kulcs = p_kulcs and valtozat = p_alap returning valtozat into v;
  end if;
  return v;
end $$;
revoke execute on function public.mentes_fel(text, jsonb, integer) from public, anon;
grant execute on function public.mentes_fel(text, jsonb, integer) to authenticated;

-- ---------- többjátékos szobák ----------
create table public.szoba (
  kod text primary key check (kod ~ '^[A-HJ-NP-Z2-9]{6}$'),
  gazda uuid not null references auth.users (id) on delete cascade,
  beallitas jsonb not null default '{}' check (jsonb_typeof(beallitas) = 'object' and octet_length(beallitas::text) <= 2000),
  allapot text not null default 'varo' check (allapot in ('varo', 'verseny')),
  ferohely smallint not null default 8 check (ferohely between 2 and 8),
  letrehozva timestamptz not null default now(),
  lejar timestamptz not null default now() + interval '6 hours'
);
create unique index szoba_gazda_egy on public.szoba (gazda);
create index szoba_lejar on public.szoba (lejar);
create table public.szoba_tag (
  kod text not null references public.szoba (kod) on delete cascade,
  jatekos uuid not null references auth.users (id) on delete cascade,
  nev text not null,
  belepett timestamptz not null default now(),
  primary key (kod, jatekos)
);
create index szoba_tag_jatekos on public.szoba_tag (jatekos);

-- a tagság vizsgálata külön függvényben van, különben a szoba_tag szabálya önmagát hívná körbe
create function belso.tagja(p_kod text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.szoba_tag t join public.szoba s on s.kod = t.kod
    where t.kod = p_kod and t.jatekos = (select auth.uid()) and s.lejar > now());
$$;
revoke execute on function belso.tagja(text) from public;
grant execute on function belso.tagja(text) to authenticated;

alter table public.szoba enable row level security;
alter table public.szoba_tag enable row level security;
revoke all on public.szoba, public.szoba_tag from anon, authenticated;
grant select, delete on public.szoba, public.szoba_tag to authenticated;
grant update (beallitas, allapot) on public.szoba to authenticated;
grant all on public.szoba, public.szoba_tag to service_role;
create policy "a tag látja a szobát" on public.szoba for select to authenticated using ((select belso.tagja(kod)));
create policy "a házigazda állítja" on public.szoba for update to authenticated using ((select auth.uid()) = gazda) with check ((select auth.uid()) = gazda);
create policy "a házigazda bezárja" on public.szoba for delete to authenticated using ((select auth.uid()) = gazda);
create policy "a tagok látják egymást" on public.szoba_tag for select to authenticated using ((select belso.tagja(kod)));
create policy "a tag kiléphet" on public.szoba_tag for delete to authenticated using ((select auth.uid()) = jatekos);

-- Új szoba. Egy versenyzőnek egyszerre egy szobája lehet, a régit lezárja; a lejárt szobákat is ez takarítja.
create function belso.szoba_nyit(p_beallitas jsonb, p_ferohely integer) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_en uuid := auth.uid(); v_nev text; v_kod text; v_b bytea; i integer; k integer;
  c_abc constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if v_en is null then raise exception 'nincs_belepve' using errcode = '42501'; end if;
  select nev into v_nev from public.profil where id = v_en;
  if v_nev is null then raise exception 'nincs_profil'; end if;
  delete from public.szoba where gazda = v_en or lejar < now();
  for i in 1..20 loop
    v_b := uuid_send(gen_random_uuid()); v_kod := '';
    for k in 0..5 loop v_kod := v_kod || substr(c_abc, get_byte(v_b, k) % 32 + 1, 1); end loop;
    insert into public.szoba (kod, gazda, beallitas, ferohely) values (v_kod, v_en, coalesce(p_beallitas, '{}'), coalesce(p_ferohely, 8))
      on conflict (kod) do nothing;
    if found then
      insert into public.szoba_tag (kod, jatekos, nev) values (v_kod, v_en, v_nev);
      return v_kod;
    end if;
  end loop;
  raise exception 'nincs_szabad_kod';
end $$;

create function belso.szoba_belep(p_kod text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_en uuid := auth.uid(); v_nev text; v_sz public.szoba;
begin
  if v_en is null then raise exception 'nincs_belepve' using errcode = '42501'; end if;
  select nev into v_nev from public.profil where id = v_en;
  if v_nev is null then raise exception 'nincs_profil'; end if;
  -- zárolás: két egyszerre belépő se léphesse túl a férőhelyet
  select * into v_sz from public.szoba where kod = upper(p_kod) and lejar > now() for update;
  if not found then raise exception 'nincs_ilyen_szoba'; end if;
  if exists (select 1 from public.szoba_tag where kod = v_sz.kod and jatekos = v_en) then return; end if;
  if v_sz.allapot <> 'varo' then raise exception 'mar_versenyeznek'; end if;
  if (select count(*) from public.szoba_tag where kod = v_sz.kod) >= v_sz.ferohely then raise exception 'megtelt'; end if;
  insert into public.szoba_tag (kod, jatekos, nev) values (v_sz.kod, v_en, v_nev);
end $$;
revoke execute on function belso.szoba_nyit(jsonb, integer), belso.szoba_belep(text) from public;
grant execute on function belso.szoba_nyit(jsonb, integer), belso.szoba_belep(text) to authenticated;

create function public.szoba_nyit(p_beallitas jsonb, p_ferohely integer default 8) returns text
language sql security invoker set search_path = '' as $$ select belso.szoba_nyit(p_beallitas, p_ferohely) $$;
create function public.szoba_belep(p_kod text) returns void
language sql security invoker set search_path = '' as $$ select belso.szoba_belep(p_kod) $$;
revoke execute on function public.szoba_nyit(jsonb, integer), public.szoba_belep(text) from public, anon;
grant execute on function public.szoba_nyit(jsonb, integer), public.szoba_belep(text) to authenticated;

-- A játékosok gépei a szoba zárt csatornáján találják meg egymást (Realtime). A csatorna neve: szoba:KÓD
create policy "szobatag hallgatja" on realtime.messages for select to authenticated
  using (extension in ('broadcast', 'presence') and (select realtime.topic()) like 'szoba:%' and (select belso.tagja(split_part((select realtime.topic()), ':', 2))));
create policy "szobatag küld" on realtime.messages for insert to authenticated
  with check (extension in ('broadcast', 'presence') and (select realtime.topic()) like 'szoba:%' and (select belso.tagja(split_part((select realtime.topic()), ':', 2))));

-- ---------- vásárlások: írni csak a szerver (service_role) tudja ----------
create table public.vasarlas (
  id uuid primary key default gen_random_uuid(),
  felhasznalo uuid references auth.users (id) on delete set null, -- a számviteli adat a fiók törlése után is megmarad
  termek text not null,
  szolgaltato text not null check (szolgaltato in ('stripe', 'paddle')),
  kulso_id text,
  osszeg integer, -- a pénznem legkisebb egységében
  penznem text,
  allapot text not null default 'nyitott' check (allapot in ('nyitott', 'fizetve', 'visszateritve')),
  letrehozva timestamptz not null default now(),
  modositva timestamptz not null default now(),
  unique (szolgaltato, kulso_id)
);
create index vasarlas_felhasznalo on public.vasarlas (felhasznalo);
create trigger vasarlas_modosult before update on public.vasarlas for each row execute function belso.most_modosult();
create table public.jogosultsag (
  felhasznalo uuid not null references auth.users (id) on delete cascade,
  termek text not null,
  vasarlas uuid references public.vasarlas (id) on delete set null,
  kapta timestamptz not null default now(),
  primary key (felhasznalo, termek)
);
create index jogosultsag_vasarlas on public.jogosultsag (vasarlas);
create table public.fizetes_esemeny ( -- a szolgáltató ugyanazt a jelzést többször is elküldheti
  szolgaltato text not null, esemeny text not null, kapta timestamptz not null default now(),
  primary key (szolgaltato, esemeny)
);
alter table public.vasarlas enable row level security;
alter table public.jogosultsag enable row level security;
alter table public.fizetes_esemeny enable row level security;
revoke all on public.vasarlas, public.jogosultsag, public.fizetes_esemeny from anon, authenticated;
grant select on public.vasarlas, public.jogosultsag to authenticated;
grant all on public.vasarlas, public.jogosultsag, public.fizetes_esemeny to service_role;
create policy "a saját vásárlását látja" on public.vasarlas for select to authenticated using ((select auth.uid()) = felhasznalo);
create policy "a saját jogát látja" on public.jogosultsag for select to authenticated using ((select auth.uid()) = felhasznalo);

-- Egy ellenőrzött aláírású fizetési jelzés könyvelése egyetlen lépésben. Igaz, ha most történt változás.
create function public.fizetes_rogzit(p_szolgaltato text, p_esemeny text, p_vasarlas uuid, p_kulso_id text, p_allapot text, p_osszeg integer, p_penznem text) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare v public.vasarlas;
begin
  insert into public.fizetes_esemeny (szolgaltato, esemeny) values (p_szolgaltato, p_esemeny) on conflict do nothing;
  if not found then return false; end if;
  select * into v from public.vasarlas where szolgaltato = p_szolgaltato and (id = p_vasarlas or (p_vasarlas is null and kulso_id = p_kulso_id)) for update;
  if not found then raise exception 'ismeretlen_vasarlas'; end if;
  if p_allapot = 'fizetve' and v.allapot = 'nyitott' then
    update public.vasarlas set allapot = 'fizetve', kulso_id = coalesce(p_kulso_id, kulso_id), osszeg = p_osszeg, penznem = p_penznem where id = v.id;
    if v.felhasznalo is not null then
      insert into public.jogosultsag (felhasznalo, termek, vasarlas) values (v.felhasznalo, v.termek, v.id) on conflict (felhasznalo, termek) do nothing;
    end if;
    return true;
  elsif p_allapot = 'visszateritve' and v.allapot <> 'visszateritve' then
    update public.vasarlas set allapot = 'visszateritve' where id = v.id;
    delete from public.jogosultsag where vasarlas = v.id;
    return true;
  end if;
  return false;
end $$;
revoke execute on function public.fizetes_rogzit(text, text, uuid, text, text, integer, text) from public, anon, authenticated;
grant execute on function public.fizetes_rogzit(text, text, uuid, text, text, integer, text) to service_role;
