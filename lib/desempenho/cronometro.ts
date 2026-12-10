"use client";

import { useCallback, useEffect, useState } from "react";

export type Relogio = {
  iniciar: () => void;
  pausar: () => void;
  /** Pausa e devolve o tempo ativo acumulado, em ms. */
  parar: () => number;
  zerar: () => void;
  /** Tempo ativo acumulado até agora, em ms. */
  ler: () => number;
  rodando: () => boolean;
};

/** Relógio puro: só soma os trechos entre iniciar e pausar. `now` devolve ms (performance.now no navegador). */
export function criarRelogio(now: () => number): Relogio {
  let acumulado = 0;
  let inicio: number | null = null;

  const ler = () => acumulado + (inicio === null ? 0 : now() - inicio);
  const pausar = () => {
    if (inicio === null) return;
    acumulado += now() - inicio;
    inicio = null;
  };

  return {
    iniciar: () => {
      if (inicio === null) inicio = now();
    },
    pausar,
    parar: () => {
      pausar();
      return acumulado;
    },
    zerar: () => {
      acumulado = 0;
      inicio = null;
    },
    ler,
    rodando: () => inicio !== null,
  };
}

const agora = () => performance.now();

/**
 * Cronômetro de tempo ativo. Pausa sozinho com a aba oculta e retoma ao voltar, se estava rodando.
 * `ms` é atualizado cerca de 4 vezes por segundo; `parar()` devolve o valor exato.
 */
export function useCronometro() {
  const [relogio] = useState(() => criarRelogio(agora));
  const [ms, setMs] = useState(0);
  const [rodando, setRodando] = useState(false);

  useEffect(() => {
    if (!rodando) return;
    const id = window.setInterval(() => setMs(relogio.ler()), 250);
    const aoMudarVisibilidade = () => {
      if (document.visibilityState === "hidden") relogio.pausar();
      else relogio.iniciar();
      setMs(relogio.ler());
    };
    document.addEventListener("visibilitychange", aoMudarVisibilidade);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", aoMudarVisibilidade);
    };
  }, [rodando, relogio]);

  const iniciar = useCallback(() => {
    if (document.visibilityState !== "hidden") relogio.iniciar();
    setRodando(true);
  }, [relogio]);

  const pausar = useCallback(() => {
    relogio.pausar();
    setRodando(false);
    setMs(relogio.ler());
  }, [relogio]);

  const parar = useCallback(() => {
    const total = relogio.parar();
    setRodando(false);
    setMs(total);
    return total;
  }, [relogio]);

  const zerar = useCallback(() => {
    relogio.zerar();
    setRodando(false);
    setMs(0);
  }, [relogio]);

  /** Leitura exata, sem parar (o `ms` do estado só atualiza 4 vezes por segundo). */
  const ler = useCallback(() => relogio.ler(), [relogio]);

  return { ms, rodando, iniciar, pausar, parar, zerar, ler };
}
