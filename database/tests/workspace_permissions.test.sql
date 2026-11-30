begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000001', 'admin@example.test', '{"display_name":"Ana"}'),
  ('00000000-0000-0000-0000-000000000002', 'scrum@example.test', '{"display_name":"Sara"}'),
  ('00000000-0000-0000-0000-000000000003', 'developer@example.test', '{"display_name":"Diego"}'),
  ('00000000-0000-0000-0000-000000000004', 'outsider@example.test', '{"display_name":"Olga"}');
select is((select count(*) from profiles where id in ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000004')), 4::bigint, 'auth users receive profiles');
update profiles set global_role = 'super_admin' where id = '00000000-0000-0000-0000-000000000001';

create temporary table examples (key text primary key, id uuid, code text);
grant select, insert on examples to authenticated;

set local role authenticated;
set local "request.jwt.claim.sub" = '00000000-0000-0000-0000-000000000001';
insert into examples select 'alpha', workspace_id, invite_code from create_workspace('Alfa');
insert into examples select 'beta', workspace_id, invite_code from create_workspace('Beta');
select matches((select code from examples where key = 'alpha'), '^[0-9a-f]{48}$', 'generated invitation has a 192-bit code');
select throws_ok('select * from workspace_invites', '42501', null, 'admin cannot read hashes through the API role');
select lives_ok($$select set_workspace_member((select id from examples where key = 'alpha'),
  '00000000-0000-0000-0000-000000000002', 'scrum_master')$$, 'admin sets a workspace role');
select lives_ok($$select set_workspace_member((select id from examples where key = 'beta'),
  '00000000-0000-0000-0000-000000000004', 'developer')$$, 'admin manages another workspace');

reset role;
select ok(exists (
  select 1 from workspace_invites i join examples e on e.id = i.workspace_id
  where e.key = 'alpha' and i.code_hash = extensions.digest(e.code, 'sha256')
), 'stored invitation is the hash of the generated code');

set local role anon;
select throws_ok('select * from workspaces', '42501', null, 'anonymous role has no data access');
select throws_ok($$select join_workspace('invalid')$$, '42501', null, 'anonymous role cannot redeem a code');

set local role authenticated;
set local "request.jwt.claim.sub" = '00000000-0000-0000-0000-000000000003';
select is(join_workspace('invalid'), null::uuid, 'invalid invitation returns a generic result');
select is(join_workspace((select code from examples where key = 'alpha')),
  (select id from examples where key = 'alpha'), 'invitation joins the workspace');
select is(join_workspace((select code from examples where key = 'alpha')),
  (select id from examples where key = 'alpha'), 'retry is idempotent');
select is((select count(*) from workspace_memberships where user_id = auth.uid()),
  1::bigint, 'retry does not duplicate the membership');
select is((select role::text from workspace_memberships where user_id = auth.uid()),
  'developer', 'invited user starts as developer');
select is((select count(*) from workspaces where id = (select id from examples where key = 'beta')),
  0::bigint, 'other workspace is hidden by ID');
select throws_ok($$select set_global_role(auth.uid(), 'super_admin')$$, '42501', null, 'developer cannot promote themselves');

set local "request.jwt.claim.sub" = '00000000-0000-0000-0000-000000000002';
select is(join_workspace((select code from examples where key = 'alpha')),
  (select id from examples where key = 'alpha'), 'scrum master can retry a code');
select is((select role::text from workspace_memberships where user_id = auth.uid()),
  'scrum_master', 'invitation preserves the active role');
select throws_ok($$select save_task((select id from examples where key = 'alpha'), 'Cross workspace', null,
  '00000000-0000-0000-0000-000000000004')$$, '23514', null, 'cannot assign a member from another workspace');
insert into examples values
  ('own', save_task((select id from examples where key = 'alpha'), 'Own task', null,
    '00000000-0000-0000-0000-000000000003'), null),
  ('active', save_task((select id from examples where key = 'alpha'), 'Active task', null,
    '00000000-0000-0000-0000-000000000003'), null),
  ('other', save_task((select id from examples where key = 'alpha'), 'Other task', null, auth.uid()), null);

set local "request.jwt.claim.sub" = '00000000-0000-0000-0000-000000000003';
select is((select count(*) from tasks), 3::bigint, 'developer can read other tasks in their space');
select is((select count(*) from list_workspace_tasks((select id from examples where key = 'alpha'), true)),
  2::bigint, 'my tasks excludes other assignees');
select lives_ok($$select change_task_status((select id from examples where key = 'alpha'),
  (select id from examples where key = 'own'), 'in_progress')$$, 'developer starts own task');
select lives_ok($$select change_task_status((select id from examples where key = 'alpha'),
  (select id from examples where key = 'own'), 'completed')$$, 'developer completes own task');
select lives_ok($$select change_task_status((select id from examples where key = 'alpha'),
  (select id from examples where key = 'own'), 'pending')$$, 'developer reopens own task');
select lives_ok($$select change_task_status((select id from examples where key = 'alpha'),
  (select id from examples where key = 'own'), 'completed')$$, 'developer can complete the reopened task');
select throws_ok($$update tasks set title = 'Changed' where id = (select id from examples where key = 'own')$$,
  '42501', null, 'direct table write is forbidden');
select throws_ok($$select save_task((select id from examples where key = 'alpha'), 'Changed', null, null,
  (select id from examples where key = 'own'))$$, '42501', null, 'developer cannot edit title through RPC');
select throws_ok($$select change_task_status((select id from examples where key = 'alpha'),
  (select id from examples where key = 'other'), 'completed')$$, '42501', null, 'developer cannot change another task');
select throws_ok($$select archive_workspace_member((select id from examples where key = 'alpha'), auth.uid())$$,
  '42501', null, 'developer cannot remove a membership');

set local "request.jwt.claim.sub" = '00000000-0000-0000-0000-000000000002';
select lives_ok($$select archive_task((select id from examples where key = 'alpha'),
  (select id from examples where key = 'other'))$$, 'scrum master can archive a task');
select is((select count(*) from tasks where id = (select id from examples where key = 'other')),
  0::bigint, 'archived task is hidden even by ID');
select throws_ok($$select change_task_status((select id from examples where key = 'alpha'),
  (select id from examples where key = 'other'), 'completed')$$, '42501', null, 'archived task cannot be changed');
select throws_ok($$select archive_workspace((select id from examples where key = 'alpha'))$$,
  '42501', null, 'only a super admin may archive a workspace');

set local "request.jwt.claim.sub" = '00000000-0000-0000-0000-000000000001';
select lives_ok($$select archive_workspace_member((select id from examples where key = 'alpha'),
  '00000000-0000-0000-0000-000000000003')$$, 'admin archives a membership');
select is((select assignee_id from tasks where id = (select id from examples where key = 'active')),
  null::uuid, 'active task loses its assignee');
select is((select assignee_id from tasks where id = (select id from examples where key = 'own')),
  '00000000-0000-0000-0000-000000000003'::uuid, 'completed task keeps the past assignee');
select throws_ok($$select save_task((select id from examples where key = 'alpha'), 'Inactive', null,
  '00000000-0000-0000-0000-000000000003')$$, '23514', null, 'inactive members cannot be assigned');
select lives_ok($$select set_global_role('00000000-0000-0000-0000-000000000004', 'super_admin')$$,
  'admin can promote a profile');
select lives_ok($$select set_global_role('00000000-0000-0000-0000-000000000004', 'user')$$,
  'admin can demote a profile');

set local "request.jwt.claim.sub" = '00000000-0000-0000-0000-000000000003';
select is((select count(*) from tasks where id = (select id from examples where key = 'own')),
  0::bigint, 'archived membership revokes visibility');
select is(join_workspace((select code from examples where key = 'alpha')), null::uuid,
  'invitation cannot reactivate an archived membership');

set local "request.jwt.claim.sub" = '00000000-0000-0000-0000-000000000001';
select lives_ok($$select set_workspace_member((select id from examples where key = 'alpha'),
  '00000000-0000-0000-0000-000000000003', 'developer')$$, 'admin can explicitly reactivate a member');
select lives_ok($$select archive_workspace((select id from examples where key = 'alpha'))$$, 'admin can archive a workspace');

set local "request.jwt.claim.sub" = '00000000-0000-0000-0000-000000000003';
select is((select count(*) from tasks where id = (select id from examples where key = 'own')),
  0::bigint, 'archived workspace hides its tasks');
select is(join_workspace((select code from examples where key = 'alpha')), null::uuid,
  'archived workspace invalidates the invitation');

set local "request.jwt.claim.sub" = '00000000-0000-0000-0000-000000000004';
do $$ begin for n in 1..8 loop perform join_workspace('invalid'); end loop; end $$;
select is(join_workspace((select code from examples where key = 'beta')), null::uuid,
  'rate limit rejects redemption even for a valid invitation');

reset role;
select is((select count(*) from tasks where workspace_id = (select id from examples where key = 'alpha')), 3::bigint, 'all task records are physically retained');
select ok(exists (select 1 from tasks where deleted_at is not null and deleted_by = '00000000-0000-0000-0000-000000000002'),
  'task deletion records the actor and timestamp');
select * from finish();
rollback;
