"use client";

import { Check, ChevronDown, Ellipsis } from "lucide-react";
import { useId, useRef, useState, useTransition, type KeyboardEvent } from "react";
import { Field } from "@/components/ui/field";
import { ActionForm } from "@/components/ui/form";
import { moveTask, updateTaskStatus } from "./actions";
import type { TaskGroupOption } from "./data";
import { taskStatuses, type TaskStatus } from "./rules";

export function TaskStatusPicker({ workspaceId, taskId, status }: {
  workspaceId: string; taskId: string; status: TaskStatus;
}) {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const errorId = useId();
  const menuId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  function changeStatus(value: TaskStatus) {
    menu.current?.hidePopover();
    trigger.current?.focus();
    if (pending || value === status) return;

    const fields = new FormData();
    fields.set("status", value);
    setError("");
    startTransition(async () => {
      try {
        const result = await updateTaskStatus(workspaceId, taskId, {}, fields);
        if (result.error) setError(result.error);
      } catch {
        setError("No se pudo cambiar el estado de la tarea.");
      }
    });
  }

  function navigateOptions(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    const options = Array.from(event.currentTarget.querySelectorAll("button"));
    const index = options.findIndex((option) => option === event.target);
    const direction = event.key === "ArrowUp" ? -1 : 1;
    event.preventDefault();
    options[(index + direction + options.length) % options.length]?.focus();
  }

  return (
    <div className="task-status-control" aria-busy={pending}>
      <button ref={trigger} type="button" className="status-indicator task-status-label status-picker"
        data-status={status} popoverTarget={menuId} aria-disabled={pending}
        aria-describedby={error ? errorId : undefined} onClick={(event) => { if (pending) event.preventDefault(); }}>
        <span className="sr-only">Cambiar estado: </span>{taskStatuses[status]}
        <ChevronDown size={13} aria-hidden="true" />
      </button>
      <div ref={menu} id={menuId} popover="auto" className="task-status-menu"
        role="group" aria-label="Estados de la tarea" onKeyDown={navigateOptions}
        onToggle={(event) => {
          if (event.currentTarget.matches(":popover-open")) {
            event.currentTarget.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
          }
        }}>
        {(Object.keys(taskStatuses) as TaskStatus[]).map((value) => (
          <button type="button" className="task-status-option" key={value} aria-pressed={value === status}
            onClick={() => changeStatus(value)}>
            <span className="task-status-dot" data-status={value} aria-hidden="true" />
            {taskStatuses[value]}
            {value === status && <Check size={15} aria-hidden="true" />}
          </button>
        ))}
      </div>
      {error && <p id={errorId} className="form-error" role="alert">{error}</p>}
    </div>
  );
}

export function TaskMoveMenu({ workspaceId, taskId, groupId, groups }: {
  workspaceId: string; taskId: string; groupId: string | null; groups: TaskGroupOption[];
}) {
  const id = useId();
  if (groups.length < 2) return null;

  return (
    <>
      <button type="button" className="button button-ghost" aria-label="Acciones de la tarea" popoverTarget={id}>
        <Ellipsis size={17} aria-hidden="true" />
      </button>
      <div id={id} popover="auto" className="task-move-menu">
        <ActionForm action={moveTask.bind(null, workspaceId, taskId)} submitLabel="Mover tarea">
          <Field label="Mover a grupo">
            <select name="groupId" defaultValue={groupId ?? ""}>
              {groups.map((group) => <option value={group.id ?? ""} key={group.id ?? "ungrouped"}>{group.name}</option>)}
            </select>
          </Field>
        </ActionForm>
      </div>
    </>
  );
}
