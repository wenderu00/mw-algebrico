import katex from "katex";
import { Fragment } from "react";

import { cn } from "@/lib/utils";

function render(latex: string, display: boolean) {
  return katex.renderToString(latex, { displayMode: display, throwOnError: false, strict: "ignore", output: "htmlAndMathml" });
}

export type TexProps = { children: string; display?: boolean; className?: string };

/** LaTeX puro. Use display para fórmulas em bloco. */
export function Tex({ children, display = false, className }: TexProps) {
  const Tag = display ? "div" : "span";
  return (
    <Tag
      className={cn(display && "overflow-x-auto py-2", className)}
      dangerouslySetInnerHTML={{ __html: render(children, display) }}
    />
  );
}

type Parte = { tipo: "texto" | "inline" | "bloco"; valor: string };

export function separar(texto: string): Parte[] {
  const partes: Parte[] = [];
  const padrao = /\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g;
  let ultimo = 0;
  for (const m of texto.matchAll(padrao)) {
    const inicio = m.index ?? 0;
    if (inicio > ultimo) partes.push({ tipo: "texto", valor: texto.slice(ultimo, inicio) });
    if (m[1] !== undefined) partes.push({ tipo: "bloco", valor: m[1] });
    else partes.push({ tipo: "inline", valor: m[2] });
    ultimo = inicio + m[0].length;
  }
  if (ultimo < texto.length) partes.push({ tipo: "texto", valor: texto.slice(ultimo) });
  return partes;
}

export type RichTextProps = { text: string; as?: "p" | "span" | "div"; className?: string };

/** Texto com LaTeX inline ($...$) e em bloco ($$...$$). */
export function RichText({ text, as = "span", className }: RichTextProps) {
  const Tag = as === "p" && text.includes("$$") ? "div" : as;
  return (
    <Tag className={className}>
      {separar(text).map((parte, i) =>
        parte.tipo === "texto" ? (
          <Fragment key={i}>{parte.valor}</Fragment>
        ) : (
          <Tex key={i} display={parte.tipo === "bloco"}>
            {parte.valor}
          </Tex>
        ),
      )}
    </Tag>
  );
}
