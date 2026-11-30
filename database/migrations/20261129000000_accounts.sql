create schema extensions;
create extension pgcrypto with schema extensions;
create schema auth;

create role anon nologin;
create role authenticated nologin;
grant authenticated to sabero_app;

create table auth.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  password_hash text,
  raw_user_meta_data jsonb
);

create function auth.uid() returns uuid language sql stable set search_path = '' as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;

revoke all on function auth.uid() from public;
grant usage on schema auth to authenticated;
grant usage on schema extensions to anon, authenticated;
grant execute on function auth.uid() to authenticated;
