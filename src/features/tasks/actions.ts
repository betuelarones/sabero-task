"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/ui/form";
import { requireWorkspace } from "@/features/workspaces/access";
import { formText, isUuid } from "@/lib/validation";
import { findTask, listWorkspaceMembers } from "./data";
import { canAssign, canChangeStatus, canTransition } from "./rules";

function refreshTasks(workspaceId: string) {
  revalidatePath(`/workspaces/${workspaceId}/tasks`);
  revalidatePath(`/workspaces/${workspaceId}/my-tasks`);
}

export async function saveTask(
  workspaceId: string, taskId: string | null, _: FormState, form: FormData,
): Promise<FormState> {
  const { db, canManageTasks } = await requireWorkspace(workspaceId);
  if (!canManageTasks || (taskId && !isUuid(taskId))) return { error: "No puedes guardar esta tarea." };

  const title = formText(form, "title");
  const description = formText(form, "description");
  const assignee = formText(form, "assigneeId") || null;
  if (!title || title.length > 160 || description.length > 4000) {
    return { error: "Ingresa un título de hasta 160 caracteres y una descripción de hasta 4000." };
  }

  const task = taskId ? await findTask(db, workspaceId, taskId) : null;
  if (taskId && !task) return { error: "Tarea no disponible." };
  const members = await listWorkspaceMembers(db, workspaceId);
  if (!canAssign(assignee, members.map((member) => member.user_id), task?.assignee_id)) {
    return { error: "Selecciona un integrante activo del espacio." };
  }

  const { error } = await db.rpc("save_task", {
    target_workspace: workspaceId, task_title: title,
    ...(description && { task_description: description }),
    ...(assignee && { task_assignee: assignee }),
    ...(taskId && { target_task: taskId }),
  });
  if (error) return { error: "No se pudo guardar la tarea. Comprueba que el responsable siga activo." };
  refreshTasks(workspaceId);
  return { message: taskId ? "Tarea actualizada." : "Tarea creada." };
}

export async function updateTaskStatus(
  workspaceId: string, taskId: string, _: FormState, form: FormData,
): Promise<FormState> {
  const { db, user, canManageTasks } = await requireWorkspace(workspaceId);
  const task = isUuid(taskId) ? await findTask(db, workspaceId, taskId) : null;
  const status = formText(form, "status");
  if (!task || !canChangeStatus(canManageTasks, user.id, task.assignee_id) || !canTransition(task.status, status)) {
    return { error: "No puedes cambiar el estado de esta tarea." };
  }
  const { error } = await db.rpc("change_task_status", {
    target_workspace: workspaceId, target_task: taskId, new_status: status,
  });
  if (error) return { error: "No se pudo cambiar el estado de la tarea." };
  refreshTasks(workspaceId);
  return { message: "Estado actualizado." };
}

export async function archiveTask(workspaceId: string, taskId: string): Promise<FormState> {
  const { db, canManageTasks } = await requireWorkspace(workspaceId);
  if (!canManageTasks || !isUuid(taskId)) return { error: "No puedes dar de baja esta tarea." };
  const { error } = await db.rpc("archive_task", { target_workspace: workspaceId, target_task: taskId });
  if (error) return { error: "No se pudo dar de baja la tarea." };
  refreshTasks(workspaceId);
  return { message: "Tarea dada de baja." };
}
