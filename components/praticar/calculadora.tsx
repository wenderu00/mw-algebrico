"use client";

import { ArrowDownToLine, Delete, X } from "lucide-react";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { apagar, avaliar, digitar, formatarNumero, mostrarExpressao, teclaDoTeclado, type Tecla } from "@/lib/calculadora";
import { cn } from "@/lib/utils";

const chavePreferencia = "mw-algebrico:calculadora";

const eventoPreferencia = "mw-algebrico:calculadora-mudou";

function lerPreferencia() {
  try {
    return window.localStorage.getItem(chavePreferencia) === "aberta";
  } catch {
    return false;
  }
}

function assinarPreferencia(aviso: () => void) {
  window.addEventListener(eventoPreferencia, aviso);
  window.addEventListener("storage", aviso);
  return () => {
    window.removeEventListener(eventoPreferencia, aviso);
    window.removeEventListener("storage", aviso);
  };
}

/** Lembra se a calculadora fica aberta de um exercício para o outro. Fechada no HTML estático. */
export function useCalculadoraAberta() {
  const aberta = useSyncExternalStore(assinarPreferencia, lerPreferencia, () => false);
  function mudar(valor: boolean) {
    try {
      if (valor) window.localStorage.setItem(chavePreferencia, "aberta");
      else window.localStorage.removeItem(chavePreferencia);
    } catch {}
    window.dispatchEvent(new Event(eventoPreferencia));
  }
  return [aberta, mudar] as const;
}

type CalculadoraProps = {
  id: string;
  onFechar: () => void;
  /** Põe o resultado no campo de resposta. Ausente em questões de múltipla escolha. */
  onUsar?: (valor: string) => void;
};

export type CalculadoraHandle = { focar: () => void };

type Botao = { tecla: Tecla | "limpar" | "apagar" | "igual"; texto: ReactNode; rotulo?: string; tom?: "operacao" | "acao" | "igual" };

// Grade de 5 colunas e 4 linhas: baixa o bastante para caber no pé da tela do celular.
const botoes: Botao[] = [
  { tecla: "7", texto: "7" },
  { tecla: "8", texto: "8" },
  { tecla: "9", texto: "9" },
  { tecla: "(", texto: "(", rotulo: "Abre parêntese", tom: "operacao" },
  { tecla: ")", texto: ")", rotulo: "Fecha parêntese", tom: "operacao" },
  { tecla: "4", texto: "4" },
  { tecla: "5", texto: "5" },
  { tecla: "6", texto: "6" },
  { tecla: "*", texto: "×", rotulo: "Vezes", tom: "operacao" },
  { tecla: "/", texto: "÷", rotulo: "Dividido por", tom: "operacao" },
  { tecla: "1", texto: "1" },
  { tecla: "2", texto: "2" },
  { tecla: "3", texto: "3" },
  { tecla: "+", texto: "+", rotulo: "Mais", tom: "operacao" },
  { tecla: "-", texto: "−", rotulo: "Menos", tom: "operacao" },
  { tecla: "limpar", texto: "C", rotulo: "Limpar tudo", tom: "acao" },
  { tecla: "0", texto: "0" },
  { tecla: ",", texto: ",", rotulo: "Vírgula" },
  { tecla: "apagar", texto: <Delete aria-hidden="true" />, rotulo: "Apagar o último", tom: "acao" },
  { tecla: "igual", texto: "=", rotulo: "Igual", tom: "igual" },
];

/**
 * Calculadora básica para a prática. No celular fica presa ao pé da tela; do md em diante flutua
 * no canto. Um espaçador do tamanho dela deixa o enunciado rolar até acima do painel. Em telas
 * baixas (celular deitado) fica no fluxo da página.
 */
