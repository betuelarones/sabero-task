import { KeyRound } from "lucide-react";
import { TextField } from "@/components/ui/field";
import { ActionForm } from "@/components/ui/form";
import { PageHeading, PanelHeading } from "@/components/ui/page-elements";
import { requireSession } from "@/features/auth/session";
import { joinWorkspace } from "@/features/workspaces/actions";

export default async function JoinPage() {
  await requireSession();
  return (
    <div className="page-stack">
      <PageHeading title="Unirme a un espacio" description="Usa el código que compartió la persona que administra el espacio." />
      <section className="panel panel-pad section-stack narrow-panel">
        <PanelHeading title="Invitación del equipo" icon={<KeyRound size={21} />} />
        <ActionForm action={joinWorkspace} submitLabel="Unirme" pendingLabel="Verificando…">
          <TextField label="Código de invitación" name="invitationCode" autoComplete="off" spellCheck={false} required />
        </ActionForm>
      </section>
    </div>
  );
}
