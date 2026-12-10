import { ChartColumn, ClipboardCheck, House, LibraryBig, RotateCcw, Route, Settings, type LucideIcon } from "lucide-react";

export type Pagina = { href: string; rotulo: string; icone: LucideIcon; grupo: "Estudar" | "Acompanhar" };

export const paginas: Pagina[] = [
  { href: "/", rotulo: "Início", icone: House, grupo: "Estudar" },
  { href: "/conceitos/", rotulo: "Catálogo", icone: LibraryBig, grupo: "Estudar" },
  { href: "/trilha/", rotulo: "Trilha", icone: Route, grupo: "Estudar" },
  { href: "/simulado/", rotulo: "Simulado", icone: ClipboardCheck, grupo: "Estudar" },
  { href: "/revisao/", rotulo: "Revisão de erros", icone: RotateCcw, grupo: "Estudar" },
  { href: "/desempenho/", rotulo: "Desempenho", icone: ChartColumn, grupo: "Acompanhar" },
  { href: "/ajustes/", rotulo: "Ajustes", icone: Settings, grupo: "Acompanhar" },
];

/** "/conceitos/x/" e "/conceitos/x" viram "/conceitos/x". */
export function semBarraFinal(caminho: string) {
  return caminho.length > 1 ? caminho.replace(/\/+$/, "") : caminho;
}

export function paginaAtiva(caminho: string, href: string) {
  const atual = semBarraFinal(caminho);
  const alvo = semBarraFinal(href);
  if (alvo === "/") return atual === "/";
  return atual === alvo || atual.startsWith(`${alvo}/`);
}
