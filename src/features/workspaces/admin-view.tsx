import { ArrowUpRight, Building2, Plus, ShieldCheck, Trash2, UserPlus, UsersRound } from "lucide-react";
import Link from "next/link";
import { Field, TextField } from "@/components/ui/field";
import { ActionForm } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { Avatar, EmptyState, PageHeading, PanelHeading } from "@/components/ui/page-elements";
import { requireAdmin } from "@/features/auth/session";
import type { Database } from "@/lib/db/database.types";
import {
  archiveWorkspace, archiveWorkspaceMember, createWorkspace, setGlobalRole, setWorkspaceMember,
} from "./actions";
import { globalRoles, workspaceRoles } from "./roles";

type Tables = Database["public"]["Tables"];
type Workspace = Pick<Tables["workspaces"]["Row"], "id" | "name">;
type Profile = Pick<Tables["profiles"]["Row"], "id" | "display_name" | "global_role">;
type Member = Pick<Tables["workspace_memberships"]["Row"], "workspace_id" | "user_id" | "role">;

export async function AdminView() {
  const { db } = await requireAdmin();
  const [workspaces, profiles, members] = await Promise.all([
    db.query<Workspace>("select id, name from public.workspaces order by name, id"),
    db.query<Profile>("select id, display_name, global_role from public.profiles order by display_name, id"),
    db.query<Member>("select workspace_id, user_id, role from public.workspace_memberships order by user_id"),
  ]);
  const profilesById = new Map(profiles.map((profile) => [profile.id, profile]));

  return (
    <div className="page-stack">
      <PageHeading title="Administración" description="Gestiona los espacios de trabajo, sus integrantes y los roles globales."
        action={(
          <Modal trigger="Nuevo espacio" title="Crear espacio" triggerIcon={<Plus size={18} aria-hidden="true" />}
            description="Al crear el espacio recibirás un código para invitar al equipo.">
            <ActionForm action={createWorkspace} submitLabel="Crear espacio">
              <TextField label="Nombre del espacio" name="name" maxLength={100} required />
            </ActionForm>
          </Modal>
        )} />

      <section className="section-stack">
        <PanelHeading title="Espacios de trabajo" description={`${workspaces.length} ${workspaces.length === 1 ? "espacio activo" : "espacios activos"}`}
          icon={<Building2 size={20} />} />
        {workspaces.length === 0 ? (
          <div className="panel"><EmptyState title="Aún no hay espacios de trabajo."
            description="Crea un espacio para organizar las tareas de un equipo." icon={<Building2 size={22} />} /></div>
        ) : (
          <div className="workspace-grid">
            {workspaces.map((workspace) => (
              <WorkspaceCard key={workspace.id} workspace={workspace} profiles={profiles}
                members={members.filter((member) => member.workspace_id === workspace.id)}
                profilesById={profilesById} />
            ))}
          </div>
        )}
      </section>

      <section className="panel panel-pad section-stack">
        <PanelHeading title="Roles globales" icon={<ShieldCheck size={20} />}
          description="Define quién puede administrar toda la aplicación." />
        <ul className="person-list role-list">
          {profiles.map((profile) => (
            <li key={profile.id}>
              <Avatar name={profile.display_name} />
              <div className="person-copy"><strong>{profile.display_name}</strong></div>
              <span className="role-badge" data-admin={profile.global_role === "super_admin"}>{globalRoles[profile.global_role]}</span>
              <Modal trigger="Cambiar rol" title="Cambiar rol global" variant="secondary" description={profile.display_name}>
                <ActionForm action={setGlobalRole.bind(null, profile.id)} submitLabel="Guardar rol global">
                  <Field label="Rol global">
                    <select name="role" defaultValue={profile.global_role}>
                      <option value="user">{globalRoles.user}</option>
                      <option value="super_admin">{globalRoles.super_admin}</option>
                    </select>
                  </Field>
                </ActionForm>
              </Modal>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function WorkspaceCard({ workspace, members, profiles, profilesById }: {
  workspace: Workspace; members: Member[]; profiles: Profile[]; profilesById: Map<string, Profile>;
}) {
  return (
    <article className="panel workspace-card">
      <div className="workspace-card-heading">
        <span className="surface-icon" aria-hidden="true"><Building2 size={21} /></span>
        <div>
          <h3><Link className="card-title-link" href={`/workspaces/${workspace.id}/tasks`}>{workspace.name}<ArrowUpRight size={17} aria-hidden="true" /></Link></h3>
          <p className="muted">{members.length} {members.length === 1 ? "integrante" : "integrantes"}</p>
        </div>
      </div>
      {members.length > 0 ? (
        <ul className="person-list">
          {members.map((member) => {
            const name = profilesById.get(member.user_id)?.display_name ?? "Usuario";
            return (
              <li key={member.user_id}>
                <Avatar name={name} />
                <div className="person-copy"><strong>{name}</strong><span>{workspaceRoles[member.role]}</span></div>
                <Modal trigger="Dar de baja" label={`Dar de baja a ${name}`} title="Dar de baja integrante" variant="ghost"
                  description={`${name} perderá acceso al espacio y sus tareas activas quedarán sin asignar.`}>
                  <ActionForm action={archiveWorkspaceMember.bind(null, workspace.id, member.user_id)}
                    submitLabel="Confirmar baja del integrante" danger />
                </Modal>
              </li>
            );
          })}
        </ul>
      ) : <p className="workspace-empty muted"><UsersRound size={17} aria-hidden="true" /> Aún no hay integrantes.</p>}
      <div className="workspace-card-actions">
        <Modal trigger="Gestionar integrantes" title="Gestionar integrantes" variant="secondary"
          triggerIcon={<UserPlus size={17} aria-hidden="true" />}
          description="Selecciona a una persona para agregarla al espacio o cambiar su rol.">
          <ActionForm action={setWorkspaceMember.bind(null, workspace.id)} submitLabel="Guardar membresía">
            <Field label="Integrante">
              <select name="userId" required defaultValue="">
                <option value="" disabled>Selecciona un usuario</option>
                {profiles.map((profile) => <option value={profile.id} key={profile.id}>{profile.display_name}</option>)}
              </select>
            </Field>
            <Field label="Rol en el espacio">
              <select name="role">
                <option value="developer">{workspaceRoles.developer}</option>
                <option value="scrum_master">{workspaceRoles.scrum_master}</option>
              </select>
            </Field>
          </ActionForm>
        </Modal>
        <Modal trigger="Dar de baja" label="Dar de baja espacio" title="Dar de baja espacio" variant="ghost"
          triggerIcon={<Trash2 size={16} aria-hidden="true" />}
          description={`El equipo perderá acceso a «${workspace.name}» y su código de invitación dejará de funcionar.`}>
          <ActionForm action={archiveWorkspace.bind(null, workspace.id)} submitLabel="Confirmar baja del espacio" danger />
        </Modal>
      </div>
    </article>
  );
}
