import { ArrowLeft, ArrowRight } from "lucide-react";
import NextLink from "next/link";

import { Separator } from "@/components/ui/separator";
import { conceitos } from "@/content";

export function NavegacaoConceito({ slug }: { slug: string }) {
  const i = conceitos.findIndex((c) => c.slug === slug);
  const anterior = i > 0 ? conceitos[i - 1] : undefined;
  const proximo = i >= 0 && i < conceitos.length - 1 ? conceitos[i + 1] : undefined;

  return (
    <nav aria-label="Trilha de conceitos" className="flex flex-col gap-6">
      <Separator />
      <div className="grid gap-4 sm:grid-cols-2">
        {anterior ? (
          <NextLink
            href={`/conceitos/${anterior.slug}/`}
            className="group flex flex-col gap-1 rounded-card border border-line p-4 transition-colors duration-base ease-standard hover:border-accent-line"
          >
            <span className="inline-flex items-center gap-1 font-mono text-mono-xs text-ink-muted">
              <ArrowLeft aria-hidden="true" className="size-4" />
              Anterior
            </span>
            <span className="font-medium text-ink group-hover:text-accent-text">{anterior.titulo}</span>
          </NextLink>
        ) : (
          <span aria-hidden="true" className="hidden sm:block" />
        )}
        {proximo && (
          <NextLink
            href={`/conceitos/${proximo.slug}/`}
            className="group flex flex-col items-end gap-1 rounded-card border border-line p-4 text-right transition-colors duration-base ease-standard hover:border-accent-line"
          >
            <span className="inline-flex items-center gap-1 font-mono text-mono-xs text-ink-muted">
              Próximo
              <ArrowRight aria-hidden="true" className="size-4" />
            </span>
            <span className="font-medium text-ink group-hover:text-accent-text">{proximo.titulo}</span>
          </NextLink>
        )}
      </div>
    </nav>
  );
}
