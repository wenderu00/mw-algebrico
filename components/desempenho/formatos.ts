import type { Serie } from "@/content/tipos";

export const ordemSeries: Serie[] = ["fixacao", "revisao", "desafio"];

const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: 1 });

/** "1,2x" (tempo gasto dividido pelo tempo de referência). */
export function formatarRitmo(ritmo: number | null): string {
  return ritmo === null ? "sem dados" : `${decimal.format(ritmo)}x`;
}

/** Frase curta para o ritmo: abaixo de 1 é mais rápido que a referência. */
export function descreverRitmo(ritmo: number | null): string {
  if (ritmo === null) return "sem dados";
  if (ritmo <= 1) return "dentro do tempo de referência";
  return "acima do tempo de referência";
}

/** Chave do dia no fuso local: "2026-10-24". */
export function chaveDia(data: Date | string): string {
  const d = typeof data === "string" ? new Date(data) : data;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Converte a chave do dia de volta para uma data local (meio-dia, longe das viradas de fuso). */
export function diaDaChave(chave: string): Date {
  const [a, m, d] = chave.split("-").map(Number);
  return new Date(a, m - 1, d, 12);
}

const dataTabela = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
const dataCurta = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });
const dataTexto = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric" });
const hora = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });

/** "24/10/2026" */
export const formatarDataTabela = (d: Date | string) => dataTabela.format(new Date(d));
/** "24/10" */
export const formatarDataCurta = (d: Date | string) => dataCurta.format(new Date(d));
/** "24 de out. de 2026" */
export const formatarDataTexto = (d: Date | string) => dataTexto.format(new Date(d));
/** "14:05" */
export const formatarHora = (d: Date | string) => hora.format(new Date(d));
