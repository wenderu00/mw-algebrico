"use client";

import type { ReactNode } from "react";

import { useIsMac } from "@/components/ui/command-palette";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";

export function DialogoAtalhos({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const isMac = useIsMac();
  const atalhos: { teclas: ReactNode; descricao: string }[] = [
    { teclas: <Kbd>{isMac ? "⌘ K" : "Ctrl K"}</Kbd>, descricao: "Abrir a busca rápida" },
    {
      teclas: (
        <>
          <Kbd>1</Kbd>
          <span className="font-mono text-mono-xs text-ink-muted">a</span>
          <Kbd>5</Kbd>
        </>
      ),
      descricao: "Escolher a alternativa de um exercício",
    },
    { teclas: <Kbd>Enter</Kbd>, descricao: "Confirmar a resposta" },
    { teclas: <Kbd>Esc</Kbd>, descricao: "Fechar diálogos e menus" },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>Atalhos de teclado</DialogTitle>
          <DialogDescription>Use o teclado para ganhar tempo nos exercícios.</DialogDescription>
        </DialogHeader>
        <dl className="flex flex-col divide-y divide-line">
          {atalhos.map((a) => (
            <div key={a.descricao} className="flex items-center justify-between gap-4 py-3">
              <dt className="text-ink-soft">{a.descricao}</dt>
              <dd className="flex shrink-0 items-center gap-1.5">{a.teclas}</dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}
