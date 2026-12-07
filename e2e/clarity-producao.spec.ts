import { expect, test } from "@playwright/test";

// Roda no projeto "producao": o domínio real aponta para o servidor local. O clarity.ms é interceptado e
// respondido com um stub, então nada sai para a Microsoft.
test("no domínio de produção o Clarity do projeto carrega uma vez", async ({ page }) => {
  const chamadas: string[] = [];
  await page.route(/clarity\.ms/, (rota) => {
    chamadas.push(rota.request().url());
    return rota.fulfill({ contentType: "text/javascript", body: "window.__clarityStub = (window.__clarityStub || 0) + 1;" });
  });
  await page.goto("/");
  await expect.poll(() => page.evaluate(() => (window as Window & { __clarityStub?: number }).__clarityStub ?? 0)).toBe(1);
  expect(chamadas).toEqual(["https://www.clarity.ms/tag/zpl0npdk51"]);
});
