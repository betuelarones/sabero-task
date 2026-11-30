import type { Database } from "@/lib/db/database.types";

export type TaskStatus = Database["public"]["Enums"]["task_status"];

export const taskStatuses = {
  pending: "Pendiente",
  in_progress: "En progreso",
  completed: "Completada",
} satisfies Record<TaskStatus, string>;

export function canTransition(current: TaskStatus, next: string): next is TaskStatus {
  // Any of the three states is reachable, including reopening and idempotent retries.
  return next === current || next === "pending" || next === "in_progress" || next === "completed";
}

export function canAssign(
  assigneeId: string | null, activeMemberIds: readonly string[], currentAssigneeId: string | null = null,
) {
  return assigneeId === null || assigneeId === currentAssigneeId || activeMemberIds.includes(assigneeId);
}

export function canChangeStatus(canManage: boolean, userId: string, assigneeId: string | null) {
  return canManage || userId === assigneeId;
}
