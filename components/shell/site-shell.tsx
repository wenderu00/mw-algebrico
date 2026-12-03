import type { ReactNode } from "react";

import { resumirConceitos } from "@/components/catalogo/tipos";
import { conceitos } from "@/content";

import { ShellCliente } from "./shell-cliente";

/** Componente de servidor: monta o índice leve dos conceitos e entrega ao shell de cliente. */
const indice = resumirConceitos(conceitos);

export function SiteShell({ children }: { children: ReactNode }) {
  return <ShellCliente indice={indice}>{children}</ShellCliente>;
}
