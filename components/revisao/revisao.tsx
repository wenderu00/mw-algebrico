"use client";

import { ArrowRight, CalendarClock, ChartColumn, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { formatarDataTexto } from "@/components/desempenho/formatos";
import { ExercicioAtual } from "@/components/praticar/exercicio-atual";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CodeComment } from "@/components/ui/code-comment";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { conceitoPorSlug, exercicioPorId } from "@/content";
import { novaSessaoId, useHidratado, usePreferencias, useTentativas } from "@/lib/desempenho/armazenamento";
import { useCronometro } from "@/lib/desempenho/cronometro";
import { formatarPct, resumir } from "@/lib/desempenho/metricas";
import { filaDeRevisao, intervalosDias, type ItemRevisao } from "@/lib/desempenho/revisao";
import type { Tentativa } from "@/lib/desempenho/tipos";

type Fase = "inicio" | "exercicio" | "fim";

const motivoRotulo = { erro: "Errou", lento: "Acertou, mas lento" } as const;

/** Só os itens cujo exercício ainda existe no conteúdo (um backup antigo pode ter ids removidos). */
function validos(itens: ItemRevisao[]) {
  return itens.filter((i) => exercicioPorId(i.exercicioId));
}

export function Revisao() {
  const hidratado = useHidratado();
  const tentativas = useTentativas();
  const preferencias = usePreferencias();
  const cronometro = useCronometro();
  const [agora, setAgora] = useState(() => new Date());
  const [fase, setFase] = useState<Fase>("inicio");
  const [lista, setLista] = useState<ItemRevisao[]>([]);
  const [indice, setIndice] = useState(0);
  const [sessaoId, setSessaoId] = useState("");
  const [feitos, setFeitos] = useState<Tentativa[]>([]);

  if (!hidratado) {
    return (
      <div aria-busy="true" className="flex flex-col gap-6">
        <span className="sr-only" role="status">
          Carregando sua fila de revisão
        </span>
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-28 rounded-card" />
          ))}
        </div>
      </div>
    );
  }

  const fila = filaDeRevisao(tentativas, agora);
  const pendentes = validos(fila.pendentes);
  const agendadas = validos(fila.agendadas);

  function comecar() {
    setLista(pendentes);
    setIndice(0);
    setFeitos([]);
    setSessaoId(novaSessaoId());
    setFase("exercicio");
    cronometro.zerar();
    cronometro.iniciar();
  }

  function avancar(t: Tentativa | null) {
    const proximos = t ? [...feitos, t] : feitos;
    setFeitos(proximos);
    if (indice + 1 >= lista.length) {
      cronometro.zerar();
      setAgora(new Date());
      setFase("fim");
      return;
    }
    setIndice(indice + 1);
    cronometro.zerar();
    cronometro.iniciar();
  }

  if (fase === "exercicio") {
    const item = lista[indice];
    const achado = exercicioPorId(item.exercicioId)!;
    return (
      <ExercicioAtual
        key={`${sessaoId}-${indice}`}
        conceito={achado.conceito}
        exercicio={achado.exercicio}
        rotulo="Revisão de erros"
        origem="revisao"
        textoFim="Ver resultado da revisão"
        sessaoId={sessaoId}
        posicao={indice + 1}
        total={lista.length}
        ultimo={indice + 1 >= lista.length}
        ms={cronometro.ms}
        mostrarCronometro={preferencias.mostrarCronometro}
        parar={cronometro.parar}
        onProximo={avancar}
        onPular={() => avancar(null)}
      />
    );
  }

  if (fase === "fim") return <ResultadoRevisao feitos={feitos} restantes={pendentes.length} onVoltar={() => setFase("inicio")} />;

  const proxima = agendadas[0];
  const porMotivo = { erro: pendentes.filter((i) => i.motivo === "erro").length, lento: pendentes.filter((i) => i.motivo === "lento").length };

  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Para revisar agora"
          value={String(pendentes.length)}
          detail={`${porMotivo.erro} por erro, ${porMotivo.lento} por lentidão`}
          tone={pendentes.length > 0 ? "warning" : "success"}
        />
        <StatCard label="Agendadas" value={String(agendadas.length)} detail={proxima ? `próxima em ${formatarDataTexto(proxima.vence)}` : "nenhuma por vir"} />
        <StatCard label="Intervalos" value={intervalosDias.slice(1).join(", ") + " dias"} detail="cada acerto no ritmo empurra a próxima revisão" />
      </div>

      {pendentes.length === 0 ? (
        <EmptyState
          headingLevel="h2"
          icon={<CalendarClock aria-hidden="true" />}
          comment="fila em dia"
          title="Nada para revisar agora"
          description={
            agendadas.length > 0
              ? `Você tem ${agendadas.length} ${agendadas.length === 1 ? "exercício agendado" : "exercícios agendados"}. Volte em ${formatarDataTexto(proxima.vence)}.`
              : "Erros e acertos lentos entram aqui sozinhos. Pratique um conceito ou faça um simulado."
          }
          actions={
            <Button asChild variant="secondary">
              <Link href="/simulado/">Fazer um simulado</Link>
            </Button>
          }
        />
      ) : (
        <section aria-labelledby="fila-titulo" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="fila-titulo" className="font-display text-display-sm font-extrabold text-ink">
              Sua fila
            </h2>
            <Button onClick={comecar}>
              <RotateCcw aria-hidden="true" />
              Começar revisão ({pendentes.length})
            </Button>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Conceito</TableHead>
                <TableHead>Motivo</TableHead>
                <TableHead className="text-right">Etapa</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pendentes.map((i) => (
                <TableRow key={i.exercicioId}>
                  <TableCell>{conceitoPorSlug(i.conceito)?.titulo ?? i.conceito}</TableCell>
                  <TableCell>
                    <Badge tone={i.motivo === "erro" ? "danger" : "info"}>{motivoRotulo[i.motivo]}</Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono text-mono-sm">
                    {i.caixa + 1} de {intervalosDias.length}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <CodeComment>um exercício sai da fila depois de {intervalosDias.length} acertos no ritmo, com dias de intervalo</CodeComment>
        </section>
      )}
    </div>
  );
}

