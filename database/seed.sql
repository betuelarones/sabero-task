insert into auth.users (id, email, password_hash, raw_user_meta_data)
select id::uuid, email, extensions.crypt('Sabero-test-local-2026!', extensions.gen_salt('bf', 10)),
  jsonb_build_object('display_name', display_name)
from (values
  ('10000000-0000-0000-0000-000000000001', 'qa-admin@example.test', 'Ana Admin'),
  ('10000000-0000-0000-0000-000000000002', 'qa-scrum@example.test', 'Sara Scrum'),
  ('10000000-0000-0000-0000-000000000003', 'qa-developer@example.test', 'Diego Dev'),
  ('10000000-0000-0000-0000-000000000004', 'qa-outsider@example.test', 'Olga Externa')
) as fixture(id, email, display_name)
on conflict do nothing;

update public.profiles set global_role = 'super_admin'
where id = '10000000-0000-0000-0000-000000000001';

insert into public.workspaces (id, name)
values ('20000000-0000-0000-0000-000000000001', 'Espacio de prueba')
on conflict do nothing;

insert into public.workspace_memberships (workspace_id, user_id, role) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'scrum_master'),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000003', 'developer')
on conflict do nothing;

insert into public.tasks (id, workspace_id, title, assignee_id)
values ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001',
  'Revisar el tablero de prueba', '10000000-0000-0000-0000-000000000003')
on conflict do nothing;
