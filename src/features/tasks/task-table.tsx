import { Trash2, UserRound } from "lucide-react";
import { ActionForm } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { Avatar } from "@/components/ui/page-elements";
import { archiveTask } from "./actions";
import type { Task, TaskGroupOption, WorkspaceMember } from "./data";
import { canChangeStatus, taskStatuses } from "./rules";
import { TaskForm } from "./task-form";
import { TaskMoveMenu, TaskStatusPicker } from "./task-row-controls";

export function TaskTable({ workspaceId, tasks, members, groups, userId, canManage }: {
  workspaceId: string; tasks: Task[]; members: WorkspaceMember[]; groups: TaskGroupOption[];
  userId: string; canManage: boolean;
}) {
  if (!tasks.length) return null;

  return (
    <table className="task-table" role="table">
      <thead role="rowgroup" className="sr-only">
        <tr role="row">
          <th scope="col">Título</th>
          <th scope="col">Responsable</th>
          {canManage && <th scope="col">Acciones</th>}
          <th scope="col">Estado</th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        {tasks.map((task) => (
          <tr key={task.id} role="row">
            <th scope="row" role="rowheader" className="task-title">
              <Modal trigger={task.title} label={task.title} title={task.title}
                triggerClassName="task-title-button">
                {canManage ? (
                  <TaskForm workspaceId={workspaceId} members={members} task={task} />
                ) : (
                  <dl className="task-detail">
                    <div><dt>Descripción</dt><dd>{task.description || "Sin descripción"}</dd></div>
                    <div><dt>Responsable</dt><dd>{task.assignee_name ?? "Sin asignar"}</dd></div>
                    <div><dt>Estado</dt><dd>{taskStatuses[task.status]}</dd></div>
                  </dl>
                )}
              </Modal>
            </th>
            <td role="cell" className="task-assignee">
              <span className="assignee">
                {task.assignee_name
                  ? <><Avatar name={task.assignee_name} /><span>{task.assignee_name}</span></>
                  : <><UserRound size={16} aria-hidden="true" /><span>Sin asignar</span></>}
              </span>
            </td>
            {canManage && (
              <td className="task-actions" role="cell">
                <div className="row-actions">
                  <TaskMoveMenu workspaceId={workspaceId} taskId={task.id} groupId={task.group_id} groups={groups} />
                  <Modal trigger="" label="Dar de baja tarea" title="Dar de baja tarea" variant="ghost"
                    triggerIcon={<Trash2 size={16} aria-hidden="true" />}
                    description={`«${task.title}» dejará de aparecer en el espacio.`}>
                    <ActionForm action={archiveTask.bind(null, workspaceId, task.id)}
                      submitLabel="Confirmar baja de la tarea" danger />
                  </Modal>
                </div>
              </td>
            )}
            <td className="task-status" role="cell">
              {canChangeStatus(canManage, userId, task.assignee_id)
                ? <TaskStatusPicker workspaceId={workspaceId} taskId={task.id} status={task.status} />
                : <span className="status-indicator task-status-label" data-status={task.status}>{taskStatuses[task.status]}</span>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
