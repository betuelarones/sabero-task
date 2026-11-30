"use client";

import { Eye, EyeOff } from "lucide-react";
import { useId, useState } from "react";

export function PasswordField() {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const label = visible ? "Ocultar contraseña" : "Mostrar contraseña";
  const Icon = visible ? EyeOff : Eye;

  return (
    <div className="field">
      <label htmlFor={id}>Contraseña</label>
      <div className="password-field">
        <input id={id} type={visible ? "text" : "password"} name="password"
          autoComplete="current-password" autoCapitalize="none" spellCheck={false} required />
        <button className="icon-button" type="button" aria-label={label} title={label}
          aria-controls={id} onClick={() => setVisible(!visible)}>
          <Icon size={19} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
