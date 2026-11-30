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
  workspaceId: string, taskId: string | null, _: FormState, form: FormData, groupId: string | null = null,
): Promise<FormState> {
  const { db, canManageTasks } = await requireWorkspace(workspaceId);
  if (!canManageTasks || (taskId && !isUuid(taskId)) || (groupId !== null && !isUuid(groupId))) {
    return { error: "No puedes guardar esta tarea." };
  }

  const title = formText(form, "title");
  const description = formText(form, "description");
  const assignee = formText(form, "assigneeId") || null;
  if (!title || title.length > 160 || description.length > 4000) {
    return { error: "Ingresa un título de hasta 160 caracteres y una descripción de hasta 4000." };
  }

  const task = taskId ? await findTask(db, workspaceId, taskId) : null;
  if (taskId && !task) return { error: "Tarea no disponible." };
  if (assignee) {
    const members = await listWorkspaceMembers(db, workspaceId);
    if (!canAssign(assignee, members.map((member) => member.user_id), task?.assignee_id)) {
      return { error: "Selecciona un integrante activo del espacio." };
    }
  }

  const { error } = await db.rpc("save_task", {
    target_workspace: workspaceId, task_title: title,
    ...(description && { task_description: description }),
    ...(assignee && { task_assignee: assignee }),
    ...(taskId && { target_task: taskId }),
    ...(!taskId && groupId && { task_group: groupId }),
  });
  if (error) return { error: "No se pudo guardar la tarea. Comprueba el grupo y el responsable." };
  refreshTasks(workspaceId);
  return { message: taskId ? "Tarea actualizada." : "Tarea creada." };
}

export async function createTaskGroup(workspaceId: string, _: FormState, form: FormData): Promise<FormState> {
  const { db, canManageTasks } = await requireWorkspace(workspaceId);
  if (!canManageTasks) return { error: "No puedes crear grupos en este espacio." };

  const name = formText(form, "name");
  if (!name || name.length > 100) return { error: "Ingresa un nombre de hasta 100 caracteres." };

  const { error } = await db.rpc("create_task_group", { target_workspace: workspaceId, group_name: name });
  if (error) return { error: "No se pudo crear el grupo." };
  refreshTasks(workspaceId);
  return { message: "Grupo creado." };
}

export async function updateTaskGroup(
  workspaceId: string, groupId: string | null, _: FormState, form: FormData,
): Promise<FormState> {
  const { db, canManageTasks } = await requireWorkspace(workspaceId);
  if (!canManageTasks || (groupId !== null && !isUuid(groupId))) {
    return { error: "No puedes editar este grupo." };
  }

  const name = formText(form, "name");
  const description = formText(form, "description");
  if (!name || name.length > 100) return { error: "Ingresa un nombre de hasta 100 caracteres." };
  if (description.length > 4000) return { error: "La descripción debe tener hasta 4000 caracteres." };

  const { error } = await db.rpc("update_task_group", {
    target_workspace: workspaceId, target_group: groupId, group_name: name, group_description: description,
  });
  if (error) return { error: "No se pudo guardar el grupo." };
  refreshTasks(workspaceId);
  return { message: "Grupo actualizado." };
}

export async function duplicateTaskGroup(workspaceId: string, groupId: string | null): Promise<FormState> {
  const { db, canManageTasks } = await requireWorkspace(workspaceId);
  if (!canManageTasks || (groupId !== null && !isUuid(groupId))) {
    return { error: "No puedes duplicar este grupo." };
  }

  const { error } = await db.rpc("duplicate_task_group", {
    target_workspace: workspaceId, target_group: groupId,
  });
  if (error) return { error: "No se pudo duplicar el grupo." };
  refreshTasks(workspaceId);
  return { message: "Grupo duplicado." };
}

export async function moveTask(
  workspaceId: string, taskId: string, _: FormState, form: FormData,
): Promise<FormState> {
  const { db, canManageTasks } = await requireWorkspace(workspaceId);
  const selection = form.get("groupId");
  if (!canManageTasks || !isUuid(taskId) || typeof selection !== "string" || (selection !== "" && !isUuid(selection))) {
    return { error: "No puedes mover esta tarea." };
  }

  const { error } = await db.rpc("move_task", {
    target_workspace: workspaceId, target_task: taskId, target_group: selection || null,
  });
  if (error) return { error: "No se pudo mover la tarea al grupo seleccionado." };
  refreshTasks(workspaceId);
  return { message: "Tarea movida." };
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
