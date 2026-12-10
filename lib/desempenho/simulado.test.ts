import { describe, expect, it } from "vitest";

import { conceitos } from "@/content";

import { aleatorioComSemente, montarSimulado, tempoLimiteMs } from "./simulado";

const nunca = () => false;

describe("montarSimulado", () => {
  it("respeita quantidade e blocos, sem repetir exercício", () => {
    const q = montarSimulado(conceitos, { blocos: ["aritmetica"], quantidade: 20, desafioLiberado: nunca }, aleatorioComSemente(1));
    expect(q).toHaveLength(20);
    expect(q.every((x) => x.conceito.bloco === "aritmetica")).toBe(true);
    expect(new Set(q.map((x) => x.exercicio.id)).size).toBe(20);
  });

  it("distribui entre os conceitos em rodízio", () => {
    const q = montarSimulado(conceitos, { blocos: ["aritmetica"], quantidade: 10, desafioLiberado: nunca }, aleatorioComSemente(7));
    expect(new Set(q.map((x) => x.conceito.slug)).size).toBe(10);
  });

  it("só inclui desafio de conceito liberado", () => {
    const q = montarSimulado(conceitos, { blocos: ["aritmetica"], quantidade: 1000, desafioLiberado: (s) => s === "juros" }, aleatorioComSemente(3));
    const desafios = q.filter((x) => x.exercicio.serie === "desafio");
    const desafiosDeJuros = conceitos.find((c) => c.slug === "juros")!.exercicios.filter((e) => e.serie === "desafio").length;
    expect(desafios.length).toBe(desafiosDeJuros);
    expect(desafios.every((x) => x.conceito.slug === "juros")).toBe(true);
  });

  it("é reproduzível com a mesma semente e sai na ordem da trilha", () => {
    const cfg = { blocos: ["numeros", "aritmetica"] as const, quantidade: 10, desafioLiberado: nunca };
    const a = montarSimulado(conceitos, { ...cfg, blocos: [...cfg.blocos] }, aleatorioComSemente(42)).map((x) => x.exercicio.id);
    const b = montarSimulado(conceitos, { ...cfg, blocos: [...cfg.blocos] }, aleatorioComSemente(42)).map((x) => x.exercicio.id);
    expect(a).toEqual(b);
    const posicao = (id: string) => conceitos.findIndex((c) => c.exercicios.some((e) => e.id === id));
    expect(a.map(posicao)).toEqual([...a.map(posicao)].sort((x, y) => x - y));
  });

  it("tempo limite é a soma das referências", () => {
    const q = montarSimulado(conceitos, { blocos: ["funcoes"], quantidade: 2, desafioLiberado: nunca }, aleatorioComSemente(5));
    expect(tempoLimiteMs(q)).toBe((q[0].exercicio.tempoReferenciaSeg + q[1].exercicio.tempoReferenciaSeg) * 1000);
  });
});
