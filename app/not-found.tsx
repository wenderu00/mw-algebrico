import Link from "next/link";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { GlitchText } from "@/components/ui/glitch-text";

export default function NaoEncontrada() {
  return (
    <div className="mx-auto flex w-full max-w-content flex-col py-12">
      <EmptyState
        decorated
        comment="página não encontrada"
        title={
          <GlitchText trigger="mount" className="font-mono text-display-xl">
            404
          </GlitchText>
        }
        description="Este endereço não existe ou mudou de lugar. Volte ao início ou busque o conceito com Ctrl K."
        actions={
          <>
            <Button asChild>
              <Link href="/">Voltar ao início</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/conceitos/">Ver catálogo</Link>
            </Button>
          </>
        }
        className="py-24"
      />
    </div>
  );
}
