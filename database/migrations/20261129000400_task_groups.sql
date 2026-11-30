create table public.task_groups (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  created_at timestamptz not null default now(),
  unique (workspace_id, id)
);

alter table public.task_groups enable row level security;
create policy read_task_groups on public.task_groups for select to authenticated
using (app_private.can_view_workspace(workspace_id));
revoke all on public.task_groups from public, anon, authenticated;
grant select on public.task_groups to authenticated;

alter table public.tasks add column group_id uuid,
  add foreign key (workspace_id, group_id) references public.task_groups (workspace_id, id);

drop function public.list_workspace_tasks(uuid, boolean);
create function public.list_workspace_tasks(target_workspace uuid, only_mine boolean)
returns table (
  id uuid, title text, description text, assignee_id uuid, assignee_name text,
  status public.task_status, group_id uuid
)
language sql stable security definer set search_path = '' as $$
  select t.id, t.title, t.description, t.assignee_id, p.display_name, t.status, t.group_id
  from public.tasks t left join public.profiles p on p.id = t.assignee_id
  where t.workspace_id = target_workspace and t.deleted_at is null
    and app_private.can_view_workspace(target_workspace)
    and (not only_mine or t.assignee_id = auth.uid())
  order by t.created_at desc, t.id;
$$;

drop function public.save_task(uuid, text, text, uuid, uuid);
create function public.save_task(
  target_workspace uuid, task_title text, task_description text default null,
  task_assignee uuid default null, target_task uuid default null, task_group uuid default null
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare saved_id uuid;
begin
  perform app_private.lock_workspace(target_workspace);
  if not app_private.can_manage_tasks(target_workspace) then
    raise exception 'operation forbidden' using errcode = '42501';
  end if;
  if target_task is null then
    insert into public.tasks (workspace_id, title, description, assignee_id, group_id)
    values (target_workspace, btrim(task_title), nullif(btrim(task_description), ''), task_assignee, task_group)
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

create function public.create_task_group(target_workspace uuid, group_name text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare saved_id uuid;
begin
  perform app_private.lock_workspace(target_workspace);
  if not app_private.can_manage_tasks(target_workspace) then
    raise exception 'operation forbidden' using errcode = '42501';
  end if;
  insert into public.task_groups (workspace_id, name) values (target_workspace, btrim(group_name))
  returning id into saved_id;
  return saved_id;
end;
$$;

create function public.move_task(target_workspace uuid, target_task uuid, target_group uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app_private.lock_workspace(target_workspace);
  if not app_private.can_manage_tasks(target_workspace) then
    raise exception 'operation forbidden' using errcode = '42501';
  end if;
  update public.tasks set group_id = target_group
  where workspace_id = target_workspace and id = target_task and deleted_at is null;
  if not found then raise exception 'task unavailable' using errcode = '42501'; end if;
end;
$$;

revoke all on function public.list_workspace_tasks(uuid, boolean),
  public.save_task(uuid, text, text, uuid, uuid, uuid),
  public.create_task_group(uuid, text), public.move_task(uuid, uuid, uuid)
from public, anon, authenticated;
grant execute on function public.list_workspace_tasks(uuid, boolean),
  public.save_task(uuid, text, text, uuid, uuid, uuid),
  public.create_task_group(uuid, text), public.move_task(uuid, uuid, uuid)
to authenticated;
