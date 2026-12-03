import type { Metadata } from "next";
import NextLink from "next/link";
import { notFound } from "next/navigation";

import { AbasConceito } from "@/components/conceito/abas-conceito";
import { CabecalhoConceito } from "@/components/conceito/cabecalho-conceito";
import { Entender } from "@/components/conceito/entender";
import { Exemplos } from "@/components/conceito/exemplos";
import { NavegacaoConceito } from "@/components/conceito/navegacao-conceito";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { conceitoPorSlug, conceitos } from "@/content";
import { blocos } from "@/content/tipos";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return conceitos.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const conceito = conceitoPorSlug(slug);
  if (!conceito) return {};
  return { title: conceito.titulo, description: conceito.resumo };
}

export default async function PaginaConceito({ params }: Props) {
  const { slug } = await params;
  const conceito = conceitoPorSlug(slug);
  if (!conceito) notFound();

  const bloco = blocos[conceito.bloco];
  const prerequisitos = conceito.prerequisitos.flatMap((s) => {
    const pre = conceitoPorSlug(s);
    return pre ? [{ slug: pre.slug, titulo: pre.titulo }] : [];
  });
  const tempoTotalSeg = conceito.exercicios.reduce((soma, e) => soma + e.tempoReferenciaSeg, 0);

  const trilha = (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <NextLink href="/conceitos/">Catálogo</NextLink>
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <NextLink href={`/conceitos/?bloco=${conceito.bloco}`}>{bloco.nome}</NextLink>
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>{conceito.titulo}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );

  return (
    <div className="mx-auto flex w-full max-w-content flex-col gap-10 px-4 py-8 sm:px-6 lg:px-8">
      <CabecalhoConceito
        slug={conceito.slug}
        titulo={conceito.titulo}
        blocoNome={bloco.nome}
        resumo={conceito.resumo}
        ideiaCentral={conceito.ideiaCentral}
        nivel={conceito.nivel}
        numExercicios={conceito.exercicios.length}
        tempoTotalSeg={tempoTotalSeg}
        prerequisitos={prerequisitos}
        breadcrumb={trilha}
      />
      <AbasConceito
        slug={conceito.slug}
        entender={<Entender conceito={conceito} />}
        exemplos={<Exemplos exemplos={conceito.exemplos} />}
      />
      <NavegacaoConceito slug={conceito.slug} />
    </div>
  );
}
