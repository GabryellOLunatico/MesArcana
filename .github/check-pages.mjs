// Abre cada página num Chromium headless e falha se algum script der erro.
// Uso: node .github/check-pages.mjs   (precisa do pacote "playwright")
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const PAGES = ['index.html', 'arena.html', 'fichas.html', 'bestiario.html', 'privacidade.html', 'entrar-launcher.html', '404.html'];
const ROOT = process.cwd();
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.webp': 'image/webp' };

// Servidor estático simples, para as páginas rodarem como no GitHub Pages (http://, não file://).
// Com semHtml, imita a Cloudflare Pages: /fichas.html vira /fichas, e o que não existe recebe a 404.html.
let semHtml = false;
const server = createServer(async (req, res) => {
  let path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '') || 'index.html';
  if (semHtml && new URL(req.url, 'http://x').pathname.endsWith('.html')) { res.writeHead(308, { Location: '/' + path.replace(/(index)?\.html$/, '') }); return res.end(); }
  if (semHtml && !extname(path)) path += '.html';
  try {
    const body = await readFile(join(ROOT, path));
    res.writeHead(200, { 'Content-Type': TYPES[extname(path).toLowerCase()] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': TYPES['.html'] }); res.end(semHtml ? await readFile(join(ROOT, '404.html')) : 'not found');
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

// Endereço sem .html: a página continua sabendo qual ela é.
semHtml = true;
{
  const tab = await browser.newPage({ viewport: { width: 390, height: 800 } });
  const confere = (ok, nome) => { console.log(`${ok ? '✓' : '✗'} ${nome}`); if (!ok) failed = true; };
  for (const [page, aba] of [['fichas', 'Fichas'], ['bestiario', 'Livros']]) {
    await tab.goto(`${base}${page}.html`, { waitUntil: 'load' });
    const atual = await tab.locator('.barra-celular [aria-current=page]').textContent({ timeout: 5000 }).catch(() => '');
    confere(new URL(tab.url()).pathname === '/' + page && atual.trim() === aba, `/${page} marca ${aba} no menu do celular`);
  }
  const r = await tab.goto(`${base}nao-existe/aqui`);
  await tab.click('a');
  await tab.waitForURL(base, { timeout: 5000 }).catch(() => {});
  confere(r.status() === 404 && new URL(tab.url()).pathname === '/', 'endereço que não existe mostra a 404 e volta ao início');
}

await browser.close();
server.close();
process.exit(failed ? 1 : 0);
