import type { Bloco, Conceito, Nivel } from "@/content/tipos";

/**
 * Versão leve de um conceito, para listas e navegação. As páginas (servidor) montam a lista
 * e passam aos componentes de cliente, assim o conteúdo inteiro não vai para o navegador.
 */
export type ConceitoResumo = {
  slug: string;
  titulo: string;
  resumo: string;
  bloco: Bloco;
  nivel: Nivel;
  prerequisitos: string[];
  exercicios: number;
  /** Posição na trilha, a partir de 0. */
  ordem: number;
};

export function resumirConceitos(lista: Conceito[]): ConceitoResumo[] {
  return lista.map((c, ordem) => ({
    slug: c.slug,
    titulo: c.titulo,
    resumo: c.resumo,
    bloco: c.bloco,
    nivel: c.nivel,
    prerequisitos: c.prerequisitos,
    exercicios: c.exercicios.length,
    ordem,
  }));
}

export const ordemDosBlocos: Bloco[] = ["numeros", "aritmetica", "geometria", "expressoes", "equacoes", "funcoes"];

/** Busca sem diferenciar acentos nem maiúsculas. */
export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}
