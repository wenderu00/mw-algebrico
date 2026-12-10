import type { Metadata } from "next";

import { resumirConceitos } from "@/components/catalogo/tipos";
import { Trilha } from "@/components/trilha/trilha";
import { PageHeader } from "@/components/ui/page-header";
import { conceitos } from "@/content";

export const metadata: Metadata = {
  title: "Trilha",
  description: `A ordem de estudo dos ${conceitos.length} conceitos, com pré-requisitos e o próximo passo recomendado.`,
};

export default function PaginaTrilha() {
  const indice = resumirConceitos(conceitos);

  return (
    <div className="mx-auto flex w-full max-w-measure flex-col gap-10">
      <PageHeader
        kicker="trilha"
        title="Ordem de estudo"
        description="Cada conceito vem depois do que ele usa. Siga a ordem ou pule para onde precisa: os pré-requisitos mostram o que rever antes."
      />
      <Trilha indice={indice} />
    </div>
  );
}
