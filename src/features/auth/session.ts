import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { databaseForUser, getDatabasePool } from "@/lib/db/client";
import type { Database } from "@/lib/db/database.types";
import { isSessionToken, sessionCookieName } from "./cookie";

type User = { id: string; email: string };
type Profile = Pick<Database["public"]["Tables"]["profiles"]["Row"], "display_name" | "global_role">;

export const maxSessionSeconds = Number(process.env.SESSION_MAX_SECONDS || 28_800);
const idleSessionSeconds = Number(process.env.SESSION_IDLE_SECONDS || 1_800);

async function loadSession() {
  const token = (await cookies()).get(sessionCookieName)?.value;
  if (!isSessionToken(token)) redirect("/sign-in");

  const { rows: [user] } = await getDatabasePool().query<User>(
    "select * from auth.resolve_session($1, $2, $3)", [token, maxSessionSeconds, idleSessionSeconds],
  );
  if (!user) redirect("/sign-in");

  const db = databaseForUser(user.id);
  const [profile] = await db.query<Profile>(
    "select display_name, global_role from public.profiles where id = $1", [user.id],
  );
  if (!profile) throw new Error("No se pudo cargar el perfil.");
  return { db, user, profile };
}

export const requireSession = cache(loadSession);

export async function requireAdmin() {
  const session = await requireSession();
  if (session.profile.global_role !== "super_admin") notFound();
  return session;
}
