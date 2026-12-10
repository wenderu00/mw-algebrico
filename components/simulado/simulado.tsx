"use client";

import { ArrowLeft, ArrowRight, ClipboardCheck, Hourglass, RotateCcw, Send } from "lucide-react";
import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { formatarDataTabela, formatarRitmo } from "@/components/desempenho/formatos";
import { RichText } from "@/components/math/tex";
import { CampoResposta, mensagemInvalida, Resolucao } from "@/components/praticar/exercicio-atual";
import { Alert } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CodeComment } from "@/components/ui/code-comment";
import { FormField } from "@/components/ui/form-field";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ordemDosBlocos } from "@/components/catalogo/tipos";
import { conceitos } from "@/content";
import { blocos, type Bloco } from "@/content/tipos";
import { novaSessaoId, registrarTentativas, useHidratado, useTentativas } from "@/lib/desempenho/armazenamento";
import { corrigir, respostaValida } from "@/lib/desempenho/correcao";
import { useCronometro } from "@/lib/desempenho/cronometro";
import { classificar, desafioLiberado, formatarPct, formatarRelogio, formatarTempo, origemDe, resumir, sessoes } from "@/lib/desempenho/metricas";
import { montarSimulado, quantidadesSimulado, tempoLimiteMs, type QuestaoSimulado } from "@/lib/desempenho/simulado";
import type { Tentativa } from "@/lib/desempenho/tipos";
import { cn } from "@/lib/utils";

type Fase = "config" | "prova" | "resultado";

/** Relógio de parede, só para carimbar as respostas na entrega (chamado em evento ou efeito). */
const instanteAtual = () => Date.now();

type Prova = {
  sessaoId: string;
  questoes: QuestaoSimulado[];
  limiteMs: number;
};

type Entrega = {
  prova: Prova;
  respostas: string[];
  /** Uma por questão; null se ficou em branco ou ilegível. */
  tentativas: (Tentativa | null)[];
  usadoMs: number;
  porTempo: boolean;
};

export function Simulado() {
  const hidratado = useHidratado();
  const tentativas = useTentativas();
  const [fase, setFase] = useState<Fase>("config");
  const [prova, setProva] = useState<Prova | null>(null);
  const [entrega, setEntrega] = useState<Entrega | null>(null);

  if (!hidratado) {
    return (
      <div aria-busy="true" className="flex flex-col gap-6">
        <span className="sr-only" role="status">
          Carregando o simulado
        </span>
        <Skeleton className="h-64 rounded-card" />
      </div>
    );
  }

  function comecar(bs: Bloco[], quantidade: number) {
    const questoes = montarSimulado(conceitos, { blocos: bs, quantidade, desafioLiberado: (s) => desafioLiberado(s, tentativas) });
    setProva({ sessaoId: novaSessaoId(), questoes, limiteMs: tempoLimiteMs(questoes) });
    setEntrega(null);
    setFase("prova");
  }

  function entregar(e: Entrega) {
    registrarTentativas(e.tentativas.filter((t) => t !== null));
    setEntrega(e);
    setFase("resultado");
    const acertos = e.tentativas.filter((t) => t?.acertou).length;
    toast({
      title: e.porTempo ? "Tempo esgotado: prova entregue" : "Prova entregue",
      description: `${acertos} de ${e.prova.questoes.length} questões certas.`,
      tone: e.porTempo ? "warning" : "success",
    });
  }

  if (fase === "prova" && prova) return <ProvaEmAndamento prova={prova} onEntregar={entregar} />;
  if (fase === "resultado" && entrega) return <Resultado entrega={entrega} onNovo={() => setFase("config")} />;
  return <Configurar tentativas={tentativas} onComecar={comecar} />;
}

/* ------------------------------------------------------------------ */