function ResultadoRevisao({ feitos, restantes, onVoltar }: { feitos: Tentativa[]; restantes: number; onVoltar: () => void }) {
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const r = resumir(feitos);

  useEffect(() => {
    tituloRef.current?.focus();
  }, []);

  return (
    <section aria-labelledby="resultado-revisao" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <CodeComment>revisão concluída</CodeComment>
        <h2 id="resultado-revisao" ref={tituloRef} tabIndex={-1} className="rounded-mark font-display text-display-sm font-extrabold text-ink">
          Como foi a revisão
        </h2>
      </div>
      {r.total === 0 ? (
        <Alert title="Nenhuma resposta registrada">Você pulou todos os exercícios. Eles continuam na fila.</Alert>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <StatCard label="Acerto" value={formatarPct(r.acertoPct)} detail={`${r.acertos} de ${r.total} exercícios`} />
            <StatCard label="Na fila agora" value={String(restantes)} detail="erros e lentos voltam para o começo da fila" />
          </div>
          <Alert tone={r.acertos === r.total ? "success" : "info"} title={r.acertos === r.total ? "Tudo certo" : "Continue no ritmo"}>
            Os acertos no tempo sobem de etapa e voltam em alguns dias. Os erros ficam disponíveis para revisar de novo.
          </Alert>
        </>
      )}
      <div className="flex flex-wrap gap-3">
        <Button onClick={onVoltar}>
          Ver a fila
          <ArrowRight aria-hidden="true" />
        </Button>
        <Button asChild variant="ghost">
          <Link href="/desempenho/">
            <ChartColumn aria-hidden="true" />
            Ver desempenho
          </Link>
        </Button>
      </div>
    </section>
  );
}
