import type { Exercicio } from "@/content/tipos";

/**
 * Um número em pt-BR para Number: "2,5" e "2.5" valem 2,5; "1.250" e "1.250,50" usam ponto de milhar.
 * Um primeiro grupo começado por 0 ("0.125") nunca é milhar.
 */
function decimal(t: string): number | null {
  if (/^-?[1-9]\d{0,2}(?:\.\d{3})+(?:,\d+)?$/.test(t)) return Number(t.replace(/\./g, "").replace(",", "."));
  if (/^-?\d+(?:[.,]\d+)?$/.test(t)) return Number(t.replace(",", "."));
  return null;
}

/**
 * Lê "5", "-3", "2,5", "2.5", "-3/2", " 1 / 4 ", "R$ 1.250,00", "12%". Devolve null se não for número.
 * "R$" e "%" são só decoração: "12%" vale 12 (a resposta canônica diz a unidade no rótulo).
 */
export function lerNumero(texto: string): number | null {
  const t = texto.replace(/R\$/gi, "").replace(/%/g, "").replace(/\s+/g, "").replaceAll("−", "-");
  if (!t) return null;
  const barra = t.split("/");
  if (barra.length === 2) {
    const num = decimal(barra[0]);
    const den = decimal(barra[1]);
    return num === null || den === null || den === 0 ? null : num / den;
  }
  return barra.length === 1 ? decimal(t) : null;
}

/** Lê um conjunto separado por ";". Devolve null se algum item não for número. */
export function lerConjunto(texto: string): number[] | null {
  const itens = texto.split(";").map((s) => s.trim()).filter(Boolean);
  if (itens.length === 0) return null;
  const valores = itens.map(lerNumero);
  return valores.some((v) => v === null) ? null : (valores as number[]);
}

const proximo = (a: number, b: number) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

export function mesmoConjunto(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const x = [...a].sort((p, q) => p - q);
  const y = [...b].sort((p, q) => p - q);
  return x.every((v, i) => proximo(v, y[i]));
}

/** A resposta dada é válida para corrigir? (evita contar como erro um campo vazio ou mal digitado) */
export function respostaValida(exercicio: Exercicio, resposta: string): boolean {
  if (exercicio.tipo === "multipla") return /^\d+$/.test(resposta) && Number(resposta) < exercicio.opcoes.length;
  return lerConjunto(resposta) !== null;
}

/** Para múltipla escolha, a resposta é o índice da alternativa como texto ("0", "1", ...). */
export function corrigir(exercicio: Exercicio, resposta: string): boolean {
  if (exercicio.tipo === "multipla") return Number(resposta) === exercicio.correta;
  const dada = lerConjunto(resposta);
  const certa = lerConjunto(exercicio.resposta);
  return !!dada && !!certa && mesmoConjunto(dada, certa);
}
