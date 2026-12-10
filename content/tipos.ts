/**
 * Contrato do conteúdo. Todo texto aceita LaTeX inline entre $...$ e em bloco entre $$...$$
 * (renderizado por <RichText /> de components/math/tex.tsx). Escreva em pt-BR, sem travessões
 * (nem — nem –), seguindo o guia de escrita do MWDS.
 */

export type Bloco = "numeros" | "aritmetica" | "geometria" | "expressoes" | "equacoes" | "funcoes";

export const blocos: Record<Bloco, { nome: string; descricao: string }> = {
  numeros: { nome: "Números", descricao: "A base: conjuntos, operações, frações, potências e raízes." },
  aritmetica: {
    nome: "Aritmética",
    descricao: "Contas do dia a dia de prova: divisibilidade, medidas, proporções, porcentagem, juros e médias.",
  },
  geometria: { nome: "Geometria", descricao: "Ângulos, polígonos, perímetro, área, sólidos e volume." },
  expressoes: { nome: "Expressões", descricao: "Letras no lugar de números: polinômios, produtos notáveis e fatoração." },
  equacoes: { nome: "Equações", descricao: "Encontrar o valor desconhecido: 1º e 2º grau, sistemas e inequações." },
  funcoes: { nome: "Funções", descricao: "Relações entre grandezas e seus gráficos." },
};

export type Nivel = 1 | 2 | 3;

/** Um trecho da explicação. Curto: uma ideia por seção. */
export type Secao = {
  id: string;
  titulo: string;
  /** Parágrafos. Cada string é um parágrafo; aceita $...$ e $$...$$. */
  paragrafos: string[];
  /** Fórmula ou regra que resume a seção, mostrada em destaque (LaTeX puro, sem $). */
  destaque?: string;
  /** Observação curta mostrada como dica. */
  dica?: string;
};

export type Passo = {
  /** O que se faz neste passo, em uma frase. */
  explicacao: string;
  /** A conta do passo (LaTeX puro, sem $). */
  conta?: string;
};

export type Exemplo = {
  id: string;
  titulo: string;
  /** Enunciado do exemplo (aceita $...$). */
  enunciado: string;
  passos: Passo[];
  /** Resposta final (aceita $...$). */
  resposta: string;
};

export type ErroComum = {
  /** O erro, como o aluno costuma escrever (aceita $...$). */
  errado: string;
  /** A forma certa (aceita $...$). */
  certo: string;
  /** Por que está errado, em uma ou duas frases. */
  porque: string;
};

export type Serie = "fixacao" | "revisao" | "desafio";

export const series: Record<Serie, { nome: string; descricao: string }> = {
  fixacao: { nome: "Fixação", descricao: "Aplicação direta do conceito." },
  revisao: { nome: "Revisão", descricao: "Combina o conceito com o que veio antes." },
  desafio: { nome: "Desafio", descricao: "No estilo de concurso. Liberado com 70% de acerto na fixação." },
};

type ExercicioBase = {
  /** Único no site inteiro: "<slug>-<serie>-<n>", por exemplo "produtos-notaveis-fixacao-1". */
  id: string;
  serie: Serie;
  /** Aceita $...$ e $$...$$. */
  enunciado: string;
  /** Resolução passo a passo, mostrada depois da resposta. */
  resolucao: Passo[];
  dificuldade: Nivel;
  /** Tempo que um aluno preparado leva, em segundos. Base da análise de ritmo. */
  tempoReferenciaSeg: number;
};

export type ExercicioMultipla = ExercicioBase & {
  tipo: "multipla";
  /** De 4 a 5 alternativas (aceitam $...$). */
  opcoes: string[];
  /** Índice (a partir de 0) da alternativa correta. */
  correta: number;
};

export type ExercicioNumerico = ExercicioBase & {
  tipo: "numerica";
  /**
   * Resposta canônica. Um número ("5", "-3", "2,5") ou fração ("-3/2").
   * Para um conjunto de valores (raízes, por exemplo), separe com ";": "-1; 4". A ordem não importa.
   */
  resposta: string;
  /** Rótulo do campo, por exemplo "Valor de x" ou "Raízes (separe com ;)". */
  rotulo: string;
};

export type Exercicio = ExercicioMultipla | ExercicioNumerico;

export type Conceito = {
  slug: string;
  titulo: string;
  bloco: Bloco;
  nivel: Nivel;
  /** Slugs de conceitos que convém estudar antes. */
  prerequisitos: string[];
  /** Uma frase que diz para que serve. Aparece no card do catálogo. */
  resumo: string;
  /** A ideia em uma ou duas frases, a primeira coisa que o aluno lê. Aceita $...$. */
  ideiaCentral: string;
  /** De 3 a 6 seções curtas. */
  secoes: Secao[];
  /** De 2 a 4 exemplos resolvidos. */
  exemplos: Exemplo[];
  /** De 2 a 4 erros comuns. */
  errosComuns: ErroComum[];
  /** No mínimo 6 de fixação, 4 de revisão e 2 de desafio (sem máximo), todos originais. */
  exercicios: Exercicio[];
};
