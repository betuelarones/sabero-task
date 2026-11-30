import type { ReactNode } from "react";

export function PageHeading({ title, description, context, action }: {
  title: string; description?: string; context?: ReactNode; action?: ReactNode;
}) {
  return (
    <header className="page-heading">
      <div className="page-heading-copy">
        {context && <div className="page-context">{context}</div>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="page-action">{action}</div>}
    </header>
  );
}

export function PanelHeading({ title, description, icon, action }: {
  title: string; description?: string; icon?: ReactNode; action?: ReactNode;
}) {
  return (
    <header className="panel-heading">
      {icon && <div className="surface-icon" aria-hidden="true">{icon}</div>}
      <div className="panel-heading-copy">
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="panel-heading-action">{action}</div>}
    </header>
  );
}

export function EmptyState({ title, description, icon }: {
  title: string; description?: string; icon: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="surface-icon" aria-hidden="true">{icon}</span>
      <p className="empty-title">{title}</p>
      {description && <p className="muted">{description}</p>}
    </div>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join("");
  return <span aria-hidden="true" className={className ? `avatar ${className}` : "avatar"}>{initials}</span>;
}
