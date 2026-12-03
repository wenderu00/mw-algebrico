"use client";

import { useEffect, useSyncExternalStore } from "react";

export type Densidade = "compacta" | "padrao" | "ampla";

export const chaveDensidade = "mw-algebrico:densidade";
const evento = "mw-algebrico:densidade";

function ler(): Densidade {
  try {
    const valor = window.localStorage.getItem(chaveDensidade);
    return valor === "compacta" || valor === "ampla" ? valor : "padrao";
  } catch {
    return "padrao";
  }
}

function assinar(ouvir: () => void) {
  window.addEventListener(evento, ouvir);
  window.addEventListener("storage", ouvir);
  return () => {
    window.removeEventListener(evento, ouvir);
    window.removeEventListener("storage", ouvir);
  };
}

function aplicar(d: Densidade) {
  if (d === "padrao") delete document.documentElement.dataset.density;
  else document.documentElement.dataset.density = d;
}

export function definirDensidade(d: Densidade) {
  try {
    if (d === "padrao") window.localStorage.removeItem(chaveDensidade);
    else window.localStorage.setItem(chaveDensidade, d);
  } catch {
    // Sem armazenamento: vale só nesta visita.
  }
  aplicar(d);
  window.dispatchEvent(new Event(evento));
}

export function useDensidade(): Densidade {
  return useSyncExternalStore(assinar, ler, () => "padrao" as Densidade);
}

/** Aplica a densidade salva no carregamento e quando ela muda (inclusive em outra aba). */
export function AplicarDensidade() {
  const densidade = useDensidade();
  useEffect(() => aplicar(densidade), [densidade]);
  return null;
}
