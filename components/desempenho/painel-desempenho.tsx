"use client";

import { ChartColumn, Lightbulb, Target } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { chaveDia, diaDaChave, formatarDataCurta, formatarRitmo } from "@/components/desempenho/formatos";
import { HistoricoEstudo } from "@/components/desempenho/historico-estudo";
import { TabelaTentativas } from "@/components/desempenho/tabela-tentativas";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Chart } from "@/components/ui/chart";
import { Combobox } from "@/components/ui/combobox";
import { DateRangePicker, type DateRange } from "@/components/ui/date-picker";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField } from "@/components/ui/form-field";
import { Meter } from "@/components/ui/meter";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { conceitoPorSlug, conceitos, conceitosDoBloco, exercicioPorId, totalExercicios } from "@/content";
import { blocos, type Bloco } from "@/content/tipos";
import { useHidratado, useTentativas } from "@/lib/desempenho/armazenamento";
import {
  agrupar,
  classificar,
  distribuicaoRitmo,
  formatarPct,
  formatarTempo,
  origemDe,
  origemRotulo,
  prerequisitosFracos,
  resumir,
  statusDoConceito,
  statusRotulo,
  ultimasPorExercicio,
  type Classe,
} from "@/lib/desempenho/metricas";
import type { Origem, Tentativa } from "@/lib/desempenho/tipos";

/** Ordem de gravidade para os pontos de atenção. Domínio fica de fora. */
const gravidade: Partial<Record<Classe, number>> = { revisar: 0, impreciso: 1, lento: 2 };

function noPeriodo(t: Tentativa, periodo: DateRange | null) {
  if (!periodo?.from) return true;
  const inicio = new Date(periodo.from);
  inicio.setHours(0, 0, 0, 0);
  const fim = new Date(periodo.to ?? periodo.from);
  fim.setHours(23, 59, 59, 999);
  const d = new Date(t.data);
  return d >= inicio && d <= fim;
}

