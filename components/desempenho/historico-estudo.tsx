"use client";

import { chaveDia, diaDaChave, formatarDataTexto, formatarRitmo } from "@/components/desempenho/formatos";
import { Calendar } from "@/components/ui/calendar";
import { Card } from "@/components/ui/card";
import { CodeComment } from "@/components/ui/code-comment";
import { Timeline, type TimelineItem } from "@/components/ui/timeline";
import { conceitoPorSlug } from "@/content";
import { series } from "@/content/tipos";
import { classificar, formatarPct, origemRotulo, sessoes } from "@/lib/desempenho/metricas";
import type { Tentativa } from "@/lib/desempenho/tipos";

const maxSessoes = 8;

export function HistoricoEstudo({ tentativas }: { tentativas: Tentativa[] }) {
  const recentes = sessoes(tentativas).reverse().slice(0, maxSessoes);
  const dias = [...new Set(tentativas.map((t) => chaveDia(t.data)))].sort().map(diaDaChave);
  const ultimoDia = dias.at(-1);

  const itens: TimelineItem[] = recentes.map((s) => {
    const c = classificar(s.resumo);
    return {
      title:
        s.origem === "conceito"
          ? `${conceitoPorSlug(s.conceito)?.titulo ?? s.conceito} · ${series[s.serie].nome}`
          : `${origemRotulo[s.origem]} · ${new Set(s.tentativas.map((t) => t.conceito)).size} conceitos`,
      description: c
        ? `${c.rotulo}: ${formatarPct(s.resumo.acertoPct)} de acerto em ${s.resumo.total} exercícios, ritmo ${formatarRitmo(s.resumo.ritmo)}.`
        : undefined,
      date: formatarDataTexto(s.inicio),
      dateTime: s.inicio,
      tone: c?.tom ?? "neutral",
    };
  });

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto]">
      <section aria-labelledby="historico-sessoes" className="flex flex-col gap-4">
        <h3 id="historico-sessoes" className="font-medium text-ink">
          Últimas sessões
        </h3>
        {itens.length > 0 ? (
          <Timeline items={itens} aria-label="Últimas sessões de prática" />
        ) : (
          <p className="text-ink-soft">Nenhuma sessão neste filtro.</p>
        )}
      </section>
      <section aria-labelledby="historico-dias" className="flex flex-col gap-4">
        <h3 id="historico-dias" className="font-medium text-ink">
          Dias de estudo
        </h3>
        <Card className="w-fit gap-3 p-4">
          <Calendar
            aria-label="Dias de estudo"
            defaultMonth={ultimoDia}
            modifiers={{ estudo: dias }}
            modifiersClassNames={{ estudo: "rounded-control bg-accent-soft font-semibold text-accent-text" }}
            labels={{ labelGridcell: (data, mods) => `${formatarDataTexto(data)}${mods?.estudo ? ", com estudo" : ""}` }}
          />
          <CodeComment>
            {dias.length} {dias.length === 1 ? "dia" : "dias"} com estudo, em destaque
          </CodeComment>
        </Card>
      </section>
    </div>
  );
}
