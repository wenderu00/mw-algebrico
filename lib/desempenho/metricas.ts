import type { Serie } from "@/content/tipos";

import type { Origem, Tentativa } from "./tipos";

export type Resumo = {
  total: number;
  acertos: number;
  /** 0 a 100; null sem tentativas. */
  acertoPct: number | null;
  tempoMedioMs: number | null;
  /** Tempo médio / referência média. 1 = no ritmo; < 1 = mais rápido. null sem tentativas. */
  ritmo: number | null;
};

export function resumir(tentativas: Tentativa[]): Resumo {
  const total = tentativas.length;
  if (total === 0) return { total: 0, acertos: 0, acertoPct: null, tempoMedioMs: null, ritmo: null };
  const acertos = tentativas.filter((t) => t.acertou).length;
  const soma = tentativas.reduce((s, t) => s + t.tempoMs, 0);
  const somaRef = tentativas.reduce((s, t) => s + t.tempoRefMs, 0);
  return {
    total,
    acertos,
    acertoPct: (acertos / total) * 100,
    tempoMedioMs: soma / total,
    ritmo: somaRef > 0 ? soma / somaRef : null,
  };
}

/** Só a tentativa mais recente de cada exercício: o estado atual do aluno. */
export function ultimasPorExercicio(tentativas: Tentativa[]): Tentativa[] {
  const mapa = new Map<string, Tentativa>();
  for (const t of tentativas) {
    const atual = mapa.get(t.exercicioId);
    if (!atual || atual.data <= t.data) mapa.set(t.exercicioId, t);
  }
  return [...mapa.values()];
}

export type Classe = "dominio" | "lento" | "impreciso" | "revisar";

export type Classificacao = {
  classe: Classe;
  rotulo: string;
  tom: "success" | "info" | "warning" | "danger";
  recomendacao: string;
};

export const classes: Record<Classe, Omit<Classificacao, "classe">> = {
  dominio: {
    rotulo: "Domínio",
    tom: "success",
    recomendacao: "Você acerta e no ritmo certo. Siga para a próxima série ou para o próximo conceito da trilha.",
  },
  lento: {
    rotulo: "Seguro, mas lento",
    tom: "info",
    recomendacao: "Você sabe o caminho, mas ainda gasta tempo demais. Refaça a série buscando ritmo e reveja os exemplos para automatizar os passos.",
  },
  impreciso: {
    rotulo: "Rápido, mas impreciso",
    tom: "warning",
    recomendacao: "O ritmo está bom, mas a pressa custa pontos. Desacelere, confira cada passo e releia os erros comuns.",
  },
  revisar: {
    rotulo: "Revisar",
    tom: "danger",
    recomendacao: "Ainda falta base. Volte à aba Entender e aos pré-requisitos antes de tentar de novo.",
  },
};

/**
 * Classificação estilo O Algebrista: cruza acerto e tempo.
 * < 60% revisar; >= 80% e no ritmo domínio; >= 80% e lento seguro mas lento; o resto rápido mas impreciso
 * (ou revisar, se também estiver lento).
 */
export function classificar(r: Resumo): Classificacao | null {
  if (r.acertoPct === null) return null;
  const noRitmo = r.ritmo === null || r.ritmo <= 1;
  let classe: Classe;
  if (r.acertoPct < 60) classe = "revisar";
  else if (r.acertoPct >= 80) classe = noRitmo ? "dominio" : "lento";
  else classe = noRitmo ? "impreciso" : "revisar";
  return { classe, ...classes[classe] };
}

export type StatusConceito = "nao-iniciado" | "em-estudo" | "dominado";

export const statusRotulo: Record<StatusConceito, string> = {
  "nao-iniciado": "Não iniciado",
  "em-estudo": "Em estudo",
  dominado: "Dominado",
};

/** Dominado quando a última resposta de cada exercício feito dá domínio e cobre ao menos 8 exercícios. */
export function statusDoConceito(slug: string, tentativas: Tentativa[], minimo = 8): StatusConceito {
  const doConceito = tentativas.filter((t) => t.conceito === slug);
  if (doConceito.length === 0) return "nao-iniciado";
  const ultimas = ultimasPorExercicio(doConceito);
  const c = classificar(resumir(ultimas));
  return ultimas.length >= minimo && c?.classe === "dominio" ? "dominado" : "em-estudo";
}

export function porSerie(tentativas: Tentativa[]): Record<Serie, Resumo> {
  return {
    fixacao: resumir(tentativas.filter((t) => t.serie === "fixacao")),
    revisao: resumir(tentativas.filter((t) => t.serie === "revisao")),
    desafio: resumir(tentativas.filter((t) => t.serie === "desafio")),
  };
}

