import { describe, expect, it } from "vitest";

import { apagar, avaliar, digitar, formatarNumero, mostrarExpressao, teclaDoTeclado, type Tecla } from "./calculadora";

function teclar(sequencia: string) {
  return [...sequencia].reduce((expr, t) => digitar(expr, t as Tecla), "");
}

describe("avaliar", () => {
  it("respeita a precedência e os parênteses", () => {
    expect(avaliar("2+3*4")).toBe(14);
    expect(avaliar("(2+3)*4")).toBe(20);
    expect(avaliar("10-4-3")).toBe(3);
    expect(avaliar("48/4/2")).toBe(6);
  });

  it("lê vírgula decimal e limpa o ruído de ponto flutuante", () => {
    expect(avaliar("0,1+0,2")).toBe(0.3);
    expect(avaliar("1250*0,15")).toBe(187.5);
    expect(avaliar("1/3*3")).toBe(1);
  });

  it("aceita sinal negativo", () => {
    expect(avaliar("-3*-2")).toBe(6);
    expect(avaliar("2*(-5)")).toBe(-10);
  });

  it("dá a prévia de uma expressão incompleta", () => {
    expect(avaliar("(2+3")).toBe(5);
    expect(avaliar("7*")).toBe(7);
    expect(avaliar("")).toBeNull();
    expect(avaliar("-")).toBeNull();
  });

  it("devolve null na divisão por zero", () => {
    expect(avaliar("5/0")).toBeNull();
    expect(avaliar("0/0")).toBeNull();
  });
});

describe("digitar", () => {
  it("troca o operador quando se digita outro em seguida", () => {
    expect(teclar("2+*3")).toBe("2*3");
    expect(teclar("2*-3")).toBe("2*-3");
    expect(teclar("2*-+3")).toBe("2+3");
  });

  it("não começa com operador além do sinal negativo", () => {
    expect(teclar("*5")).toBe("5");
    expect(teclar("-5")).toBe("-5");
    expect(teclar("-*5")).toBe("-5");
  });

  it("controla vírgulas e zeros à esquerda", () => {
    expect(teclar("1,2,3")).toBe("1,23");
    expect(teclar(",5")).toBe("0,5");
    expect(teclar("007")).toBe("7");
  });

  it("só fecha parêntese aberto e põe a multiplicação implícita", () => {
    expect(teclar("2)")).toBe("2");
    expect(teclar("2(3+1)4")).toBe("2*(3+1)*4");
    expect(avaliar(teclar("2(3+1)4"))).toBe(32);
  });

  it("apaga o último caractere", () => {
    expect(apagar("12+3")).toBe("12+");
  });
});

describe("formatação", () => {
  it("usa vírgula decimal sem separador de milhar", () => {
    expect(formatarNumero(1250.5)).toBe("1250,5");
    expect(formatarNumero(-0.25)).toBe("-0,25");
  });

  it("mostra os símbolos das operações", () => {
    expect(mostrarExpressao("2*-3/4")).toBe("2×−3÷4");
  });

  it("converte teclas do teclado físico", () => {
    expect(teclaDoTeclado(".")).toBe(",");
    expect(teclaDoTeclado("x")).toBe("*");
    expect(teclaDoTeclado("Enter")).toBeNull();
  });
});
