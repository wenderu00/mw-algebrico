import type { Bloco, Conceito, Exercicio } from "@/content/tipos";

export type QuestaoSimulado = { exercicio: Exercicio; conceito: Conceito };

export type ConfigSimulado = {
  blocos: Bloco[];
  quantidade: number;
  /** Se a série de desafio de um conceito pode entrar (liberada com 70% na fixação). */
  desafioLiberado: (slug: string) => boolean;
};

export const quantidadesSimulado = [10, 20, 30] as const;

/** Gerador pseudoaleatório com semente (mulberry32), para sorteios reproduzíveis nos testes. */
export function aleatorioComSemente(semente: number): () => number {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function embaralhar<T>(itens: T[], aleatorio: () => number): T[] {
  const copia = [...itens];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/**
 * Sorteia a prova: os conceitos dos blocos escolhidos entram em rodízio, um exercício de cada por vez,
 * para que nenhum conceito domine a prova. Desafios só entram nos conceitos já liberados.
 * As questões saem na ordem da trilha (do mais básico ao mais avançado), como numa prova real.
 */
export function montarSimulado(conceitos: Conceito[], config: ConfigSimulado, aleatorio: () => number = Math.random): QuestaoSimulado[] {
  const blocos = new Set(config.blocos);
  const filas = embaralhar(
    conceitos
      .filter((c) => blocos.has(c.bloco))
      .map((c) => ({
        conceito: c,
        exercicios: embaralhar(
          c.exercicios.filter((e) => e.serie !== "desafio" || config.desafioLiberado(c.slug)),
          aleatorio,
        ),
      }))
      .filter((f) => f.exercicios.length > 0),
    aleatorio,
  );

  const escolhidas: QuestaoSimulado[] = [];
  while (escolhidas.length < config.quantidade && filas.some((f) => f.exercicios.length > 0)) {
    for (const f of filas) {
      const exercicio = f.exercicios.pop();
      if (exercicio) escolhidas.push({ exercicio, conceito: f.conceito });
      if (escolhidas.length >= config.quantidade) break;
    }
  }

  const ordem = new Map(conceitos.map((c, i) => [c.slug, i]));
  return escolhidas.sort((a, b) => ordem.get(a.conceito.slug)! - ordem.get(b.conceito.slug)!);
}

/** Tempo de prova: a soma das referências das questões, em ms. */
export function tempoLimiteMs(questoes: QuestaoSimulado[]): number {
  return questoes.reduce((s, q) => s + q.exercicio.tempoReferenciaSeg, 0) * 1000;
}
