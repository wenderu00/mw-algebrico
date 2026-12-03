"use client";

import { SearchX } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CodeComment } from "@/components/ui/code-comment";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from "@/components/ui/context-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { MultiSelect } from "@/components/ui/multi-select";
import { Progress } from "@/components/ui/progress";
import { Reveal } from "@/components/ui/reveal";
import { SearchInput } from "@/components/ui/search-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { blocos, type Bloco } from "@/content/tipos";
import { useHidratado } from "@/lib/desempenho/armazenamento";
import { statusRotulo, type StatusConceito } from "@/lib/desempenho/metricas";

import { normalizar, ordemDosBlocos, type ConceitoResumo } from "./tipos";
import { tomDoStatus, useSituacoes, type SituacaoConceito } from "./uso-status";

type Ordem = "trilha" | "nivel" | "nome";

const opcoesStatus = (Object.keys(statusRotulo) as StatusConceito[]).map((s) => ({ value: s, label: statusRotulo[s] }));

function CardConceito({ conceito, situacao, hidratado }: { conceito: ConceitoResumo; situacao?: SituacaoConceito; hidratado: boolean }) {
  const router = useRouter();
  const href = `/conceitos/${conceito.slug}/`;
  const status = situacao?.status ?? "nao-iniciado";

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <Card interactive className="h-full gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="accent">{`nível ${conceito.nivel}`}</Badge>
            {hidratado && <Badge tone={tomDoStatus[status]}>{statusRotulo[status]}</Badge>}
          </div>
          <CardHeader>
            <CardTitle>
              <CardAction asChild>
                <Link href={href}>{conceito.titulo}</Link>
              </CardAction>
            </CardTitle>
            <CardDescription>{conceito.resumo}</CardDescription>
          </CardHeader>
          <div className="mt-auto flex flex-col gap-2">
            <CodeComment>{`${conceito.exercicios} exercícios · ${blocos[conceito.bloco].nome.toLowerCase()}`}</CodeComment>
            {hidratado && status !== "nao-iniciado" && (
              <Progress size="sm" value={situacao?.dominioPct ?? 0} aria-label={`Domínio de ${conceito.titulo}`} />
            )}
          </div>
        </Card>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem onSelect={() => router.push(href)}>Abrir</ContextMenuItem>
        <ContextMenuItem onSelect={() => router.push(`${href}#praticar`)}>Praticar</ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onSelect={() => router.push(`${href}#desempenho`)}>Ver desempenho</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

export function Catalogo({ indice, bloco }: { indice: ConceitoResumo[]; bloco: Bloco | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const hidratado = useHidratado();
  const mapa = useSituacoes(indice);
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState<string[]>([]);
  const [ordem, setOrdem] = useState<Ordem>("trilha");

  function trocarBloco(valor: string) {
    const proximo = valor && valor !== "todos" ? valor : null;
    router.replace(proximo ? `${pathname}?bloco=${proximo}` : pathname, { scroll: false });
  }

  function limpar() {
    setBusca("");
    setStatus([]);
    if (bloco) trocarBloco("todos");
  }

  const lista = useMemo(() => {
    const termos = normalizar(busca).split(/\s+/).filter(Boolean);
    const filtrados = indice.filter((c) => {
      if (bloco && c.bloco !== bloco) return false;
      if (status.length && !status.includes(mapa.get(c.slug)?.status ?? "nao-iniciado")) return false;
      const texto = normalizar(`${c.titulo} ${c.resumo}`);
      return termos.every((t) => texto.includes(t));
    });
    if (ordem === "nivel") return [...filtrados].sort((a, b) => a.nivel - b.nivel || a.ordem - b.ordem);
    if (ordem === "nome") return [...filtrados].sort((a, b) => a.titulo.localeCompare(b.titulo, "pt-BR"));
    return filtrados;
  }, [indice, bloco, status, busca, ordem, mapa]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput
            value={busca}
            onValueChange={setBusca}
            placeholder="Buscar por nome ou assunto"
            aria-label="Buscar conceitos"
            className="min-w-0"
          />
          <ToggleGroup type="single" aria-label="Filtrar por bloco" value={bloco ?? "todos"} onValueChange={trocarBloco} className="max-w-full overflow-x-auto">
            <ToggleGroupItem value="todos">Todos</ToggleGroupItem>
            {ordemDosBlocos.map((b) => (
              <ToggleGroupItem key={b} value={b}>
                {blocos[b].nome}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:max-w-2xl">
          <MultiSelect
            options={opcoesStatus}
            value={status}
            onValueChange={setStatus}
            placeholder="Qualquer status"
            addLabel="Mais status"
            searchPlaceholder="Filtrar status"
            aria-label="Filtrar por status"
          />
          <Select value={ordem} onValueChange={(v) => setOrdem(v as Ordem)}>
            <SelectTrigger aria-label="Ordenar conceitos">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="trilha">Ordem da trilha</SelectItem>
              <SelectItem value="nivel">Por nível</SelectItem>
              <SelectItem value="nome">Por nome</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <CodeComment aria-live="polite">{lista.length === 1 ? "1 conceito" : `${lista.length} conceitos`}</CodeComment>

      {lista.length === 0 ? (
        <EmptyState
          icon={<SearchX aria-hidden="true" />}
          title="Nenhum conceito com esses filtros"
          description="Tente outra palavra ou tire algum filtro."
          actions={
            <Button variant="secondary" onClick={limpar}>
              Limpar filtros
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {lista.map((c, i) => (
            <Reveal as="li" key={c.slug} index={Math.min(i, 8)} distance="md">
              <CardConceito conceito={c} situacao={mapa.get(c.slug)} hidratado={hidratado} />
            </Reveal>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Lê ?bloco= da URL. Precisa de Suspense em volta (export estático). */
export function CatalogoComUrl({ indice }: { indice: ConceitoResumo[] }) {
  const params = useSearchParams();
  const valor = params.get("bloco");
  const bloco = valor && Object.hasOwn(blocos, valor) ? (valor as Bloco) : null;
  return <Catalogo indice={indice} bloco={bloco} />;
}
