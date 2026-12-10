import biquadradasIrracionais from "./conceitos/biquadradas-irracionais";
import conjuntosNumericos from "./conceitos/conjuntos-numericos";
import divisaoProporcional from "./conceitos/divisao-proporcional";
import divisibilidadePrimos from "./conceitos/divisibilidade-primos";
import equacao1Grau from "./conceitos/equacao-1-grau";
import equacao2Grau from "./conceitos/equacao-2-grau";
import expressoesAlgebricas from "./conceitos/expressoes-algebricas";
import expressoesNumericas from "./conceitos/expressoes-numericas";
import fatoracao from "./conceitos/fatoracao";
import fracoes from "./conceitos/fracoes";
import fracoesAlgebricas from "./conceitos/fracoes-algebricas";
import funcoes from "./conceitos/funcoes";
import funcoesAfimQuadratica from "./conceitos/funcoes-afim-quadratica";
import geometriaPlana from "./conceitos/geometria-plana";
import inequacao1Grau from "./conceitos/inequacao-1-grau";
import inequacao2Grau from "./conceitos/inequacao-2-grau";
import juros from "./conceitos/juros";
import medias from "./conceitos/medias";
import mmcMdc from "./conceitos/mmc-mdc";
import modulo from "./conceitos/modulo";
import numerosDecimais from "./conceitos/numeros-decimais";
import operacoesNaturais from "./conceitos/operacoes-naturais";
import paridadeCiclos from "./conceitos/paridade-ciclos";
import polinomios from "./conceitos/polinomios";
import polinomiosRaizes from "./conceitos/polinomios-raizes";
import porcentagem from "./conceitos/porcentagem";
import potenciacao from "./conceitos/potenciacao";
import problemas1Grau from "./conceitos/problemas-1-grau";
import problemas2Grau from "./conceitos/problemas-2-grau";
import problemasFracoes from "./conceitos/problemas-fracoes";
import produtosNotaveis from "./conceitos/produtos-notaveis";
import raciocinioLogico from "./conceitos/raciocinio-logico";
import racionalizacao from "./conceitos/racionalizacao";
import radiciacao from "./conceitos/radiciacao";
import razoesProporcoes from "./conceitos/razoes-proporcoes";
import regraDeTres from "./conceitos/regra-de-tres";
import sequencias from "./conceitos/sequencias";
import sistemaDeMedidas from "./conceitos/sistema-de-medidas";
import sistemaDeNumeracao from "./conceitos/sistema-de-numeracao";
import sistemas2Grau from "./conceitos/sistemas-2-grau";
import sistemasDeterminantes from "./conceitos/sistemas-determinantes";
import sistemasLineares from "./conceitos/sistemas-lineares";
import solidosVolume from "./conceitos/solidos-volume";
import somaEProduto from "./conceitos/soma-e-produto";
import teoriaDosConjuntos from "./conceitos/teoria-dos-conjuntos";
import type { Bloco, Conceito, Exercicio } from "./tipos";

/** Ordem de estudo (a trilha). Cada conceito vem depois dos seus pré-requisitos. */
export const conceitos: Conceito[] = [
  sistemaDeNumeracao,
  operacoesNaturais,
  conjuntosNumericos,
  teoriaDosConjuntos,
  expressoesNumericas,
  divisibilidadePrimos,
  paridadeCiclos,
  raciocinioLogico,
  mmcMdc,
  fracoes,
  problemasFracoes,
  numerosDecimais,
  potenciacao,
  radiciacao,
  sistemaDeMedidas,
  geometriaPlana,
  solidosVolume,
  razoesProporcoes,
  divisaoProporcional,
  regraDeTres,
  porcentagem,
  juros,
  medias,
  sequencias,
  expressoesAlgebricas,
  polinomios,
  produtosNotaveis,
  racionalizacao,
  fatoracao,
  fracoesAlgebricas,
  equacao1Grau,
  inequacao1Grau,
  modulo,
  sistemasLineares,
  sistemasDeterminantes,
  problemas1Grau,
  equacao2Grau,
  somaEProduto,
  sistemas2Grau,
  problemas2Grau,
  polinomiosRaizes,
  biquadradasIrracionais,
  inequacao2Grau,
  funcoesAfimQuadratica,
  funcoes,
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
