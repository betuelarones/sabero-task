import { ArrowUpRight, Building2, CircleUserRound, Plus } from "lucide-react";
import Link from "next/link";
import { TextField } from "@/components/ui/field";
import { ActionForm } from "@/components/ui/form";
import { Avatar, EmptyState, PageHeading, PanelHeading } from "@/components/ui/page-elements";
import { requireSession } from "@/features/auth/session";
import { updateProfile } from "./actions";

export async function ProfileView() {
  const { db, user, profile } = await requireSession();
  const workspaces = await db.query<{ id: string; name: string }>("select id, name from public.workspaces order by name, id");

  return (
    <div className="page-stack">
      <PageHeading title="Mi perfil" description="Actualiza tu nombre y accede a tus espacios de trabajo." />
      <div className="profile-grid">
        <section className="panel panel-pad section-stack">
          <PanelHeading title="Datos de la cuenta" icon={<CircleUserRound size={22} />} />
          <div className="profile-identity">
            <Avatar name={profile.display_name} className="avatar-large" />
            <div className="person-copy">
              <strong>{profile.display_name}</strong>
              <span>{user.email}</span>
            </div>
          </div>
          <ActionForm action={updateProfile} submitLabel="Guardar nombre">
            <TextField label="Nombre" name="displayName" defaultValue={profile.display_name} maxLength={100} required />
          </ActionForm>
        </section>
        <section className="panel panel-pad section-stack">
          <PanelHeading title="Mis espacios" icon={<Building2 size={21} />} />
          {workspaces.length ? (
            <ul className="workspace-link-list">
              {workspaces.map(({ id, name }) => (
                <li key={id}>
                  <Link href={`/workspaces/${id}/tasks`}><Building2 size={18} aria-hidden="true" /><span>{name}</span><ArrowUpRight size={16} aria-hidden="true" /></Link>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="Aún no tienes espacios de trabajo."
            description="Usa un código de invitación para acceder al espacio de tu equipo." icon={<Building2 size={22} />} />}
          <Link className="button button-secondary fit-button" href="/join"><Plus size={17} aria-hidden="true" />Unirme a un espacio</Link>
        </section>
      </div>
    </div>
  );
}