export const Calculadora = forwardRef<CalculadoraHandle, CalculadoraProps>(function Calculadora({ id, onFechar, onUsar }, ref) {
  const painelRef = useRef<HTMLDivElement>(null);
  const [expressao, setExpressao] = useState("");
  /** true logo depois do "=": um dígito começa outra conta, um operador continua desta. */
  const [calculou, setCalculou] = useState(false);

  useImperativeHandle(ref, () => ({ focar: () => painelRef.current?.focus() }), []);

  // Altura do painel, para o espaçador do celular acompanhar (muda com a fonte e a área segura).
  const [altura, setAltura] = useState(0);
  useEffect(() => {
    const painel = painelRef.current;
    if (!painel) return;
    const raiz = document.documentElement;
    const observador = new ResizeObserver(() => {
      setAltura(painel.offsetHeight);
      // Com o painel flutuando, o navegador rola o que ganha foco para acima dele.
      const flutua = getComputedStyle(painel).position === "fixed";
      raiz.style.scrollPaddingBottom = flutua ? `${painel.offsetHeight + 16}px` : "";
    });
    observador.observe(painel);
    return () => {
      observador.disconnect();
      raiz.style.scrollPaddingBottom = "";
    };
  }, []);

  const resultado = avaliar(expressao);
  const temConta = /[+*/]|.-/.test(expressao);
  const erro = expressao !== "" && resultado === null && /[0-9]/.test(expressao.replace(/[+\-*/(]+$/, ""));

  function apertar(tecla: Botao["tecla"]) {
    if (tecla === "limpar") {
      setExpressao("");
      setCalculou(false);
      return;
    }
    if (tecla === "apagar") {
      setExpressao(calculou ? "" : apagar(expressao));
      setCalculou(false);
      return;
    }
    if (tecla === "igual") {
      // Notação científica (números enormes) não volta para a expressão: fica a conta como está.
      if (resultado !== null && !formatarNumero(resultado).includes("e")) {
        setExpressao(formatarNumero(resultado));
        setCalculou(true);
      }
      return;
    }
    const base = calculou && /[0-9,(]/.test(tecla) ? "" : expressao;
    setExpressao(digitar(base, tecla));
    setCalculou(false);
  }

  function aoTeclar(e: KeyboardEvent<HTMLDivElement>) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    // Os botões do próprio painel respondem a Enter e espaço sozinhos.
    if ((e.key === "Enter" || e.key === " ") && (e.target as HTMLElement).tagName === "BUTTON") return;
    let tecla: Botao["tecla"] | null = teclaDoTeclado(e.key);
    if (e.key === "Enter" || e.key === "=") tecla = "igual";
    else if (e.key === "Backspace") tecla = "apagar";
    else if (e.key === "Delete" || e.key === "c" || e.key === "C") tecla = "limpar";
    else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onFechar();
      return;
    }
    if (!tecla) return;
    e.preventDefault();
    e.stopPropagation();
    apertar(tecla);
  }

  return (
    <>
      {/* Reserva no fim da página a altura do painel, para todo o conteúdo poder rolar até acima dele. */}
      <div aria-hidden="true" className="md:mb-6 [@media(max-height:500px)]:hidden" style={{ height: altura }} />
      <div
        ref={painelRef}
        id={id}
        role="region"
        aria-label="Calculadora"
        tabIndex={-1}
        onKeyDown={aoTeclar}
        className={cn(
          // Celular: presa ao pé da tela, na largura toda.
          "fixed inset-x-0 bottom-0 z-sheet flex flex-col gap-2 border-t border-line-strong bg-surface px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] outline-none",
          // md em diante: painel flutuante no canto, sem cobrir o enunciado.
          "md:inset-x-auto md:right-6 md:bottom-6 md:w-80 md:gap-3 md:rounded-control md:border md:p-3",
          // Tela baixa (celular deitado): não há altura para flutuar, então entra no fluxo, abaixo dos botões.
          "[@media(max-height:500px)]:static [@media(max-height:500px)]:w-full [@media(max-height:500px)]:max-w-md [@media(max-height:500px)]:rounded-control [@media(max-height:500px)]:border",
          "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
        )}
      >
        <div className="flex items-stretch gap-1.5">
          <div className="flex h-12 min-w-0 flex-1 flex-col items-end justify-center rounded-control border border-line bg-ground px-2.5 font-mono leading-tight tabular-nums">
            <div className="w-full truncate text-right text-xs text-ink-muted [direction:rtl]" aria-hidden="true">
              <bdi>{temConta && !calculou ? mostrarExpressao(expressao) : "\u00a0"}</bdi>
            </div>
            <output aria-live="polite" className={cn("w-full truncate text-right text-lg text-ink [direction:rtl]", erro && "text-sm text-danger-text")}>
              <bdi>
                {erro
                  ? "Não dá para calcular"
                  : temConta && !calculou
                    ? resultado !== null
                      ? `= ${formatarNumero(resultado)}`
                      : "\u00a0"
                    : mostrarExpressao(expressao) || "0"}
              </bdi>
            </output>
          </div>
          {onUsar && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="h-12 px-2.5"
              title="Põe o resultado no campo de resposta"
              aria-label="Usar o resultado na resposta"
              disabled={resultado === null}
              onClick={() => resultado !== null && onUsar(formatarNumero(resultado))}
            >
              <ArrowDownToLine aria-hidden="true" />
              Usar
            </Button>
          )}
          <IconButton aria-label="Fechar calculadora" size="sm" className="h-12 w-9" onClick={onFechar}>
            <X aria-hidden="true" />
          </IconButton>
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {botoes.map((b) => (
            <button
              key={b.tecla}
              type="button"
              aria-label={b.rotulo}
              onClick={() => apertar(b.tecla)}
              className={cn(
                "flex h-10 cursor-pointer touch-manipulation items-center justify-center rounded-control border font-mono text-lg tabular-nums transition-colors duration-fast select-none",
                "sm:h-11 md:h-10 [@media(max-height:500px)]:h-9 [&_svg]:size-5",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                b.tom === "igual"
                  ? "border-accent-edge bg-accent font-semibold text-on-accent hover:bg-accent-hover"
                  : b.tom === "operacao"
                    ? "border-line bg-band text-accent-text hover:border-accent-line"
                    : b.tom === "acao"
                      ? "border-line bg-band text-ink-soft hover:border-accent-line"
                      : "border-line bg-ground text-ink hover:border-accent-line",
              )}
            >
              {b.texto}
            </button>
          ))}
        </div>
      </div>
    </>
  );
});
