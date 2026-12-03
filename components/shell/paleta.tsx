"use client";

import { BookOpen, Keyboard, SunMoon } from "lucide-react";
import { useRouter } from "next/navigation";

import type { ConceitoResumo } from "@/components/catalogo/tipos";
import { CommandPalette, CommandPaletteItem } from "@/components/ui/command-palette";
import { CommandGroup, CommandSeparator, CommandShortcut } from "@/components/ui/command";
import { setTheme, useTheme } from "@/components/ui/theme-toggle";
import { blocos } from "@/content/tipos";

import { paginas } from "./navegacao";

export type PaletaProps = {
  indice: ConceitoResumo[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onVerAtalhos: () => void;
};

export function Paleta({ indice, open, onOpenChange, onVerAtalhos }: PaletaProps) {
  const router = useRouter();
  const tema = useTheme();

  function alternarTema() {
    const escuroAgora = tema === "dark" || (tema === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    setTheme(escuroAgora ? "light" : "dark");
  }

  return (
    <CommandPalette
      open={open}
      onOpenChange={onOpenChange}
      title="Busca rápida"
      placeholder="Busque um conceito ou uma página"
      emptyText="Nada encontrado. Tente outra palavra."
    >
      <CommandGroup heading="Conceitos">
        {indice.map((c) => (
          <CommandPaletteItem key={c.slug} value={`conceito ${c.slug}`} keywords={[c.titulo, blocos[c.bloco].nome]} onSelect={() => router.push(`/conceitos/${c.slug}/`)}>
            <BookOpen aria-hidden="true" className="text-ink-muted" />
            <span className="truncate">{c.titulo}</span>
            <CommandShortcut>{blocos[c.bloco].nome.toLowerCase()}</CommandShortcut>
          </CommandPaletteItem>
        ))}
      </CommandGroup>
      <CommandSeparator />
      <CommandGroup heading="Ir para">
        {paginas.map((p) => (
          <CommandPaletteItem key={p.href} value={`pagina ${p.rotulo}`} keywords={[p.rotulo]} onSelect={() => router.push(p.href)}>
            <p.icone aria-hidden="true" className="text-ink-muted" />
            <span>{p.rotulo}</span>
          </CommandPaletteItem>
        ))}
      </CommandGroup>
      <CommandSeparator />
      <CommandGroup heading="Ações">
        <CommandPaletteItem value="acao alternar tema" keywords={["tema", "escuro", "claro"]} onSelect={alternarTema}>
          <SunMoon aria-hidden="true" className="text-ink-muted" />
          <span>Alternar tema</span>
        </CommandPaletteItem>
        <CommandPaletteItem value="acao ver atalhos" keywords={["atalhos", "teclado"]} onSelect={onVerAtalhos}>
          <Keyboard aria-hidden="true" className="text-ink-muted" />
          <span>Ver atalhos de teclado</span>
        </CommandPaletteItem>
      </CommandGroup>
    </CommandPalette>
  );
}
