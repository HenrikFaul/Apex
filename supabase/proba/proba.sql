-- A jogosultságok és a szabályok próbája. Futtatás: createdb, csonk.sql, migráció, majd ez a fájl (psql -v ON_ERROR_STOP=1).
\set QUIET on
create schema proba; grant usage on schema proba to anon, authenticated, service_role;
create function proba.ki(p uuid) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claims', case when p is null then '' else json_build_object('sub', p)::text end, false); end $$;
create function proba.jo(p boolean, n text) returns void language plpgsql as $$ begin
  if p is distinct from true then raise exception 'HIBÁS: %', n; end if; raise notice 'jó: %', n; end $$;
create function proba.tilos(q text, n text) returns void language plpgsql as $$ begin
  begin execute q; exception when others then raise notice 'jó: % (%)', n, sqlerrm; return; end; raise exception 'HIBÁS, lefutott: %', n; end $$;
grant execute on all functions in schema proba to anon, authenticated, service_role;
\set A '''00000000-0000-0000-0000-00000000000a'''
\set B '''00000000-0000-0000-0000-00000000000b'''
\set C '''00000000-0000-0000-0000-00000000000c'''
insert into auth.users values (:A, 'a@pelda.hu'), (:B, 'b@pelda.hu'), (:C, 'c@pelda.hu');

-- névtelen látogató
set role anon;
select proba.tilos('select * from public.profil', 'névtelenül nincs profil');
select proba.tilos('select * from public.mentes', 'névtelenül nincs mentés');
select proba.tilos('select public.szoba_nyit(''{}'')', 'névtelenül nincs szoba');
reset role;

set role authenticated;
-- profil
select proba.ki(:A);
insert into public.profil (id, nev) values (:A, 'Árvíz Ági');
select proba.tilos($$insert into public.profil (id, nev) values ('00000000-0000-0000-0000-00000000000b', 'Betolakodó')$$, 'más nevében nincs profil');
select proba.tilos($$update public.profil set nev = '<b>x</b>'$$, 'jel a névben tilos');
select proba.tilos($$update public.profil set id = '00000000-0000-0000-0000-00000000000b'$$, 'az azonosító nem írható át');
select proba.ki(:B);
select proba.jo((select count(*) from public.profil) = 0, 'más profilja nem látszik');
select proba.tilos($$insert into public.profil (id, nev) values ('00000000-0000-0000-0000-00000000000b', 'árvíz ági')$$, 'a név egyedi, kis- és nagybetűtől függetlenül');
insert into public.profil (id, nev) values (:B, 'Béla');

-- mentés: változatszám és ütközés
select proba.ki(:A);
select proba.jo(public.mentes_fel('karrier', '{"cr":1}', 0) = 1, 'első mentés');
select proba.jo(public.mentes_fel('karrier', '{"cr":2}', 1) = 2, 'második mentés');
select proba.jo(public.mentes_fel('karrier', '{"cr":9}', 1) is null, 'régi változatból nem ír felül');
select proba.jo(public.mentes_fel('karrier', '{"cr":9}', 0) is null, 'új gép nem ír felül meglévőt');
select proba.jo((select adat ->> 'cr' from public.mentes where kulcs = 'karrier') = '2', 'a jó adat maradt meg');
select proba.tilos($$select public.mentes_fel('mas', '{}', 0)$$, 'ismeretlen mentésnév tilos');
select proba.tilos($$select public.mentes_fel('futam', to_jsonb(repeat('x', 10)), 0)$$, 'csak objektum menthető');
select proba.tilos($$select public.mentes_fel('futam', jsonb_build_object('x', repeat('x', 2100000)), 0)$$, 'túl nagy mentés tilos');
select proba.ki(:B);
select proba.jo((select count(*) from public.mentes) = 0, 'más mentése nem látszik');
select proba.tilos($$insert into public.mentes (felhasznalo, kulcs, adat) values ('00000000-0000-0000-0000-00000000000a', 'futam', '{}')$$, 'más nevében nincs mentés');

