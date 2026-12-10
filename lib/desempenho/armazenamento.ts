"use client";

import { useSyncExternalStore } from "react";

import type { Dados, Preferencias, Tentativa } from "./tipos";

export const chaveArmazenamento = "mw-algebrico:v1";

export const preferenciasPadrao: Preferencias = {
  mostrarCronometro: true,
  exerciciosPorSerie: 0,
  tourVisto: false,
  nome: "",
};

const vazio: Dados = { versao: 1, tentativas: [], preferencias: preferenciasPadrao };

let cache: Dados | null = null;
const ouvintes = new Set<() => void>();

function ler(): Dados {
  if (cache) return cache;
  if (typeof window === "undefined") return vazio;
  try {
    const bruto = window.localStorage.getItem(chaveArmazenamento);
    cache = bruto ? normalizar(JSON.parse(bruto)) : vazio;
  } catch {
    cache = vazio;
  }
  return cache;
}

/** Aceita qualquer JSON e devolve Dados válidos (usado também na restauração de backup). */
export function normalizar(valor: unknown): Dados {
  if (!valor || typeof valor !== "object") return vazio;
  const v = valor as Partial<Dados>;
  const tentativas = Array.isArray(v.tentativas)
    ? v.tentativas.filter(
        (t): t is Tentativa =>
          !!t && typeof t.exercicioId === "string" && typeof t.conceito === "string" && typeof t.tempoMs === "number" && typeof t.acertou === "boolean",
      )
    : [];
  return { versao: 1, tentativas, preferencias: { ...preferenciasPadrao, ...(v.preferencias ?? {}) } };
}

function gravar(dados: Dados) {
  cache = dados;
  try {
    window.localStorage.setItem(chaveArmazenamento, JSON.stringify(dados));
  } catch {
    // Sem espaço ou modo privado: mantém em memória.
  }
  ouvintes.forEach((ouvir) => ouvir());
}

function assinar(ouvir: () => void) {
  ouvintes.add(ouvir);
  const aoMudarOutraAba = (e: StorageEvent) => {
    if (e.key === chaveArmazenamento) {
      cache = null;
      ouvir();
    }
  };
  window.addEventListener("storage", aoMudarOutraAba);
  return () => {
    ouvintes.delete(ouvir);
    window.removeEventListener("storage", aoMudarOutraAba);
  };
}

const lerServidor = () => vazio;

/** Todos os dados, reativos. No build estático (servidor) devolve dados vazios. */
export function useDados(): Dados {
  return useSyncExternalStore(assinar, ler, lerServidor);
}

export function useTentativas(): Tentativa[] {
  return useDados().tentativas;
}

export function usePreferencias(): Preferencias {
  return useDados().preferencias;
}

/** true depois da hidratação: use para não mostrar "vazio" antes de ler o localStorage. */
export function useHidratado(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export function registrarTentativa(t: Tentativa) {
  registrarTentativas([t]);
}

/** Grava várias de uma vez (o simulado entrega a prova inteira no fim). */
export function registrarTentativas(ts: Tentativa[]) {
  if (ts.length === 0) return;
  const d = ler();
  gravar({ ...d, tentativas: [...d.tentativas, ...ts] });
}

export function atualizarPreferencias(p: Partial<Preferencias>) {
  const d = ler();
  gravar({ ...d, preferencias: { ...d.preferencias, ...p } });
}

export function apagarHistorico() {
  const d = ler();
  gravar({ ...d, tentativas: [] });
}

export function exportarDados(): string {
  return JSON.stringify(ler(), null, 2);
}

/** Substitui tudo pelo backup. Devolve quantas tentativas foram restauradas. */
export function importarDados(json: string): number {
  const dados = normalizar(JSON.parse(json));
  gravar(dados);
  return dados.tentativas.length;
}

export function novaSessaoId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
