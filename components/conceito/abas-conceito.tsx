"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";

import { DesempenhoConceito } from "@/components/conceito/desempenho-conceito";
import { Praticar } from "@/components/conceito/praticar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const abas = [
  { valor: "entender", rotulo: "Entender" },
  { valor: "exemplos", rotulo: "Exemplos" },
  { valor: "praticar", rotulo: "Praticar" },
  { valor: "desempenho", rotulo: "Desempenho" },
] as const;

type Aba = (typeof abas)[number]["valor"];

const padrao: Aba = "entender";
const eventoLocal = "mw-aba-conceito";

function abaDoHash(hash: string): Aba | null {
  const valor = hash.replace(/^#/, "");
  return abas.some((a) => a.valor === valor) ? (valor as Aba) : null;
}

function assinar(ouvir: () => void) {
  window.addEventListener("hashchange", ouvir);
  window.addEventListener(eventoLocal, ouvir);
  return () => {
    window.removeEventListener("hashchange", ouvir);
    window.removeEventListener(eventoLocal, ouvir);
  };
}

const lerAba = (): Aba => abaDoHash(window.location.hash) ?? padrao;
const lerAbaServidor = (): Aba => padrao;

function escolherAba(valor: string) {
  if (!abaDoHash(valor)) return;
  const url = `${window.location.pathname}${window.location.search}#${valor}`;
  window.history.replaceState(window.history.state, "", url);
  window.dispatchEvent(new Event(eventoLocal));
}

export type AbasConceitoProps = {
  slug: string;
  entender: ReactNode;
  exemplos: ReactNode;
};

export function AbasConceito({ slug, entender, exemplos }: AbasConceitoProps) {
  const aba = useSyncExternalStore(assinar, lerAba, lerAbaServidor);
  const raiz = useRef<HTMLDivElement>(null);

  // Um link "#praticar" vindo de outro ponto da página: leva o aluno ao topo das abas.
  useEffect(() => {
    const aoMudarHash = () => {
      if (abaDoHash(window.location.hash)) raiz.current?.scrollIntoView({ block: "start" });
    };
    window.addEventListener("hashchange", aoMudarHash);
    return () => window.removeEventListener("hashchange", aoMudarHash);
  }, []);

  return (
    <Tabs ref={raiz} value={aba} onValueChange={escolherAba} className="scroll-mt-24">
      <TabsList aria-label="Seções do conceito" className="-mx-4 px-4 sm:mx-0 sm:px-0">
        {abas.map((a) => (
          <TabsTrigger key={a.valor} value={a.valor}>
            {a.rotulo}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="entender">{entender}</TabsContent>
      <TabsContent value="exemplos">{exemplos}</TabsContent>
      <TabsContent value="praticar">
        <Praticar slug={slug} />
      </TabsContent>
      <TabsContent value="desempenho">
        <DesempenhoConceito slug={slug} />
      </TabsContent>
    </Tabs>
  );
}
