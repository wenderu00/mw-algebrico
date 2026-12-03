"use client";

import { ArrowRight, ListTree } from "lucide-react";
import NextLink from "next/link";

import type { ConceitoResumo } from "@/components/catalogo/tipos";
import { ordemDosBlocos } from "@/components/catalogo/tipos";
import { proximoPasso, tomDoStatus, useSituacoes } from "@/components/catalogo/uso-status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CodeComment } from "@/components/ui/code-comment";
import { Kicker } from "@/components/ui/kicker";
import { Link } from "@/components/ui/link";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Reveal } from "@/components/ui/reveal";
import { SectionTitle } from "@/components/ui/section-title";
import { Timeline, type TimelineStatus } from "@/components/ui/timeline";
import { Text } from "@/components/ui/typography";
import { blocos } from "@/content/tipos";
import { useHidratado } from "@/lib/desempenho/armazenamento";
import { statusRotulo, type StatusConceito } from "@/lib/desempenho/metricas";

const statusNaLinha: Record<StatusConceito, TimelineStatus> = {
  dominado: "complete",
  "em-estudo": "current",
  "nao-iniciado": "pending",
};

function PreRequisitos({ conceito, indice }: { conceito: ConceitoResumo; indice: ConceitoResumo[] }) {
  const lista = conceito.prerequisitos.map((slug) => indice.find((c) => c.slug === slug)).filter((c) => c !== undefined);
  if (lista.length === 0) return <span className="font-mono text-mono-xs text-ink-muted">sem pré-requisitos</span>;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="h-7 px-2 font-mono text-mono-xs">
          <ListTree aria-hidden="true" />
          {`Pré-requisitos (${lista.length})`}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="flex flex-col gap-3">
        <p className="font-mono text-mono-xs tracking-kicker text-ink-muted uppercase">{`antes de ${conceito.titulo.toLowerCase()}`}</p>
        <ul className="flex flex-col gap-2">
          {lista.map((p) => (
            <li key={p.slug}>
              <Link asChild variant="standalone">
                <NextLink href={`/conceitos/${p.slug}/`}>{p.titulo}</NextLink>
              </Link>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

export function Trilha({ indice }: { indice: ConceitoResumo[] }) {
  const hidratado = useHidratado();
  const mapa = useSituacoes(indice);
  const proximo = hidratado ? proximoPasso(indice, mapa) : undefined;
  const statusDe = (slug: string): StatusConceito => (hidratado ? (mapa.get(slug)?.status ?? "nao-iniciado") : "nao-iniciado");
  const dominados = hidratado ? indice.filter((c) => statusDe(c.slug) === "dominado").length : 0;

  return (
    <div className="flex flex-col gap-12">
      {proximo && (
        <Reveal>
          <Card className="gap-4 border-accent-line">
            <Kicker>próximo passo recomendado</Kicker>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-col gap-1">
                <Text tone="ink" className="font-display text-display-sm font-extrabold">
                  {proximo.titulo}
                </Text>
                <Text tone="muted">{proximo.resumo}</Text>
              </div>
              <Button asChild>
                <NextLink href={`/conceitos/${proximo.slug}/`}>
                  Estudar agora
                  <ArrowRight aria-hidden="true" />
                </NextLink>
              </Button>
            </div>
            <CodeComment>{`${dominados} de ${indice.length} conceitos dominados`}</CodeComment>
          </Card>
        </Reveal>
      )}

      {ordemDosBlocos.map((b, i) => {
        const doBloco = indice.filter((c) => c.bloco === b);
        if (doBloco.length === 0) return null;
        return (
          <Reveal as="section" key={b} className="flex flex-col gap-6">
            <SectionTitle index={String(i + 1).padStart(2, "0")} kicker={`${doBloco.length} conceitos`} size="sm">
              {blocos[b].nome}
            </SectionTitle>
            <Timeline
              aria-label={`Trilha do bloco ${blocos[b].nome}`}
              items={doBloco.map((c) => {
                const status = statusDe(c.slug);
                const ehProximo = proximo?.slug === c.slug;
                return {
                  status: statusNaLinha[status],
                  tone: "success",
                  title: (
                    <span className="flex flex-wrap items-center gap-2">
                      <Link asChild variant="standalone" className="text-ink">
                        <NextLink href={`/conceitos/${c.slug}/`}>
                          <span className="font-mono text-mono-xs text-ink-muted">{String(c.ordem + 1).padStart(2, "0")}</span>
                          {c.titulo}
                        </NextLink>
                      </Link>
                      {ehProximo && <Badge tone="accent" appearance="solid">próximo passo</Badge>}
                    </span>
                  ),
                  description: (
                    <span className="flex flex-wrap items-center gap-2 pt-1">
                      <Badge>{`nível ${c.nivel}`}</Badge>
                      {hidratado && status !== "nao-iniciado" && <Badge tone={tomDoStatus[status]}>{statusRotulo[status]}</Badge>}
                      <PreRequisitos conceito={c} indice={indice} />
                    </span>
                  ),
                };
              })}
            />
          </Reveal>
        );
      })}
    </div>
  );
}
