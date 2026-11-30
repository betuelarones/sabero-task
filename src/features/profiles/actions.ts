"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/ui/form";
import { requireSession } from "@/features/auth/session";

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const { db } = await requireSession();
  const name = String(form.get("displayName") ?? "").trim();
  if (!name || name.length > 100) return { error: "Ingresa un nombre de hasta 100 caracteres." };
  const { error } = await db.rpc("update_profile_name", { new_name: name });
  if (error) return { error: "No se pudo guardar el nombre." };
  revalidatePath("/profile");
  return { message: "Nombre actualizado." };
}
