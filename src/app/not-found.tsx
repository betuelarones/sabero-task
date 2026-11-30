import { ArrowLeft, SearchX } from "lucide-react";
import Link from "next/link";
import { PageContainer } from "@/components/ui/page-container";

export default function NotFound() {
  return (
    <PageContainer>
      <div className="panel panel-pad section-stack feedback-panel">
        <span className="surface-icon" aria-hidden="true"><SearchX size={23} /></span>
        <h1>Página no disponible</h1>
        <Link className="button button-secondary fit-button" href="/profile"><ArrowLeft size={17} aria-hidden="true" />Volver a mi perfil</Link>
      </div>
    </PageContainer>
  );
}
