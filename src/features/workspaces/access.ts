import "server-only";
import { notFound } from "next/navigation";
import { requireSession } from "@/features/auth/session";
import type { Database } from "@/lib/db/database.types";
import { isUuid } from "@/lib/validation";

type Workspace = Pick<Database["public"]["Tables"]["workspaces"]["Row"],
  "id" | "name" | "ungrouped_name" | "ungrouped_description">;
type Membership = Pick<Database["public"]["Tables"]["workspace_memberships"]["Row"], "role">;

export async function requireWorkspace(workspaceId: string) {
  const session = await requireSession();
  if (!isUuid(workspaceId)) notFound();

  const { db, profile, user } = session;
  const [workspace] = await db.query<Workspace>(
    "select id, name, ungrouped_name, ungrouped_description from public.workspaces where id = $1", [workspaceId],
  );
  if (!workspace) notFound();
  const [membership] = await db.query<Membership>(
    "select role from public.workspace_memberships where workspace_id = $1 and user_id = $2",
    [workspaceId, user.id],
  );
  const isAdmin = profile.global_role === "super_admin";
  if (!isAdmin && !membership) notFound();
  return { ...session, workspace, canManageTasks: isAdmin || membership?.role === "scrum_master" };
}
