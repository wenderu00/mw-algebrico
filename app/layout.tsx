import "katex/dist/katex.min.css";
import "./globals.css";
import "./tema.css";

import type { Metadata } from "next";
import { Bricolage_Grotesque, IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";

import { SiteShell } from "@/components/shell/site-shell";
import { Clarity } from "@/components/ui/clarity";
import { MotionProvider } from "@/components/ui/motion-provider";
import { ThemeScript } from "@/components/ui/theme-toggle";
import { Toaster } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono" });
const plexSans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-plex-sans" });
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], weight: ["500", "700", "800"], variable: "--font-bricolage" });

export const metadata: Metadata = {
  title: { default: "MW Algébrico", template: "%s · MW Algébrico" },
  description: "Aritmética e álgebra para concursos: conceitos, exercícios cronometrados, simulados, revisão de erros e análise de desempenho.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" suppressHydrationWarning className={cn("antialiased", bricolage.variable, plexSans.variable, plexMono.variable)}>
      <head>
        <ThemeScript />
      </head>
      <body>
        <MotionProvider>
          <TooltipProvider>
            <SiteShell>{children}</SiteShell>
          </TooltipProvider>
          <Toaster />
        </MotionProvider>
        <Clarity id="zpl0npdk51" dominio="algebrico.marciowendell.com.br" />
      </body>
    </html>
  );
}
