create table app_private.invite_attempts (
  user_id uuid primary key references public.profiles(id),
  window_started_at timestamptz not null,
  attempts integer not null
);

create function public.update_profile_name(new_name text)
returns void language sql security definer set search_path = '' as $$
  update public.profiles set display_name = btrim(new_name) where id = auth.uid();
$$;

create function public.set_global_role(target_user uuid, new_role public.global_role)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(31947152);
  if not app_private.is_super_admin() then
    raise exception 'operation forbidden' using errcode = '42501';
  end if;
  if new_role = 'user' and not exists (
    select 1 from public.profiles where global_role = 'super_admin' and id <> target_user
  ) then
    raise exception 'an administrator is required' using errcode = '23514';
  end if;
  update public.profiles set global_role = new_role where id = target_user;
  if not found then raise exception 'profile unavailable' using errcode = '42501'; end if;
end;
$$;

create function public.create_workspace(workspace_name text)
returns table (workspace_id uuid, invite_code text)
language plpgsql security definer set search_path = '' as $$
declare
  new_workspace uuid;
  new_code text;
begin
  if not app_private.is_super_admin() then
    raise exception 'operation forbidden' using errcode = '42501';
  end if;
  insert into public.workspaces (name) values (btrim(workspace_name)) returning id into new_workspace;
  new_code := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.workspace_invites values (new_workspace, extensions.digest(new_code, 'sha256'));
  return query select new_workspace, new_code;
end;
$$;

