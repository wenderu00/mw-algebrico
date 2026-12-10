"use client";

import { ArrowRight, Lock, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { formatarRitmo, descreverRitmo, ordemSeries } from "@/components/desempenho/formatos";
import { ExercicioAtual } from "@/components/praticar/exercicio-atual";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { CodeComment } from "@/components/ui/code-comment";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { conceitoPorSlug } from "@/content";
import { series, type Conceito, type Exercicio, type Serie } from "@/content/tipos";
import { novaSessaoId, useHidratado, usePreferencias, useTentativas } from "@/lib/desempenho/armazenamento";
import { useCronometro } from "@/lib/desempenho/cronometro";
import {
  classificar,
  desafioLiberado,
  formatarPct,
  formatarTempo,
  resumir,
  sessoes,
} from "@/lib/desempenho/metricas";
import type { Tentativa } from "@/lib/desempenho/tipos";

type Fase = "inicio" | "exercicio" | "fim";

/** Um exercício da série: com a tentativa registrada, ou null se foi pulado. */
type Feito = { exercicio: Exercicio; tentativa: Tentativa | null };

function embaralhar<T>(itens: T[]): T[] {
  const copia = [...itens];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function exerciciosDaSerie(conceito: Conceito, serie: Serie) {
  return conceito.exercicios.filter((e) => e.serie === serie);
}

function quantosNaSerie(total: number, porSerie: number) {
  return porSerie > 0 ? Math.min(porSerie, total) : total;
}

export function Praticar({ slug }: { slug: string }) {
  const conceito = conceitoPorSlug(slug);
  const preferencias = usePreferencias();
  const cronometro = useCronometro();

  const [fase, setFase] = useState<Fase>("inicio");
  const [serie, setSerie] = useState<Serie>("fixacao");
  const [lista, setLista] = useState<Exercicio[]>([]);
  const [indice, setIndice] = useState(0);
  const [sessaoId, setSessaoId] = useState("");
  const [feitos, setFeitos] = useState<Feito[]>([]);

  if (!conceito) return null;

  function comecar(s: Serie) {
    if (!conceito) return;
    const todos = exerciciosDaSerie(conceito, s);
    const n = quantosNaSerie(todos.length, preferencias.exerciciosPorSerie);
    setSerie(s);
    setLista(n < todos.length ? embaralhar(todos).slice(0, n) : todos);
    setIndice(0);
    setFeitos([]);
    setSessaoId(novaSessaoId());
    setFase("exercicio");
    cronometro.zerar();
    cronometro.iniciar();
  }

  function concluir(itens: Feito[]) {
    cronometro.zerar();
    setFase("fim");
    const respondidos = itens.flatMap((f) => (f.tentativa ? [f.tentativa] : []));
    const r = resumir(respondidos);
    toast({
      title: `Série de ${series[serie].nome.toLowerCase()} concluída`,
      description: r.total > 0 ? `${formatarPct(r.acertoPct)} de acerto em ${r.total} exercícios.` : "Nenhuma resposta registrada.",
      tone: "success",
    });
  }

  function avancar(feito: Feito) {
    const proximos = [...feitos, feito];
    setFeitos(proximos);
    if (indice + 1 >= lista.length) {
      concluir(proximos);
      return;
    }
    setIndice(indice + 1);
    cronometro.zerar();
    cronometro.iniciar();
  }

  if (fase === "inicio") return <EscolherSerie conceito={conceito} porSerie={preferencias.exerciciosPorSerie} onComecar={comecar} />;

  if (fase === "fim")
    return (
      <ResumoSerie
        conceito={conceito}
        serie={serie}
        feitos={feitos}
        onRefazer={() => comecar(serie)}
        onComecar={comecar}
        onEscolher={() => setFase("inicio")}
      />
    );

  const exercicio = lista[indice];
  return (
    <ExercicioAtual
      key={`${sessaoId}-${indice}`}
      conceito={conceito}
      exercicio={exercicio}
      rotulo={series[serie].nome}
      textoFim="Ver resultado da série"
      sessaoId={sessaoId}
      posicao={indice + 1}
      total={lista.length}
      ultimo={indice + 1 >= lista.length}
      ms={cronometro.ms}
      mostrarCronometro={preferencias.mostrarCronometro}
      parar={cronometro.parar}
      onProximo={(tentativa) => avancar({ exercicio, tentativa })}
      onPular={() => avancar({ exercicio, tentativa: null })}
    />
  );
}

/* ------------------------------------------------------------------ */

function EscolherSerie({ conceito, porSerie, onComecar }: { conceito: Conceito; porSerie: number; onComecar: (s: Serie) => void }) {
  const tentativas = useTentativas();
  const hidratado = useHidratado();
  const doConceito = tentativas.filter((t) => t.conceito === conceito.slug);
  const liberado = desafioLiberado(conceito.slug, tentativas);
  const historico = sessoes(doConceito);

  return (
    <section aria-labelledby="praticar-titulo" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 id="praticar-titulo" className="font-display text-display-sm font-extrabold text-ink">
          Escolha uma série
        </h2>
        <p className="max-w-measure text-ink-soft">
          Cada exercício é cronometrado. No fim da série você vê o acerto, o ritmo e o que fazer em seguida.
        </p>
      </div>
      <ul className="grid gap-4 md:grid-cols-3">
        {ordemSeries.map((s) => {
          const todos = exerciciosDaSerie(conceito, s);
          if (todos.length === 0) return null;
          const n = quantosNaSerie(todos.length, porSerie);
          const refTotalMs = (todos.reduce((soma, e) => soma + e.tempoReferenciaSeg, 0) / todos.length) * n * 1000;
          const ultima = [...historico].reverse().find((sessao) => sessao.serie === s);
          const c = ultima ? classificar(ultima.resumo) : null;
          const bloqueado = s === "desafio" && !liberado;
          return (
            <li key={s}>
              <Card className="h-full gap-4">
                <CardHeader>
                  <CardTitle as="h3">{series[s].nome}</CardTitle>
                  <CardDescription>{series[s].descricao}</CardDescription>
                </CardHeader>
                <CardContent className="mt-auto gap-3">
                  <p className="font-mono text-mono-xs text-ink-muted">
                    {n} {n === 1 ? "exercício" : "exercícios"} · cerca de {formatarTempo(refTotalMs)}
                  </p>
                  {!hidratado ? (
                    <Skeleton className="h-6 w-32" />
                  ) : c && ultima ? (
                    <p className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                      Última vez:
                      <Badge tone={c.tom}>
                        {c.rotulo} · {formatarPct(ultima.resumo.acertoPct)}
                      </Badge>
                    </p>
                  ) : (
                    <Badge>Ainda não feita</Badge>
                  )}
                  {hidratado && bloqueado && (
                    <p className="flex items-start gap-2 text-sm text-ink-muted">
                      <Lock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                      Acerte 70% da fixação, com ao menos 3 exercícios feitos, para liberar.
                    </p>
                  )}
                </CardContent>
                <CardFooter>
                  <Button
                    variant={s === "fixacao" ? "primary" : "secondary"}
                    disabled={!hidratado || bloqueado}
                    onClick={() => onComecar(s)}
                    aria-label={`Começar série de ${series[s].nome.toLowerCase()}`}
                  >
                    Começar série
                  </Button>
                </CardFooter>
              </Card>
            </li>
          );
        })}
      </ul>
      {porSerie > 0 && <CodeComment>cada série sorteia até {porSerie} exercícios (ajuste nas preferências)</CodeComment>}
    </section>
  );
}

/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */

type ResumoSerieProps = {
  conceito: Conceito;
  serie: Serie;
  feitos: Feito[];
  onRefazer: () => void;
  onComecar: (s: Serie) => void;
  onEscolher: () => void;
};

function ResumoSerie({ conceito, serie, feitos, onRefazer, onComecar, onEscolher }: ResumoSerieProps) {
  const tentativas = useTentativas();
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const respondidos = feitos.flatMap((f) => (f.tentativa ? [f.tentativa] : []));
  const r = resumir(respondidos);
  const c = classificar(r);
  const proxima = ordemSeries[ordemSeries.indexOf(serie) + 1];
  const proximaDisponivel =
    proxima && exerciciosDaSerie(conceito, proxima).length > 0 && (proxima !== "desafio" || desafioLiberado(conceito.slug, tentativas));
  const prerequisitos = conceito.prerequisitos.map((s) => ({ slug: s, titulo: conceitoPorSlug(s)?.titulo ?? s }));

  useEffect(() => {
    tituloRef.current?.focus();
  }, []);

  return (
    <section aria-labelledby="resumo-serie" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <CodeComment>série de {series[serie].nome.toLowerCase()} concluída</CodeComment>
        <h2 id="resumo-serie" ref={tituloRef} tabIndex={-1} className="rounded-mark font-display text-display-sm font-extrabold text-ink">
          Como você foi
        </h2>
      </div>

      {r.total === 0 ? (
        <Alert title="Nenhuma resposta registrada">Você pulou todos os exercícios. Refaça a série quando quiser.</Alert>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Acerto" value={formatarPct(r.acertoPct)} detail={`${r.acertos} de ${r.total} exercícios`} />
            <StatCard label="Tempo médio" value={formatarTempo(r.tempoMedioMs)} detail="por exercício" />
            <StatCard label="Ritmo" value={formatarRitmo(r.ritmo)} detail={descreverRitmo(r.ritmo)} />
          </div>
          {c && (
            <Alert tone={c.tom} title={c.rotulo}>
              {c.recomendacao}
            </Alert>
          )}
        </>
      )}

      <div className="flex flex-wrap gap-3">
        <Button onClick={onRefazer}>
          <RotateCcw aria-hidden="true" />
          Refazer série
        </Button>
        {proximaDisponivel && (
          <Button variant="secondary" onClick={() => onComecar(proxima)}>
            Ir para {series[proxima].nome.toLowerCase()}
            <ArrowRight aria-hidden="true" />
          </Button>
        )}
        <Button variant="ghost" onClick={onEscolher}>
          Escolher outra série
        </Button>
      </div>

      <div className="flex flex-col gap-2 text-sm text-ink-soft">
        <p>
          Quer rever a teoria?{" "}
          <Link href="#entender" className="text-accent-text underline underline-offset-4">
            Voltar para Entender
          </Link>
        </p>
        {prerequisitos.length > 0 && (
          <p>
            Pré-requisitos:{" "}
            {prerequisitos.map((p, i) => (
              <span key={p.slug}>
                {i > 0 && ", "}
                <Link href={`/conceitos/${p.slug}/`} className="text-accent-text underline underline-offset-4">
                  {p.titulo}
                </Link>
              </span>
            ))}
          </p>
        )}
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nº</TableHead>
            <TableHead>Resultado</TableHead>
            <TableHead className="text-right">Tempo</TableHead>
            <TableHead className="text-right">Referência</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {feitos.map((f, i) => (
            <TableRow key={f.exercicio.id}>
              <TableCell className="font-mono text-mono-sm">{i + 1}</TableCell>
              <TableCell>
                {f.tentativa === null ? (
                  <Badge>Pulado</Badge>
                ) : f.tentativa.acertou ? (
                  <Badge tone="success">Acertou</Badge>
                ) : (
                  <Badge tone="danger">Errou</Badge>
                )}
              </TableCell>
              <TableCell className="text-right font-mono text-mono-sm">{f.tentativa ? formatarTempo(f.tentativa.tempoMs) : "sem dados"}</TableCell>
              <TableCell className="text-right font-mono text-mono-sm">{formatarTempo(f.exercicio.tempoReferenciaSeg * 1000)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  );
}
