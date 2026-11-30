"use client";

import { CircleAlert, RotateCw } from "lucide-react";
import { PageContainer } from "@/components/ui/page-container";

export default function AppError({ reset }: { reset: () => void }) {
  return (
    <PageContainer>
      <div className="panel panel-pad section-stack feedback-panel">
        <span className="surface-icon" aria-hidden="true"><CircleAlert size={23} /></span>
        <h1>No se pudo cargar la página</h1>
        <button className="button fit-button" onClick={reset}><RotateCw size={17} aria-hidden="true" />Volver a intentar</button>
      </div>
    </PageContainer>
  );
}