function Configurar({ tentativas, onComecar }: { tentativas: Tentativa[]; onComecar: (bs: Bloco[], n: number) => void }) {
  const [escolhidos, setEscolhidos] = useState<Bloco[]>(["numeros", "aritmetica"]);
  const [quantidade, setQuantidade] = useState<number>(10);

  const previa = montarSimulado(conceitos, { blocos: escolhidos, quantidade, desafioLiberado: () => false }, () => 0.5);
  const disponiveis = conceitos.filter((c) => escolhidos.includes(c.bloco)).reduce((s, c) => s + c.exercicios.length, 0);
  const anteriores = sessoes(tentativas.filter((t) => origemDe(t) === "simulado")).reverse();

  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="config-titulo" className="flex flex-col gap-6">
        <h2 id="config-titulo" className="font-display text-display-sm font-extrabold text-ink">
          Monte a prova
        </h2>
        <FormField label="Blocos" description="As questões são sorteadas em rodízio entre os conceitos dos blocos escolhidos.">
          <ToggleGroup
            type="multiple"
            aria-label="Blocos do simulado"
            value={escolhidos}
            onValueChange={(v: string[]) => setEscolhidos(v as Bloco[])}
            className="max-w-full flex-wrap"
          >
            {ordemDosBlocos.map((b) => (
              <ToggleGroupItem key={b} value={b}>
                {blocos[b].nome}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </FormField>
        <FormField label="Questões">
          <ToggleGroup
            type="single"
            aria-label="Número de questões"
            value={String(quantidade)}
            onValueChange={(v: string) => v && setQuantidade(Number(v))}
          >
            {quantidadesSimulado.map((n) => (
              <ToggleGroupItem key={n} value={String(n)}>
                {n}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </FormField>
        <Alert title="Como funciona">
          Sem correção durante a prova, como num concurso: navegue entre as questões, deixe em branco se quiser e entregue no fim. O tempo total é a
          soma das referências das questões e a prova é entregue sozinha quando ele acaba.
        </Alert>
        <div className="flex flex-wrap items-center gap-4">
          <Button disabled={escolhidos.length === 0} onClick={() => onComecar(escolhidos, quantidade)}>
            <ClipboardCheck aria-hidden="true" />
            Começar simulado
          </Button>
          <CodeComment>
            {escolhidos.length === 0
              ? "escolha ao menos um bloco"
              : `${Math.min(quantidade, disponiveis)} questões · cerca de ${formatarTempo(tempoLimiteMs(previa))}`}
          </CodeComment>
        </div>
      </section>

      <section aria-labelledby="anteriores-titulo" className="flex flex-col gap-4">
        <h2 id="anteriores-titulo" className="font-display text-display-sm font-extrabold text-ink">
          Simulados anteriores
        </h2>
        {anteriores.length === 0 ? (
          <p className="text-ink-soft">Nenhum simulado feito ainda.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead className="text-right">Respondidas</TableHead>
                <TableHead className="text-right">Acerto</TableHead>
                <TableHead className="text-right">Ritmo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {anteriores.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>{formatarDataTabela(s.inicio)}</TableCell>
                  <TableCell className="text-right font-mono text-mono-sm">{s.resumo.total}</TableCell>
                  <TableCell className="text-right font-mono text-mono-sm">{formatarPct(s.resumo.acertoPct)}</TableCell>
                  <TableCell className="text-right font-mono text-mono-sm">{formatarRitmo(s.resumo.ritmo)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function ProvaEmAndamento({ prova, onEntregar }: { prova: Prova; onEntregar: (e: Entrega) => void }) {
  const total = prova.questoes.length;
  const cronometro = useCronometro();
  const [atual, setAtual] = useState(0);
  const [respostas, setRespostas] = useState<string[]>(() => Array(total).fill(""));
  const tempos = useRef<number[]>(Array(total).fill(0));
  const marca = useRef(0);
  const entregue = useRef(false);
  const enunciadoRef = useRef<HTMLDivElement>(null);

  const { iniciar, ler, parar } = cronometro;
  useEffect(() => {
    iniciar();
  }, [iniciar]);

  /** Soma ao tempo da questão atual o que passou desde que ela foi aberta. */
  function fecharQuestao() {
    const agora = ler();
    tempos.current[atual] += agora - marca.current;
    marca.current = agora;
  }

  function irPara(i: number) {
    if (i === atual || i < 0 || i >= total) return;
    fecharQuestao();
    setAtual(i);
  }

  useEffect(() => {
    enunciadoRef.current?.focus();
  }, [atual]);

  function finalizar(porTempo: boolean) {
    if (entregue.current) return;
    entregue.current = true;
    fecharQuestao();
    const usadoMs = Math.min(parar(), prova.limiteMs);
    const base = instanteAtual();
    const tentativas = prova.questoes.map((q, i): Tentativa | null => {
      const r = respostas[i];
      if (!r.trim() || !respostaValida(q.exercicio, r)) return null;
      return {
        exercicioId: q.exercicio.id,
        conceito: q.conceito.slug,
        serie: q.exercicio.serie,
        acertou: corrigir(q.exercicio, r),
        tempoMs: Math.round(tempos.current[i]),
        tempoRefMs: q.exercicio.tempoReferenciaSeg * 1000,
        respostaDada: r.trim(),
        data: new Date(base + i).toISOString(),
        sessaoId: prova.sessaoId,
        origem: "simulado",
      };
    });
    onEntregar({ prova, respostas, tentativas, usadoMs, porTempo });
  }

  const restanteMs = Math.max(0, prova.limiteMs - cronometro.ms);
  const esgotou = cronometro.ms >= prova.limiteMs;
  const aoEsgotar = useEffectEvent(() => finalizar(true));
  useEffect(() => {
    if (esgotou) aoEsgotar();
  }, [esgotou]);

  const q = prova.questoes[atual];
  const resposta = respostas[atual];
  const invalida = resposta.trim() !== "" && !respostaValida(q.exercicio, resposta);
  const respondidas = respostas.filter((r, i) => r.trim() && respostaValida(prova.questoes[i].exercicio, r)).length;
  const emBranco = total - respondidas;
  const pouco = restanteMs < 60_000;

  function responder(valor: string) {
    setRespostas((rs) => rs.map((r, i) => (i === atual ? valor : r)));
  }

  return (
    <section aria-label="Simulado em andamento" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Progress className="min-w-48 flex-1" value={respondidas} max={total} label={`${respondidas} de ${total} respondidas`} size="sm" />
        <p
          className={cn("flex items-center gap-1.5 font-mono text-mono-sm tabular-nums", pouco ? "text-danger-text" : "text-ink-muted")}
          aria-live={pouco ? "polite" : "off"}
        >
          <Hourglass aria-hidden="true" className="size-4" />
          <span className="sr-only">Tempo restante: </span>
          {formatarRelogio(restanteMs)}
        </p>
      </div>

      <nav aria-label="Questões" className="flex flex-wrap gap-2">
        {prova.questoes.map((qq, i) => {
          const feita = respostas[i].trim() && respostaValida(qq.exercicio, respostas[i]);
          return (
            <Button
              key={qq.exercicio.id}
              size="sm"
              variant={i === atual ? "primary" : feita ? "secondary" : "ghost"}
              aria-current={i === atual ? "step" : undefined}
              aria-label={`Questão ${i + 1}${feita ? ", respondida" : ", em branco"}`}
              className="w-10 font-mono"
              onClick={() => irPara(i)}
            >
              {i + 1}
            </Button>
          );
        })}
      </nav>

      <Card className="gap-6 p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{`Questão ${atual + 1} de ${total}`}</Badge>
          <Badge tone="info">{q.conceito.titulo}</Badge>
        </div>
        <div ref={enunciadoRef} id={`enunciado-${atual}`} tabIndex={-1} className="rounded-mark text-lead text-ink focus-visible:outline-offset-4">
          <RichText as="p" text={q.exercicio.enunciado} />
        </div>
        <CampoResposta
          key={q.exercicio.id}
          exercicio={q.exercicio}
          resposta={resposta}
          onResposta={responder}
          travado={false}
          correcao={null}
          erro={invalida ? mensagemInvalida(q.exercicio) : null}
          rotuladoPor={`enunciado-${atual}`}
        />
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-3">
          <Button variant="secondary" disabled={atual === 0} onClick={() => irPara(atual - 1)}>
            <ArrowLeft aria-hidden="true" />
            Anterior
          </Button>
          <Button variant="secondary" disabled={atual === total - 1} onClick={() => irPara(atual + 1)}>
            Próxima
            <ArrowRight aria-hidden="true" />
          </Button>
        </div>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button>
              <Send aria-hidden="true" />
              Entregar prova
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Entregar a prova?</AlertDialogTitle>
              <AlertDialogDescription>
                {emBranco > 0
                  ? `${emBranco} ${emBranco === 1 ? "questão está" : "questões estão"} em branco e contarão como erro na nota.`
                  : "Todas as questões estão respondidas."}{" "}
                Depois de entregar não dá para mudar as respostas.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Continuar a prova</AlertDialogCancel>
              <AlertDialogAction variant="primary" onClick={() => finalizar(false)}>
                Entregar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

function Resultado({ entrega, onNovo }: { entrega: Entrega; onNovo: () => void }) {
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const { prova, respostas, tentativas, usadoMs, porTempo } = entrega;
  const total = prova.questoes.length;
  const respondidas = tentativas.filter((t) => t !== null);
  const acertos = respondidas.filter((t) => t.acertou).length;
  const r = resumir(respondidas);
  const nota = total > 0 ? (acertos / total) * 100 : 0;
  const c = classificar({ ...r, acertoPct: nota });

  const porConceito = [...new Map(prova.questoes.map((q) => [q.conceito.slug, q.conceito])).values()].map((conceito) => {
    const indices = prova.questoes.flatMap((q, i) => (q.conceito.slug === conceito.slug ? [i] : []));
    const certas = indices.filter((i) => tentativas[i]?.acertou).length;
    return { conceito, questoes: indices.length, certas };
  });
  const fracos = porConceito.filter((x) => x.certas < x.questoes).sort((a, b) => a.certas / a.questoes - b.certas / b.questoes);

  useEffect(() => {
    tituloRef.current?.focus();
  }, []);

  return (
    <section aria-labelledby="resultado-simulado" className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <CodeComment>{porTempo ? "entregue no fim do tempo" : "prova entregue"}</CodeComment>
        <h2 id="resultado-simulado" ref={tituloRef} tabIndex={-1} className="rounded-mark font-display text-display-sm font-extrabold text-ink">
          Resultado do simulado
        </h2>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Nota" value={`${acertos} de ${total}`} detail={`${formatarPct(nota)}, em branco conta como erro`} />
        <StatCard label="Em branco" value={String(total - respondidas.length)} />
        <StatCard
          label="Tempo usado"
          value={formatarTempo(usadoMs)}
          detail={`de ${formatarTempo(prova.limiteMs)} disponíveis`}
          progress={Math.round((usadoMs / Math.max(1, prova.limiteMs)) * 100)}
          progressLabel="Tempo usado em relação ao limite"
        />
        <StatCard label="Ritmo" value={formatarRitmo(r.ritmo)} detail="tempo por questão em relação à referência" />
      </div>

      {c && (
        <Alert tone={c.tom} title={c.rotulo}>
          {c.recomendacao}
        </Alert>
      )}

      <section aria-labelledby="por-conceito" className="flex flex-col gap-4">
        <h3 id="por-conceito" className="font-display text-lead font-extrabold text-ink">
          Por conceito
        </h3>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Conceito</TableHead>
              <TableHead className="text-right">Certas</TableHead>
              <TableHead className="text-right">Praticar</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {porConceito.map(({ conceito, questoes, certas }) => (
              <TableRow key={conceito.slug}>
                <TableCell>{conceito.titulo}</TableCell>
                <TableCell className="text-right font-mono text-mono-sm">
                  <Badge tone={certas === questoes ? "success" : certas === 0 ? "danger" : "warning"}>{`${certas} de ${questoes}`}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Link href={`/conceitos/${conceito.slug}/#praticar`} className="text-accent-text underline underline-offset-4">
                    Praticar
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {fracos.length > 0 && (
          <p className="text-ink-soft">
            Os erros já foram para a{" "}
            <Link href="/revisao/" className="text-accent-text underline underline-offset-4">
              revisão de erros
            </Link>
            . Comece por {fracos[0].conceito.titulo.toLowerCase()}.
          </p>
        )}
      </section>

      <section aria-labelledby="gabarito" className="flex flex-col gap-4">
        <h3 id="gabarito" className="font-display text-lead font-extrabold text-ink">
          Gabarito comentado
        </h3>
        <ol className="flex flex-col gap-4">
          {prova.questoes.map((q, i) => {
            const t = tentativas[i];
            const e = q.exercicio;
            const certa = e.tipo === "multipla" ? e.opcoes[e.correta] : e.resposta;
            const dada = t === null ? null : e.tipo === "multipla" ? e.opcoes[Number(respostas[i])] : respostas[i].trim();
            return (
              <li key={e.id}>
                <Card className="gap-4 p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-mono-sm text-ink-muted">{i + 1}.</span>
                    {t === null ? <Badge>Em branco</Badge> : t.acertou ? <Badge tone="success">Certa</Badge> : <Badge tone="danger">Errada</Badge>}
                    <Badge tone="info">{q.conceito.titulo}</Badge>
                    {t && <span className="font-mono text-mono-xs text-ink-muted">{formatarTempo(t.tempoMs)}</span>}
                  </div>
                  <RichText as="p" text={e.enunciado} className="text-ink" />
                  <div className="flex flex-col gap-1 text-sm text-ink-soft">
                    {dada !== null && (
                      <p>
                        Sua resposta: {e.tipo === "multipla" ? <RichText text={dada} /> : <span className="font-mono">{dada}</span>}
                      </p>
                    )}
                    <p>
                      Resposta certa: {e.tipo === "multipla" ? <RichText text={certa} /> : <span className="font-mono">{certa}</span>}
                    </p>
                  </div>
                  <Resolucao exercicio={e} />
                </Card>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="flex flex-wrap gap-3">
        <Button onClick={onNovo}>
          <RotateCcw aria-hidden="true" />
          Novo simulado
        </Button>
        <Button asChild variant="ghost">
          <Link href="/desempenho/">Ver desempenho</Link>
        </Button>
      </div>
    </section>
  );
}
