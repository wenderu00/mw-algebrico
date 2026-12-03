import type { Serie } from "@/content/tipos";

/** Uma resposta confirmada a um exercício. */
export type Tentativa = {
  exercicioId: string;
  conceito: string;
  serie: Serie;
  acertou: boolean;
  /** Tempo ativo até confirmar a resposta (pausa com a aba oculta). */
  tempoMs: number;
  tempoRefMs: number;
  respostaDada: string;
  /** ISO 8601. */
  data: string;
  /** Uma sessão = uma série iniciada em uma página de conceito. */
  sessaoId: string;
};

export type Preferencias = {
  mostrarCronometro: boolean;
  /** Quantos exercícios por série na prática (0 = todos). */
  exerciciosPorSerie: number;
  tourVisto: boolean;
  nome: string;
};

export type Dados = {
  versao: 1;
  tentativas: Tentativa[];
  preferencias: Preferencias;
};
