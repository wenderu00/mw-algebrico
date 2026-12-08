import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";

// Servidor estático mínimo para o out/ do next build, usado pelos testes do Playwright, ou para outra pasta com SERVE_ROOT.
const rootName = process.env.SERVE_ROOT ?? "out";
const root = resolve(process.cwd(), rootName);
const port = Number(process.env.PORT ?? 4400);

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".pdf": "application/pdf",
  ".ico": "image/x-icon",
};

function resolveFile(url) {
  const path = normalize(decodeURIComponent(url.split("?")[0])).replace(/^(\.\.[/\\])+/, "");
  let file = join(root, path);
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  if (!existsSync(file) && existsSync(`${file}.html`)) file = `${file}.html`;
  return existsSync(file) ? file : null;
}

if (!existsSync(root)) throw new Error(`${rootName}/ não existe: rode npm run build antes`);

createServer((request, response) => {
  const file = resolveFile(request.url ?? "/");
  if (!file) {
    response.statusCode = 404;
    const notFound = join(root, "404.html");
    if (existsSync(notFound)) createReadStream(notFound).pipe(response);
    else response.end();
    return;
  }
  const tipo = file.endsWith("opengraph-image") ? "image/png" : file.endsWith(".webmanifest") ? "application/manifest+json" : types[extname(file)];
  response.setHeader("content-type", tipo ?? "application/octet-stream");
  createReadStream(file).pipe(response);
}).listen(port, () => console.log(`${rootName}/ em http://localhost:${port}`));
