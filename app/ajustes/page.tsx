import type { Metadata } from "next";

import { Ajustes } from "@/components/ajustes/ajustes";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Ajustes",
  description: "Nome, prática, aparência e backup do seu histórico.",
};

export default function PaginaAjustes() {
  return (
    <div className="mx-auto flex w-full max-w-measure flex-col gap-8">
      <PageHeader kicker="ajustes" title="Ajustes" description="Tudo fica salvo neste navegador. Nada é enviado para servidor nenhum." />
      <Ajustes />
    </div>
  );
}
