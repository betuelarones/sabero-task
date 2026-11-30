import Link from "next/link";
import { LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Avatar } from "@/components/ui/page-elements";
import { SidebarLinks } from "@/components/ui/sidebar-links";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { signOut } from "@/features/auth/actions";
import { requireSession } from "@/features/auth/session";

export const dynamic = "force-dynamic";

export default async function PrivateLayout({ children }: { children: ReactNode }) {
  const { db, profile } = await requireSession();
  const workspaces = await db.query<{ id: string; name: string }>(
    "select id, name from public.workspaces order by name, id",
  );
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-header">
          <Link href="/profile" className="brand" prefetch={false}>
            <BrandLogo />
          </Link>
          <ThemeToggle />
        </div>
        <SidebarLinks workspaces={workspaces} isAdmin={profile.global_role === "super_admin"} />
        <div className="sidebar-footer">
          <div className="sidebar-account">
            <Avatar name={profile.display_name} />
            <span>{profile.display_name}</span>
          </div>
          <form action={signOut}>
            <button type="submit" className="button button-sign-out">
              <LogOut size={17} aria-hidden="true" />Cerrar sesión
            </button>
          </form>
        </div>
      </aside>
      <main className="app-main">{children}</main>
    </div>
  );
}
