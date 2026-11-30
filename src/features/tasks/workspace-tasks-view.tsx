import { Building2, ClipboardList, Plus, UsersRound } from "lucide-react";
import Link from "next/link";
import { Avatar, EmptyState, PageHeading, PanelHeading } from "@/components/ui/page-elements";
import { Modal } from "@/components/ui/modal";
import { requireWorkspace } from "@/features/workspaces/access";
import { workspaceRoles } from "@/features/workspaces/roles";
import { listTasks, listWorkspaceMembers } from "./data";
import { taskStatuses, type TaskStatus } from "./rules";
import { TaskForm } from "./task-form";
import { TaskTable } from "./task-table";

const statusOrder: TaskStatus[] = ["pending", "in_progress", "completed"];

export async function WorkspaceTasksView({ workspaceId, onlyMine }: { workspaceId: string; onlyMine: boolean }) {
  const { db, user, workspace, canManageTasks } = await requireWorkspace(workspaceId);
  const [tasks, members] = await Promise.all([
    listTasks(db, workspaceId, onlyMine),
    listWorkspaceMembers(db, workspaceId),
  ]);
  const base = `/workspaces/${workspace.id}`;
  const totals = { pending: 0, in_progress: 0, completed: 0 };
  for (const task of tasks) totals[task.status] += 1;

  return (
    <div className="page-stack">
      <PageHeading title={onlyMine ? "Mis tareas" : "Todas las tareas"}
        context={<><Building2 size={16} aria-hidden="true" />{workspace.name}</>}
        description={onlyMine ? "Consulta y actualiza las tareas que tienes asignadas." : "Organiza el trabajo de tu equipo y sigue el avance de las tareas."}
        action={canManageTasks && !onlyMine && (
          <Modal trigger="Nueva tarea" title="Nueva tarea" triggerIcon={<Plus size={18} aria-hidden="true" />}
            description="Escribe un título y, si lo necesitas, elige un responsable. La tarea se creará como pendiente.">
            <TaskForm workspaceId={workspaceId} members={members} />
          </Modal>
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
          <TaskTable workspaceId={workspaceId} tasks={tasks} members={members} userId={user.id} canManage={canManageTasks}
            empty={<EmptyState title="No hay tareas para mostrar." icon={<ClipboardList size={22} />}
              description={onlyMine ? "Aquí aparecerán las tareas que te asignen." : canManageTasks ? "Usa Nueva tarea para registrar el primer trabajo del espacio." : undefined} />} />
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
