import { Calculator, ChartSpline, Equal, Shapes, Hash, Variable, type LucideIcon } from "lucide-react";

import type { Bloco } from "@/content/tipos";

/** Ícone e cor de categoria (IconTile) de cada bloco. */
export const visualDoBloco: Record<Bloco, { icone: LucideIcon; categoria: 1 | 2 | 3 | 4 | 5 | 6 }> = {
  numeros: { icone: Hash, categoria: 1 },
  aritmetica: { icone: Calculator, categoria: 5 },
  geometria: { icone: Shapes, categoria: 6 },
  expressoes: { icone: Variable, categoria: 2 },
  equacoes: { icone: Equal, categoria: 3 },
  funcoes: { icone: ChartSpline, categoria: 4 },
};
