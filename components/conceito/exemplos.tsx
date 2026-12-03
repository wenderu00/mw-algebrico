"use client";

import { useState } from "react";

import { RichText, Tex } from "@/components/math/tex";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Stepper } from "@/components/ui/stepper";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { Exemplo } from "@/content/tipos";

function ExemploResolvido({ exemplo }: { exemplo: Exemplo }) {
  const total = exemplo.passos.length;
  const [revelados, setRevelados] = useState(0);
  const completo = revelados >= total;

  return (
    <article className="flex max-w-measure flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h3 className="font-display text-display-sm font-extrabold text-ink">{exemplo.titulo}</h3>
        <RichText as="p" text={exemplo.enunciado} className="text-lead text-ink" />
      </div>

      <div aria-live="polite" className="flex flex-col gap-6">
        {revelados > 0 && (
          <Stepper
            orientation="vertical"
            aria-label="Passos da resolução"
            current={completo ? total : revelados - 1}
            steps={exemplo.passos.slice(0, revelados).map((passo) => ({
              title: <RichText text={passo.explicacao} />,
              description: passo.conta ? <Tex display className="text-base text-ink">{passo.conta}</Tex> : undefined,
            }))}
          />
        )}
        {completo && (
          <Alert tone="success" title="Resposta">
            <RichText text={exemplo.resposta} className="text-base text-ink" />
          </Alert>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {!completo && (
          <>
            <Button onClick={() => setRevelados((n) => Math.min(n + 1, total))}>
              {revelados === 0 ? "Mostrar primeiro passo" : "Mostrar próximo passo"}
            </Button>
            <Button variant="secondary" onClick={() => setRevelados(total)}>
              Mostrar todos
            </Button>
          </>
        )}
        {revelados > 0 && (
          <Button variant="ghost" onClick={() => setRevelados(0)}>
            Recomeçar
          </Button>
        )}
        <span className="font-mono text-mono-xs text-ink-muted">
          {revelados} de {total} passos
        </span>
      </div>
    </article>
  );
}

export function Exemplos({ exemplos }: { exemplos: Exemplo[] }) {
  const [ativo, setAtivo] = useState(exemplos[0]?.id ?? "");
  const exemplo = exemplos.find((e) => e.id === ativo) ?? exemplos[0];
  if (!exemplo) return null;

  return (
    <div className="flex flex-col gap-8">
      {exemplos.length > 1 && (
        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <ToggleGroup
            type="single"
            aria-label="Escolher exemplo"
            value={exemplo.id}
            onValueChange={(v) => {
              if (v) setAtivo(v);
            }}
          >
            {exemplos.map((e, i) => (
              <ToggleGroupItem key={e.id} value={e.id} title={e.titulo}>
                Exemplo {i + 1}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      )}
      <ExemploResolvido key={exemplo.id} exemplo={exemplo} />
    </div>
  );
}
