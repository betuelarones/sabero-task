create table auth.sessions (
  token_hash bytea primary key,
  user_id uuid not null references auth.users(id),
  created_at timestamptz not null,
  renewed_at timestamptz not null
);

create table auth.sign_in_attempts (
  email text primary key,
  started_at timestamptz not null,
  attempts integer not null
);

create function auth.sign_in(login_email text, login_password text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  attempted_at timestamptz := clock_timestamp();
  attempt_count integer;
  account auth.users%rowtype;
  token text;
begin
  if length(login_email) > 254 or octet_length(login_password) > 72 then return null; end if;
  insert into auth.sign_in_attempts as limits values (login_email, attempted_at, 1)
  on conflict (email) do update set
    attempts = case when limits.started_at <= attempted_at - interval '15 minutes'
      then 1 else least(limits.attempts + 1, 9) end,
    started_at = case when limits.started_at <= attempted_at - interval '15 minutes'
      then attempted_at else limits.started_at end
  returning attempts into attempt_count;
  if attempt_count > 8 then return null; end if;

  select * into account from auth.users where email = login_email;
  if account.password_hash is null
     or extensions.crypt(login_password, account.password_hash) <> account.password_hash then
    return null;
  end if;

  delete from auth.sign_in_attempts where email = login_email;
  token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into auth.sessions values (extensions.digest(token, 'sha256'), account.id, attempted_at, attempted_at);
  return token;
end;
$$;

create function auth.resolve_session(session_token text, max_seconds integer, idle_seconds integer)
returns table (id uuid, email text)
language plpgsql security definer set search_path = '' as $$
declare
  checked_at timestamptz := clock_timestamp();
  token_digest bytea := extensions.digest(session_token, 'sha256');
  absolute_limit interval := make_interval(secs => least(max_seconds, 28800));
  idle_limit interval := make_interval(secs => least(idle_seconds, 1800));
  renewal_interval interval := least(interval '15 minutes', idle_limit / 2);
begin
  update auth.sessions s set renewed_at = checked_at
  where s.token_hash = token_digest
    and s.created_at > checked_at - absolute_limit
    and s.renewed_at > checked_at - idle_limit
    and s.renewed_at <= checked_at - renewal_interval;

  return query select u.id, u.email
  from auth.sessions s join auth.users u on u.id = s.user_id
  where s.token_hash = token_digest
    and s.created_at > checked_at - absolute_limit and s.renewed_at > checked_at - idle_limit;
end;
$$;

create function auth.sign_out(session_token text)
returns void language sql security definer set search_path = '' as $$
  delete from auth.sessions where token_hash = extensions.digest(session_token, 'sha256');
$$;

revoke all on function auth.sign_in(text,text), auth.resolve_session(text,integer,integer),
  auth.sign_out(text) from public;
grant usage on schema auth to sabero_app;
grant execute on function auth.sign_in(text,text), auth.resolve_session(text,integer,integer),
  auth.sign_out(text) to sabero_app;
