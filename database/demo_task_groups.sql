insert into public.task_groups (id, workspace_id, name)
select fixture.id::uuid, workspace.id, fixture.name
from (values
  ('40000000-0000-0000-0000-000000000001', 'Sprint 1 (demo)'),
  ('40000000-0000-0000-0000-000000000002', 'Sprint 2'),
  ('40000000-0000-0000-0000-000000000003', 'Semana del 30 de noviembre'),
  ('40000000-0000-0000-0000-000000000004', 'Próximo sprint')
) as fixture(id, name)
join public.workspaces workspace
  on workspace.id = '20000000-0000-0000-0000-000000000001' and workspace.deleted_at is null
on conflict (id) do nothing;

insert into public.tasks (id, workspace_id, group_id, title, description, assignee_id, status)
select fixture.id::uuid, workspace.id, fixture.group_id::uuid, fixture.title, fixture.description,
  member.user_id, fixture.status::public.task_status
from (values
  ('30000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000001',
    'Validar el selector de estado', 'Completar y reabrir la tarea desde la fila.', '10000000-0000-0000-0000-000000000003', 'pending'),
  ('30000000-0000-0000-0000-000000000003', '40000000-0000-0000-0000-000000000001',
    'Revisar los permisos del equipo', 'Probar con las cuentas Scrum Master y Developer.', '10000000-0000-0000-0000-000000000002', 'in_progress'),
  ('30000000-0000-0000-0000-000000000004', '40000000-0000-0000-0000-000000000001',
    'Preparar el tablero del sprint', null, '10000000-0000-0000-0000-000000000003', 'completed'),
  ('30000000-0000-0000-0000-000000000005', '40000000-0000-0000-0000-000000000002',
    'Priorizar el siguiente sprint', null, '10000000-0000-0000-0000-000000000002', 'pending'),
  ('30000000-0000-0000-0000-000000000006', '40000000-0000-0000-0000-000000000002',
    'Verificar la vista Mis tareas', 'Confirmar que se muestran las tareas asignadas.', '10000000-0000-0000-0000-000000000003', 'in_progress'),
  ('30000000-0000-0000-0000-000000000007', '40000000-0000-0000-0000-000000000002',
    'Coordinar la revisión del sprint', null, null, 'pending'),
  ('30000000-0000-0000-0000-000000000008', '40000000-0000-0000-0000-000000000003',
    'Actualizar el informe semanal', null, '10000000-0000-0000-0000-000000000002', 'completed'),
  ('30000000-0000-0000-0000-000000000009', '40000000-0000-0000-0000-000000000003',
    'Revisar la lista en el móvil', null, '10000000-0000-0000-0000-000000000003', 'pending'),
  ('30000000-0000-0000-0000-000000000010', null,
    'Clasificar la solicitud de soporte', 'Mover esta tarea a un grupo desde el menú de la fila.', null, 'pending'),
  ('30000000-0000-0000-0000-000000000011', null,
    'Confirmar el alcance de la próxima entrega', null, '10000000-0000-0000-0000-000000000003', 'in_progress')
) as fixture(id, group_id, title, description, assignee_id, status)
join public.workspaces workspace
  on workspace.id = '20000000-0000-0000-0000-000000000001' and workspace.deleted_at is null
left join public.workspace_memberships member
  on member.workspace_id = workspace.id and member.user_id = fixture.assignee_id::uuid
  and member.deleted_at is null
on conflict (id) do nothing;
