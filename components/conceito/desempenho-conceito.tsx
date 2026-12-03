"use client";

import { ChartColumn } from "lucide-react";
import Link from "next/link";

import { descreverRitmo, formatarDataCurta, formatarRitmo, ordemSeries } from "@/components/desempenho/formatos";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Chart } from "@/components/ui/chart";
import { EmptyState } from "@/components/ui/empty-state";
import { Meter } from "@/components/ui/meter";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { conceitoPorSlug } from "@/content";
import { series, type Exercicio } from "@/content/tipos";
import { useHidratado, useTentativas } from "@/lib/desempenho/armazenamento";
import { classificar, formatarPct, formatarTempo, resumir, sessoes, ultimasPorExercicio } from "@/lib/desempenho/metricas";

/** "F1", "R3", "D2": rótulo curto do exercício para eixos e tabelas. */
export function rotuloExercicio(exercicio: Exercicio, lista: Exercicio[]) {
  const daSerie = lista.filter((e) => e.serie === exercicio.serie);
  return `${series[exercicio.serie].nome[0]}${daSerie.indexOf(exercicio) + 1}`;
}

export function DesempenhoConceito({ slug }: { slug: string }) {
  const hidratado = useHidratado();
  const todas = useTentativas();
  const conceito = conceitoPorSlug(slug);

  if (!conceito) return null;

  if (!hidratado) {
    return (
      <div aria-busy="true" className="flex flex-col gap-6">
        <span className="sr-only" role="status">
          Carregando seu desempenho
        </span>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-28 rounded-card" />
          ))}
        </div>
        <Skeleton className="h-40 rounded-card" />
      </div>
    );
  }

  const tentativas = todas.filter((t) => t.conceito === slug);

  if (tentativas.length === 0) {
    return (
      <EmptyState
        icon={<ChartColumn aria-hidden="true" />}
        comment="nenhuma resposta ainda"
        title="Seu desempenho aparece aqui"
        description="Resolva uma série na aba Praticar. Cada resposta guarda o acerto e o tempo gasto."
        actions={
          <Button asChild>
            <Link href="#praticar">Ir para Praticar</Link>
          </Button>
        }
      />
    );
  }

  const ultimas = ultimasPorExercicio(tentativas);
  const geral = resumir(ultimas);
  const c = classificar(geral);
  const totalExercicios = conceito.exercicios.length;
  const ultimaPorId = new Map(ultimas.map((t) => [t.exercicioId, t]));

  const tempos = conceito.exercicios
    .filter((e) => ultimaPorId.has(e.id))
    .map((e) => ({
      exercicio: rotuloExercicio(e, conceito.exercicios),
      tempo: Math.round((ultimaPorId.get(e.id)?.tempoMs ?? 0) / 1000),
      referencia: e.tempoReferenciaSeg,
    }));

  const evolucao = sessoes(tentativas).map((s, i) => ({
    sessao: `${i + 1}ª · ${formatarDataCurta(s.inicio)}`,
    acerto: Math.round(s.resumo.acertoPct ?? 0),
  }));

  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Acerto" value={formatarPct(geral.acertoPct)} detail="na última resposta de cada exercício" />
        <StatCard label="Tempo médio" value={formatarTempo(geral.tempoMedioMs)} detail="por exercício" />
        <StatCard label="Ritmo" value={formatarRitmo(geral.ritmo)} detail={descreverRitmo(geral.ritmo)} />
        <StatCard
          label="Exercícios feitos"
          value={`${ultimas.length} de ${totalExercicios}`}
          progress={Math.round((ultimas.length / totalExercicios) * 100)}
          progressLabel={`${ultimas.length} de ${totalExercicios} exercícios feitos`}
        />
      </div>

      {c && (
        <Alert tone={c.tom} title={`Classificação geral: ${c.rotulo}`}>
          {c.recomendacao}
        </Alert>
      )}

      <section aria-labelledby="desempenho-series" className="flex flex-col gap-4">
        <h3 id="desempenho-series" className="font-display text-display-sm font-extrabold text-ink">
          Por série
        </h3>
        <div className="grid gap-5 sm:grid-cols-3">
          {ordemSeries.map((s) => {
            const daSerie = ultimas.filter((t) => t.serie === s);
            const total = conceito.exercicios.filter((e) => e.serie === s).length;
            if (total === 0) return null;
            const r = resumir(daSerie);
            const cs = classificar(r);
            return (
              <div key={s} className="flex flex-col gap-2">
                <Meter
                  label={series[s].nome}
                  value={r.acertos}
                  max={r.total > 0 ? r.total : total}
                  rate={r.total > 0 ? `${formatarPct(r.acertoPct)} de acerto · ${r.total} de ${total} feitos` : "ainda não feita"}
                />
                {cs && <Badge tone={cs.tom}>{cs.rotulo}</Badge>}
              </div>
            );
          })}
        </div>
      </section>

      <Tabs defaultValue="tempo">
        <TabsList aria-label="Gráficos de desempenho">
          <TabsTrigger value="tempo">Tempo por exercício</TabsTrigger>
          <TabsTrigger value="evolucao">Evolução</TabsTrigger>
        </TabsList>
        <TabsContent value="tempo">
          <Chart
            kind="bar"
            title="Tempo na última tentativa x referência"
            description="F é fixação, R é revisão e D é desafio. Barras abaixo da referência indicam bom ritmo."
            data={tempos}
            categoryKey="exercicio"
            series={[
              { key: "tempo", label: "Seu tempo" },
              { key: "referencia", label: "Referência" },
            ]}
            unit="s"
          />
        </TabsContent>
        <TabsContent value="evolucao">
          {evolucao.length < 2 ? (
            <p className="text-ink-soft">Faça mais uma série para ver a evolução do acerto.</p>
          ) : (
            <Chart
              kind="line"
              title="Acerto por sessão"
              description="Cada ponto é uma série iniciada nesta página."
              data={evolucao}
              categoryKey="sessao"
              series={[{ key: "acerto", label: "Acerto" }]}
              unit="%"
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
