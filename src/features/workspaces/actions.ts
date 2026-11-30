"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/ui/form";
import { requireAdmin, requireSession } from "@/features/auth/session";
import { formText, isUuid } from "@/lib/validation";

export async function joinWorkspace(_: FormState, form: FormData): Promise<FormState> {
  const { db } = await requireSession();
  const code = formText(form, "invitationCode").toLowerCase();
  // Send malformed attempts to the same database rate limiter.
  const { data, error } = await db.rpc("join_workspace", { invitation_code: code.length === 48 ? code : "" });
  if (error || !data) return { error: "No se pudo usar el código de invitación." };
  revalidatePath("/profile");
  redirect(`/workspaces/${data}/tasks`);
}

export async function createWorkspace(_: FormState, form: FormData): Promise<FormState> {
  const { db } = await requireAdmin();
  const name = formText(form, "name");
  if (!name || name.length > 100) return { error: "Ingresa un nombre de hasta 100 caracteres." };
  const { data: rows, error } = await db.rpc("create_workspace", { workspace_name: name });
  const data = rows?.[0];
  if (error || !data) return { error: "No se pudo crear el espacio." };
  revalidatePath("/admin");
  revalidatePath("/profile");
  return { message: "Espacio creado.", inviteCode: data.invite_code };
}

export async function archiveWorkspace(workspaceId: string): Promise<FormState> {
  const { db } = await requireAdmin();
  if (!isUuid(workspaceId)) return { error: "Espacio no disponible." };
  const { error } = await db.rpc("archive_workspace", { target_workspace: workspaceId });
  if (error) return { error: "No se pudo dar de baja el espacio." };
  revalidatePath("/admin");
  revalidatePath("/profile");
  revalidatePath(`/workspaces/${workspaceId}`, "layout");
  return { message: "Espacio dado de baja." };
}

export async function setWorkspaceMember(workspaceId: string, _: FormState, form: FormData): Promise<FormState> {
  const { db } = await requireAdmin();
  const userId = formText(form, "userId");
  const role = formText(form, "role");
  if (!isUuid(workspaceId) || !isUuid(userId) || (role !== "developer" && role !== "scrum_master")) {
    return { error: "Selecciona un usuario y un rol válidos." };
  }
  const { error } = await db.rpc("set_workspace_member", {
    target_workspace: workspaceId, target_user: userId, new_role: role,
  });
  if (error) return { error: "No se pudo guardar la membresía." };
  revalidatePath("/admin");
  revalidatePath(`/workspaces/${workspaceId}`, "layout");
  return { message: "Membresía guardada." };
}

export async function archiveWorkspaceMember(workspaceId: string, userId: string): Promise<FormState> {
  const { db } = await requireAdmin();
  if (!isUuid(workspaceId) || !isUuid(userId)) return { error: "Membresía no disponible." };
  const { error } = await db.rpc("archive_workspace_member", {
    target_workspace: workspaceId, target_user: userId,
  });
  if (error) return { error: "No se pudo dar de baja la membresía." };
  revalidatePath("/admin");
  revalidatePath(`/workspaces/${workspaceId}`, "layout");
  return { message: "Membresía dada de baja." };
}

export async function setGlobalRole(userId: string, _: FormState, form: FormData): Promise<FormState> {
  const { db, user } = await requireAdmin();
  const role = formText(form, "role");
  if (!isUuid(userId) || (role !== "user" && role !== "super_admin")) {
    return { error: "Selecciona un rol válido." };
  }
  const { error } = await db.rpc("set_global_role", { target_user: userId, new_role: role });
  if (error) return { error: "No se pudo cambiar el rol. Debe quedar un Super Admin." };
  revalidatePath("/admin");
  if (userId === user.id && role === "user") redirect("/profile");
  return { message: "Rol actualizado." };
}
