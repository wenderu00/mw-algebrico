"use client";

import { ArrowRight, BookOpen, Lock, RotateCcw, SkipForward, Timer } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

import { formatarRitmo, descreverRitmo, ordemSeries } from "@/components/desempenho/formatos";
import { RichText, Tex } from "@/components/math/tex";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { CodeComment } from "@/components/ui/code-comment";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { conceitoPorSlug } from "@/content";
import { series, type Conceito, type Exercicio, type Serie } from "@/content/tipos";
import {
  novaSessaoId,
  registrarTentativa,
  useHidratado,
  usePreferencias,
  useTentativas,
} from "@/lib/desempenho/armazenamento";
import { corrigir, respostaValida } from "@/lib/desempenho/correcao";
import { useCronometro } from "@/lib/desempenho/cronometro";
import {
  classificar,
  desafioLiberado,
  formatarPct,
  formatarRelogio,
  formatarTempo,
  resumir,
  sessoes,
} from "@/lib/desempenho/metricas";
import type { Tentativa } from "@/lib/desempenho/tipos";
import { cn } from "@/lib/utils";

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
      serie={serie}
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

type ExercicioAtualProps = {
  conceito: Conceito;
  exercicio: Exercicio;
  serie: Serie;
  sessaoId: string;
  posicao: number;
  total: number;
  ultimo: boolean;
  ms: number;
  mostrarCronometro: boolean;
  parar: () => number;
  onProximo: (t: Tentativa) => void;
  onPular: () => void;
};

