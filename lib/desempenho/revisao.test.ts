import { describe, expect, it } from "vitest";

import { estadoDaRevisao, filaDeRevisao } from "./revisao";
import type { Tentativa } from "./tipos";

function t(data: string, p: Partial<Tentativa> = {}): Tentativa {
  return {
    exercicioId: "e1",
    conceito: "porcentagem",
    serie: "fixacao",
    acertou: true,
    tempoMs: 20_000,
    tempoRefMs: 30_000,
    respostaDada: "1",
    data: new Date(data).toISOString(),
    sessaoId: "s",
    ...p,
  };
}

describe("revisão espaçada", () => {
  it("acerto no ritmo não entra na fila", () => {
    expect(estadoDaRevisao([t("2026-03-01T10:00")])).toEqual([]);
  });

  it("erro entra na fila já vencido", () => {
    const { pendentes, agendadas } = filaDeRevisao([t("2026-03-01T10:00", { acertou: false })], new Date("2026-03-01T10:05"));
    expect(pendentes).toHaveLength(1);
    expect(pendentes[0]).toMatchObject({ motivo: "erro", caixa: 0 });
    expect(agendadas).toHaveLength(0);
  });

  it("acerto lento também entra na fila", () => {
    const [item] = estadoDaRevisao([t("2026-03-01T10:00", { tempoMs: 50_000 })]);
    expect(item.motivo).toBe("lento");
  });

  it("acertos vencidos sobem de caixa (1, 3 e 7 dias) até sair", () => {
    const erro = t("2026-03-01T10:00", { acertou: false });
    const r1 = t("2026-03-01T10:10");
    expect(estadoDaRevisao([erro, r1])[0]).toMatchObject({ caixa: 1 });
    expect(new Date(estadoDaRevisao([erro, r1])[0].vence)).toEqual(new Date("2026-03-02T00:00"));

    const cedo = t("2026-03-01T20:00");
    expect(estadoDaRevisao([erro, r1, cedo])[0].caixa).toBe(1);

    const r2 = t("2026-03-02T09:00");
    const r3 = t("2026-03-05T09:00");
    expect(estadoDaRevisao([erro, r1, r2, r3])[0]).toMatchObject({ caixa: 3 });
    expect(new Date(estadoDaRevisao([erro, r1, r2, r3])[0].vence)).toEqual(new Date("2026-03-12T00:00"));

    const r4 = t("2026-03-12T08:00");
    expect(estadoDaRevisao([erro, r1, r2, r3, r4])).toEqual([]);
  });

  it("novo erro volta para a caixa 0 e conta a queda", () => {
    const ts = [t("2026-03-01T10:00", { acertou: false }), t("2026-03-01T10:10"), t("2026-03-02T10:00", { acertou: false })];
    expect(estadoDaRevisao(ts)[0]).toMatchObject({ caixa: 0, quedas: 2 });
  });

  it("separa pendentes de agendadas", () => {
    const ts = [t("2026-03-01T10:00", { acertou: false }), t("2026-03-01T10:10"), t("2026-03-01T11:00", { exercicioId: "e2", acertou: false })];
    const { pendentes, agendadas } = filaDeRevisao(ts, new Date("2026-03-01T12:00"));
    expect(pendentes.map((i) => i.exercicioId)).toEqual(["e2"]);
    expect(agendadas.map((i) => i.exercicioId)).toEqual(["e1"]);
  });
});
