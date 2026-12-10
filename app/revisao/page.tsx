import type { Metadata } from "next";

import { Revisao } from "@/components/revisao/revisao";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Revisão de erros",
  description: "Os exercícios que você errou ou fez devagar voltam em intervalos crescentes até ficarem firmes.",
};

export default function PaginaRevisao() {
  return (
    <div className="mx-auto flex w-full max-w-content flex-col gap-8 px-6 py-10">
      <PageHeader
        kicker="revisão"
        title="Revisão de erros"
        description="Erros e acertos lentos voltam para você hoje, depois em 1, 3 e 7 dias. Quatro acertos no ritmo e o exercício sai da fila."
      />
      <Revisao />
    </div>
  );
}
