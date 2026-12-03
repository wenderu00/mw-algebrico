"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";

import type { ConceitoResumo } from "@/components/catalogo/tipos";
import { proximoPasso, useSituacoes } from "@/components/catalogo/uso-status";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CodeComment } from "@/components/ui/code-comment";
import { Kicker } from "@/components/ui/kicker";
import { Reveal } from "@/components/ui/reveal";
import { Text } from "@/components/ui/typography";
import { useHidratado, useTentativas } from "@/lib/desempenho/armazenamento";

/** Só aparece para quem já respondeu algum exercício. */
export function ContinuarEstudo({ indice }: { indice: ConceitoResumo[] }) {
  const hidratado = useHidratado();
  const tentativas = useTentativas();
  const mapa = useSituacoes(indice);

  if (!hidratado || tentativas.length === 0) return null;

  const ultima = tentativas.reduce((a, b) => (b.data > a.data ? b : a));
  const ultimo = indice.find((c) => c.slug === ultima.conceito);
  const proximo = proximoPasso(indice, mapa);
  const mostrarProximo = proximo && proximo.slug !== ultimo?.slug;

  if (!ultimo && !proximo) return null;

  return (
    <Reveal>
      <Card className="gap-5">
        <Kicker>continue de onde parou</Kicker>
        <div className="grid gap-6 sm:grid-cols-2">
          {ultimo && (
            <div className="flex flex-col gap-3">
              <CodeComment>último praticado</CodeComment>
              <Text tone="ink" className="font-display text-display-sm font-extrabold">
                {ultimo.titulo}
              </Text>
              <Button asChild variant="secondary" className="w-fit">
                <Link href={`/conceitos/${ultimo.slug}/#praticar`}>Praticar de novo</Link>
              </Button>
            </div>
          )}
          {mostrarProximo && (
            <div className="flex flex-col gap-3">
              <CodeComment>próximo da trilha</CodeComment>
              <Text tone="ink" className="font-display text-display-sm font-extrabold">
                {proximo.titulo}
              </Text>
              <Button asChild className="w-fit">
                <Link href={`/conceitos/${proximo.slug}/`}>
                  Abrir conceito
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          )}
        </div>
      </Card>
    </Reveal>
  );
}
