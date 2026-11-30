import { Building2, ClipboardList, FolderPlus, Plus, UsersRound } from "lucide-react";
import Link from "next/link";
import { TextField } from "@/components/ui/field";
import { ActionForm } from "@/components/ui/form";
import { Avatar, EmptyState, PageHeading, PanelHeading } from "@/components/ui/page-elements";
import { Modal } from "@/components/ui/modal";
import { requireWorkspace } from "@/features/workspaces/access";
import { workspaceRoles } from "@/features/workspaces/roles";
import { createTaskGroup } from "./actions";
import { listTaskGroups, listTasks, listWorkspaceMembers, type Task } from "./data";
import { QuickTaskForm } from "./quick-task-form";
import { taskStatuses, type TaskStatus } from "./rules";
import { TaskForm } from "./task-form";
import { TaskGroupHeading } from "./task-group-heading";
import { TaskTable } from "./task-table";

const statusOrder: TaskStatus[] = ["pending", "in_progress", "completed"];

export async function WorkspaceTasksView({ workspaceId, onlyMine }: { workspaceId: string; onlyMine: boolean }) {
  const { db, user, workspace, canManageTasks } = await requireWorkspace(workspaceId);
  const [tasks, members, groups] = await Promise.all([
    listTasks(db, workspaceId, onlyMine),
    listWorkspaceMembers(db, workspaceId),
    canManageTasks || !onlyMine ? listTaskGroups(db, workspaceId) : [],
  ]);
  const base = `/workspaces/${workspace.id}`;
  const totals = { pending: 0, in_progress: 0, completed: 0 };
  const sections = [{
    id: null, name: workspace.ungrouped_name, description: workspace.ungrouped_description,
  }, ...groups];
  const groupedTasks = new Map<string | null, Task[]>(sections.map(({ id }) => [id, []]));
  for (const task of tasks) {
    totals[task.status] += 1;
    if (!onlyMine) groupedTasks.get(task.group_id)?.push(task);
  }
  const tableProps = { workspaceId, members, groups: sections, userId: user.id, canManage: canManageTasks };

  return (
    <div className="page-stack">
      <PageHeading title={onlyMine ? "Mis tareas" : "Todas las tareas"}
        context={<><Building2 size={16} aria-hidden="true" />{workspace.name}</>}
        description={onlyMine ? "Consulta y actualiza las tareas que tienes asignadas." : "Organiza el trabajo de tu equipo y sigue el avance de las tareas."}
        action={canManageTasks && !onlyMine && (
          <div className="task-heading-actions">
            <Modal trigger="Nuevo grupo" title="Nuevo grupo" variant="secondary"
              triggerIcon={<FolderPlus size={18} aria-hidden="true" />}>
              <ActionForm action={createTaskGroup.bind(null, workspaceId)} submitLabel="Crear grupo">
                <TextField label="Nombre del grupo" name="name" maxLength={100} required />
              </ActionForm>
            </Modal>
            <Modal trigger="Nueva tarea" title="Nueva tarea" triggerIcon={<Plus size={18} aria-hidden="true" />}
              description={`La tarea se creará como pendiente en «${workspace.ungrouped_name}».`}>
              <TaskForm workspaceId={workspaceId} members={members} />
            </Modal>
          </div>
        )} />

      <ul className="metrics" aria-label="Resumen de tareas por estado">
        {statusOrder.map((status) => (
          <li className="metric panel" key={status}>
            <span className="status-indicator" data-status={status}>{taskStatuses[status]}</span>
            <strong>{totals[status]}</strong>
          </li>
        ))}
      </ul>

      <div className="workspace-content">
        <section className="panel tasks-panel" aria-label="Tareas del espacio">
          <div className="tasks-toolbar">
            <nav className="tabs" aria-label="Vistas de tareas">
              <Link href={`${base}/tasks`} aria-current={onlyMine ? undefined : "page"}>Todas las tareas</Link>
              <Link href={`${base}/my-tasks`} aria-current={onlyMine ? "page" : undefined}>Mis tareas</Link>
            </nav>
            <span className="muted task-count">{tasks.length} {tasks.length === 1 ? "tarea" : "tareas"}</span>
          </div>
          {onlyMine ? (
            tasks.length ? <TaskTable {...tableProps} tasks={tasks} /> : (
              <EmptyState title="No hay tareas para mostrar." icon={<ClipboardList size={22} />}
                description="Aquí aparecerán las tareas que te asignen." />
            )
          ) : sections.map((group) => {
            const groupTasks = groupedTasks.get(group.id) ?? [];
            const sectionId = `grupo-${group.id ?? "sin-grupo"}`;
            return (
              <details className="task-group" id={sectionId} key={sectionId} open>
                <TaskGroupHeading workspaceId={workspaceId} groupId={group.id} sectionId={sectionId}
                  name={group.name} description={group.description} taskCount={groupTasks.length} canManage={canManageTasks} />
                <TaskTable {...tableProps} tasks={groupTasks} />
                {canManageTasks
                  ? <QuickTaskForm workspaceId={workspaceId} groupId={group.id} members={members} />
                  : !groupTasks.length && <p className="task-group-empty muted">No hay tareas en este grupo.</p>}
              </details>
            );
          })}
        </section>
        <section className="panel panel-pad team-panel">
          <PanelHeading title="Integrantes" icon={<UsersRound size={20} />} />
          {members.length ? (
            <ul className="person-list">
              {members.map((member) => (
                <li key={member.user_id}>
                  <Avatar name={member.display_name} />
                  <div className="person-copy"><strong>{member.display_name}</strong><span>{workspaceRoles[member.role]}</span></div>
                </li>
              ))}
            </ul>
          ) : <p className="muted">Aún no hay integrantes.</p>}
        </section>
      </div>
    </div>
  );
}
