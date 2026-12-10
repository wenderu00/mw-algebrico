import type { Metadata } from "next";
import { Suspense } from "react";

import { Catalogo, CatalogoComUrl } from "@/components/catalogo/catalogo";
import { resumirConceitos } from "@/components/catalogo/tipos";
import { PageHeader } from "@/components/ui/page-header";
import { conceitos } from "@/content";

export const metadata: Metadata = {
  title: "Catálogo",
  description: `Os ${conceitos.length} conceitos de aritmética e álgebra, por bloco, nível e status de estudo.`,
};

export default function PaginaCatalogo() {
  const indice = resumirConceitos(conceitos);

  return (
    <div className="mx-auto flex w-full max-w-content flex-col gap-8">
      <PageHeader
        kicker="catálogo"
        title="Conceitos"
        description="Escolha um conceito para entender, praticar e acompanhar. Clique com o botão direito num card para ir direto à prática."
      />
      <Suspense fallback={<Catalogo indice={indice} bloco={null} />}>
        <CatalogoComUrl indice={indice} />
      </Suspense>
    </div>
  );
}
