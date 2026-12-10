/**
 * Calculadora básica da prática: quatro operações e parênteses, sem eval.
 * A expressão é guardada com os caracteres 0-9 , + - * / ( ) e mostrada com × ÷ −.
 */

export type Tecla = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "," | "+" | "-" | "*" | "/" | "(" | ")";

const operadores = "+-*/";

function ultimoNumero(expr: string) {
  return /[0-9,]*$/.exec(expr)?.[0] ?? "";
}

function parentesesAbertos(expr: string) {
  let n = 0;
  for (const c of expr) {
    if (c === "(") n++;
    else if (c === ")") n--;
  }
  return n;
}

/** Acrescenta uma tecla à expressão, ignorando o que não formaria uma conta válida. */
export function digitar(expr: string, tecla: Tecla): string {
  const ultimo = expr.at(-1) ?? "";

  if (/[0-9]/.test(tecla)) {
    if (ultimo === ")") return `${expr}*${tecla}`;
    // Evita zeros à esquerda: "0" seguido de dígito vira o dígito.
    if (ultimoNumero(expr) === "0") return expr.slice(0, -1) + tecla;
    return expr + tecla;
  }

  if (tecla === ",") {
    const numero = ultimoNumero(expr);
    if (numero.includes(",")) return expr;
    if (numero === "") return ultimo === ")" ? `${expr}*0,` : `${expr}0,`;
    return expr + tecla;
  }

  if (tecla === "(") {
    if (/[0-9,)]/.test(ultimo)) return `${expr.replace(/,$/, "")}*(`;
    return expr + tecla;
  }

  if (tecla === ")") {
    if (parentesesAbertos(expr) <= 0 || !/[0-9,)]/.test(ultimo)) return expr;
    return expr.replace(/,$/, "") + tecla;
  }

  // Operadores.
  if (expr === "" || ultimo === "(") return tecla === "-" ? expr + tecla : expr;
  if (operadores.includes(ultimo)) {
    const anterior = expr.at(-2) ?? "";
    // Sinal negativo depois de × ou ÷: "2*-3".
    if (tecla === "-" && (ultimo === "*" || ultimo === "/")) return expr + tecla;
    // Só um sinal solto (início, depois de "(" ou de "*-"): não troca por outro operador.
    if (anterior === "" || anterior === "(") return expr;
    if (operadores.includes(anterior)) return expr.slice(0, -2) + tecla;
    return expr.slice(0, -1) + tecla;
  }
  return expr.replace(/,$/, "") + tecla;
}

/** Apaga o último caractere. */
export function apagar(expr: string) {
  return expr.slice(0, -1);
}

/**
 * Calcula a expressão. Parênteses abertos são fechados e um operador solto no fim é ignorado,
 * para dar a prévia enquanto se digita. Devolve null se não há conta ou se ela não dá um número (÷ 0).
 */
export function avaliar(expr: string): number | null {
  let texto = expr.replace(/[+\-*/(]+$/, "");
  if (!/[0-9]/.test(texto)) return null;
  texto += ")".repeat(Math.max(0, parentesesAbertos(texto)));

  let i = 0;
  const olhar = () => texto[i];

  function numero(): number {
    const m = /^[0-9]*,?[0-9]*/.exec(texto.slice(i));
    const bruto = m?.[0] ?? "";
    if (!/[0-9]/.test(bruto)) throw new Error("número esperado");
    i += bruto.length;
    return Number(bruto.replace(",", "."));
  }

  function fator(): number {
    if (olhar() === "-") {
      i++;
      return -fator();
    }
    if (olhar() === "+") {
      i++;
      return fator();
    }
    if (olhar() === "(") {
      i++;
      const v = soma();
      if (olhar() !== ")") throw new Error(") esperado");
      i++;
      return v;
    }
    return numero();
  }

  function produto(): number {
    let v = fator();
    while (olhar() === "*" || olhar() === "/") {
      const op = texto[i++];
      const d = fator();
      v = op === "*" ? v * d : v / d;
    }
    return v;
  }

  function soma(): number {
    let v = produto();
    while (olhar() === "+" || olhar() === "-") {
      const op = texto[i++];
      const d = produto();
      v = op === "+" ? v + d : v - d;
    }
    return v;
  }

  try {
    const v = soma();
    if (i !== texto.length || !Number.isFinite(v)) return null;
    // Some com o ruído de ponto flutuante: 0,1 + 0,2 dá 0,3.
    const limpo = Number(v.toPrecision(12));
    return Object.is(limpo, -0) ? 0 : limpo;
  } catch {
    return null;
  }
}

/** Número no formato da resposta: vírgula decimal e sem separador de milhar ("1250,5"). */
export function formatarNumero(v: number) {
  return String(v).replace(".", ",").replace("e+", "e");
}

/** Expressão para mostrar na tela: × ÷ − no lugar de * / -. */
export function mostrarExpressao(expr: string) {
  return expr.replaceAll("*", "×").replaceAll("/", "÷").replaceAll("-", "−");
}

/** Converte uma tecla do teclado físico para uma tecla da calculadora. */
export function teclaDoTeclado(key: string): Tecla | null {
  if (/^[0-9]$/.test(key)) return key as Tecla;
  if (key === "," || key === ".") return ",";
  if (key === "x" || key === "X" || key === "*") return "*";
  if (key === ":" || key === "/") return "/";
  if (key === "+" || key === "-" || key === "(" || key === ")") return key;
  return null;
}
