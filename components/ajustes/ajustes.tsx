"use client";

import { ChevronDown, ClipboardPaste, Compass, Download, Keyboard, Trash } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CodeComment } from "@/components/ui/code-comment";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { FileUpload } from "@/components/ui/file-upload";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NumberInput } from "@/components/ui/number-input";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { toast } from "@/components/ui/toast";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Text } from "@/components/ui/typography";
import { useShell } from "@/components/shell/contexto";
import {
  apagarHistorico,
  atualizarPreferencias,
  exportarDados,
  importarDados,
  useHidratado,
  usePreferencias,
  useTentativas,
} from "@/lib/desempenho/armazenamento";

import { definirDensidade, useDensidade, type Densidade } from "./densidade";

const maxPorSerie = 12;

function Secao({ titulo, descricao, children }: { titulo: string; descricao: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{titulo}</CardTitle>
        <CardDescription>{descricao}</CardDescription>
      </CardHeader>
      <CardContent className="gap-6">{children}</CardContent>
    </Card>
  );
}

function respostas(n: number) {
  return n === 1 ? "1 resposta" : `${n.toLocaleString("pt-BR")} respostas`;
}

/** Valida e restaura um backup. Devolve true se deu certo. */
function restaurar(json: string): boolean {
  let dados: unknown;
  try {
    dados = JSON.parse(json);
  } catch {
    toast({
      tone: "danger",
      title: "Não foi possível ler o backup",
      description: "O conteúdo não é um JSON válido. Use o arquivo baixado em Exportar backup.",
    });
    return false;
  }
  if (!dados || typeof dados !== "object" || !Array.isArray((dados as { tentativas?: unknown }).tentativas)) {
    toast({
      tone: "danger",
      title: "Este arquivo não parece um backup",
      description: "Falta a lista de respostas. Use o arquivo baixado em Exportar backup. Nada foi alterado.",
    });
    return false;
  }
  const n = importarDados(json);
  toast({ tone: "success", title: "Backup restaurado", description: `${respostas(n)} ${n === 1 ? "restaurada" : "restauradas"}.` });
  return true;
}

