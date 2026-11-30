import "server-only";
import type { AppDatabase } from "@/lib/db/client";
import type { Database } from "@/lib/db/database.types";

type TaskResult = Database["public"]["Functions"]["list_workspace_tasks"]["Returns"][number];
type TaskRow = Database["public"]["Tables"]["tasks"]["Row"];

export type Task = Omit<TaskResult, "description" | "assignee_id" | "assignee_name">
  & Pick<TaskRow, "description" | "assignee_id"> & { assignee_name: string | null };
export type WorkspaceMember = Database["public"]["Functions"]["list_workspace_members"]["Returns"][number];
type TaskGroup = Pick<Database["public"]["Tables"]["task_groups"]["Row"], "id" | "name" | "description">;
export type TaskGroupOption = { id: string | null; name: string };

export function listTaskGroups(client: AppDatabase, workspaceId: string) {
  return client.query<TaskGroup>(
    "select id, name, description from public.task_groups where workspace_id = $1 order by created_at, id",
    [workspaceId],
  );
}

export async function listWorkspaceMembers(client: AppDatabase, workspaceId: string) {
  const { data } = await client.rpc("list_workspace_members", { target_workspace: workspaceId });
  if (!data) throw new Error("No se pudo cargar el equipo.");
  return data;
}

export async function listTasks(client: AppDatabase, workspaceId: string, onlyMine: boolean) {
  const { data } = await client.rpc("list_workspace_tasks", {
    target_workspace: workspaceId, only_mine: onlyMine,
  });
  if (!data) throw new Error("No se pudieron cargar las tareas.");
  return data;
}

export async function findTask(client: AppDatabase, workspaceId: string, taskId: string) {
  const [task] = await client.query<Pick<TaskRow, "assignee_id" | "status">>(
    "select assignee_id, status from public.tasks where workspace_id = $1 and id = $2",
    [workspaceId, taskId],
  );
  return task ?? null;
}