create function public.join_workspace(invitation_code text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  attempted_at timestamptz := clock_timestamp();
  attempt_count integer;
  target_workspace uuid;
begin
  if actor is null then raise exception 'operation forbidden' using errcode = '42501'; end if;

  insert into app_private.invite_attempts as limits values (actor, attempted_at, 1)
  on conflict (user_id) do update set
    attempts = case when limits.window_started_at <= attempted_at - interval '15 minutes'
      then 1 else least(limits.attempts + 1, 9) end,
    window_started_at = case when limits.window_started_at <= attempted_at - interval '15 minutes'
      then attempted_at else limits.window_started_at end
  returning attempts into attempt_count;

  if attempt_count > 8 or invitation_code is null or length(invitation_code) <> 48
    or invitation_code !~ '^[0-9a-f]{48}$' then return null; end if;

  select w.id into target_workspace
  from public.workspace_invites i join public.workspaces w on w.id = i.workspace_id
  where i.code_hash = extensions.digest(invitation_code, 'sha256') and w.deleted_at is null
  for update of w;
  if target_workspace is null then return null; end if;

  insert into public.workspace_memberships (workspace_id, user_id)
  values (target_workspace, actor) on conflict do nothing;

  if exists (
    select 1 from public.workspace_memberships
    where workspace_id = target_workspace and user_id = actor and deleted_at is null
  ) then return target_workspace; end if;
  return null;
end;
$$;

create function public.archive_workspace(target_workspace uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app_private.lock_workspace(target_workspace);
  if not app_private.is_super_admin() then raise exception 'operation forbidden' using errcode = '42501'; end if;
  update public.workspaces set deleted_at = clock_timestamp(), deleted_by = auth.uid()
  where id = target_workspace;
end;
$$;

create function public.set_workspace_member(target_workspace uuid, target_user uuid, new_role public.workspace_role)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app_private.lock_workspace(target_workspace);
  if not app_private.is_super_admin() then raise exception 'operation forbidden' using errcode = '42501'; end if;
  insert into public.workspace_memberships (workspace_id, user_id, role)
  values (target_workspace, target_user, new_role)
  on conflict (workspace_id, user_id) do update set role = excluded.role, deleted_at = null, deleted_by = null;
end;
$$;

create function public.archive_workspace_member(target_workspace uuid, target_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app_private.lock_workspace(target_workspace);
  if not app_private.is_super_admin() then raise exception 'operation forbidden' using errcode = '42501'; end if;
  update public.workspace_memberships set deleted_at = clock_timestamp(), deleted_by = auth.uid()
  where workspace_id = target_workspace and user_id = target_user and deleted_at is null;
  if not found then raise exception 'membership unavailable' using errcode = '42501'; end if;
  update public.tasks set assignee_id = null
  where workspace_id = target_workspace and assignee_id = target_user
    and deleted_at is null and status <> 'completed';
end;
$$;

create function public.list_workspace_members(target_workspace uuid)
returns table (user_id uuid, display_name text, role public.workspace_role)
language sql stable security definer set search_path = '' as $$
  select m.user_id, p.display_name, m.role
  from public.workspace_memberships m join public.profiles p on p.id = m.user_id
  where m.workspace_id = target_workspace and m.deleted_at is null
    and app_private.can_view_workspace(target_workspace)
  order by p.display_name, m.user_id;
$$;

create function public.list_workspace_tasks(target_workspace uuid, only_mine boolean)
returns table (id uuid, title text, description text, assignee_id uuid, assignee_name text, status public.task_status)
language sql stable security definer set search_path = '' as $$
  select t.id, t.title, t.description, t.assignee_id, p.display_name, t.status
  from public.tasks t left join public.profiles p on p.id = t.assignee_id
  where t.workspace_id = target_workspace and t.deleted_at is null
    and app_private.can_view_workspace(target_workspace)
    and (not only_mine or t.assignee_id = auth.uid())
  order by t.created_at desc, t.id;
$$;

create function public.save_task(
  target_workspace uuid, task_title text, task_description text default null,
  task_assignee uuid default null, target_task uuid default null
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare saved_id uuid;
begin
  perform app_private.lock_workspace(target_workspace);
  if not app_private.can_manage_tasks(target_workspace) then
    raise exception 'operation forbidden' using errcode = '42501';
  end if;
  if target_task is null then
    insert into public.tasks (workspace_id, title, description, assignee_id)
    values (target_workspace, btrim(task_title), nullif(btrim(task_description), ''), task_assignee)
    returning id into saved_id;
  else
    update public.tasks set title = btrim(task_title), description = nullif(btrim(task_description), ''),
      assignee_id = task_assignee
    where id = target_task and workspace_id = target_workspace and deleted_at is null
    returning id into saved_id;
    if not found then raise exception 'task unavailable' using errcode = '42501'; end if;
  end if;
  return saved_id;
end;
$$;

create function public.change_task_status(
  target_workspace uuid, target_task uuid, new_status public.task_status
)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app_private.lock_workspace(target_workspace);
  update public.tasks t set
    status = new_status,
    assignee_id = case when new_status <> 'completed' and not exists (
      select 1 from public.workspace_memberships m where m.workspace_id = t.workspace_id
        and m.user_id = t.assignee_id and m.deleted_at is null
    ) then null else t.assignee_id end
  where t.id = target_task and t.workspace_id = target_workspace and t.deleted_at is null
    and (app_private.can_manage_tasks(target_workspace) or (
      t.assignee_id = auth.uid() and app_private.can_view_workspace(target_workspace)
    ));
  if not found then raise exception 'task unavailable' using errcode = '42501'; end if;
end;
$$;

create function public.archive_task(target_workspace uuid, target_task uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app_private.lock_workspace(target_workspace);
  if not app_private.can_manage_tasks(target_workspace) then
    raise exception 'operation forbidden' using errcode = '42501';
  end if;
  update public.tasks set deleted_at = clock_timestamp(), deleted_by = auth.uid()
  where id = target_task and workspace_id = target_workspace and deleted_at is null;
  if not found then raise exception 'task unavailable' using errcode = '42501'; end if;
end;
$$;

revoke all on function
  public.update_profile_name(text), public.set_global_role(uuid, public.global_role),
  public.create_workspace(text), public.join_workspace(text), public.archive_workspace(uuid),
  public.set_workspace_member(uuid, uuid, public.workspace_role), public.archive_workspace_member(uuid, uuid),
  public.list_workspace_members(uuid), public.list_workspace_tasks(uuid, boolean),
  public.save_task(uuid, text, text, uuid, uuid),
  public.change_task_status(uuid, uuid, public.task_status), public.archive_task(uuid, uuid)
from public, anon, authenticated;
grant execute on function
  public.update_profile_name(text), public.set_global_role(uuid, public.global_role),
  public.create_workspace(text), public.join_workspace(text), public.archive_workspace(uuid),
  public.set_workspace_member(uuid, uuid, public.workspace_role), public.archive_workspace_member(uuid, uuid),
  public.list_workspace_members(uuid), public.list_workspace_tasks(uuid, boolean),
  public.save_task(uuid, text, text, uuid, uuid),
  public.change_task_status(uuid, uuid, public.task_status), public.archive_task(uuid, uuid)
to authenticated;
