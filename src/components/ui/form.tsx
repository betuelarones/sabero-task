"use client";

import { Check, Copy } from "lucide-react";
import { startTransition, useActionState, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ModalContext } from "./modal";

export type FormState = { error?: string; message?: string; inviteCode?: string };
type FormAction = (state: FormState, data: FormData) => Promise<FormState>;

export function ActionForm({
  action, children, submitLabel, className, danger = false, pendingLabel = "Guardando…",
}: {
  action: FormAction;
  children?: ReactNode;
  submitLabel: string;
  className?: string;
  danger?: boolean;
  pendingLabel?: string;
}) {
  const [state, submit, pending] = useActionState(action, {});
  const close = useContext(ModalContext);

  useEffect(() => {
    if (state.message && !state.error && !state.inviteCode) close?.(state.message);
  }, [close, state]);

  if (state.inviteCode) {
    return (
      <>
        <InviteCode code={state.inviteCode} />
        {close && <div className="form-actions"><button className="button" type="button" onClick={() => close(state.message)}>Listo</button></div>}
      </>
    );
  }

  return (
    <form action={submit} className={className ?? "form-stack"} onSubmit={(event) => {
      event.preventDefault();
      if (pending) return;
      const data = new FormData(event.currentTarget);
      startTransition(() => submit(data));
    }}>
      {children}
      {state.error && <p role="alert" className="form-error">{state.error}</p>}
      {!close && state.message && <p role="status" className="form-success">{state.message}</p>}
      <div className={close ? "form-actions" : "inline-actions"}>
        {close && <button className="button button-secondary" type="button" onClick={() => close()} disabled={pending}>Cancelar</button>}
        <button className={danger ? "button button-danger" : "button"} type="submit" disabled={pending}>
          {pending ? pendingLabel : submitLabel}
        </button>
      </div>
    </form>
  );
}

function InviteCode({ code }: { code: string }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      input.current?.focus();
      input.current?.select();
    }
  }

  return (
    <div className="invite-result">
      <p role="status" className="form-success"><Check aria-hidden="true" size={18} /> Espacio creado.</p>
      <label className="field" htmlFor={id}>Código de invitación</label>
      <div className="copy-row">
        <input ref={input} id={id} value={code} readOnly spellCheck={false} />
        <button className="button button-secondary" type="button" onClick={copy}>
          <Copy aria-hidden="true" size={16} />{copied ? "Copiado" : "Copiar"}
        </button>
      </div>
      <p className="muted">Copia el código antes de cerrar esta ventana para compartirlo con el equipo.</p>
    </div>
  );
}
