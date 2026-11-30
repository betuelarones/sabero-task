import { Field, TextField } from "@/components/ui/field";
import { ActionForm } from "@/components/ui/form";
import { saveTask } from "./actions";
import type { Task, WorkspaceMember } from "./data";

export function AssigneeSelect({ members, task, disabled }: {
  members: WorkspaceMember[]; task?: Task; disabled?: boolean;
}) {
  const currentId = task?.assignee_id;
  const previousMember = currentId && !members.some((member) => member.user_id === currentId);
  return (
    <Field label="Responsable">
      <select name="assigneeId" defaultValue={currentId ?? ""} disabled={disabled}>
        <option value="">Sin asignar</option>
        {previousMember && <option value={currentId}>{task?.assignee_name} (exintegrante)</option>}
        {members.map((member) => (
          <option value={member.user_id} key={member.user_id}>{member.display_name}</option>
        ))}
      </select>
    </Field>
  );
}

export function TaskForm({
  workspaceId, members, task,
}: { workspaceId: string; members: WorkspaceMember[]; task?: Task }) {
  return (
    <ActionForm action={saveTask.bind(null, workspaceId, task?.id ?? null)}
      submitLabel={task ? "Guardar tarea" : "Crear tarea"}>
      <TextField label="Título" name="title" defaultValue={task?.title} maxLength={160} required />
      <Field label="Descripción">
        <textarea name="description" defaultValue={task?.description ?? ""} maxLength={4000} rows={3} />
      </Field>
      <AssigneeSelect members={members} task={task} />
    </ActionForm>
  );
}
