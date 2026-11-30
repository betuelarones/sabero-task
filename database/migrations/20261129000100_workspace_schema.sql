create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema app_private;
revoke all on schema app_private from public;

create type public.global_role as enum ('user', 'super_admin');
create type public.workspace_role as enum ('scrum_master', 'developer');
create type public.task_status as enum ('pending', 'in_progress', 'completed');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete restrict,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 100),
  global_role public.global_role not null default 'user'
);

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by uuid references public.profiles(id),
  check ((deleted_at is null) = (deleted_by is null))
);

create table public.workspace_memberships (
  workspace_id uuid not null references public.workspaces(id),
  user_id uuid not null references public.profiles(id),
  role public.workspace_role not null default 'developer',
  deleted_at timestamptz,
  deleted_by uuid references public.profiles(id),
  primary key (workspace_id, user_id),
  check ((deleted_at is null) = (deleted_by is null))
);

create table public.workspace_invites (
  workspace_id uuid primary key references public.workspaces(id),
  code_hash bytea not null unique check (octet_length(code_hash) = 32)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id),
  title text not null check (char_length(btrim(title)) between 1 and 160),
  description text check (char_length(description) <= 4000),
  assignee_id uuid,
  status public.task_status not null default 'pending',
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by uuid references public.profiles(id),
  foreign key (workspace_id, assignee_id)
    references public.workspace_memberships (workspace_id, user_id),
  check ((deleted_at is null) = (deleted_by is null))
);

create index workspace_memberships_active_user_idx
  on public.workspace_memberships (user_id, workspace_id) where deleted_at is null;
create index tasks_active_workspace_idx
  on public.tasks (workspace_id, created_at desc, id) where deleted_at is null;
create index tasks_active_assignee_idx
  on public.tasks (workspace_id, assignee_id) where deleted_at is null;

create function app_private.create_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(left(btrim(new.raw_user_meta_data ->> 'display_name'), 100), ''), 'Usuario'));
  return new;
end;
$$;

create trigger create_profile after insert on auth.users
for each row execute function app_private.create_profile();

insert into public.profiles (id, display_name)
select id, coalesce(nullif(left(btrim(raw_user_meta_data ->> 'display_name'), 100), ''), 'Usuario')
from auth.users on conflict (id) do nothing;

create function app_private.is_super_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and global_role = 'super_admin'
  );
$$;

create function app_private.can_view_workspace(target_workspace uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.workspaces
    where id = target_workspace and deleted_at is null
      and (app_private.is_super_admin() or exists (
        select 1 from public.workspace_memberships
        where workspace_id = target_workspace and user_id = auth.uid() and deleted_at is null
      ))
  );
$$;

create function app_private.can_manage_tasks(target_workspace uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select app_private.is_super_admin() or exists (
    select 1 from public.workspace_memberships
    where workspace_id = target_workspace and user_id = auth.uid()
      and deleted_at is null and role = 'scrum_master'
  );
$$;

create function app_private.lock_workspace(target_workspace uuid)
returns void language plpgsql set search_path = '' as $$
begin
  perform 1 from public.workspaces where id = target_workspace and deleted_at is null for update;
  if not found then
    raise exception 'workspace unavailable' using errcode = '42501';
  end if;
end;
$$;

create function app_private.check_assignment()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.assignee_id is null then return new; end if;
  if tg_op = 'UPDATE' then
    if row(new.workspace_id, new.assignee_id) is not distinct from row(old.workspace_id, old.assignee_id) then
      return new;
    end if;
  end if;
  perform app_private.lock_workspace(new.workspace_id);
  if not exists (
    select 1 from public.workspace_memberships
    where workspace_id = new.workspace_id and user_id = new.assignee_id and deleted_at is null
  ) then
    raise exception 'assignee unavailable' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger check_assignment before insert or update of workspace_id, assignee_id on public.tasks
for each row execute function app_private.check_assignment();

alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_memberships enable row level security;
alter table public.workspace_invites enable row level security;
alter table public.tasks enable row level security;

create policy read_profiles on public.profiles for select to authenticated
using (id = (select auth.uid()) or (select app_private.is_super_admin()));
create policy read_workspaces on public.workspaces for select to authenticated
using (deleted_at is null and app_private.can_view_workspace(id));
create policy read_memberships on public.workspace_memberships for select to authenticated
using (deleted_at is null and app_private.can_view_workspace(workspace_id));
create policy read_tasks on public.tasks for select to authenticated
using (deleted_at is null and app_private.can_view_workspace(workspace_id));

revoke all on public.profiles, public.workspaces, public.workspace_memberships,
  public.workspace_invites, public.tasks from public, anon, authenticated;
grant select on public.profiles, public.workspaces, public.workspace_memberships, public.tasks to authenticated;
revoke all on all functions in schema app_private from public, anon, authenticated;
grant execute on function app_private.is_super_admin(), app_private.can_view_workspace(uuid) to authenticated;
