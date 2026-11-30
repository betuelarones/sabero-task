"use client";

import { X } from "lucide-react";
import { createContext, useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";

export const ModalContext = createContext<((message?: string) => void) | null>(null);

export function Modal({
  trigger, title, description, children, variant = "primary", triggerIcon, label, triggerClassName,
}: {
  trigger: string;
  title: string;
  description?: string;
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  triggerIcon?: ReactNode;
  label?: string;
  triggerClassName?: string;
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    const element = dialog.current;
    if (open && element && !element.open) element.showModal();
  }, [open]);

  const close = useCallback((message?: string) => {
    if (message) setFeedback(message);
    dialog.current?.close();
  }, []);

  return (
    <>
      <button ref={triggerRef} type="button" className={triggerClassName ?? `button button-${variant}`}
        aria-haspopup="dialog" aria-label={label} onClick={() => { setFeedback(""); setOpen(true); }}>
        {triggerIcon}{trigger}
      </button>
      <span className="sr-only" role="status">{feedback}</span>
      <dialog ref={dialog} className="modal" aria-labelledby={id}
        aria-describedby={description ? `${id}-description` : undefined}
        onClose={() => { setOpen(false); triggerRef.current?.focus(); }}>
        {open && (
          <div className="modal-inner">
            <header className="modal-header">
              <div>
                <h2 id={id}>{title}</h2>
                {description && <p id={`${id}-description`}>{description}</p>}
              </div>
              <button type="button" className="icon-button" aria-label="Cerrar ventana" onClick={() => close()}>
                <X aria-hidden="true" size={20} />
              </button>
            </header>
            <div className="modal-content">
              <ModalContext.Provider value={close}>{children}</ModalContext.Provider>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
