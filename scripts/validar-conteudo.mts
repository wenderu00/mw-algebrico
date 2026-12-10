/**
 * Valida os conceitos de content/conceitos. Uso:
 *   npm run validar                 todos os arquivos
 *   npm run validar -- fracoes      só os slugs indicados
 */
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import katex from "katex";

import { separar } from "../components/math/tex";
import type { Conceito } from "../content/tipos";
import { corrigir, lerConjunto } from "../lib/desempenho/correcao";

const pasta = join(process.cwd(), "content", "conceitos");
const filtro = process.argv.slice(2);
const arquivos = readdirSync(pasta).filter((f) => f.endsWith(".ts") && (filtro.length === 0 || filtro.includes(f.replace(/\.ts$/, ""))));

const erros: string[] = [];
const ids = new Set<string>();
const slugsTodos = new Set(readdirSync(pasta).map((f) => f.replace(/\.ts$/, "")));

function latexOk(onde: string, latex: string) {
  try {
    katex.renderToString(latex, { throwOnError: true, strict: "ignore" });
  } catch (e) {
    erros.push(`${onde}: LaTeX inválido "${latex}" (${(e as Error).message.split("\n")[0]})`);
  }
}

function texto(onde: string, t: string | undefined) {
  if (t === undefined) return;
  if (/[—–]/.test(t)) erros.push(`${onde}: tem travessão`);
  if ((t.match(/\$/g) ?? []).length % 2 !== 0) erros.push(`${onde}: número ímpar de $`);
  for (const p of separar(t)) if (p.tipo !== "texto") latexOk(onde, p.valor);
}

for (const arq of arquivos) {
  const mod = await import(pathToFileURL(join(pasta, arq)).href);
  const c: Conceito = mod.default?.default ?? mod.default;
  const s = c.slug;
  if (`${s}.ts` !== arq) erros.push(`${arq}: slug "${s}" difere do nome do arquivo`);
  for (const p of c.prerequisitos) if (!slugsTodos.has(p) && p !== s) erros.push(`${s}: pré-requisito inexistente "${p}"`);
  texto(`${s}.resumo`, c.resumo);
  texto(`${s}.ideiaCentral`, c.ideiaCentral);
  if (c.secoes.length < 3) erros.push(`${s}: menos de 3 seções`);
  for (const sec of c.secoes) {
    sec.paragrafos.forEach((p, i) => texto(`${s}.secoes.${sec.id}[${i}]`, p));
    texto(`${s}.secoes.${sec.id}.dica`, sec.dica);
    texto(`${s}.secoes.${sec.id}.titulo`, sec.titulo);
    if (sec.destaque) latexOk(`${s}.secoes.${sec.id}.destaque`, sec.destaque);
  }
  for (const ex of c.exemplos) {
    texto(`${s}.exemplos.${ex.id}`, ex.enunciado);
    texto(`${s}.exemplos.${ex.id}.resposta`, ex.resposta);
    ex.passos.forEach((p, i) => {
      texto(`${s}.exemplos.${ex.id}.passo${i}`, p.explicacao);
      if (p.conta) latexOk(`${s}.exemplos.${ex.id}.passo${i}.conta`, p.conta);
    });
  }
  c.errosComuns.forEach((e, i) => {
    texto(`${s}.erros[${i}].errado`, e.errado);
    texto(`${s}.erros[${i}].certo`, e.certo);
    texto(`${s}.erros[${i}].porque`, e.porque);
  });
  const contagem = { fixacao: 0, revisao: 0, desafio: 0 };
  for (const e of c.exercicios) {
    contagem[e.serie]++;
    if (ids.has(e.id)) erros.push(`${e.id}: id repetido`);
    ids.add(e.id);
    if (!e.id.startsWith(`${s}-${e.serie}-`)) erros.push(`${e.id}: id fora do padrão <slug>-<serie>-<n>`);
    texto(`${e.id}.enunciado`, e.enunciado);
    if (e.tempoReferenciaSeg < 10 || e.tempoReferenciaSeg > 600) erros.push(`${e.id}: tempo de referência fora de 10 a 600s`);
    if (e.resolucao.length === 0) erros.push(`${e.id}: sem resolução`);
    e.resolucao.forEach((p, i) => {
      texto(`${e.id}.resolucao${i}`, p.explicacao);
      if (p.conta) latexOk(`${e.id}.resolucao${i}.conta`, p.conta);
    });
    if (e.tipo === "multipla") {
      if (e.opcoes.length < 4 || e.opcoes.length > 5) erros.push(`${e.id}: precisa de 4 ou 5 opções`);
      if (e.correta < 0 || e.correta >= e.opcoes.length) erros.push(`${e.id}: índice correto fora das opções`);
      if (new Set(e.opcoes).size !== e.opcoes.length) erros.push(`${e.id}: opções repetidas`);
      e.opcoes.forEach((o, i) => texto(`${e.id}.opcao${i}`, o));
    } else {
      if (/\d\.\d{3}(?!\d)/.test(e.resposta) || /R\$|%/.test(e.resposta)) erros.push(`${e.id}: resposta canônica sem milhar, R$ ou % ("${e.resposta}")`);
      if (lerConjunto(e.resposta) === null) erros.push(`${e.id}: resposta "${e.resposta}" não é número, fração ou conjunto`);
      else if (!corrigir(e, e.resposta)) erros.push(`${e.id}: a própria resposta não passa na correção`);
    }
  }
  if (contagem.fixacao < 6 || contagem.revisao < 4 || contagem.desafio < 2) {
    erros.push(`${s}: séries incompletas (fixação ${contagem.fixacao}, revisão ${contagem.revisao}, desafio ${contagem.desafio})`);
  }
}

if (filtro.length === 0) {
  const { conceitos } = await import("../content/index");
  const posicao = new Map(conceitos.map((c, i) => [c.slug, i]));
  if (conceitos.length !== arquivos.length) erros.push(`content/index.ts lista ${conceitos.length} conceitos, mas há ${arquivos.length} arquivos`);
  for (const c of conceitos) {
    for (const p of c.prerequisitos) {
      if ((posicao.get(p) ?? Infinity) > posicao.get(c.slug)!) erros.push(`${c.slug}: vem antes do pré-requisito "${p}" na trilha`);
    }
  }
}

if (erros.length) {
  console.error(`${erros.length} problema(s):\n` + erros.map((e) => `  ${e}`).join("\n"));
  process.exit(1);
}
console.log(`${arquivos.length} conceito(s) válidos, ${ids.size} exercícios.`);
