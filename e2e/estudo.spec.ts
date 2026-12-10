import { expect, test, type Page } from "@playwright/test";

const chave = "mw-algebrico:v1";
const preferencias = { mostrarCronometro: true, exerciciosPorSerie: 0, tourVisto: true, nome: "" };

/** Começa cada teste com o tour já visto e as tentativas dadas. */
async function semear(page: Page, tentativas: object[] = []) {
  await page.addInitScript(
    ([k, dados]) => {
      if (!window.sessionStorage.getItem("semeado")) {
        window.localStorage.setItem(k, dados);
        window.sessionStorage.setItem("semeado", "1");
      }
    },
    [chave, JSON.stringify({ versao: 1, tentativas, preferencias })] as const,
  );
}

const erroAntigo = {
  exercicioId: "porcentagem-fixacao-2",
  conceito: "porcentagem",
  serie: "fixacao",
  acertou: false,
  tempoMs: 20_000,
  tempoRefMs: 25_000,
  respostaDada: "2700",
  data: "2026-01-10T12:00:00.000Z",
  sessaoId: "semente",
};

test("a prática aceita valores com R$ e ponto de milhar", async ({ page }) => {
  await semear(page);
  await page.goto("/conceitos/porcentagem/#praticar");
  await page.getByRole("button", { name: "Começar série de fixação" }).click();

  await page.getByRole("textbox", { name: "Valor" }).fill("441,00");
  await page.getByRole("button", { name: "Confirmar resposta" }).click();
  await expect(page.getByText("Resposta certa")).toBeVisible();
  await page.getByRole("button", { name: "Próximo exercício" }).click();

  await page.getByRole("textbox", { name: "Preço em reais" }).fill("R$ 2.760,00");
  await page.getByRole("button", { name: "Confirmar resposta" }).click();
  await expect(page.getByText("Resposta certa")).toBeVisible();
});

test("um erro entra na revisão e sai da fila de hoje com um acerto", async ({ page }) => {
  await semear(page, [erroAntigo]);
  await page.goto("/revisao/");
  await expect(page.getByRole("link", { name: /Revisão de erros/ }).first()).toContainText("1");
  await page.getByRole("button", { name: "Começar revisão (1)" }).click();

  await page.getByRole("textbox", { name: "Preço em reais" }).fill("2760");
  await page.getByRole("button", { name: "Confirmar resposta" }).click();
  await expect(page.getByText("Resposta certa")).toBeVisible();
  await page.getByRole("button", { name: "Ver resultado da revisão" }).click();
  await expect(page.getByRole("heading", { name: "Como foi a revisão" })).toBeVisible();

  await page.getByRole("button", { name: "Ver a fila" }).click();
  await expect(page.getByText("Nada para revisar agora")).toBeVisible();
});

test("o simulado corrige só na entrega e mostra o gabarito", async ({ page }) => {
  await semear(page);
  await page.goto("/simulado/");
  await page.getByRole("radio", { name: "10" }).click();
  await page.getByRole("button", { name: "Começar simulado" }).click();

  await expect(page.getByRole("navigation", { name: "Questões" }).getByRole("button")).toHaveCount(10);
  await expect(page.getByText("Resposta certa")).toHaveCount(0);

  await page.getByRole("button", { name: "Entregar prova" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("10 questões estão em branco");
  await page.getByRole("button", { name: "Entregar", exact: true }).click();

  await expect(page.getByRole("heading", { name: "Resultado do simulado" })).toBeVisible();
  await expect(page.getByText("0 de 10", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Gabarito comentado" })).toBeVisible();
});

test("o simulado é entregue sozinho quando o tempo acaba", async ({ page }) => {
  await page.clock.install();
  await semear(page);
  await page.goto("/simulado/");
  await page.getByRole("button", { name: "Começar simulado" }).click();
  await expect(page.getByRole("navigation", { name: "Questões" })).toBeVisible();

  await page.clock.runFor(60 * 60 * 1000);
  await expect(page.getByText("entregue no fim do tempo")).toBeVisible();
});

test("o desempenho filtra por origem e mostra o diagnóstico com a causa provável", async ({ page }) => {
  const simulado = { ...erroAntigo, exercicioId: "juros-fixacao-1", conceito: "juros", sessaoId: "sim", origem: "simulado" };
  await semear(page, [erroAntigo, simulado]);
  await page.goto("/desempenho/");

  await page.getByRole("radio", { name: "Simulado" }).click();
  await page.getByRole("tab", { name: "Tentativas" }).click();
  await expect(page.getByRole("cell", { name: "Juros simples e compostos" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Porcentagem", exact: true })).toHaveCount(0);

  await page.getByRole("radio", { name: "Todas" }).click();
  await page.getByRole("tab", { name: "Diagnóstico" }).click();
  await expect(page.getByRole("heading", { name: "Causas prováveis" })).toBeVisible();
  await expect(page.getByRole("tabpanel")).toContainText("Números decimais e dízimas");
});

test("a calculadora da prática põe o resultado na resposta e continua aberta", async ({ page }) => {
  await semear(page);
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/conceitos/porcentagem/#praticar");
  await page.getByRole("button", { name: "Começar série de fixação" }).click();

  await page.getByRole("button", { name: "Calculadora" }).click();
  const calculadora = page.getByRole("region", { name: "Calculadora" });
  await page.keyboard.type("1260*35/100");
  await expect(calculadora.getByRole("status")).toHaveText("= 441");
  await calculadora.getByRole("button", { name: "Usar o resultado na resposta" }).click();
  await expect(page.getByRole("textbox", { name: "Valor" })).toHaveValue("441");

  // No celular o painel ocupa a largura toda sem criar rolagem lateral.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  await page.getByRole("button", { name: "Confirmar resposta" }).click();
  await page.getByRole("button", { name: "Próximo exercício" }).click();
  await expect(calculadora).toBeVisible();
  await page.getByRole("button", { name: "Fechar calculadora" }).click();
  await expect(calculadora).toBeHidden();
});
