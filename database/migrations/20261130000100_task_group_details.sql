alter table public.task_groups add column description text
  check (char_length(description) <= 4000);
alter table public.workspaces add column ungrouped_description text
  check (char_length(ungrouped_description) <= 4000);

create function public.update_task_group(
  target_workspace uuid, target_group uuid, group_name text, group_description text
)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app_private.lock_workspace(target_workspace);
  if not app_private.can_manage_tasks(target_workspace) then
    raise exception 'operation forbidden' using errcode = '42501';
  end if;

  if target_group is null then
    update public.workspaces set ungrouped_name = btrim(group_name),
      ungrouped_description = nullif(btrim(group_description), '')
    where id = target_workspace;
  else
    update public.task_groups set name = btrim(group_name),
      description = nullif(btrim(group_description), '')
    where workspace_id = target_workspace and id = target_group;
  end if;

  if not found then raise exception 'task group unavailable' using errcode = '42501'; end if;
end;
$$;

create function public.duplicate_task_group(target_workspace uuid, target_group uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  source_name text;
  source_description text;
  new_group uuid;
begin
  perform app_private.lock_workspace(target_workspace);
  if not app_private.can_manage_tasks(target_workspace) then
    raise exception 'operation forbidden' using errcode = '42501';
  end if;

  if target_group is null then
    select ungrouped_name, ungrouped_description into source_name, source_description
    from public.workspaces where id = target_workspace;
  else
    select name, description into source_name, source_description
    from public.task_groups where workspace_id = target_workspace and id = target_group;
  end if;

  if not found then raise exception 'task group unavailable' using errcode = '42501'; end if;

  insert into public.task_groups (workspace_id, name, description)
  values (target_workspace, rtrim(left(source_name, 92)) || ' (copia)', source_description)
  returning id into new_group;

  insert into public.tasks (workspace_id, group_id, title, description, assignee_id, status, created_at)
  select t.workspace_id, new_group, t.title, t.description, m.user_id, t.status, t.created_at
  from public.tasks t
  left join public.workspace_memberships m
    on m.workspace_id = t.workspace_id and m.user_id = t.assignee_id and m.deleted_at is null
  where t.workspace_id = target_workspace and t.group_id is not distinct from target_group
    and t.deleted_at is null;

  return new_group;
end;
$$;

revoke all on function public.update_task_group(uuid, uuid, text, text),
  public.duplicate_task_group(uuid, uuid) from public, anon, authenticated;
grant execute on function public.update_task_group(uuid, uuid, text, text),
  public.duplicate_task_group(uuid, uuid) to authenticated;
