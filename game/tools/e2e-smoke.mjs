#!/usr/bin/env node
// W01 fustteszt: dist/ kiszolgalasa helyi HTTP-n, fooldal + build-azonosito ellenorzes.
// Playwright bongeszos teszt meg nincs bekotve (lasd tests/e2e/README.md): bongeszos kapu NOT RUN.
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
if (!existsSync(join(dist, 'index.html'))) {
  console.error('e2e-smoke FAIL: dist/index.html hianyzik (futtasd: npm run build)');
  process.exit(1);
}
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
};
const server = createServer((req, res) => {
  const path = req.url === '/' ? '/index.html' : req.url;
  const file = join(dist, path);
  if (!existsSync(file)) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
try {
  const res = await fetch(`http://127.0.0.1:${port}/`);
  const html = await res.text();
  const checks = [
    ['HTTP 200', res.status === 200],
    ['root elem (#app)', html.includes('id="app"')],
    ['build-id elem', html.includes('id="build-id"')],
    ['module script', html.includes('type="module"')],
  ];
  let failed = 0;
  for (const [name, ok] of checks) {
    console.log(`  ${ok ? 'PASS' : 'FAIL'} ${name}`);
    if (!ok) failed++;
  }
  if (failed > 0) process.exit(1);
  console.log(
    `e2e-smoke PASS: ${checks.length}/${checks.length} ellenorzes (HTTP fustteszt, nem bongeszos).`,
  );
} finally {
  server.close();
}
