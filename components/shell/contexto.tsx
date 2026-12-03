"use client";

import { createContext, useContext } from "react";

export type ControleShell = {
  abrirPaleta: () => void;
  abrirAtalhos: () => void;
  abrirTour: () => void;
};

const nada = () => {};

export const ShellContext = createContext<ControleShell>({ abrirPaleta: nada, abrirAtalhos: nada, abrirTour: nada });

/** Abre a paleta, o diálogo de atalhos e o tour de qualquer página dentro do SiteShell. */
export function useShell() {
  return useContext(ShellContext);
}
