import { expect, test } from "@playwright/test";

// Em localhost o Clarity nunca carrega: nenhum teste nem desenvolvimento gera dados no painel.
test("em localhost nenhuma página chama o clarity.ms", async ({ page }) => {
  const chamadas: string[] = [];
  page.on("request", (requisicao) => {
    if (/clarity\.ms/.test(requisicao.url())) chamadas.push(requisicao.url());
  });
  await page.route(/clarity\.ms/, (rota) => rota.abort());
  for (const caminho of ["/", "/conceitos/", "/trilha/", "/desempenho/", "/ajustes/"]) {
    await page.goto(caminho, { waitUntil: "load" });
    await page.waitForTimeout(300);
  }
  expect(chamadas).toEqual([]);
});

test("a home e os ajustes contam que o site usa o Microsoft Clarity", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("footer")).toContainText("Microsoft Clarity");
  await page.goto("/ajustes/");
  await expect(page.getByTestId("aviso-privacidade")).toContainText("não usa cookies");
  await expect(page.getByTestId("aviso-privacidade")).toContainText("vão para a Microsoft");
});
