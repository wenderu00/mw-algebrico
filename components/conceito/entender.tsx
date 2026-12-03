import { ChevronDown } from "lucide-react";

import { RichText, Tex } from "@/components/math/tex";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Kicker } from "@/components/ui/kicker";
import type { Conceito } from "@/content/tipos";

export function Entender({ conceito }: { conceito: Conceito }) {
  const { secoes, errosComuns, exercicios } = conceito;

  return (
    <div className="flex max-w-measure flex-col gap-10">
      <Accordion type="single" collapsible defaultValue={secoes[0]?.id}>
        {secoes.map((secao, i) => (
          <AccordionItem key={secao.id} value={secao.id}>
            <AccordionTrigger>
              <span className="flex items-baseline gap-3">
                <span aria-hidden="true" className="font-mono text-mono-xs text-ink-muted">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span>{secao.titulo}</span>
              </span>
            </AccordionTrigger>
            <AccordionContent className="flex flex-col gap-4">
              {secao.paragrafos.map((p, j) => (
                <RichText key={j} as="p" text={p} className="text-ink-soft" />
              ))}
              {secao.destaque && (
                <div className="min-w-0 rounded-card border border-line bg-surface px-4 text-ink">
                  <Tex display>{secao.destaque}</Tex>
                </div>
              )}
              {secao.dica && (
                <Alert tone="info" title="Dica">
                  <RichText text={secao.dica} />
                </Alert>
              )}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>

      {errosComuns.length > 0 && (
        <section aria-labelledby="erros-comuns" className="flex flex-col gap-4">
          <Kicker id="erros-comuns" asChild>
            <h2>erros comuns</h2>
          </Kicker>
          <Collapsible className="flex flex-col gap-4">
            <CollapsibleTrigger asChild>
              <Button variant="secondary" className="group w-fit">
                Ver os {errosComuns.length} erros mais comuns
                <ChevronDown aria-hidden="true" className="size-4 transition-transform duration-base group-data-[state=open]:rotate-180" />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <ul className="flex flex-col gap-4">
                {errosComuns.map((erro, i) => (
                  <li key={i} className="flex flex-col gap-3 rounded-card border border-line p-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="flex min-w-0 flex-col gap-1 rounded-control bg-danger-soft px-3 py-2">
                        <span className="font-mono text-mono-xs text-danger-text">errado</span>
                        <RichText text={erro.errado} className="overflow-x-auto text-danger-text line-through" />
                      </div>
                      <div className="flex min-w-0 flex-col gap-1 rounded-control bg-success-soft px-3 py-2">
                        <span className="font-mono text-mono-xs text-success-text">certo</span>
                        <RichText text={erro.certo} className="overflow-x-auto text-success-text" />
                      </div>
                    </div>
                    <RichText as="p" text={erro.porque} className="text-sm text-ink-soft" />
                  </li>
                ))}
              </ul>
            </CollapsibleContent>
          </Collapsible>
        </section>
      )}

      <Card>
        <CardHeader>
          <CardTitle as="h2">Pronto para praticar?</CardTitle>
          <CardDescription>
            São {exercicios.length} exercícios cronometrados, um de cada vez. Comece pela fixação.
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Button asChild>
            <a href="#praticar">Começar a praticar</a>
          </Button>
          <Button asChild variant="ghost">
            <a href="#exemplos">Ver exemplos resolvidos</a>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
