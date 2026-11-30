"use client";

import { ChevronRight, CopyPlus, Ellipsis, Link2, Pencil } from "lucide-react";
import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";
import { Field } from "@/components/ui/field";
import { duplicateTaskGroup, updateTaskGroup } from "./actions";

export function TaskGroupHeading({ workspaceId, groupId, sectionId, name, description, taskCount, canManage }: {
  workspaceId: string; groupId: string | null; sectionId: string; name: string; description: string | null;
  taskCount: number; canManage: boolean;
}) {
  const summary = useRef<HTMLElement>(null);
  const menu = useRef<HTMLSpanElement>(null);
  const menuId = useId();
  const restoreFocus = useRef(false);
  const [editing, setEditing] = useState<"open" | "collapsed" | null>(null);
  const [duplicating, startDuplicate] = useTransition();
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [link, setLink] = useState("");

  useEffect(() => {
    if (!editing && restoreFocus.current) {
      restoreFocus.current = false;
      summary.current?.focus();
    }
  }, [editing]);

  function startEditing() {
    menu.current?.hidePopover();
    const details = summary.current?.closest("details");
    if (!details) return;
    setEditing(details.open ? "open" : "collapsed");
    details.open = true;
  }

  function stopEditing() {
    const details = summary.current?.closest("details");
    if (details) details.open = editing === "open";
    restoreFocus.current = true;
    setEditing(null);
  }

  async function copyLink() {
    const url = new URL(`/workspaces/${workspaceId}/tasks`, window.location.origin);
    url.hash = sectionId;
    setError("");
    setLink("");
    setFeedback("");
    try {
      await navigator.clipboard.writeText(url.href);
      setFeedback("Enlace copiado.");
    } catch {
      setLink(url.href);
    }
  }

  function duplicate() {
    setError("");
    setFeedback("");
    setLink("");
    startDuplicate(async () => {
      try {
        const result = await duplicateTaskGroup(workspaceId, groupId);
        if (result.error) setError(result.error);
        else setFeedback(result.message ?? "");
      } catch {
        setError("No se pudo duplicar el grupo.");
      }
    });
  }

  return (
    <>
      <summary ref={summary} className="task-group-heading" hidden={editing !== null} data-editing={editing ?? undefined}>
        <ChevronRight className="task-group-chevron" size={17} aria-hidden="true" />
        <span className="task-group-copy" onDoubleClick={canManage ? startEditing : undefined}>
          <span className="task-group-title">
            <span>{name}</span>
            <span className="task-count muted">{taskCount} {taskCount === 1 ? "tarea" : "tareas"}</span>
          </span>
          {description && <span className="task-group-description">{description}</span>}
        </span>
        <span className="task-group-actions">
          <button className="icon-button" type="button" aria-label={`Acciones de ${name}`}
            popoverTarget={menuId} onClick={() => {
              setFeedback("");
              setError("");
              setLink("");
            }}>
            <Ellipsis size={19} aria-hidden="true" />
          </button>
          <span ref={menu} id={menuId} popover="auto" className="task-group-menu" role="group"
            aria-label={`Acciones de ${name}`}>
            {canManage && (
              <>
                <button type="button" className="button button-ghost" onClick={startEditing}>
                  <Pencil size={16} aria-hidden="true" /> Editar
                </button>
                <button type="button" className="button button-ghost" disabled={duplicating} onClick={duplicate}>
                  <CopyPlus size={16} aria-hidden="true" /> {duplicating ? "Duplicando…" : "Duplicar"}
                </button>
              </>
            )}
            <button type="button" className="button button-ghost" onClick={copyLink}>
              <Link2 size={16} aria-hidden="true" /> Copiar enlace a la sección
            </button>
            {link && <input aria-label="Enlace a la sección" value={link} readOnly
              onFocus={(event) => event.currentTarget.select()} />}
            {feedback && <span className="form-success" role="status">{feedback}</span>}
            {error && <span className="form-error" role="alert">{error}</span>}
          </span>
        </span>
      </summary>
      {editing && (
        <GroupNameForm workspaceId={workspaceId} groupId={groupId} name={name}
          description={description} close={stopEditing} />
      )}
    </>
  );
}

function GroupNameForm({ workspaceId, groupId, name, description, close }: {
  workspaceId: string; groupId: string | null; name: string; description: string | null; close: () => void;
}) {
  const field = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    field.current?.focus();
    field.current?.select();
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    setError("");
    startTransition(async () => {
      try {
        const result = await updateTaskGroup(workspaceId, groupId, {}, data);
        if (result.error) setError(result.error);
        else close();
      } catch {
        setError("No se pudo guardar el grupo.");
      }
    });
  }

  return (
    <form className="form-stack task-group-name-form" onSubmit={submit}
      onKeyDown={(event) => { if (event.key === "Escape" && !pending) close(); }}>
      <Field label="Nombre del grupo">
        <input ref={field} name="name" defaultValue={name} required maxLength={100} readOnly={pending} />
      </Field>
      <Field label="Descripción del grupo">
        <textarea name="description" defaultValue={description ?? ""} rows={3} maxLength={4000} readOnly={pending} />
      </Field>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions">
        <button className="button" type="submit" disabled={pending}>{pending ? "Guardando…" : "Guardar"}</button>
        <button className="button button-ghost" type="button" onClick={close} disabled={pending}>Cancelar</button>
      </div>
    </form>
  );
}
