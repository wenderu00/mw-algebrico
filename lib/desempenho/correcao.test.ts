import { describe, expect, it } from "vitest";

import type { ExercicioMultipla, ExercicioNumerico } from "@/content/tipos";

import { corrigir, lerConjunto, lerNumero, respostaValida } from "./correcao";

const base = { serie: "fixacao", enunciado: "", resolucao: [], dificuldade: 1, tempoReferenciaSeg: 30 } as const;

const numerica = (resposta: string): ExercicioNumerico => ({ ...base, resolucao: [], id: "n", tipo: "numerica", resposta, rotulo: "Valor" });
const multipla: ExercicioMultipla = { ...base, resolucao: [], id: "m", tipo: "multipla", opcoes: ["a", "b", "c", "d"], correta: 2 };

describe("lerNumero", () => {
  it("lê inteiros, decimais com vírgula ou ponto e frações", () => {
    expect(lerNumero("5")).toBe(5);
    expect(lerNumero("-3")).toBe(-3);
    expect(lerNumero("2,5")).toBe(2.5);
    expect(lerNumero("2.5")).toBe(2.5);
    expect(lerNumero("-3/2")).toBe(-1.5);
    expect(lerNumero(" 1 / 4 ")).toBe(0.25);
  });

  it("recusa entradas inválidas", () => {
    expect(lerNumero("")).toBeNull();
    expect(lerNumero("abc")).toBeNull();
    expect(lerNumero("1/0")).toBeNull();
    expect(lerNumero("2x")).toBeNull();
    expect(lerNumero("1,2,3")).toBeNull();
    expect(lerNumero("1/2/3")).toBeNull();
    expect(lerNumero("1.25.0")).toBeNull();
  });

  it("aceita dinheiro, porcentagem e milhar em pt-BR", () => {
    expect(lerNumero("R$ 1.250,00")).toBe(1250);
    expect(lerNumero("1.250")).toBe(1250);
    expect(lerNumero("12.345.678")).toBe(12345678);
    expect(lerNumero("1 250,5")).toBe(1250.5);
    expect(lerNumero("12%")).toBe(12);
    expect(lerNumero("0.125")).toBe(0.125);
    expect(lerNumero("−3/−2")).toBe(1.5);
  });
});

describe("lerConjunto", () => {
  it("lê valores separados por ponto e vírgula", () => {
    expect(lerConjunto("-1; 4")).toEqual([-1, 4]);
    expect(lerConjunto("1/2;3;")).toEqual([0.5, 3]);
  });

  it("devolve null se algum item for inválido ou se estiver vazio", () => {
    expect(lerConjunto("1; x")).toBeNull();
    expect(lerConjunto(" ; ")).toBeNull();
  });
});

describe("corrigir", () => {
  it("aceita fração equivalente ao decimal", () => {
    expect(corrigir(numerica("-3/2"), "-1,5")).toBe(true);
    expect(corrigir(numerica("-3/2"), "-6/4")).toBe(true);
    expect(corrigir(numerica("2,5"), "2.5")).toBe(true);
    expect(corrigir(numerica("2,5"), "5/2")).toBe(true);
    expect(corrigir(numerica("2,5"), "2,4")).toBe(false);
  });

  it("aceita conjuntos fora de ordem", () => {
    expect(corrigir(numerica("-1; 4"), "4; -1")).toBe(true);
    expect(corrigir(numerica("-1; 4"), "4")).toBe(false);
    expect(corrigir(numerica("-1; 4"), "4; -1; 2")).toBe(false);
  });

  it("entrada inválida nunca é correta", () => {
    expect(corrigir(numerica("5"), "cinco")).toBe(false);
  });

  it("corrige múltipla escolha pelo índice", () => {
    expect(corrigir(multipla, "2")).toBe(true);
    expect(corrigir(multipla, "0")).toBe(false);
  });
});

describe("respostaValida", () => {
  it("valida numérica pelo formato", () => {
    expect(respostaValida(numerica("5"), "5")).toBe(true);
    expect(respostaValida(numerica("5"), "")).toBe(false);
    expect(respostaValida(numerica("5"), "x = 5")).toBe(false);
  });

  it("valida múltipla pelo índice existente", () => {
    expect(respostaValida(multipla, "3")).toBe(true);
    expect(respostaValida(multipla, "4")).toBe(false);
    expect(respostaValida(multipla, "")).toBe(false);
  });
});