function ExercicioAtual({
  conceito,
  exercicio,
  serie,
  sessaoId,
  posicao,
  total,
  ultimo,
  ms,
  mostrarCronometro,
  parar,
  onProximo,
  onPular,
}: ExercicioAtualProps) {
  const id = useId();
  const enunciadoId = `${id}-enunciado`;
  const enunciadoRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const [resposta, setResposta] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<Tentativa | null>(null);

  useEffect(() => {
    enunciadoRef.current?.focus();
  }, []);

  useEffect(() => {
    if (resultado) feedbackRef.current?.focus();
  }, [resultado]);

  const refMs = exercicio.tempoReferenciaSeg * 1000;

  function confirmar(e?: FormEvent) {
    e?.preventDefault();
    if (resultado) return;
    if (!respostaValida(exercicio, resposta)) {
      setErro(
        exercicio.tipo === "multipla"
          ? "Escolha uma alternativa para confirmar."
          : "Não deu para ler a resposta. Escreva só números, como 5, 2,5 ou -3/2.",
      );
      return;
    }
    const tempoMs = Math.round(parar());
    const tentativa: Tentativa = {
      exercicioId: exercicio.id,
      conceito: conceito.slug,
      serie,
      acertou: corrigir(exercicio, resposta),
      tempoMs,
      tempoRefMs: refMs,
      respostaDada: resposta.trim(),
      data: new Date().toISOString(),
      sessaoId,
    };
    registrarTentativa(tentativa);
    setResultado(tentativa);
  }

  function escolher(valor: string) {
    if (resultado) return;
    setResposta(valor);
    setErro(null);
  }

  function aoTeclar(e: KeyboardEvent<HTMLFormElement>) {
    if (resultado || e.altKey || e.ctrlKey || e.metaKey) return;
    const alvo = e.target as HTMLElement;
    if (exercicio.tipo === "multipla" && /^[1-5]$/.test(e.key) && alvo.tagName !== "INPUT") {
      const i = Number(e.key) - 1;
      if (i < exercicio.opcoes.length) {
        e.preventDefault();
        escolher(String(i));
      }
      return;
    }
    if (e.key === "Enter" && (alvo.getAttribute("role") === "radio" || alvo === enunciadoRef.current)) {
      e.preventDefault();
      confirmar();
    }
  }

  function aoTeclarFeedback(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Enter" && e.target === feedbackRef.current && resultado) {
      e.preventDefault();
      onProximo(resultado);
    }
  }

  const dentroDoTempo = resultado ? resultado.tempoMs <= refMs : false;

  return (
    <section aria-label={`Série de ${series[serie].nome.toLowerCase()}`} className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-4">
        <Progress
          className="flex-1"
          value={posicao}
          max={total}
          label={`${series[serie].nome}: exercício ${posicao} de ${total}`}
          size="sm"
        />
        {mostrarCronometro && (
          <Tooltip>
            <TooltipTrigger asChild>
              <span tabIndex={0} className="flex items-center gap-1.5 rounded-mark font-mono text-mono-sm text-ink-muted tabular-nums">
                <Timer aria-hidden="true" className="size-4" />
                <span className="sr-only">Tempo neste exercício: </span>
                {formatarRelogio(resultado ? resultado.tempoMs : ms)}
              </span>
            </TooltipTrigger>
            <TooltipContent>O cronômetro pausa quando você sai da aba.</TooltipContent>
          </Tooltip>
        )}
      </div>

      <form onSubmit={confirmar} onKeyDown={aoTeclar} className="flex flex-col gap-6" noValidate>
        <div
          ref={enunciadoRef}
          id={enunciadoId}
          tabIndex={-1}
          className="rounded-mark text-lead text-ink focus-visible:outline-offset-4"
        >
          <RichText as="p" text={exercicio.enunciado} />
        </div>

        {exercicio.tipo === "multipla" ? (
          <div className="flex flex-col gap-2">
            <RadioGroup
              value={resposta}
              onValueChange={escolher}
              disabled={!!resultado}
              aria-labelledby={enunciadoId}
              aria-invalid={erro ? true : undefined}
              aria-describedby={erro ? `${id}-erro` : undefined}
              className="gap-2"
            >
              {exercicio.opcoes.map((opcao, i) => {
                const itemId = `${id}-opcao-${i}`;
                const certa = !!resultado && i === exercicio.correta;
                const errada = !!resultado && String(i) === resposta && !resultado.acertou;
                return (
                  <div
                    key={i}
                    className={cn(
                      "flex items-center gap-3 rounded-control border border-line px-4 py-3 transition-colors duration-fast has-data-[state=checked]:border-accent-line",
                      certa && "border-success-text bg-success-soft has-data-[state=checked]:border-success-text",
                      errada && "border-danger-text bg-danger-soft has-data-[state=checked]:border-danger-text",
                    )}
                  >
                    <RadioGroupItem id={itemId} value={String(i)} />
                    <Label htmlFor={itemId} className="flex-1 cursor-pointer gap-3 text-base leading-normal font-normal">
                      <Kbd aria-hidden="true">{i + 1}</Kbd>
                      <RichText text={opcao} />
                    </Label>
                  </div>
                );
              })}
            </RadioGroup>
            {erro && (
              <p id={`${id}-erro`} role="alert" className="text-sm text-danger-text">
                {erro}
              </p>
            )}
            {!resultado && <CodeComment>teclas 1 a {Math.min(5, exercicio.opcoes.length)} escolhem, Enter confirma</CodeComment>}
          </div>
        ) : (
          <FormField label={exercicio.rotulo} description="Use fração como -3/2 e separe valores com ;" error={erro ?? undefined} className="max-w-sm">
            <Input
              value={resposta}
              onChange={(e) => {
                setResposta(e.target.value);
                setErro(null);
              }}
              readOnly={!!resultado}
              autoComplete="off"
              spellCheck={false}
              className="font-mono"
            />
          </FormField>
        )}

        {!resultado && (
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit">Confirmar resposta</Button>
            <Button type="button" variant="ghost" onClick={onPular}>
              <SkipForward aria-hidden="true" />
              Pular
            </Button>
          </div>
        )}
      </form>

      <div aria-live="polite">
        {resultado && (
          <div ref={feedbackRef} tabIndex={-1} onKeyDown={aoTeclarFeedback} className="flex flex-col gap-4 rounded-control focus-visible:outline-offset-4">
            <Alert tone={resultado.acertou ? "success" : "danger"} title={resultado.acertou ? "Resposta certa" : "Resposta errada"}>
              <p>
                Você levou {formatarTempo(resultado.tempoMs)}. Referência: {formatarTempo(refMs)},{" "}
                {dentroDoTempo ? "dentro do tempo" : "acima do tempo"}.
              </p>
              {!resultado.acertou && (
                <p>
                  {exercicio.tipo === "multipla" ? (
                    <>
                      Alternativa certa: <RichText text={exercicio.opcoes[exercicio.correta]} />
                    </>
                  ) : (
                    <>
                      Resposta certa: <span className="font-mono">{exercicio.resposta}</span>
                    </>
                  )}
                </p>
              )}
            </Alert>

            <Collapsible>
              <CollapsibleTrigger asChild>
                <Button variant="secondary" size="sm" className="w-fit">
                  <BookOpen aria-hidden="true" />
                  Ver resolução
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <ol className="mt-4 flex flex-col gap-3 border-l border-line pl-4">
                  {exercicio.resolucao.map((passo, i) => (
                    <li key={i} className="flex flex-col gap-1">
                      <RichText as="p" text={passo.explicacao} className="text-ink-soft" />
                      {passo.conta && <Tex display>{passo.conta}</Tex>}
                    </li>
                  ))}
                </ol>
              </CollapsibleContent>
            </Collapsible>

            <Button className="w-fit" onClick={() => onProximo(resultado)}>
              {ultimo ? "Ver resultado da série" : "Próximo exercício"}
              <ArrowRight aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}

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
