import { defineConfig } from "@playwright/test";

const port = 4408;

// Roda contra o site estático (npm run build). Por enquanto cobre só o Microsoft Clarity.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: "list",
  use: { baseURL: `http://localhost:${port}`, viewport: { width: 1280, height: 900 }, locale: "pt-BR" },
  projects: [
    { name: "local", testIgnore: /producao\.spec\.ts/ },
    // O domínio de produção apontado para o servidor local, para testar o que só roda em produção (o Clarity).
    // Sem HTTPS: a atualização automática para HTTPS do Chrome fica desligada.
    {
      name: "producao",
      testMatch: /producao\.spec\.ts/,
      use: {
        baseURL: `http://algebrico.marciowendell.com.br:${port}`,
        launchOptions: { args: ["--host-resolver-rules=MAP algebrico.marciowendell.com.br 127.0.0.1", "--disable-features=HttpsUpgrades"] },
      },
    },
  ],
  webServer: {
    command: "node scripts/serve-out.mjs",
    url: `http://localhost:${port}`,
    env: { PORT: String(port) },
    reuseExistingServer: !process.env.CI,
  },
});
