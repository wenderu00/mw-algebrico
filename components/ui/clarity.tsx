"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export type ClarityProps = {
  /** ID do projeto no Microsoft Clarity (Settings > Setup). É público: fica no HTML de qualquer forma. */
  id: string;
  /** Hostname de produção, sem protocolo. Em qualquer outro (localhost, testes, prévias) o script não carrega. */
  dominio: string;
  /**
   * Caminhos que nunca são gravados, como aparecem na barra de endereço. "/mapa" vale para /mapa, /mapa/ e /mapa/...
   * Nessas rotas o script não carrega; se o Clarity já estiver rodando, a entrada nelas recarrega a página sem ele.
   */
  excluir?: string[];
};

type JanelaComClarity = Window & { clarity?: ((...args: unknown[]) => void) & { q?: unknown[][] } };

const marcador = "data-mw-clarity";

function emRotaExcluida(caminho: string, rotas: string[]) {
  return rotas.some((rota) => {
    const base = rota.replace(/\/+$/, "");
    return caminho === base || caminho.startsWith(`${base}/`);
  });
}

function clarityCarregado() {
  return document.querySelector(`script[${marcador}]`) !== null;
}

function injetarClarity(id: string) {
  const janela = window as JanelaComClarity;
  janela.clarity =
    janela.clarity ||
    function (...args: unknown[]) {
      const fila = (janela.clarity!.q = janela.clarity!.q || []);
      fila.push(args);
    };
  const tag = document.createElement("script");
  tag.async = true;
  tag.src = `https://www.clarity.ms/tag/${id}`;
  tag.setAttribute(marcador, id);
  document.head.appendChild(tag);
}

/**
 * Microsoft Clarity no layout raiz: carrega o script depois do load da página, só no domínio de produção e fora das
 * rotas de `excluir`. Não renderiza nada.
 */
export function Clarity({ id, dominio, excluir = [] }: ClarityProps) {
  const pathname = usePathname();
  const rotas = excluir.join("\n");

  useEffect(() => {
    if (location.hostname !== dominio) return;
    const lista = rotas ? rotas.split("\n") : [];
    if (emRotaExcluida(location.pathname, lista)) {
      if (clarityCarregado()) location.reload();
      return;
    }
    if (clarityCarregado()) return;
    const carregar = () => {
      if (!clarityCarregado() && !emRotaExcluida(location.pathname, lista)) injetarClarity(id);
    };
    if (document.readyState === "complete") {
      carregar();
      return;
    }
    window.addEventListener("load", carregar, { once: true });
    return () => window.removeEventListener("load", carregar);
  }, [id, dominio, rotas, pathname]);

  useEffect(() => {
    if (location.hostname !== dominio || !rotas) return;
    const lista = rotas.split("\n");

    function aoClicar(evento: MouseEvent) {
      if (!clarityCarregado() || evento.defaultPrevented || evento.button !== 0) return;
      if (evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return;
      const link = evento.target instanceof Element ? evento.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement) || link.hasAttribute("download")) return;
      if (link.target && link.target !== "_self") return;
      const destino = new URL(link.href, location.href);
      if (destino.origin !== location.origin || !emRotaExcluida(destino.pathname, lista)) return;
      evento.preventDefault();
      evento.stopPropagation();
      location.assign(destino.href);
    }

    function aoVoltarOuAvancar() {
      if (clarityCarregado() && emRotaExcluida(location.pathname, lista)) location.reload();
    }

    window.addEventListener("click", aoClicar, true);
    window.addEventListener("popstate", aoVoltarOuAvancar);
    return () => {
      window.removeEventListener("click", aoClicar, true);
      window.removeEventListener("popstate", aoVoltarOuAvancar);
    };
  }, [dominio, rotas]);

  return null;
}
