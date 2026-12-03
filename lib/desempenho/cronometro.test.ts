import { describe, expect, it } from "vitest";

import { criarRelogio } from "./cronometro";

function relogioFalso() {
  let t = 1000;
  const relogio = criarRelogio(() => t);
  return {
    relogio,
    avancar: (ms: number) => {
      t += ms;
    },
  };
}

describe("criarRelogio", () => {
  it("começa parado e zerado", () => {
    const { relogio, avancar } = relogioFalso();
    avancar(500);
    expect(relogio.ler()).toBe(0);
    expect(relogio.rodando()).toBe(false);
  });

  it("conta só o tempo entre iniciar e pausar", () => {
    const { relogio, avancar } = relogioFalso();
    relogio.iniciar();
    avancar(3000);
    relogio.pausar();
    avancar(10_000);
    expect(relogio.ler()).toBe(3000);
    relogio.iniciar();
    avancar(1500);
    expect(relogio.ler()).toBe(4500);
    expect(relogio.parar()).toBe(4500);
    expect(relogio.rodando()).toBe(false);
  });

  it("iniciar duas vezes não reinicia a contagem", () => {
    const { relogio, avancar } = relogioFalso();
    relogio.iniciar();
    avancar(2000);
    relogio.iniciar();
    avancar(1000);
    expect(relogio.ler()).toBe(3000);
  });

  it("pausar duas vezes não soma de novo", () => {
    const { relogio, avancar } = relogioFalso();
    relogio.iniciar();
    avancar(2000);
    relogio.pausar();
    relogio.pausar();
    expect(relogio.ler()).toBe(2000);
  });

  it("zerar volta ao início", () => {
    const { relogio, avancar } = relogioFalso();
    relogio.iniciar();
    avancar(2000);
    relogio.zerar();
    expect(relogio.ler()).toBe(0);
    expect(relogio.rodando()).toBe(false);
  });
});
