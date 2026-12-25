-- A Supabase saját sémáinak kis utánzata, hogy a migráció egy sima PostgreSQL-en is kipróbálható legyen.
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create schema realtime;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims', true), '')::json ->> 'sub')::uuid $$;
create table realtime.messages (id uuid default gen_random_uuid(), topic text, extension text, payload jsonb);
alter table realtime.messages enable row level security;
create function realtime.topic() returns text language sql stable as $$ select nullif(current_setting('realtime.topic', true), '') $$;
grant usage on schema public, auth, realtime to anon, authenticated, service_role;
grant select, insert on realtime.messages to authenticated;
-- a Supabase alapbeállítása: az új táblák és függvények mindenkinek nyitva lennének, a migrációnak kell szűkítenie
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
