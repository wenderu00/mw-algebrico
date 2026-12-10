"use client";

import { Keyboard } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Fragment, Suspense, useMemo, useState, type ReactNode } from "react";

import { AplicarDensidade } from "@/components/ajustes/densidade";
import { visualDoBloco } from "@/components/catalogo/blocos-visual";
import { ordemDosBlocos, type ConceitoResumo } from "@/components/catalogo/tipos";
import {
  AppShell,
  AppShellBody,
  AppShellHeader,
  AppShellMain,
  AppShellNav,
  AppShellNavGroup,
  AppShellNavItem,
  AppShellSidebar,
  useAppShell,
} from "@/components/ui/app-shell";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { CommandPaletteTrigger } from "@/components/ui/command-palette";
import { IconButton } from "@/components/ui/icon-button";
import { LogoBlock } from "@/components/ui/logo-block";
import { ScrollProgress } from "@/components/ui/scroll-progress";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { blocos, type Bloco } from "@/content/tipos";
import { atualizarPreferencias, useHidratado, usePreferencias, useTentativas } from "@/lib/desempenho/armazenamento";
import { filaDeRevisao } from "@/lib/desempenho/revisao";
import { cn } from "@/lib/utils";

import { DialogoAtalhos } from "./atalhos";
import { ShellContext, type ControleShell } from "./contexto";
import { paginaAtiva, paginas, semBarraFinal } from "./navegacao";
import { Paleta } from "./paleta";
import { TourInicial } from "./tour-inicial";

function Marca() {
  const { collapsed } = useAppShell();
  return (
    <Link href="/" className="flex items-center gap-3 rounded-control no-underline" aria-label="MW Algébrico, início">
      <LogoBlock size="sm">MW</LogoBlock>
      {!collapsed && <span className="font-display text-display-sm font-extrabold text-ink">Algébrico</span>}
    </Link>
  );
}

function RodapeLateral() {
  const { collapsed } = useAppShell();
  const prefs = usePreferencias();
  const hidratado = useHidratado();
  const nome = hidratado && prefs.nome.trim() ? prefs.nome.trim() : "Visitante";
  const inicial = nome[0]?.toUpperCase() ?? "V";

  const perfil = (
    <Link href="/ajustes/" className={cn("flex min-w-0 items-center gap-3 rounded-control no-underline", collapsed && "justify-center")}>
      <Avatar name={inicial} size="sm" decorative />
      {!collapsed && (
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-medium text-ink">{nome}</span>
          <span className="font-mono text-mono-xs text-ink-muted">ajustes</span>
        </span>
      )}
      {collapsed && <span className="sr-only">{`${nome}, ajustes`}</span>}
    </Link>
  );

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{perfil}</TooltipTrigger>
        <TooltipContent side="right">{nome}</TooltipContent>
      </Tooltip>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {perfil}
      <ThemeToggle className="w-full justify-between" />
    </div>
  );
}

function GrupoBlocos({ ativo }: { ativo: Bloco | null }) {
  return (
    <AppShellNavGroup label="Blocos">
      {ordemDosBlocos.map((b) => {
        const Icone = visualDoBloco[b].icone;
        return (
          <AppShellNavItem key={b} asChild label={blocos[b].nome} icon={<Icone />} active={ativo === b}>
            <Link href={`/conceitos/?bloco=${b}`} />
          </AppShellNavItem>
        );
      })}
    </AppShellNavGroup>
  );
}

function GrupoBlocosComUrl() {
  const pathname = usePathname();
  const params = useSearchParams();
  const bloco = params.get("bloco");
  const ativo = semBarraFinal(pathname) === "/conceitos" && bloco && Object.hasOwn(blocos, bloco) ? (bloco as Bloco) : null;
  return <GrupoBlocos ativo={ativo} />;
}

