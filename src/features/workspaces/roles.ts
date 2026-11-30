import type { Database } from "@/lib/db/database.types";

export const globalRoles = {
  user: "Usuario",
  super_admin: "Super Admin",
} satisfies Record<Database["public"]["Enums"]["global_role"], string>;

export const workspaceRoles = {
  developer: "Developer",
  scrum_master: "Scrum Master",
} satisfies Record<Database["public"]["Enums"]["workspace_role"], string>;
