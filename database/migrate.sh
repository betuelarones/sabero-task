#!/bin/sh
set -eu

# Compose runs migrations with the owner connection. The web app uses its own login.
psql -v ON_ERROR_STOP=1 -v app_password="$APP_DB_PASSWORD" <<'SQL'
select format('create role sabero_app login noinherit password %L', :'app_password')
where not exists (select 1 from pg_catalog.pg_roles where rolname = 'sabero_app') \gexec
alter role sabero_app password :'app_password';
create schema if not exists maintenance;
create table if not exists maintenance.migrations (name text primary key);
SQL

for file in /database/migrations/*.sql; do
  name=${file##*/}
  applied=$(psql -At -v ON_ERROR_STOP=1 -c "select 1 from maintenance.migrations where name = '$name'")
  if [ "$applied" = 1 ]; then continue; fi
  psql -1 -v ON_ERROR_STOP=1 -f "$file" -c "insert into maintenance.migrations values ('$name')"
done

if [ "${SEED_DEMO:-false}" = true ]; then
  seeded=$(psql -At -v ON_ERROR_STOP=1 -c "select 1 from maintenance.migrations where name = 'demo_seed'")
  if [ "$seeded" != 1 ]; then
    psql -1 -v ON_ERROR_STOP=1 -f /database/seed.sql -c "insert into maintenance.migrations values ('demo_seed')"
  fi
  seeded=$(psql -At -v ON_ERROR_STOP=1 -c "select 1 from maintenance.migrations where name = 'demo_task_groups'")
  if [ "$seeded" != 1 ]; then
    psql -1 -v ON_ERROR_STOP=1 -f /database/demo_task_groups.sql -c "insert into maintenance.migrations values ('demo_task_groups')"
  fi
fi
