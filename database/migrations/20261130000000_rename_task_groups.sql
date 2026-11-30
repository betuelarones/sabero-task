alter table public.workspaces
  add column ungrouped_name text not null default 'Sin grupo'
  check (char_length(btrim(ungrouped_name)) between 1 and 100);

create function public.rename_task_group(target_workspace uuid, target_group uuid, group_name text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app_private.lock_workspace(target_workspace);
  if not app_private.can_manage_tasks(target_workspace) then
    raise exception 'operation forbidden' using errcode = '42501';
  end if;

  if target_group is null then
    update public.workspaces set ungrouped_name = btrim(group_name)
    where id = target_workspace;
  else
    update public.task_groups set name = btrim(group_name)
    where workspace_id = target_workspace and id = target_group;
  end if;

  if not found then raise exception 'task group unavailable' using errcode = '42501'; end if;
end;
$$;

revoke all on function public.rename_task_group(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.rename_task_group(uuid, uuid, text) to authenticated;
