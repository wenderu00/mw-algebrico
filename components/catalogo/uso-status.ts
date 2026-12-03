"use client";

import { useMemo } from "react";

import { useTentativas } from "@/lib/desempenho/armazenamento";
import { statusDoConceito, ultimasPorExercicio, type StatusConceito } from "@/lib/desempenho/metricas";
import type { Tentativa } from "@/lib/desempenho/tipos";

import type { ConceitoResumo } from "./tipos";

export type SituacaoConceito = {
  status: StatusConceito;
  /** Porcentagem dos exercícios do conceito cuja última resposta foi certa. */
  dominioPct: number;
};

export const tomDoStatus: Record<StatusConceito, "neutral" | "info" | "success"> = {
  "nao-iniciado": "neutral",
  "em-estudo": "info",
  dominado: "success",
};

export function situacoes(indice: ConceitoResumo[], tentativas: Tentativa[]): Map<string, SituacaoConceito> {
  const mapa = new Map<string, SituacaoConceito>();
  for (const c of indice) {
    const doConceito = tentativas.filter((t) => t.conceito === c.slug);
    const certas = ultimasPorExercicio(doConceito).filter((t) => t.acertou).length;
    mapa.set(c.slug, {
      status: statusDoConceito(c.slug, doConceito),
      dominioPct: c.exercicios > 0 ? Math.min(100, (certas / c.exercicios) * 100) : 0,
    });
  }
  return mapa;
}

export function useSituacoes(indice: ConceitoResumo[]) {
  const tentativas = useTentativas();
  return useMemo(() => situacoes(indice, tentativas), [indice, tentativas]);
}

/** Primeiro conceito não dominado cujos pré-requisitos já estão dominados ou em estudo. */
export function proximoPasso(indice: ConceitoResumo[], mapa: Map<string, SituacaoConceito>): ConceitoResumo | undefined {
  const status = (slug: string) => mapa.get(slug)?.status ?? "nao-iniciado";
  return indice.find((c) => status(c.slug) !== "dominado" && c.prerequisitos.every((p) => status(p) !== "nao-iniciado"));
}
