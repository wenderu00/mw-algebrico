"use client";

import Link from "next/link";

import { formatarDataTabela, formatarHora } from "@/components/desempenho/formatos";
import { Badge } from "@/components/ui/badge";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { conceitoPorSlug } from "@/content";
import { series } from "@/content/tipos";
import { formatarTempo, origemDe, origemRotulo } from "@/lib/desempenho/metricas";
import type { Tentativa } from "@/lib/desempenho/tipos";

const colunas: DataTableColumn<Tentativa>[] = [
  {
    id: "data",
    header: "Data",
    cell: (t) => (
      <span className="font-mono text-mono-xs whitespace-nowrap">
        {formatarDataTabela(t.data)} <span className="text-ink-muted">{formatarHora(t.data)}</span>
      </span>
    ),
    sortValue: (t) => t.data,
  },
  {
    id: "conceito",
    header: "Conceito",
    cell: (t) => (
      <Link href={`/conceitos/${t.conceito}/#desempenho`} className="text-ink underline-offset-4 hover:text-accent-text hover:underline">
        {conceitoPorSlug(t.conceito)?.titulo ?? t.conceito}
      </Link>
    ),
    sortValue: (t) => conceitoPorSlug(t.conceito)?.titulo ?? t.conceito,
  },
  {
    id: "serie",
    header: "Série",
    cell: (t) => series[t.serie].nome,
    sortValue: (t) => series[t.serie].nome,
  },
  {
    id: "origem",
    header: "Origem",
    cell: (t) => origemRotulo[origemDe(t)],
    sortValue: (t) => origemRotulo[origemDe(t)],
  },
  {
    id: "resultado",
    header: "Resultado",
    cell: (t) => (t.acertou ? <Badge tone="success">Acertou</Badge> : <Badge tone="danger">Errou</Badge>),
    sortValue: (t) => (t.acertou ? 1 : 0),
  },
  {
    id: "tempo",
    header: "Tempo",
    cell: (t) => <span className="font-mono text-mono-xs">{formatarTempo(t.tempoMs)}</span>,
    sortValue: (t) => t.tempoMs,
    align: "right",
  },
  {
    id: "referencia",
    header: "Referência",
    cell: (t) => <span className="font-mono text-mono-xs">{formatarTempo(t.tempoRefMs)}</span>,
    sortValue: (t) => t.tempoRefMs,
    align: "right",
  },
];

export function TabelaTentativas({ tentativas }: { tentativas: Tentativa[] }) {
  return (
    <DataTable
      data={tentativas}
      columns={colunas}
      getRowId={(t) => `${t.sessaoId}-${t.exercicioId}-${t.data}`}
      defaultSort={{ column: "data", direction: "desc" }}
      pageSize={10}
      paginationLabel="Páginas de tentativas"
      caption={(r) => `${r.first} a ${r.last} de ${r.total} tentativas`}
      empty={<p className="text-ink-soft">Nenhuma tentativa neste filtro.</p>}
    />
  );
}
