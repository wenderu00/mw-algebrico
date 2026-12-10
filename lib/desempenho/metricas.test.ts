import { describe, expect, it } from "vitest";

import type { Serie } from "@/content/tipos";

import {
  agrupar,
  classificar,
  desafioLiberado,
  distribuicaoRitmo,
  prerequisitosFracos,
  resumir,
  sessoes,
  statusDoConceito,
  type Resumo,
} from "./metricas";
import type { Tentativa } from "./tipos";

const resumo = (acertoPct: number, ritmo: number | null): Resumo => ({ total: 10, acertos: acertoPct / 10, acertoPct, tempoMedioMs: 1000, ritmo });

let seq = 0;
function tentativa(p: Partial<Tentativa> & { exercicioId: string }): Tentativa {
  seq += 1;
  return {
    conceito: "produtos-notaveis",
    serie: "fixacao",
    acertou: true,
    tempoMs: 20_000,
    tempoRefMs: 30_000,
    respostaDada: "0",
    data: new Date(Date.UTC(2026, 0, 1, 0, 0, seq)).toISOString(),
    sessaoId: "s1",
    ...p,
  };
}

function lote(n: number, acertos: number, serie: Serie = "fixacao", extra: Partial<Tentativa> = {}) {
  return Array.from({ length: n }, (_, i) => tentativa({ exercicioId: `${serie}-${i}`, serie, acertou: i < acertos, ...extra }));
}

describe("classificar", () => {
  it("sem tentativas devolve null", () => {
    expect(classificar(resumir([]))).toBeNull();
  });

  it("cobre os quatro casos", () => {
    expect(classificar(resumo(90, 0.8))?.classe).toBe("dominio");
    expect(classificar(resumo(90, 1.4))?.classe).toBe("lento");
    expect(classificar(resumo(70, 0.9))?.classe).toBe("impreciso");
    expect(classificar(resumo(40, 0.5))?.classe).toBe("revisar");
    expect(classificar(resumo(70, 1.3))?.classe).toBe("revisar");
  });

  it("respeita as bordas de 60% e 80%", () => {
    expect(classificar(resumo(80, 1))?.classe).toBe("dominio");
    expect(classificar(resumo(79.9, 1))?.classe).toBe("impreciso");
    expect(classificar(resumo(60, 1))?.classe).toBe("impreciso");
    expect(classificar(resumo(59.9, 1))?.classe).toBe("revisar");
  });

  it("ritmo igual a 1 e ritmo ausente contam como no ritmo", () => {
    expect(classificar(resumo(100, 1))?.classe).toBe("dominio");
    expect(classificar(resumo(100, null))?.classe).toBe("dominio");
  });

  it("traz rótulo, tom e recomendação", () => {
    const c = classificar(resumo(30, 2));
    expect(c?.tom).toBe("danger");
    expect(c?.recomendacao.length).toBeGreaterThan(0);
  });
});

describe("statusDoConceito", () => {
  it("não iniciado sem tentativas do conceito", () => {
    expect(statusDoConceito("produtos-notaveis", [tentativa({ exercicioId: "x", conceito: "fatoracao" })])).toBe("nao-iniciado");
  });

  it("dominado com 8 exercícios no domínio", () => {
    expect(statusDoConceito("produtos-notaveis", lote(8, 8))).toBe("dominado");
  });

  it("em estudo com menos de 8 exercícios, mesmo acertando tudo", () => {
    expect(statusDoConceito("produtos-notaveis", lote(7, 7))).toBe("em-estudo");
  });

  it("em estudo quando está lento", () => {
    expect(statusDoConceito("produtos-notaveis", lote(8, 8, "fixacao", { tempoMs: 60_000 }))).toBe("em-estudo");
  });

  it("vale a última resposta de cada exercício", () => {
    const erros = lote(8, 0);
    const refeitos = lote(8, 8);
    expect(statusDoConceito("produtos-notaveis", [...erros, ...refeitos])).toBe("dominado");
    const refeitosAntes = lote(8, 8);
    const errosDepois = lote(8, 0);
    expect(statusDoConceito("produtos-notaveis", [...refeitosAntes, ...errosDepois])).toBe("em-estudo");
  });
});

describe("desafioLiberado", () => {
  it("bloqueado com menos de 3 exercícios de fixação", () => {
    expect(desafioLiberado("produtos-notaveis", lote(2, 2))).toBe(false);
  });

  it("liberado com 70% ou mais", () => {
    expect(desafioLiberado("produtos-notaveis", lote(10, 7))).toBe(true);
    expect(desafioLiberado("produtos-notaveis", lote(10, 6))).toBe(false);
  });

  it("ignora outras séries e outros conceitos", () => {
    expect(desafioLiberado("produtos-notaveis", lote(4, 4, "revisao"))).toBe(false);
    expect(desafioLiberado("fatoracao", lote(4, 4))).toBe(false);
  });
});

describe("diagnóstico", () => {
  it("distribui as respostas pelas faixas de ritmo", () => {
    const ts = [
      tentativa({ exercicioId: "a", tempoMs: 10_000, tempoRefMs: 30_000 }),
      tentativa({ exercicioId: "b", tempoMs: 30_000, tempoRefMs: 30_000 }),
      tentativa({ exercicioId: "c", tempoMs: 40_000, tempoRefMs: 30_000, acertou: false }),
      tentativa({ exercicioId: "d", tempoMs: 90_000, tempoRefMs: 30_000 }),
    ];
    const d = distribuicaoRitmo(ts);
    expect(d.map((f) => f.total)).toEqual([1, 1, 1, 0, 1]);
    expect(d[2].acertos).toBe(0);
  });

  it("agrupa na ordem pedida e ignora chave ausente", () => {
    const ts = [tentativa({ exercicioId: "a", serie: "revisao" }), tentativa({ exercicioId: "b", serie: "fixacao", acertou: false })];
    const g = agrupar(ts, (t) => t.serie, ["fixacao", "revisao", "desafio"] as const);
    expect(g.map((x) => x.resumo.total)).toEqual([1, 1, 0]);
    expect(g[0].resumo.acertoPct).toBe(0);
  });

  it("aponta pré-requisitos não dominados, os em estudo com pior acerto primeiro", () => {
    const bom = lote(8, 8, "fixacao", { conceito: "fracoes" });
    const fraco = lote(4, 1, "fixacao", { conceito: "potenciacao" });
    const causas = prerequisitosFracos(["fracoes", "potenciacao", "radiciacao"], [...bom, ...fraco]);
    expect(causas.map((c) => [c.slug, c.status])).toEqual([
      ["potenciacao", "em-estudo"],
      ["radiciacao", "nao-iniciado"],
    ]);
  });

  it("marca a origem das sessões, com prática como padrão", () => {
    const ts = [tentativa({ exercicioId: "a", sessaoId: "x" }), tentativa({ exercicioId: "b", sessaoId: "y", origem: "simulado" })];
    expect(sessoes(ts).map((s) => s.origem)).toEqual(["conceito", "simulado"]);
  });
});
