"use client";

import { Plus } from "lucide-react";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { Field } from "@/components/ui/field";
import { saveTask } from "./actions";
import type { WorkspaceMember } from "./data";
import { AssigneeSelect } from "./task-form";

export function QuickTaskForm({ workspaceId, groupId, members }: {
  workspaceId: string; groupId: string | null; members: WorkspaceMember[];
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  return (
    <div className="quick-task">
      <button ref={trigger} type="button" className="button button-ghost" aria-expanded={open}
        onClick={() => setOpen(!open)}>
        <Plus size={16} aria-hidden="true" /> Añadir tarea
      </button>
      {open && <QuickTaskFields workspaceId={workspaceId} groupId={groupId} members={members}
        close={() => {
          setOpen(false);
          trigger.current?.focus();
        }} />}
    </div>
  );
}

function QuickTaskFields({ workspaceId, groupId, members, close }: {
  workspaceId: string; groupId: string | null; members: WorkspaceMember[]; close: () => void;
}) {
  const form = useRef<HTMLFormElement>(null);
  const title = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => { title.current?.focus(); }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const fields = new FormData(event.currentTarget);
    setError("");
    setMessage("");

    startTransition(async () => {
      try {
        const result = await saveTask(workspaceId, null, {}, fields, groupId);
        if (result.error) {
          setError(result.error);
          return;
        }
        form.current?.reset();
        title.current?.focus();
        setMessage(result.message ?? "");
      } catch {
        setError("No se pudo guardar la tarea. Inténtalo nuevamente.");
      }
    });
  }

  return (
    <form ref={form} className="form-stack quick-task-form" aria-label="Añadir tarea" onSubmit={submit}
      onKeyDown={(event) => {
        if (event.key === "Escape") close();
        if (event.key === "Enter" && event.target instanceof HTMLTextAreaElement
          && !event.shiftKey && !event.nativeEvent.isComposing) {
          event.preventDefault();
          event.currentTarget.requestSubmit();
        }
      }}>
      <Field label="Título">
        <input ref={title} name="title" maxLength={160} required readOnly={pending} />
      </Field>
      <Field label="Descripción">
        <textarea name="description" maxLength={4000} rows={2} readOnly={pending} />
      </Field>
      <AssigneeSelect members={members} disabled={pending} />
      {error && <p className="form-error" role="alert">{error}</p>}
      <span className="sr-only" role="status">{message}</span>
      <div className="form-actions">
        <button className="button button-ghost" type="button" onClick={close}>Cancelar</button>
        <button className="button button-primary" type="submit" disabled={pending}>
          {pending ? "Guardando…" : "Crear tarea"}
        </button>
      </div>
    </form>
  );
}
