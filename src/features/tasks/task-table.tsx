import { CircleArrowUp, Pencil, Trash2, UserRound } from "lucide-react";
import type { ReactNode } from "react";
import { Field } from "@/components/ui/field";
import { ActionForm } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { Avatar } from "@/components/ui/page-elements";
import { archiveTask, updateTaskStatus } from "./actions";
import type { Task, WorkspaceMember } from "./data";
import { canChangeStatus, taskStatuses, type TaskStatus } from "./rules";
import { TaskForm } from "./task-form";

function StatusIndicator({ status }: { status: TaskStatus }) {
  return <span className="status-indicator" data-status={status}>{taskStatuses[status]}</span>;
}

export function TaskTable({ workspaceId, tasks, members, userId, canManage, empty }: {
  workspaceId: string; tasks: Task[]; members: WorkspaceMember[]; userId: string;
  canManage: boolean; empty: ReactNode;
}) {
  if (!tasks.length) return empty;

  return (
    <div className="table-wrap" role="region" aria-label="Tabla de tareas">
      <table className="task-table" role="table">
        <thead role="rowgroup"><tr role="row"><th scope="col">Título</th><th scope="col">Responsable</th>
          <th scope="col">Estado</th><th scope="col">Acciones</th></tr></thead>
        <tbody role="rowgroup">
          {tasks.map((task) => {
            const mayChangeStatus = canChangeStatus(canManage, userId, task.assignee_id);
            return (
              <tr key={task.id} role="row">
                <th scope="row" role="rowheader" className="task-title">
                  {task.title}
                  {task.description && <p className="task-description">{task.description}</p>}
                </th>
                <td role="cell">
                  <span className="mobile-label" aria-hidden="true">Responsable</span>
                  <span className="assignee">
                    {task.assignee_name
                      ? <><Avatar name={task.assignee_name} /><span>{task.assignee_name}</span></>
                      : <><UserRound size={16} aria-hidden="true" /><span>Sin asignar</span></>}
                  </span>
                </td>
                <td role="cell">
                  <span className="mobile-label" aria-hidden="true">Estado</span>
                  <StatusIndicator status={task.status} />
                </td>
                <td className="task-actions" role="cell">
                  <div className="row-actions">
                    {mayChangeStatus && (
                      <Modal trigger="Cambiar estado" title="Cambiar estado" description={task.title} variant="ghost"
                        triggerIcon={<CircleArrowUp size={16} aria-hidden="true" />}>
                        <ActionForm action={updateTaskStatus.bind(null, workspaceId, task.id)} submitLabel="Guardar estado">
                          <Field label="Estado">
                            <select name="status" defaultValue={task.status}>
                              {Object.entries(taskStatuses).map(([status, label]) => (
                                <option value={status} key={status}>{label}</option>
                              ))}
                            </select>
                          </Field>
                        </ActionForm>
                      </Modal>
                    )}
                    {canManage && (
                      <>
                        <Modal trigger="Editar" label="Editar tarea" title="Editar tarea" variant="ghost"
                          triggerIcon={<Pencil size={16} aria-hidden="true" />}>
                          <TaskForm workspaceId={workspaceId} members={members} task={task} />
                        </Modal>
                        <Modal trigger="Dar de baja" label="Dar de baja tarea" title="Dar de baja tarea" variant="ghost"
                          triggerIcon={<Trash2 size={16} aria-hidden="true" />}
                          description={`«${task.title}» dejará de aparecer en el espacio.`}>
                          <ActionForm action={archiveTask.bind(null, workspaceId, task.id)}
                            submitLabel="Confirmar baja de la tarea" danger />
                        </Modal>
                      </>
                    )}
                    {!mayChangeStatus && <span className="muted no-actions">—<span className="sr-only">Sin acciones</span></span>}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
