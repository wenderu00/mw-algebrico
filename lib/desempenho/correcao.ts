import type { Exercicio } from "@/content/tipos";

/** Lê "5", "-3", "2,5", "2.5", "-3/2", " 1 / 4 ". Devolve null se não for número. */
export function lerNumero(texto: string): number | null {
  const t = texto.trim().replace(/\s+/g, "").replace("−", "-");
  if (!t) return null;
  const fracao = t.match(/^(-?\d+(?:[.,]\d+)?)\/(-?\d+(?:[.,]\d+)?)$/);
  if (fracao) {
    const num = Number(fracao[1].replace(",", "."));
    const den = Number(fracao[2].replace(",", "."));
    return den === 0 ? null : num / den;
  }
  if (!/^-?\d+(?:[.,]\d+)?$/.test(t)) return null;
  return Number(t.replace(",", "."));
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