function Migalhas({ indice }: { indice: ConceitoResumo[] }) {
  const pathname = semBarraFinal(usePathname());
  const partes = pathname.split("/").filter(Boolean);
  const itens: { rotulo: string; href?: string }[] = [{ rotulo: "Início", href: "/" }];

  const pagina = paginas.find((p) => p.href !== "/" && paginaAtiva(pathname, p.href));
  if (pagina) itens.push({ rotulo: pagina.rotulo, href: pagina.href });
  if (partes[0] === "conceitos" && partes[1]) {
    const conceito = indice.find((c) => c.slug === partes[1]);
    if (conceito) itens.push({ rotulo: conceito.titulo });
  }

  return (
    <Breadcrumb className="hidden min-w-0 sm:block">
      <BreadcrumbList>
        {itens.map((item, i) => {
          const ultimo = i === itens.length - 1;
          return (
            <Fragment key={item.rotulo}>
              <BreadcrumbItem>
                {ultimo || !item.href ? (
                  <BreadcrumbPage className="truncate">{item.rotulo}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link href={item.href}>{item.rotulo}</Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
              {!ultimo && <BreadcrumbSeparator />}
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

export function ShellCliente({ indice, children }: { indice: ConceitoResumo[]; children: ReactNode }) {
  const pathname = usePathname();
  const prefs = usePreferencias();
  const hidratado = useHidratado();
  const [paleta, setPaleta] = useState(false);
  const [atalhos, setAtalhos] = useState(false);
  const [tourManual, setTourManual] = useState(false);
  const tourAberto = hidratado && (tourManual || !prefs.tourVisto);

  const controle = useMemo<ControleShell>(
    () => ({
      abrirPaleta: () => setPaleta(true),
      abrirAtalhos: () => setAtalhos(true),
      abrirTour: () => setTourManual(true),
    }),
    [],
  );

  const pendentes = usePendentesRevisao();
  const grupos = (["Estudar", "Acompanhar"] as const).map((grupo) => ({ grupo, itens: paginas.filter((p) => p.grupo === grupo) }));

  return (
    <ShellContext.Provider value={controle}>
      <AplicarDensidade />
      <AppShell>
        <AppShellSidebar brand={<Marca />} footer={<RodapeLateral />}>
          <AppShellNav data-tour="navegacao">
            {grupos.map(({ grupo, itens }) => (
              <AppShellNavGroup key={grupo} label={grupo}>
                {itens.map((p) => (
                  <AppShellNavItem
                    key={p.href}
                    asChild
                    label={p.rotulo}
                    icon={<p.icone />}
                    active={paginaAtiva(pathname, p.href)}
                    badge={
                      p.href === "/revisao/" && pendentes > 0 ? (
                        <Badge tone="warning" aria-label={`${pendentes} para revisar`}>
                          {pendentes}
                        </Badge>
                      ) : undefined
                    }
                    data-tour={p.href === "/desempenho/" ? "desempenho" : undefined}
                  >
                    <Link href={p.href} />
                  </AppShellNavItem>
                ))}
              </AppShellNavGroup>
            ))}
            <Suspense fallback={<GrupoBlocos ativo={null} />}>
              <GrupoBlocosComUrl />
            </Suspense>
          </AppShellNav>
        </AppShellSidebar>
        <AppShellBody>
          <AppShellHeader>
            <ScrollProgress className="fixed inset-x-0 top-0 z-sticky" />
            <Migalhas indice={indice} />
            <div className="ml-auto flex items-center gap-2">
              <CommandPaletteTrigger data-tour="paleta" label="Buscar conceito" onClick={() => setPaleta(true)} />
              <Tooltip>
                <TooltipTrigger asChild>
                  <IconButton aria-label="Ver atalhos de teclado" size="sm" className="hidden sm:inline-flex" onClick={() => setAtalhos(true)}>
                    <Keyboard aria-hidden="true" />
                  </IconButton>
                </TooltipTrigger>
                <TooltipContent>Atalhos de teclado</TooltipContent>
              </Tooltip>
            </div>
          </AppShellHeader>
          <AppShellMain>{children}</AppShellMain>
        </AppShellBody>
      </AppShell>
      <Paleta indice={indice} open={paleta} onOpenChange={setPaleta} onVerAtalhos={() => setAtalhos(true)} />
      <DialogoAtalhos open={atalhos} onOpenChange={setAtalhos} />
      <TourInicial
        open={tourAberto}
        onOpenChange={(aberto) => {
          if (aberto) return;
          setTourManual(false);
          if (!prefs.tourVisto) atualizarPreferencias({ tourVisto: true });
        }}
      />
    </ShellContext.Provider>
  );
}

/** Quantos exercícios estão vencidos na fila de revisão (0 antes da hidratação). */
function usePendentesRevisao() {
  const hidratado = useHidratado();
  const tentativas = useTentativas();
  return useMemo(() => (hidratado ? filaDeRevisao(tentativas).pendentes.length : 0), [hidratado, tentativas]);
}
