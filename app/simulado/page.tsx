import type { Metadata } from "next";

import { Simulado } from "@/components/simulado/simulado";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Simulado",
  description: "Prova mista e cronometrada, no estilo de concurso, com nota, gabarito comentado e análise por conceito.",
};

export default function PaginaSimulado() {
  return (
    <div className="mx-auto flex w-full max-w-content flex-col gap-8 px-6 py-10">
      <PageHeader
        kicker="simulado"
        title="Simulado de concurso"
        description="Questões de vários conceitos, tempo de prova e correção só no fim. As respostas entram no seu desempenho e os erros vão para a revisão."
      />
      <Simulado />
    </div>
  );
}