/** Desafio liberado com >= 70% na última resposta de cada exercício de fixação feito (mínimo de 3 feitos). */
export function desafioLiberado(slug: string, tentativas: Tentativa[]): boolean {
  const fix = ultimasPorExercicio(tentativas.filter((t) => t.conceito === slug && t.serie === "fixacao"));
  const r = resumir(fix);
  return r.total >= 3 && (r.acertoPct ?? 0) >= 70;
}

export function origemDe(t: Tentativa): Origem {
  return t.origem ?? "conceito";
}

export const origemRotulo: Record<Origem, string> = {
  conceito: "Prática",
  simulado: "Simulado",
  revisao: "Revisão de erros",
};

/** Agrupa por sessão, em ordem cronológica. */
export function sessoes(tentativas: Tentativa[]) {
  const mapa = new Map<string, Tentativa[]>();
  for (const t of tentativas) mapa.set(t.sessaoId, [...(mapa.get(t.sessaoId) ?? []), t]);
  return [...mapa.entries()]
    .map(([id, ts]) => ({
      id,
      conceito: ts[0].conceito,
      serie: ts[0].serie,
      origem: origemDe(ts[0]),
      inicio: ts[0].data,
      tentativas: ts,
      resumo: resumir(ts),
    }))
    .sort((a, b) => a.inicio.localeCompare(b.inicio));
}

/** "1min 05s", "42s", "1,5s" para o texto corrido. */
export function formatarTempo(ms: number | null): string {
  if (ms === null) return "sem dados";
  const s = ms / 1000;
  if (s < 10) return `${s.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}s`;
  const total = Math.round(s);
  const min = Math.floor(total / 60);
  const seg = total % 60;
  return min > 0 ? `${min}min ${String(seg).padStart(2, "0")}s` : `${seg}s`;
}

/** "mm:ss" para o cronômetro. */
export function formatarRelogio(ms: number): string {
  const total = Math.floor(ms / 1000);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function formatarPct(pct: number | null): string {
  return pct === null ? "sem dados" : `${Math.round(pct)}%`;
}

/* ---------------------------------------------------------------- diagnóstico */

/** Resumo por chave, na ordem de `ordem`. Tentativas cuja chave é undefined ficam de fora. */
export function agrupar<K extends string | number>(tentativas: Tentativa[], chave: (t: Tentativa) => K | undefined, ordem: readonly K[]) {
  return ordem.map((k) => ({ chave: k, resumo: resumir(tentativas.filter((t) => chave(t) === k)) }));
}

export type FaixaRitmo = { id: string; rotulo: string; ate: number };

/** Faixas de tempo gasto em relação à referência do exercício. */
export const faixasRitmo: FaixaRitmo[] = [
  { id: "muito-rapido", rotulo: "até 50%", ate: 0.5 },
  { id: "no-ritmo", rotulo: "50% a 100%", ate: 1 },
  { id: "pouco-lento", rotulo: "100% a 150%", ate: 1.5 },
  { id: "lento", rotulo: "150% a 200%", ate: 2 },
  { id: "muito-lento", rotulo: "mais de 200%", ate: Infinity },
];

/** Quantas respostas caem em cada faixa de ritmo, e quantas delas acertaram. */
export function distribuicaoRitmo(tentativas: Tentativa[]) {
  const linhas = faixasRitmo.map((f) => ({ ...f, total: 0, acertos: 0 }));
  for (const t of tentativas) {
    if (t.tempoRefMs <= 0) continue;
    const r = t.tempoMs / t.tempoRefMs;
    const linha = linhas.find((l) => r <= l.ate)!;
    linha.total++;
    if (t.acertou) linha.acertos++;
  }
  return linhas;
}

export type CausaProvavel = { slug: string; status: StatusConceito; resumo: Resumo; classe: Classificacao | null };

const pesoStatus: Record<StatusConceito, number> = { "nao-iniciado": 1, "em-estudo": 0, dominado: 2 };

/**
 * Pré-requisitos ainda não dominados de um conceito: a causa provável quando ele vai mal.
 * Primeiro os que estão em estudo com pior acerto, depois os nunca estudados.
 */
export function prerequisitosFracos(prerequisitos: string[], tentativas: Tentativa[]): CausaProvavel[] {
  return prerequisitos
    .map((slug) => {
      const resumo = resumir(ultimasPorExercicio(tentativas.filter((t) => t.conceito === slug)));
      return { slug, status: statusDoConceito(slug, tentativas), resumo, classe: classificar(resumo) };
    })
    .filter((c) => c.status !== "dominado")
    .sort((a, b) => pesoStatus[a.status] - pesoStatus[b.status] || (a.resumo.acertoPct ?? 0) - (b.resumo.acertoPct ?? 0));
}
