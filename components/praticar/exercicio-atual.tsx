"use client";

import { ArrowRight, BookOpen, Calculator, SkipForward, Timer } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

import { RichText, Tex } from "@/components/math/tex";
import { Calculadora, useCalculadoraAberta, type CalculadoraHandle } from "@/components/praticar/calculadora";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { CodeComment } from "@/components/ui/code-comment";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Conceito, Exercicio } from "@/content/tipos";
import { registrarTentativa } from "@/lib/desempenho/armazenamento";
import { corrigir, respostaValida } from "@/lib/desempenho/correcao";
import { formatarRelogio, formatarTempo } from "@/lib/desempenho/metricas";
import type { Origem, Tentativa } from "@/lib/desempenho/tipos";
import { cn } from "@/lib/utils";

type ExercicioAtualProps = {
  conceito: Conceito;
  exercicio: Exercicio;
  /** Nome da sequência, no progresso e no rótulo da seção: "Fixação", "Revisão de erros". */
  rotulo: string;
  origem?: Origem;
  /** Texto do botão depois do último exercício. */
  textoFim?: string;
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

export function ExercicioAtual({
  conceito,
  exercicio,
  rotulo,
  origem = "conceito",
  textoFim = "Ver resultado",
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
  const [calculadoraAberta, setCalculadoraAberta] = useCalculadoraAberta();
  const calculadoraRef = useRef<CalculadoraHandle>(null);
  const botaoCalculadoraRef = useRef<HTMLButtonElement>(null);
  const confirmarRef = useRef<HTMLButtonElement>(null);
  const calculadoraId = `${id}-calculadora`;

  function alternarCalculadora() {
    const abrir = !calculadoraAberta;
    setCalculadoraAberta(abrir);
    // Ao abrir pelo botão, o teclado físico já digita na calculadora.
    if (abrir) requestAnimationFrame(() => calculadoraRef.current?.focar());
  }

  /** Põe o resultado da calculadora na resposta e traz o botão de confirmar para acima do painel. */
  function usarResultado(valor: string) {
    escolher(valor);
    confirmarRef.current?.scrollIntoView({ block: "nearest" });
  }

  function fecharCalculadora() {
    setCalculadoraAberta(false);
    botaoCalculadoraRef.current?.focus();
  }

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
      setErro(mensagemInvalida(exercicio));
      return;
    }
    const tempoMs = Math.round(parar());
    const tentativa: Tentativa = {
      exercicioId: exercicio.id,
      conceito: conceito.slug,
      serie: exercicio.serie,
      acertou: corrigir(exercicio, resposta),
      tempoMs,
      tempoRefMs: refMs,
      respostaDada: resposta.trim(),
      data: new Date().toISOString(),
      sessaoId,
      origem,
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
    <section aria-label={rotulo} className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-3 sm:gap-4">
        <Progress
          className="min-w-0 flex-1"
          value={posicao}
          max={total}
          label={`${rotulo}: exercício ${posicao} de ${total}`}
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
        <Button
          ref={botaoCalculadoraRef}
          type="button"
          size="sm"
          variant={calculadoraAberta ? "secondary" : "ghost"}
          aria-expanded={calculadoraAberta}
          aria-controls={calculadoraAberta ? calculadoraId : undefined}
          onClick={alternarCalculadora}
          className="-mb-1.5"
        >
          <Calculator aria-hidden="true" />
          <span className="max-sm:sr-only">Calculadora</span>
        </Button>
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

        <CampoResposta
          exercicio={exercicio}
          resposta={resposta}
          onResposta={escolher}
          travado={!!resultado}
          correcao={resultado ? { acertou: resultado.acertou } : null}
          erro={erro}
          rotuladoPor={enunciadoId}
        />

        {!resultado && (
          <div className="flex flex-wrap items-center gap-3">
            <Button ref={confirmarRef} type="submit">Confirmar resposta</Button>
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

            <Resolucao exercicio={exercicio} />

            <Button className="w-fit" onClick={() => onProximo(resultado)}>
              {ultimo ? textoFim : "Próximo exercício"}
              <ArrowRight aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>

      {calculadoraAberta && (
        <Calculadora
          ref={calculadoraRef}
          id={calculadoraId}
          onFechar={fecharCalculadora}
          onUsar={exercicio.tipo === "numerica" && !resultado ? usarResultado : undefined}
        />
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */

export function mensagemInvalida(exercicio: Exercicio) {
  return exercicio.tipo === "multipla"
    ? "Escolha uma alternativa para confirmar."
    : "Não deu para ler a resposta. Escreva só números, como 5, 2,5, -3/2 ou 1.250,00.";
}

type CampoRespostaProps = {
  exercicio: Exercicio;
  resposta: string;
  onResposta: (valor: string) => void;
  travado: boolean;
  /** Depois de corrigir, pinta a alternativa certa e a errada escolhida. null enquanto não corrigido. */
  correcao: { acertou: boolean } | null;
  erro: string | null;
  rotuladoPor: string;
};

/** O campo de resposta: alternativas (teclas 1 a 5) ou um número. */
export function CampoResposta({ exercicio, resposta, onResposta, travado, correcao, erro, rotuladoPor }: CampoRespostaProps) {
  const id = useId();
  if (exercicio.tipo === "multipla") {
    return (
      <div className="flex flex-col gap-2">
        <RadioGroup
          value={resposta}
          onValueChange={onResposta}
          disabled={travado}
          aria-labelledby={rotuladoPor}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? `${id}-erro` : undefined}
          className="gap-2"
        >
          {exercicio.opcoes.map((opcao, i) => {
            const itemId = `${id}-opcao-${i}`;
            const certa = !!correcao && i === exercicio.correta;
            const errada = !!correcao && String(i) === resposta && !correcao.acertou;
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
        {!travado && <CodeComment>teclas 1 a {Math.min(5, exercicio.opcoes.length)} escolhem, Enter confirma</CodeComment>}
      </div>
    );
  }
  return (
    <FormField
      label={exercicio.rotulo}
      description="Use fração como -3/2, separe valores com ; e escreva valores como 1.250,00"
      error={erro ?? undefined}
      className="max-w-sm"
    >
      <Input
        value={resposta}
        onChange={(e) => onResposta(e.target.value)}
        readOnly={travado}
        autoComplete="off"
        spellCheck={false}
        className="font-mono"
      />
    </FormField>
  );
}

/** A resolução passo a passo, recolhida atrás de um botão. */
export function Resolucao({ exercicio }: { exercicio: Exercicio }) {
  return (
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
  );
}
