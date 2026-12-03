"use client";

import NextLink from "next/link";
import { Fragment, type ReactNode } from "react";

import { RichText } from "@/components/math/tex";
import { Badge } from "@/components/ui/badge";
import { DescriptionList } from "@/components/ui/description-list";
import { Link } from "@/components/ui/link";
import { PageHeader } from "@/components/ui/page-header";
import type { Nivel } from "@/content/tipos";
import { useHidratado, useTentativas } from "@/lib/desempenho/armazenamento";
import { statusDoConceito, statusRotulo, type StatusConceito } from "@/lib/desempenho/metricas";

const nivelRotulo: Record<Nivel, string> = { 1: "Básico", 2: "Intermediário", 3: "Avançado" };

const statusTom: Record<StatusConceito, "neutral" | "info" | "success"> = {
  "nao-iniciado": "neutral",
  "em-estudo": "info",
  dominado: "success",
};

function formatarDuracao(seg: number): string {
  if (seg < 60) return `${seg}s`;
  const min = Math.round(seg / 60);
  return `cerca de ${min} min`;
}

export type CabecalhoConceitoProps = {
  slug: string;
  titulo: string;
  blocoNome: string;
  resumo: string;
  ideiaCentral: string;
  nivel: Nivel;
  numExercicios: number;
  tempoTotalSeg: number;
  prerequisitos: { slug: string; titulo: string }[];
  breadcrumb?: ReactNode;
};

function StatusAluno({ slug }: { slug: string }) {
  const hidratado = useHidratado();
  const tentativas = useTentativas();
  if (!hidratado) return null;
  const status = statusDoConceito(slug, tentativas);
  return <Badge tone={statusTom[status]}>{statusRotulo[status]}</Badge>;
}

export function CabecalhoConceito({
  slug,
  titulo,
  blocoNome,
  resumo,
  ideiaCentral,
  nivel,
  numExercicios,
  tempoTotalSeg,
  prerequisitos,
  breadcrumb,
}: CabecalhoConceitoProps) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        breadcrumb={breadcrumb}
        kicker={blocoNome.toLowerCase()}
        title={titulo}
        description={resumo}
        actions={<StatusAluno slug={slug} />}
      />
      <RichText as="p" text={ideiaCentral} className="max-w-measure text-lead text-ink" />
      <DescriptionList
        columns={2}
        className="grid-cols-2 lg:grid-cols-4"
        items={[
          { term: "nível", description: nivelRotulo[nivel] },
          { term: "exercícios", description: numExercicios },
          { term: "tempo de prática", description: formatarDuracao(tempoTotalSeg) },
          {
            term: "pré-requisitos",
            description:
              prerequisitos.length === 0 ? (
                <span className="text-ink-muted">Nenhum</span>
              ) : (
                prerequisitos.map((p, i) => (
                  <Fragment key={p.slug}>
                    {i > 0 && ", "}
                    <Link asChild>
                      <NextLink href={`/conceitos/${p.slug}/`}>{p.titulo}</NextLink>
                    </Link>
                  </Fragment>
                ))
              ),
          },
        ]}
      />
    </div>
  );
}
