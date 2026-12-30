// Abre cada página num Chromium headless e falha se algum script der erro.
// Uso: node .github/check-pages.mjs   (precisa do pacote "playwright")
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const PAGES = ['index.html', 'arena.html', 'fichas.html', 'bestiario.html', 'privacidade.html', 'entrar-launcher.html'];
const ROOT = process.cwd();
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.webp': 'image/webp' };

// Servidor estático simples, para as páginas rodarem como no GitHub Pages (http://, não file://).
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  try {
    const body = await readFile(join(ROOT, path || 'index.html'));
    res.writeHead(200, { 'Content-Type': TYPES[extname(path).toLowerCase()] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404); res.end('not found');
  }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch();
let failed = false;

for (const page of PAGES) {
  const ctx = await browser.newContext();
  const tab = await ctx.newPage();
  const errors = [];
  const warnings = [];
  tab.on('pageerror', e => errors.push(`erro de script: ${e.message}`));
  tab.on('console', m => {
    if (m.type() !== 'error') return;
    const text = m.text();
    // Falhas de rede (fontes, CDN, Firebase) não são erro de script: só avisa.
    if (/Failed to load resource|net::ERR_/i.test(text)) warnings.push(text);
    else errors.push(`console.error: ${text}`);
  });
  try {
    await tab.goto(base + page, { waitUntil: 'load', timeout: 30000 });
    await tab.waitForTimeout(2000); // dá tempo para scripts que rodam depois do load
  } catch (e) {
    errors.push(`não carregou: ${e.message}`);
  }
  await ctx.close();

  if (errors.length) {
    failed = true;
    console.log(`✗ ${page}`);
    for (const e of errors) console.log(`    ${e}`);
  } else {
    console.log(`✓ ${page}`);
  }
  for (const w of warnings) console.log(`    (aviso) ${w}`);
}

await browser.close();
server.close();
process.exit(failed ? 1 : 0);
