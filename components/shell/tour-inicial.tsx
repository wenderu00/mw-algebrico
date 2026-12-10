"use client";

import { useSyncExternalStore } from "react";

import { Kbd } from "@/components/ui/kbd";
import { Tour, type TourStep } from "@/components/ui/tour";

const consultaDesktop = "(min-width: 64rem)";

function assinarLargura(ouvir: () => void) {
  const mq = window.matchMedia(consultaDesktop);
  mq.addEventListener("change", ouvir);
  return () => mq.removeEventListener("change", ouvir);
}

/** Na tela larga a barra lateral está visível e o tour aponta para ela; na estreita, fica centralizado. */
function useDesktop() {
  return useSyncExternalStore(
    assinarLargura,
    () => window.matchMedia(consultaDesktop).matches,
    () => false,
  );
}

export function TourInicial({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const desktop = useDesktop();

  const passos: TourStep[] = [
    {
      placement: "center",
      title: "Boas-vindas ao MW Algébrico",
      content: "Aqui você estuda aritmética e álgebra por conceitos, pratica com cronômetro, faz simulados e vê onde está perdendo pontos ou tempo.",
    },
    {
      target: desktop ? "[data-tour='navegacao']" : undefined,
      placement: desktop ? "right" : "center",
      title: "Navegação",
      content: desktop
        ? "O catálogo reúne todos os conceitos. A trilha mostra a ordem de estudo, o simulado testa vários de uma vez e a revisão traz de volta o que você errou."
        : "Abra o menu no topo para ir ao catálogo, à trilha, ao simulado, à revisão e ao seu desempenho.",
    },
    {
      target: "[data-tour='paleta']",
      placement: "bottom",
      title: "Busca rápida",
      content: (
        <>
          Aperte <Kbd>Ctrl K</Kbd> em qualquer página para achar um conceito pelo nome.
        </>
      ),
    },
    {
      target: desktop ? "[data-tour='desempenho']" : undefined,
      placement: desktop ? "right" : "center",
      title: "Seu desempenho",
      content: "Cada resposta registra acerto e tempo. O painel cruza os dois e diz o que fazer: avançar, ganhar ritmo ou revisar a base.",
    },
  ];

  return <Tour steps={passos} open={open} onOpenChange={onOpenChange} labels={{ dialog: "Tour pelo site" }} />;
}
