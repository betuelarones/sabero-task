"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/ui/form";
import { getDatabasePool } from "@/lib/db/client";
import { formText } from "@/lib/validation";
import { isSessionToken, sessionCookieName } from "./cookie";
import { maxSessionSeconds } from "./session";

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const email = formText(form, "email").toLowerCase();
  const password = form.get("password");
  if (!email || typeof password !== "string" || !password) {
    return { error: "Ingresa tu correo y contraseña." };
  }

  const { rows: [session] } = await getDatabasePool().query<{ token: string | null }>(
    "select auth.sign_in($1, $2) as token", [email, password],
  );
  if (!session?.token) return { error: "No se pudo iniciar sesión. Revisa tus datos e inténtalo de nuevo." };

  const store = await cookies();
  const previous = store.get(sessionCookieName)?.value;
  if (isSessionToken(previous)) await getDatabasePool().query("select auth.sign_out($1)", [previous]);
  store.set(sessionCookieName, session.token, {
    httpOnly: true, sameSite: "lax", path: "/",
    secure: process.env.SESSION_COOKIE_SECURE !== "false" && process.env.NODE_ENV === "production",
    maxAge: maxSessionSeconds,
  });
  redirect("/profile");
}

export async function signOut() {
  const store = await cookies();
  const token = store.get(sessionCookieName)?.value;
  if (isSessionToken(token)) await getDatabasePool().query("select auth.sign_out($1)", [token]);
  store.delete(sessionCookieName);
  redirect("/sign-in");
}
