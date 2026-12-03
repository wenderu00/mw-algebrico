import biquadradasIrracionais from "./conceitos/biquadradas-irracionais";
import conjuntosNumericos from "./conceitos/conjuntos-numericos";
import equacao1Grau from "./conceitos/equacao-1-grau";
import equacao2Grau from "./conceitos/equacao-2-grau";
import expressoesAlgebricas from "./conceitos/expressoes-algebricas";
import expressoesNumericas from "./conceitos/expressoes-numericas";
import fatoracao from "./conceitos/fatoracao";
import fracoes from "./conceitos/fracoes";
import fracoesAlgebricas from "./conceitos/fracoes-algebricas";
import funcoesAfimQuadratica from "./conceitos/funcoes-afim-quadratica";
import inequacao1Grau from "./conceitos/inequacao-1-grau";
import inequacao2Grau from "./conceitos/inequacao-2-grau";
import polinomios from "./conceitos/polinomios";
import potenciacao from "./conceitos/potenciacao";
import problemas1Grau from "./conceitos/problemas-1-grau";
import produtosNotaveis from "./conceitos/produtos-notaveis";
import racionalizacao from "./conceitos/racionalizacao";
import radiciacao from "./conceitos/radiciacao";
import sistemasLineares from "./conceitos/sistemas-lineares";
import somaEProduto from "./conceitos/soma-e-produto";
import type { Bloco, Conceito, Exercicio } from "./tipos";

/** Ordem de estudo (a trilha). Cada conceito vem depois dos seus pré-requisitos. */
export const conceitos: Conceito[] = [
  conjuntosNumericos,
  expressoesNumericas,
  fracoes,
  potenciacao,
  radiciacao,
  racionalizacao,
  expressoesAlgebricas,
  polinomios,
  produtosNotaveis,
  fatoracao,
  fracoesAlgebricas,
  equacao1Grau,
  inequacao1Grau,
  sistemasLineares,
  problemas1Grau,
  equacao2Grau,
  somaEProduto,
  biquadradasIrracionais,
  inequacao2Grau,
  funcoesAfimQuadratica,
];

const porSlug = new Map(conceitos.map((c) => [c.slug, c]));

export function conceitoPorSlug(slug: string): Conceito | undefined {
  return porSlug.get(slug);
}

export function conceitosDoBloco(bloco: Bloco): Conceito[] {
  return conceitos.filter((c) => c.bloco === bloco);
}

const exercicios = new Map<string, { exercicio: Exercicio; conceito: Conceito }>(
  conceitos.flatMap((c) => c.exercicios.map((e) => [e.id, { exercicio: e, conceito: c }] as const)),
);

export function exercicioPorId(id: string) {
  return exercicios.get(id);
}

export const totalExercicios = exercicios.size;
