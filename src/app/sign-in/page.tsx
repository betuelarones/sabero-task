import { Check, Circle, ClipboardList } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { TextField } from "@/components/ui/field";
import { ActionForm } from "@/components/ui/form";
import { signIn } from "@/features/auth/actions";

export default function SignInPage() {
  return (
    <main className="sign-in">
      <section className="sign-in-brand">
        <div className="brand"><BrandLogo /></div>
        <div className="sign-in-hero">
          <span className="brand-accent" aria-hidden="true" />
          <p>El trabajo de tu equipo, en un solo lugar.</p>
          <div className="sign-in-illustration" aria-hidden="true">
            <div className="illustration-board">
              <div className="illustration-heading"><ClipboardList size={26} /><span /></div>
              <div className="illustration-row"><Check size={17} /><span /><b /></div>
              <div className="illustration-row"><Circle size={15} /><span /><b /></div>
              <div className="illustration-row"><Circle size={15} /><span /><b /></div>
            </div>
            <span className="illustration-check"><Check size={26} /></span>
          </div>
        </div>
      </section>
      <section className="sign-in-content">
        <div className="panel sign-in-panel">
          <div className="form-heading">
            <h1>Iniciar sesión</h1>
            <p>Ingresa con tu cuenta de Sabero Tasks.</p>
          </div>
          <ActionForm action={signIn} submitLabel="Ingresar" pendingLabel="Ingresando…">
            <TextField label="Correo electrónico" type="email" name="email" autoComplete="username" required />
            <TextField label="Contraseña" type="password" name="password" autoComplete="current-password" required />
          </ActionForm>
        </div>
      </section>
    </main>
  );
}