function baixarBackup() {
  const blob = new Blob([exportarDados()], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `mw-algebrico-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function CampoNome() {
  const prefs = usePreferencias();
  const hidratado = useHidratado();
  return (
    <FormField label="Seu nome" description="Aparece na barra lateral. Fica só neste navegador.">
      <Input
        key={hidratado ? `nome-${prefs.nome}` : "nome"}
        defaultValue={hidratado ? prefs.nome : ""}
        autoComplete="given-name"
        placeholder="Como quer ser chamado"
        maxLength={40}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        onBlur={(e) => {
          const nome = e.currentTarget.value.trim();
          if (nome === prefs.nome) return;
          atualizarPreferencias({ nome });
          toast({ tone: "success", title: nome ? "Nome salvo" : "Nome removido" });
        }}
      />
    </FormField>
  );
}

function Pratica() {
  const prefs = usePreferencias();
  const rotuloId = useId();
  const descricaoId = useId();
  const valor = Math.min(maxPorSerie, Math.max(0, prefs.exerciciosPorSerie));
  const salvar = (n: number) => atualizarPreferencias({ exerciciosPorSerie: Math.min(maxPorSerie, Math.max(0, Math.round(n))) });

  return (
    <>
      <FormField
        orientation="horizontal"
        label="Mostrar cronômetro"
        description="O tempo continua sendo medido para a análise. Desligado, ele só não aparece na tela."
      >
        <Switch checked={prefs.mostrarCronometro} onCheckedChange={(v) => atualizarPreferencias({ mostrarCronometro: v })} />
      </FormField>
      <Separator />
      <div className="flex flex-col gap-3">
        <Label id={rotuloId}>Exercícios por série</Label>
        <div className="flex flex-wrap items-center gap-4">
          <Slider
            min={0}
            max={maxPorSerie}
            step={1}
            value={[valor]}
            onValueChange={([v]) => salvar(v ?? 0)}
            aria-labelledby={rotuloId}
            aria-describedby={descricaoId}
            formatValue={(v) => (v === 0 ? "todos" : `${v} por série`)}
            className="min-w-48 flex-1"
          />
          <NumberInput
            min={0}
            max={maxPorSerie}
            value={valor}
            onValueChange={(v) => v !== null && salvar(v)}
            aria-labelledby={rotuloId}
            aria-describedby={descricaoId}
            className="w-36"
          />
        </div>
        <p id={descricaoId} className="text-sm text-ink-muted">
          {valor === 0 ? "Todos os exercícios de cada série. " : `${valor} exercícios por série. `}
          Use 0 para fazer todos.
        </p>
      </div>
    </>
  );
}

function Aparencia() {
  const densidade = useDensidade();
  const hidratado = useHidratado();
  return (
    <>
      <div className="flex flex-col gap-3">
        <p className="text-sm leading-none font-medium text-ink">Tema</p>
        <ThemeToggle labels={{ system: "sistema", dark: "escuro", light: "claro" }} className="w-fit" />
      </div>
      <div className="flex flex-col gap-3">
        <p className="text-sm leading-none font-medium text-ink">Densidade</p>
        <ToggleGroup
          type="single"
          aria-label="Densidade da interface"
          value={hidratado ? densidade : "padrao"}
          onValueChange={(v) => v && definirDensidade(v as Densidade)}
        >
          <ToggleGroupItem value="compacta">compacta</ToggleGroupItem>
          <ToggleGroupItem value="padrao">padrão</ToggleGroupItem>
          <ToggleGroupItem value="ampla">ampla</ToggleGroupItem>
        </ToggleGroup>
        <p className="text-sm text-ink-muted">Muda a altura dos controles e o espaçamento. Fica salva neste navegador.</p>
      </div>
    </>
  );
}

function Dados() {
  const tentativas = useTentativas();
  const hidratado = useHidratado();
  const [colado, setColado] = useState("");
  const total = hidratado ? tentativas.length : 0;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <Text tone="ink" className="font-medium">
            Exportar backup
          </Text>
          <CodeComment>{`${respostas(total)} ${total === 1 ? "salva" : "salvas"} neste navegador`}</CodeComment>
        </div>
        <Button variant="secondary" onClick={baixarBackup}>
          <Download aria-hidden="true" />
          Exportar backup
        </Button>
      </div>

      <Separator />

      <div className="flex flex-col gap-3">
        <Text tone="ink" className="font-medium">
          Restaurar backup
        </Text>
        <Text tone="muted" className="text-sm">
          Substitui o histórico e os ajustes atuais pelos do arquivo.
        </Text>
        <FileUpload
          accept=".json,application/json"
          acceptLabel="um arquivo .json"
          title="Arraste o backup ou clique para escolher"
          hint="arquivo .json exportado por este site"
          value={[]}
          onValueChange={(arquivos) => {
            const arquivo = arquivos[0];
            if (!arquivo) return;
            arquivo
              .text()
              .then(restaurar)
              .catch(() =>
                toast({ tone: "danger", title: "Não foi possível abrir o arquivo", description: "Tente escolher o arquivo de novo." }),
              );
          }}
        />
        <Collapsible>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="sm" className="group w-fit">
              <ClipboardPaste aria-hidden="true" />
              Colar backup
              <ChevronDown aria-hidden="true" className="transition-transform duration-base group-data-[state=open]:rotate-180" />
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="flex flex-col gap-3 pt-3">
              <FormField label="Conteúdo do backup" description="Cole aqui o texto do arquivo .json.">
                <Textarea value={colado} onChange={(e) => setColado(e.target.value)} rows={6} className="font-mono text-mono-xs" spellCheck={false} />
              </FormField>
              <Button
                variant="secondary"
                className="w-fit"
                disabled={!colado.trim()}
                onClick={() => {
                  if (restaurar(colado)) setColado("");
                }}
              >
                Restaurar backup
              </Button>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>

      <Separator />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <Text tone="ink" className="font-medium">
            Apagar histórico
          </Text>
          <Text tone="muted" className="text-sm">
            Remove todas as respostas. Os ajustes ficam.
          </Text>
        </div>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="secondary" disabled={total === 0}>
              <Trash aria-hidden="true" />
              Apagar histórico
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Apagar histórico?</AlertDialogTitle>
              <AlertDialogDescription>
                {`Isso remove ${respostas(total)} deste navegador e não dá para desfazer. Se quiser guardar, exporte um backup antes.`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  apagarHistorico();
                  toast({ tone: "success", title: "Histórico apagado" });
                }}
              >
                Apagar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </>
  );
}

export function Ajustes() {
  const shell = useShell();
  return (
    <div className="flex flex-col gap-6">
      <Secao titulo="Você" descricao="Só para personalizar. Nada sai deste navegador.">
        <CampoNome />
      </Secao>
      <Secao titulo="Prática" descricao="Como as séries de exercícios funcionam para você.">
        <Pratica />
      </Secao>
      <Secao titulo="Aparência" descricao="Tema e espaçamento da interface.">
        <Aparencia />
      </Secao>
      <Secao titulo="Dados" descricao="Seu histórico fica no localStorage. Faça backup para levar a outro navegador.">
        <Dados />
      </Secao>
      <Secao titulo="Privacidade" descricao="O que sai do seu navegador.">
        <div data-testid="aviso-privacidade" className="flex flex-col gap-2 text-sm text-ink-soft">
          <p>O site não usa cookies e não tem contas. O histórico de exercícios fica só neste navegador.</p>
          <p>
            Para entender como as páginas são usadas, o site usa o Microsoft Clarity, que registra cliques, rolagem e uma gravação da navegação. Esses
            dados vão para a Microsoft.
          </p>
        </div>
      </Secao>
      <Secao titulo="Ajuda" descricao="Reveja a apresentação do site ou os atalhos.">
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={shell.abrirTour}>
            <Compass aria-hidden="true" />
            Rever tour
          </Button>
          <Button variant="secondary" onClick={shell.abrirAtalhos}>
            <Keyboard aria-hidden="true" />
            Ver atalhos
          </Button>
        </div>
      </Secao>
    </div>
  );
}
