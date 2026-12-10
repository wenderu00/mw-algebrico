import { ArrowRight, BookOpen, ChartNoAxesCombined, Timer } from "lucide-react";
import Link from "next/link";

import { visualDoBloco } from "@/components/catalogo/blocos-visual";
import { ordemDosBlocos, resumirConceitos } from "@/components/catalogo/tipos";
import { ContinuarEstudo } from "@/components/trilha/continuar";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CodeComment } from "@/components/ui/code-comment";
import { FeatureGrid } from "@/components/ui/feature-grid";
import { Footer } from "@/components/ui/footer";
import { Hero } from "@/components/ui/hero";
import { IconTile } from "@/components/ui/icon-tile";
import { Magnetic } from "@/components/ui/magnetic";
import { Reveal } from "@/components/ui/reveal";
import { SectionTitle } from "@/components/ui/section-title";
import { Tilt } from "@/components/ui/tilt";
import { conceitos, conceitosDoBloco } from "@/content";
import { blocos } from "@/content/tipos";

const passos = [
  {
    icon: (
      <IconTile category={1}>
        <BookOpen />
      </IconTile>
    ),
    title: "Entender",
    description: "Ideia central, seções curtas, exemplos resolvidos e os erros mais comuns. Uma ideia de cada vez.",
  },
  {
    icon: (
      <IconTile category={2}>
        <Timer />
      </IconTile>
    ),
    title: "Praticar com cronômetro",
    description: "Séries de fixação, revisão e desafio. Cada exercício mede o seu tempo contra o de um aluno preparado.",
  },
  {
    icon: (
      <IconTile category={3}>
        <ChartNoAxesCombined />
      </IconTile>
    ),
    title: "Analisar o desempenho",
    description:
      "Acerto e tempo se cruzam: domínio, seguro mas lento, rápido mas impreciso ou revisar. Simulados de concurso medem a prova inteira e os erros voltam na revisão espaçada.",
  },
];

export default function Inicio() {
  const indice = resumirConceitos(conceitos);

  return (
    <div className="-mx-4 -my-8 flex flex-col md:-mx-8">
      <Hero
        kicker="aritmética e álgebra"
        title="Matemática no tempo da prova."
        description={`${conceitos.length} conceitos, de divisibilidade, porcentagem e juros até funções, no nível de ENEM e concursos. Entenda, pratique contra o relógio, faça simulados e veja onde ajustar.`}
        typing="// cada segundo conta"
        actions={
          <>
            <Magnetic>
              <Button asChild size="lg">
                <Link href="/trilha/">
                  Começar pela trilha
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </Magnetic>
            <Button asChild size="lg" variant="secondary">
              <Link href="/conceitos/">Ver catálogo</Link>
            </Button>
          </>
        }
      />

      <div className="mx-auto flex w-full max-w-content flex-col gap-20 px-6 pb-24">
        <ContinuarEstudo indice={indice} />

        <Reveal as="section" className="flex flex-col gap-8">
          <SectionTitle index="01" kicker="como funciona">
            Três passos por conceito
          </SectionTitle>
          <FeatureGrid items={passos} columns={3} numbered={false} />
        </Reveal>

        <section className="flex flex-col gap-8">
          <Reveal>
            <SectionTitle index="02" kicker="blocos">
              {`${ordemDosBlocos.length} blocos, uma trilha`}
            </SectionTitle>
          </Reveal>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ordemDosBlocos.map((b, i) => {
              const { icone: Icone, categoria } = visualDoBloco[b];
              const total = conceitosDoBloco(b).length;
              return (
                <Reveal as="li" key={b} index={i}>
                  <Tilt className="h-full">
                    <Card interactive className="h-full gap-4">
                      <IconTile category={categoria}>
                        <Icone />
                      </IconTile>
                      <CardHeader>
                        <CardTitle>
                          <CardAction asChild>
                            <Link href={`/conceitos/?bloco=${b}`}>{blocos[b].nome}</Link>
                          </CardAction>
                        </CardTitle>
                        <CardDescription>{blocos[b].descricao}</CardDescription>
                      </CardHeader>
                      <CodeComment className="mt-auto">{total === 1 ? "1 conceito" : `${total} conceitos`}</CodeComment>
                    </Card>
                  </Tilt>
                </Reveal>
              );
            })}
          </ul>
        </section>
      </div>

      <Footer copyright="mw algébrico · aritmética e álgebra para concursos" backToTop={{ href: "#conteudo" }}>
        <p className="max-w-prose text-sm text-ink-muted">
          Este site não usa cookies. Usa o Microsoft Clarity, que registra cliques, rolagem e uma gravação da navegação, para entender como as páginas
          são usadas; esses dados vão para a Microsoft.
        </p>
      </Footer>
    </div>
  );
}