-- szobák
select proba.ki(:C);
select proba.tilos($$select public.szoba_nyit('{}')$$, 'profil nélkül nincs szoba');
insert into public.profil (id, nev) values (:C, 'Cili');
select proba.ki(:A);
select public.szoba_nyit('{"palya":"spa"}', 2) as kod \gset
select proba.jo(:'kod' ~ '^[A-HJ-NP-Z2-9]{6}$', 'szobakód');
select proba.ki(:B);
select proba.jo((select count(*) from public.szoba) = 0, 'kívülről a szoba nem látszik');
select set_config('realtime.topic', 'szoba:' || :'kod', false) \g /dev/null
select proba.tilos($$insert into realtime.messages (topic, extension) values ('x', 'broadcast')$$, 'kívülről a csatornára nem lehet küldeni');
select public.szoba_belep(lower(:'kod')) \g /dev/null
select public.szoba_belep(:'kod') \g /dev/null
select proba.jo((select count(*) from public.szoba_tag) = 2, 'belépés után látja a tagokat, kétszer belépni nem baj');
insert into realtime.messages (topic, extension) values ('x', 'broadcast');
select proba.jo((select count(*) from realtime.messages) = 1, 'a tag hallja a csatornát');
update public.szoba set allapot = 'verseny';
select proba.jo((select allapot from public.szoba) = 'varo', 'a vendég nem indíthat');
select proba.tilos($$insert into public.szoba_tag (kod, jatekos, nev) select kod, '00000000-0000-0000-0000-00000000000c', 'Cili' from public.szoba$$, 'tagot kézzel nem lehet felvenni');
select proba.ki(:C);
select proba.tilos(format('select public.szoba_belep(%L)', :'kod'), 'betelt szobába nincs belépés');
select proba.tilos($$select public.szoba_belep('AAAAAA')$$, 'nem létező szoba');
select proba.jo((select count(*) from realtime.messages) = 0, 'kívülálló nem hallja a csatornát');
select proba.ki(:A);
update public.szoba set allapot = 'verseny';
select proba.jo((select allapot from public.szoba) = 'verseny', 'a házigazda indít');
select proba.tilos($$update public.szoba set gazda = '00000000-0000-0000-0000-00000000000b'$$, 'a házigazda nem cserélhető');
select public.szoba_nyit('{}') as kod2 \gset
select proba.jo((select count(*) from public.szoba) = 1, 'új szoba a régit lezárja');

-- vásárlás
select proba.tilos($$insert into public.jogosultsag (felhasznalo, termek) values ('00000000-0000-0000-0000-00000000000a', 'csomag')$$, 'jogot kézzel nem lehet szerezni');
select proba.tilos($$insert into public.vasarlas (felhasznalo, termek, szolgaltato, allapot) values ('00000000-0000-0000-0000-00000000000a', 'csomag', 'stripe', 'fizetve')$$, 'vásárlást kézzel nem lehet beírni');
select proba.tilos($$select public.fizetes_rogzit('stripe', 'e1', null, 'x', 'fizetve', 1, 'huf')$$, 'fizetést a böngésző nem könyvelhet');
reset role; set role service_role;
insert into public.vasarlas (id, felhasznalo, termek, szolgaltato) values ('10000000-0000-0000-0000-000000000001', :A, 'csomag', 'stripe');
select proba.jo(public.fizetes_rogzit('stripe', 'e1', '10000000-0000-0000-0000-000000000001', 'pi_1', 'fizetve', 199000, 'huf'), 'fizetés könyvelve');
select proba.jo(not public.fizetes_rogzit('stripe', 'e1', '10000000-0000-0000-0000-000000000001', 'pi_1', 'fizetve', 199000, 'huf'), 'ismételt jelzés hatástalan');
select proba.tilos($$select public.fizetes_rogzit('stripe', 'e2', '10000000-0000-0000-0000-000000000009', 'pi_9', 'fizetve', 1, 'huf')$$, 'ismeretlen vásárlás hibát ad');
select proba.jo((select count(*) from public.fizetes_esemeny) = 1, 'a hibás jelzés újraküldhető');
reset role; set role authenticated; select proba.ki(:A);
select proba.jo((select count(*) from public.jogosultsag where termek = 'csomag') = 1, 'a vevő megkapta');
select proba.ki(:B);
select proba.jo((select count(*) from public.jogosultsag) + (select count(*) from public.vasarlas) = 0, 'más vásárlása nem látszik');
reset role; set role service_role;
select proba.jo(public.fizetes_rogzit('stripe', 'e3', null, 'pi_1', 'visszateritve', null, null), 'visszatérítés');
select proba.jo((select count(*) from public.jogosultsag) = 0, 'visszatérítés után a jog megszűnik');

-- fióktörlés
reset role;
delete from auth.users where id = :A;
select proba.jo((select count(*) from public.profil where id = :A) + (select count(*) from public.mentes) + (select count(*) from public.szoba) = 0, 'a fiókkal minden adata törlődik');
select proba.jo((select count(*) from public.vasarlas where felhasznalo is null) = 1, 'a számviteli sor név nélkül megmarad');
select proba.jo((select bool_and(relrowsecurity) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'), 'minden táblán sorszintű védelem van');
