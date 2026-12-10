import type { Tentativa } from "./tipos";

/**
 * Revisão espaçada em caixas (estilo Leitner), calculada só a partir das tentativas, sem estado extra.
 *
 * Um exercício entra na fila (caixa 0, para já) quando a resposta erra ou quando acerta mas gasta mais de
 * 1,5 vez a referência. Cada acerto no ritmo, feito quando a revisão já estava vencida, sobe uma caixa e
 * empurra a próxima revisão para 1, 3 e 7 dias. O acerto na última caixa tira o exercício da fila.
 * Acertos antes do vencimento não contam: é a distância no tempo que fixa a memória.
 */
export const intervalosDias = [0, 1, 3, 7] as const;

/** Acima disso, um acerto conta como lento e volta para a fila. */
export const limiteRitmoLento = 1.5;

export type MotivoRevisao = "erro" | "lento";

export type ItemRevisao = {
  exercicioId: string;
  conceito: string;
  /** De 0 a intervalosDias.length - 1. */
  caixa: number;
  motivo: MotivoRevisao;
  /** ISO 8601 de quando a revisão vence. */
  vence: string;
  /** Quantas vezes o exercício entrou na fila. */
  quedas: number;
};

const diaMs = 24 * 60 * 60 * 1000;

function inicioDoDia(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

/** Caixa 0 vence na hora; as outras vencem no início do dia, N dias depois. */
function vencimento(desde: string, caixa: number): Date {
  const dias = intervalosDias[caixa];
  if (dias === 0) return new Date(desde);
  return new Date(inicioDoDia(new Date(desde)).getTime() + dias * diaMs);
}

function motivoDe(t: Tentativa): MotivoRevisao | null {
  if (!t.acertou) return "erro";
  if (t.tempoRefMs > 0 && t.tempoMs / t.tempoRefMs > limiteRitmoLento) return "lento";
  return null;
}

/** Estado de revisão de cada exercício que está na fila (vencido ou não). */
export function estadoDaRevisao(tentativas: Tentativa[]): ItemRevisao[] {
  const porExercicio = new Map<string, Tentativa[]>();
  for (const t of tentativas) porExercicio.set(t.exercicioId, [...(porExercicio.get(t.exercicioId) ?? []), t]);

  const itens: ItemRevisao[] = [];
  for (const [exercicioId, ts] of porExercicio) {
    ts.sort((a, b) => a.data.localeCompare(b.data));
    let item: ItemRevisao | null = null;
    let quedas = 0;
    for (const t of ts) {
      const motivo = motivoDe(t);
      if (motivo) {
        quedas++;
        item = { exercicioId, conceito: t.conceito, caixa: 0, motivo, vence: t.data, quedas };
        continue;
      }
      if (!item || new Date(t.data) < new Date(item.vence)) continue;
      if (item.caixa + 1 >= intervalosDias.length) {
        item = null;
        continue;
      }
      const caixa = item.caixa + 1;
      item = { ...item, caixa, vence: vencimento(t.data, caixa).toISOString() };
    }
    if (item) itens.push(item);
  }
  return itens;
}

/** A fila dividida em pendentes (vencidas até `agora`) e agendadas, cada uma da mais antiga para a mais nova. */
export function filaDeRevisao(tentativas: Tentativa[], agora: Date = new Date()) {
  const itens = estadoDaRevisao(tentativas).sort((a, b) => a.vence.localeCompare(b.vence));
  const limite = agora.getTime();
  return {
    pendentes: itens.filter((i) => new Date(i.vence).getTime() <= limite),
    agendadas: itens.filter((i) => new Date(i.vence).getTime() > limite),
  };
}