export function PainelDesempenho() {
  const hidratado = useHidratado();
  const todas = useTentativas();
  const [periodo, setPeriodo] = useState<DateRange | null>(null);
  const [conceitoFiltro, setConceitoFiltro] = useState("");
  const [origemFiltro, setOrigemFiltro] = useState<Origem | "todas">("todas");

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
        <Skeleton className="h-72 rounded-card" />
      </div>
    );
  }

  if (todas.length === 0) {
    return (
      <EmptyState
        icon={<ChartColumn aria-hidden="true" />}
        comment="nenhuma resposta ainda"
        title="Seu painel começa na primeira resposta"
        description="Escolha um conceito, resolva uma série e volte aqui para ver acerto, ritmo e o que revisar."
        actions={
          <Button asChild>
            <Link href="/conceitos/">Ver conceitos</Link>
          </Button>
        }
      />
    );
  }

  const tentativas = todas.filter(
    (t) => noPeriodo(t, periodo) && (!conceitoFiltro || t.conceito === conceitoFiltro) && (origemFiltro === "todas" || origemDe(t) === origemFiltro),
  );
  const filtrando = !!periodo?.from || !!conceitoFiltro || origemFiltro !== "todas";
  const comDados = conceitos.filter((c) => todas.some((t) => t.conceito === c.slug));

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
        <FormField label="Período" className="sm:w-72">
          <DateRangePicker value={periodo} onValueChange={setPeriodo} clearable numberOfMonths={1} toDate={new Date()} />
        </FormField>
        <FormField label="Conceito" className="sm:w-72">
          <Combobox
            options={comDados.map((c) => ({ value: c.slug, label: c.titulo }))}
            value={conceitoFiltro}
            onValueChange={setConceitoFiltro}
            placeholder="Todos os conceitos"
            searchPlaceholder="Buscar conceito"
            emptyText="Nenhum conceito encontrado"
          />
        </FormField>
        <FormField label="Origem">
          <ToggleGroup
            type="single"
            aria-label="Filtrar por origem da resposta"
            value={origemFiltro}
            onValueChange={(v: string) => v && setOrigemFiltro(v as Origem | "todas")}
            className="max-w-full overflow-x-auto"
          >
            <ToggleGroupItem value="todas">Todas</ToggleGroupItem>
            {(Object.keys(origemRotulo) as Origem[]).map((o) => (
              <ToggleGroupItem key={o} value={o}>
                {origemRotulo[o]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </FormField>
        {filtrando && (
          <Button
            variant="ghost"
            onClick={() => {
              setPeriodo(null);
              setConceitoFiltro("");
              setOrigemFiltro("todas");
            }}
          >
            Limpar filtros
          </Button>
        )}
      </div>

      {tentativas.length === 0 ? (
        <EmptyState
          headingLevel="h2"
          comment="filtro sem resultados"
          title="Nenhuma resposta neste filtro"
          description="Amplie o período ou escolha outro conceito."
        />
      ) : (
        <Conteudo tentativas={tentativas} todas={todas} />
      )}
    </div>
  );
}

/** `todas` (sem filtro) decide o domínio dos pré-requisitos, que não depende do período escolhido. */
function Conteudo({ tentativas, todas }: { tentativas: Tentativa[]; todas: Tentativa[] }) {
  const ultimas = ultimasPorExercicio(tentativas);
  const geral = resumir(ultimas);
  const status = conceitos.map((c) => ({ conceito: c, status: statusDoConceito(c.slug, tentativas) }));
  const dominados = status.filter((s) => s.status === "dominado").length;

  const porConceito = conceitos
    .map((c) => {
      const r = resumir(ultimas.filter((t) => t.conceito === c.slug));
      return { conceito: c, resumo: r, classe: classificar(r) };
    })
    .filter((x) => x.resumo.total > 0);

  const atencao = porConceito
    .filter((x) => x.classe && gravidade[x.classe.classe] !== undefined)
    .sort(
      (a, b) =>
        (gravidade[a.classe!.classe] ?? 9) - (gravidade[b.classe!.classe] ?? 9) || (a.resumo.acertoPct ?? 0) - (b.resumo.acertoPct ?? 0),
    )
    .slice(0, 3);

  const dias = new Map<string, Tentativa[]>();
  for (const t of tentativas) {
    const k = chaveDia(t.data);
    dias.set(k, [...(dias.get(k) ?? []), t]);
  }
  const evolucao = [...dias.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, ts]) => {
      const r = resumir(ts);
      return { dia: formatarDataCurta(diaDaChave(k)), acerto: Math.round(r.acertoPct ?? 0), ritmo: Math.round((r.ritmo ?? 0) * 100) };
    });

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Acerto geral" value={formatarPct(geral.acertoPct)} detail="na última resposta de cada exercício" />
        <StatCard label="Tempo médio" value={formatarTempo(geral.tempoMedioMs)} detail={`ritmo ${formatarRitmo(geral.ritmo)} da referência`} />
        <StatCard
          label="Exercícios feitos"
          value={`${ultimas.length} de ${totalExercicios}`}
          progress={totalExercicios > 0 ? Math.round((ultimas.length / totalExercicios) * 100) : 0}
          progressLabel={`${ultimas.length} de ${totalExercicios} exercícios feitos`}
        />
        <StatCard
          label="Conceitos dominados"
          value={`${dominados} de ${conceitos.length}`}
          progress={Math.round((dominados / conceitos.length) * 100)}
          progressLabel={`${dominados} de ${conceitos.length} conceitos dominados`}
        />
      </div>

      <section aria-labelledby="pontos-atencao" className="flex flex-col gap-4">
        <h2 id="pontos-atencao" className="font-display text-display-sm font-extrabold text-ink">
          Pontos de atenção
        </h2>
        {atencao.length === 0 ? (
          <p className="text-ink-soft">Nada pede revisão agora. Siga a trilha.</p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-3">
            {atencao.map(({ conceito, resumo, classe }) => (
              <li key={conceito.slug}>
                <Card className="h-full gap-4 p-5">
                  <CardHeader>
                    <Badge tone={classe!.tom}>{classe!.rotulo}</Badge>
                    <CardTitle as="h3" className="text-lead">
                      {conceito.titulo}
                    </CardTitle>
                    <CardDescription className="text-sm">
                      {formatarPct(resumo.acertoPct)} de acerto, ritmo {formatarRitmo(resumo.ritmo)}.
                    </CardDescription>
                  </CardHeader>
                  <CausaProvavel prerequisitos={conceito.prerequisitos} todas={todas} />
                  <Button asChild variant="secondary" size="sm" className="mt-auto w-fit">
                    <Link href={`/conceitos/${conceito.slug}/#praticar`}>
                      <Target aria-hidden="true" />
                      Praticar {conceito.titulo.toLowerCase()}
                    </Link>
                  </Button>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Tabs defaultValue="geral">
        <TabsList aria-label="Detalhes do desempenho">
          <TabsTrigger value="geral">Visão geral</TabsTrigger>
          <TabsTrigger value="blocos">Por bloco</TabsTrigger>
          <TabsTrigger value="diagnostico">Diagnóstico</TabsTrigger>
          <TabsTrigger value="tentativas">Tentativas</TabsTrigger>
          <TabsTrigger value="historico">Histórico</TabsTrigger>
        </TabsList>

        <TabsContent value="geral" className="flex flex-col gap-10">
          <Chart
            kind="bar"
            title="Acerto por conceito"
            description="Última resposta de cada exercício."
            data={porConceito.map((x) => ({ conceito: x.conceito.titulo, acerto: Math.round(x.resumo.acertoPct ?? 0) }))}
            categoryKey="conceito"
            series={[{ key: "acerto", label: "Acerto" }]}
            unit="%"
          />
          {evolucao.length < 2 ? (
            <p className="text-ink-soft">Estude em mais um dia para ver a evolução.</p>
          ) : (
            <Chart
              kind="line"
              title="Evolução por dia"
              description="Ritmo em % do tempo de referência: abaixo de 100% é mais rápido que a referência."
              data={evolucao}
              categoryKey="dia"
              series={[
                { key: "acerto", label: "Acerto" },
                { key: "ritmo", label: "Ritmo" },
              ]}
              unit="%"
            />
          )}
        </TabsContent>

        <TabsContent value="blocos">
          <ul className="grid gap-6 sm:grid-cols-2">
            {(Object.keys(blocos) as Bloco[]).map((b) => {
              const doBloco = conceitosDoBloco(b);
              const slugs = new Set(doBloco.map((c) => c.slug));
              const total = doBloco.reduce((s, c) => s + c.exercicios.length, 0);
              const r = resumir(ultimas.filter((t) => slugs.has(t.conceito)));
              const dom = status.filter((s) => slugs.has(s.conceito.slug) && s.status === "dominado").length;
              return (
                <li key={b} className="flex flex-col gap-2">
                  <Meter
                    label={blocos[b].nome}
                    value={r.total}
                    max={Math.max(1, total)}
                    rate={
                      r.total > 0
                        ? `${formatarPct(r.acertoPct)} de acerto · ${dom} de ${doBloco.length} conceitos dominados`
                        : "nenhum exercício feito"
                    }
                  />
                  <p className="text-sm text-ink-muted">{blocos[b].descricao}</p>
                </li>
              );
            })}
          </ul>
        </TabsContent>

        <TabsContent value="diagnostico">
          <Diagnostico ultimas={ultimas} tentativas={tentativas} todas={todas} />
        </TabsContent>

        <TabsContent value="tentativas">
          <TabelaTentativas tentativas={tentativas} />
        </TabsContent>

        <TabsContent value="historico">
          <HistoricoEstudo tentativas={tentativas} />
        </TabsContent>
      </Tabs>
    </>
  );
}

/* ------------------------------------------------------------------ */

function CausaProvavel({ prerequisitos, todas }: { prerequisitos: string[]; todas: Tentativa[] }) {
  const [causa] = prerequisitosFracos(prerequisitos, todas);
  if (!causa) return null;
  const titulo = conceitoPorSlug(causa.slug)?.titulo ?? causa.slug;
  return (
    <p className="flex items-start gap-2 text-sm text-ink-soft">
      <Lightbulb aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning-text" />
      <span>
        Causa provável: o pré-requisito{" "}
        <Link href={`/conceitos/${causa.slug}/`} className="text-accent-text underline underline-offset-4">
          {titulo}
        </Link>{" "}
        {causa.status === "nao-iniciado" ? "ainda não foi estudado" : `está em estudo (${formatarPct(causa.resumo.acertoPct)} de acerto)`}.
      </span>
    </p>
  );
}

const rotuloNivel = { 1: "Nível 1", 2: "Nível 2", 3: "Nível 3" } as const;
const rotuloTipo = { multipla: "Múltipla escolha", numerica: "Resposta numérica" } as const;

function Diagnostico({ ultimas, tentativas, todas }: { ultimas: Tentativa[]; tentativas: Tentativa[]; todas: Tentativa[] }) {
  const meta = (t: Tentativa) => exercicioPorId(t.exercicioId)?.exercicio;
  const porNivel = agrupar(ultimas, (t) => meta(t)?.dificuldade, [1, 2, 3] as const).filter((x) => x.resumo.total > 0);
  const porTipo = agrupar(ultimas, (t) => meta(t)?.tipo, ["multipla", "numerica"] as const).filter((x) => x.resumo.total > 0);
  const porOrigem = agrupar(tentativas, origemDe, ["conceito", "simulado", "revisao"] as const).filter((x) => x.resumo.total > 0);
  const ritmo = distribuicaoRitmo(tentativas);

  const linha = (rotulo: string, r: ReturnType<typeof resumir>) => ({
    grupo: rotulo,
    acerto: Math.round(r.acertoPct ?? 0),
    ritmo: Math.round((r.ritmo ?? 0) * 100),
  });

  const estudados = conceitos.filter((c) => todas.some((t) => t.conceito === c.slug));
  const causas = estudados
    .map((c) => {
      const r = resumir(ultimasPorExercicio(todas.filter((t) => t.conceito === c.slug)));
      const cl = classificar(r);
      return { conceito: c, classe: cl, causas: cl && (cl.classe === "revisar" || cl.classe === "impreciso") ? prerequisitosFracos(c.prerequisitos, todas) : [] };
    })
    .filter((x) => x.causas.length > 0);

  return (
    <div className="flex flex-col gap-10">
      <p className="max-w-measure text-ink-soft">
        Acerto e ritmo cruzados com o tipo de questão. Ritmo em % do tempo de referência: abaixo de 100% é mais rápido que a referência.
      </p>
      <div className="grid gap-10 lg:grid-cols-2">
        <Chart
          kind="bar"
          title="Por dificuldade"
          description="Última resposta de cada exercício."
          data={porNivel.map((x) => linha(rotuloNivel[x.chave], x.resumo))}
          categoryKey="grupo"
          series={[
            { key: "acerto", label: "Acerto" },
            { key: "ritmo", label: "Ritmo" },
          ]}
          unit="%"
        />
        <Chart
          kind="bar"
          title="Por tipo de questão"
          description="Na numérica não há alternativa para eliminar: a conta precisa sair inteira."
          data={porTipo.map((x) => linha(rotuloTipo[x.chave], x.resumo))}
          categoryKey="grupo"
          series={[
            { key: "acerto", label: "Acerto" },
            { key: "ritmo", label: "Ritmo" },
          ]}
          unit="%"
        />
        <Chart
          kind="bar"
          title="Distribuição do tempo"
          description="Quantas respostas caem em cada faixa do tempo de referência, e quantas delas acertaram."
          data={ritmo.map((f) => ({ faixa: f.rotulo, respostas: f.total, acertos: f.acertos }))}
          categoryKey="faixa"
          series={[
            { key: "respostas", label: "Respostas" },
            { key: "acertos", label: "Acertos" },
          ]}
        />
        {porOrigem.length > 1 ? (
          <Chart
            kind="bar"
            title="Prática, simulado e revisão"
            description="Todas as respostas de cada origem. Se o simulado fica bem abaixo da prática, falta segurança fora do contexto do conceito."
            data={porOrigem.map((x) => linha(origemRotulo[x.chave], x.resumo))}
            categoryKey="grupo"
            series={[
              { key: "acerto", label: "Acerto" },
              { key: "ritmo", label: "Ritmo" },
            ]}
            unit="%"
          />
        ) : (
          <EmptyState
            headingLevel="h3"
            comment="só uma origem"
            title="Compare prática e prova"
            description="Faça um simulado ou uma revisão para comparar o acerto fora da página do conceito."
            actions={
              <Button asChild variant="secondary" size="sm">
                <Link href="/simulado/">Fazer um simulado</Link>
              </Button>
            }
          />
        )}
      </div>

      <section aria-labelledby="causas-titulo" className="flex flex-col gap-4">
        <h3 id="causas-titulo" className="font-display text-lead font-extrabold text-ink">
          Causas prováveis
        </h3>
        {causas.length === 0 ? (
          <p className="text-ink-soft">Nenhum conceito fraco com pré-requisito pendente. Bom sinal: a base está firme.</p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {causas.map(({ conceito, classe, causas: lista }) => (
              <li key={conceito.slug}>
                <Card className="h-full gap-3 p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={classe!.tom}>{classe!.rotulo}</Badge>
                    <span className="font-medium text-ink">{conceito.titulo}</span>
                  </div>
                  <p className="text-sm text-ink-soft">Antes de insistir aqui, firme:</p>
                  <ul className="flex flex-col gap-1 text-sm">
                    {lista.map((c) => (
                      <li key={c.slug} className="flex flex-wrap items-center gap-2">
                        <Link href={`/conceitos/${c.slug}/`} className="text-accent-text underline underline-offset-4">
                          {conceitoPorSlug(c.slug)?.titulo ?? c.slug}
                        </Link>
                        <span className="font-mono text-mono-xs text-ink-muted">
                          {statusRotulo[c.status].toLowerCase()}
                          {c.resumo.total > 0 ? ` · ${formatarPct(c.resumo.acertoPct)}` : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
