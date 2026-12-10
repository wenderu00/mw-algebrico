import type { Metadata } from "next";

import { PainelDesempenho } from "@/components/desempenho/painel-desempenho";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Desempenho",
  description: "Acerto, tempo e ritmo em todos os conceitos, com o que revisar primeiro.",
};

export default function PaginaDesempenho() {
  return (
    <div className="mx-auto flex w-full max-w-content flex-col gap-8 px-6 py-10">
      <PageHeader
        kicker="desempenho"
        title="Seu desempenho"
        description="Acerto e tempo de cada resposta, da prática, dos simulados e da revisão, cruzados como no Algebrista. Os dados ficam só neste navegador."
      />
      <PainelDesempenho />
    </div>
  );
}
