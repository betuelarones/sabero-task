"use client";

import { Building2, ChevronRight, CircleUserRound, DoorOpen, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type WorkspaceLink = { id: string; name: string };

export function SidebarLinks({ workspaces, isAdmin }: { workspaces: WorkspaceLink[]; isAdmin: boolean }) {
  const pathname = usePathname();
  const links = [
    { href: "/profile", label: "Mi perfil", icon: CircleUserRound },
    { href: "/join", label: "Unirme a un espacio", icon: DoorOpen },
    ...(isAdmin ? [{ href: "/admin", label: "Administración", icon: ShieldCheck }] : []),
  ];

  return (
    <>
      <nav className="sidebar-nav" aria-label="Navegación principal">
        {links.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined} prefetch={false}>
            <Icon aria-hidden="true" size={18} /> <span>{label}</span>
          </Link>
        ))}
      </nav>
      {workspaces.length > 0 && (
        <nav className="sidebar-nav sidebar-workspaces" aria-label="Espacios de trabajo">
          <p>Espacios de trabajo</p>
          {workspaces.map((workspace) => {
            const base = `/workspaces/${workspace.id}`;
            const active = pathname.startsWith(`${base}/`);
            return (
              <Link key={workspace.id} href={`${base}/tasks`} prefetch={false}
                aria-current={active ? "location" : undefined}>
                <Building2 aria-hidden="true" size={17} />
                <span>{workspace.name}</span>
                {active && <ChevronRight className="sidebar-chevron" size={15} aria-hidden="true" />}
              </Link>
            );
          })}
        </nav>
      )}
    </>
  );
}
