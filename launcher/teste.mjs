// Abre o launcher de verdade com o site deste repositório e uma nuvem de mentira: login pelo navegador, campanha
// guardada no computador, ato e Cena na pasta, reabrir e voltar para a nuvem.
// Uso: npm test, dentro de launcher/
import { _electron, chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { createRequire } from 'node:module';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

// sem barra no fim: no Windows ela engoliria as aspas do caminho ao abrir o programa
const AQUI = dirname(fileURLToPath(import.meta.url)), RAIZ = join(AQUI, '..');
const SITE = 'https://mesarcana.github.io/MesArcana/';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg' };
const falso = await readFile(join(RAIZ, '.github/firebase-falso.js'), 'utf8');
const { Biblioteca } = createRequire(import.meta.url)('./biblioteca.js');

let falhas = 0;
async function passo(nome, f) {
  if (falhas) return console.log('– ' + nome + ' (não rodou)'); // cada passo parte do anterior
  try { if (await f() === false) throw Error('não aconteceu'); console.log('✓ ' + nome); }
  catch (e) { falhas++; console.log('✗ ' + nome + '\n    ' + String(e.stack || e).split('\n').slice(0, 3).join('\n    ')); }
}
const ate = async (f, ms = 15000) => { const fim = Date.now() + ms; for (;;) { const r = await f(); if (r) return r; if (Date.now() > fim) return false; await new Promise((ok) => setTimeout(ok, 100)); } };
const recusa = async (f) => { try { await f(); return false; } catch { return true; } };

const pasta = await mkdtemp(join(tmpdir(), 'mesarcana-campanhas-')), perfil = await mkdtemp(join(tmpdir(), 'mesarcana-perfil-'));
await passo('A pasta só aceita os arquivos do MesArcana', async () => {
  const b = new Biblioteca(pasta), id = await b.criar('Teste'), foto = 'data:image/jpeg;base64,' + Buffer.from('foto').toString('base64');
  await b.gravar(id, 'cena-a1', { kind: 'image', name: 'a.jpg', src: foto });
  if ((await b.ler(id, 'cena-a1')).src !== foto) return false;
  for (const [i, n] of [['../fora1234', 'mesa'], ['..', 'mesa'], [id, '../mesa'], [id, 'cena-a/../../x'], [id, 'virus.exe'], [id, 'cena-A1']])
    if (!await recusa(async () => b.gravar(i, n, { json: '{}' })) || !await recusa(() => b.ler(i, n))) throw Error(`aceitou ${i} ${n}`);
  for (const src of ['data:text/html;base64,PGI+', 'data:image/svg+xml;base64,PGI+', 'https://exemplo.com/a.jpg', 'data:application/x-msdownload;base64,TVo='])
    if (!await recusa(async () => b.gravar(id, 'cena-a2', { src }))) throw Error('aceitou ' + src);
  // .json adulterado apontando para outro arquivo do computador
  for (const arquivo of ['../../segredo.jpg', 'cena-b9.00000000.jpg', '/etc/passwd', 'campanha.json']) {
    await writeFile(join(pasta, id, 'cena-a3.json'), JSON.stringify({ arquivo }));
    if (!await recusa(() => b.ler(id, 'cena-a3'))) throw Error('leu ' + arquivo);
  }
  // trocar a mídia não deixa sobra
  await b.gravar(id, 'cena-a1', { kind: 'image', src: 'data:image/png;base64,AAAA' });
  if ((await readdir(join(pasta, id))).filter((n) => n.startsWith('cena-a1.')).length !== 2) return false;
  await rm(join(pasta, id), { recursive: true });
});

await passo('Versão nova é obrigatória: baixa, instala e só então abre o site', async () => {
  const { atualizar } = createRequire(import.meta.url)('./atualizar.js'), dir = await mkdtemp(join(tmpdir(), 'mesarcana-versao-'));
  const tenta = async (muda = {}) => {
    const feito = [], telas = [], u = Object.assign(new EventEmitter(), { checkForUpdates: async () => ({ isUpdateAvailable: true, updateInfo: { version: '9.0.0' } }),
      downloadUpdate: async () => { u.emit('download-progress', { percent: 43.7 }); feito.push('baixou'); }, quitAndInstall: (...a) => feito.push('instalou ' + a) }, muda);
    const abre = await atualizar({ app: { isPackaged: true, getPath: () => dir }, mostra: (e, t) => telas.push(e + ' ' + t), atualizador: u, espera: 200 });
    return { abre, feito: feito.join(), telas: telas.join('|') };
  };
  const erra = async () => { throw Error('sem rede'); };
  for (const checkForUpdates of [async () => ({ isUpdateAvailable: false }), erra, () => new Promise(() => {})]) { const r = await tenta({ checkForUpdates }); if (!r.abre || r.feito) throw Error('não abriu o site'); }
  let r = await tenta({ downloadUpdate: erra }); if (r.abre || r.feito || !r.telas.includes('falhou')) throw Error('download: ' + JSON.stringify(r));
  r = await tenta(); if (r.abre || r.feito !== 'baixou,instalou true,true' || !r.telas.includes('43%')) throw Error('troca: ' + JSON.stringify(r));
  // abriu de novo ainda na versão antiga: mostra o download à mão, sem abrir e fechar sem fim; o F5 tenta outra vez
  r = await tenta(); if (r.abre || r.feito || !r.telas.includes('falhou')) throw Error('repetição: ' + JSON.stringify(r));
  r = await tenta(); await rm(dir, { recursive: true });
  return r.feito.includes('instalou');
});

/* ── a "nuvem" ── */
const dados = new Map(), paginas = new Set();
const carimba = (v) => JSON.parse(JSON.stringify(v), (_k, x) => (x === '__hora__' ? { __ms: Date.now() } : x));
async function nuvem(txt) {
  const [acao, a] = JSON.parse(txt);
  if (acao === 'get') return JSON.stringify(dados.get(a) ?? null);
  if (acao === 'list') { const n = a.split('/').length + 1; return JSON.stringify([...dados].filter(([k]) => k.startsWith(a + '/') && k.split('/').length === n)); }
  for (const [tipo, path, v, junta] of a) {
    if (tipo === 'delete') dados.delete(path);
    else if (tipo === 'update' && !dados.has(path)) throw Error('not-found ' + path);
    else dados.set(path, tipo === 'update' || junta ? { ...dados.get(path), ...carimba(v) } : carimba(v));
  }
  for (const p of paginas) p.evaluate((m) => window.__mudou?.(m), a.map((x) => x[1])).catch(() => {});
  return 'null';
}
const chave = (fim) => [...dados.keys()].find((k) => k.endsWith(fim)), acha = (fim) => dados.get(chave(fim));
async function prepara(ctx, visitante) {
  await ctx.exposeFunction('__nuvem', nuvem);
  await ctx.addInitScript((v) => { window.__uid = 'mestre'; window.__visitante = v && !localStorage.getItem('__entrou'); }, visitante);
  await ctx.route(/^https:/, async (r) => {
    const url = r.request().url();
    if (/firebasejs/.test(url)) return r.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: falso });
    if (!url.startsWith(SITE)) return r.abort();
    const p = normalize(decodeURIComponent(new URL(url).pathname.slice(new URL(SITE).pathname.length))) || '.';
    try { const f = p === '.' ? 'index.html' : p; await r.fulfill({ contentType: TYPES[extname(f)] || 'application/octet-stream', body: await readFile(join(RAIZ, f)) }); } catch { await r.fulfill({ status: 404, body: '' }); }
  });
}
const erros = [];
// O processo pode demorar mais que a janela para sair, e enquanto isso uma segunda abertura não cria outra janela.
async function fechar(app) {
  const pr = app.process(), saiu = new Promise((ok) => (pr.exitCode !== null ? ok() : pr.once('exit', ok)));
  await app.close(); await Promise.race([saiu, new Promise((_ok, no) => setTimeout(no, 15000, Error('o programa não encerrou')))]);
}
async function abrir() {
  const app = await _electron.launch({ timeout: 60000, args: [AQUI, ...(process.platform === 'linux' ? ['--no-sandbox'] : [])], env: { ...process.env, MESARCANA_PASTA: pasta, MESARCANA_DADOS: perfil, MESARCANA_PARADO: '1' } });
  const p = await app.firstWindow().catch(async (e) => {
    const estado = await Promise.race([app.evaluate(({ app: a, BrowserWindow }) => JSON.stringify([a.isReady(), a.hasSingleInstanceLock(), BrowserWindow.getAllWindows().map((w) => [w.webContents.getURL(), w.webContents.isLoading()])])).catch(String), new Promise((ok) => setTimeout(ok, 5000, 'sem resposta'))]);
    throw Error(`${e.message.split('\n')[0]} estado: ${estado}`);
  });
  await prepara(app.context(), true);
  await app.evaluate(({ shell }) => { shell.openExternal = async (u) => { globalThis.__abriu = u; }; });
  p.on('pageerror', (e) => erros.push(e.message)); paginas.add(p);
  await p.goto(SITE); await p.waitForSelector('#painel-launcher');
  return { app, p };
}
const clica = (p, t) => ate(() => p.evaluate((x) => { const b = [...document.querySelectorAll('#painel-launcher button')].find((e) => e.textContent.trim() === x && !e.disabled); b?.click(); return !!b; }, t));
const texto = (p, t) => ate(() => p.evaluate((x) => { const e = document.querySelector('#painel-launcher'); return !e.hidden && e.textContent.includes(x); }, t));
const arena = async (p) => { await p.waitForFunction(() => document.querySelector('iframe[data-v21]')?.dataset.ready === '1', null, { timeout: 15000 }); return p.frames().find((f) => f.name() === 'arena-v18'); };
const fecharArena = async (p) => { await p.evaluate(() => document.querySelector('#close-prep-arena-btn').click()); return ate(() => p.evaluate(() => !document.querySelector('#painel-launcher').hidden)); };
const naPasta = async () => { const [id] = await readdir(pasta); return id ? { id, nomes: await readdir(join(pasta, id)) } : { nomes: [] }; };

let { app, p } = await abrir(), navegador = null;
await passo('Login: o launcher abre o navegador e recebe a conta de volta', async () => {
  await clica(p, 'Entrar');
  const url = await ate(() => app.evaluate(() => globalThis.__abriu));
  if (!url?.startsWith(SITE + 'entrar-launcher.html#porta=')) throw Error('abriu ' + url);
  const f = new URLSearchParams(new URL(url).hash.slice(1)), porta = f.get('porta');
  // outro site ou uma tentativa sem o código não entra
  for (const [origem, estado] of [['https://exemplo.com', f.get('estado')], [new URL(SITE).origin, '0'.repeat(32)]]) {
    const r = await fetch(`http://127.0.0.1:${porta}/entrar`, { method: 'POST', headers: { Origin: origem, 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ estado, idToken: 'a.b.c' }) });
    if (r.ok) throw Error('aceitou login de fora');
  }
  navegador = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  const ctx = await navegador.newContext(); await prepara(ctx, false);
  const aba = await ctx.newPage(); await aba.goto(url);
  if (!await texto(p, await aba.locator('#codigo').textContent())) throw Error('o código não aparece no launcher');
  await aba.click('#entrar'); await aba.waitForURL(/^http:\/\/127\.0\.0\.1/);
  if (!(await aba.textContent('body')).includes('voltar ao launcher')) return false;
  await p.evaluate(() => localStorage.setItem('__entrou', '1'));
  return texto(p, 'Nenhuma campanha');
});
let mid = null;
await passo('Campanha que estava na nuvem vai para o computador, com a mídia igual', async () => {
  // o nome da coleção vem do próprio site
  await clica(p, 'Nova campanha');
  await p.fill('#mesa-form-name', 'A cripta'); await p.evaluate(() => document.querySelector('#mesa-form').requestSubmit());
  const k = await ate(() => [...dados.keys()].find((x) => /\/mesas\/[^/]+$/.test(x))); mid = k.split('/').pop();
  dados.set(`${k}/arenaV21/cena-velha`, { kind: 'image', name: 'v.jpg', src: 'data:image/jpeg;base64,' + 'A'.repeat(400000), at: { __ms: 1 } });
  await p.waitForTimeout(500); await p.evaluate(() => { document.querySelector('dialog[open]')?.close(); document.querySelector('#voltar-launcher').click(); });
  if (!await texto(p, 'ficam na nuvem')) return false;
  await clica(p, 'Guardar neste computador');
  if (!await texto(p, 'ficam neste computador')) return false;
  const { id, nomes } = await naPasta();
  return acha(`${mid}/arenaV21/pasta`)?.id === id && nomes.some((n) => /^cena-velha\.[a-f0-9]{8}\.jpg$/.test(n)) && dados.has(`${k}/arenaV21/cena-velha`);
});
await passo('Preparar: ato com mapa e Cena ficam na pasta, e não na nuvem', async () => {
  await clica(p, 'Preparar'); const a = await arena(p);
  await a.evaluate(async () => {
    const foto = () => new Promise((ok) => { const c = document.createElement('canvas'); c.width = 300; c.height = 200; c.getContext('2d').fillRect(0, 0, 300, 200); c.toBlob(ok, 'image/jpeg', .8); });
    cutscenes18.push({ title: 'Queda', slides: ['Oi'], media: { kind: 'video', src: 'data:video/mp4;base64,' + 'B'.repeat(800000), name: 'v.mp4', local: false } }); saveCuts18(); cenas40.guarda();
    atos26('list'); atos26('new'); document.querySelector('#name26').value = 'A gruta'; await takeAct26(new File([await foto()], 'm.jpg', { type: 'image/jpeg' })); atos26('save');
  });
  if (!await ate(async () => { const { nomes } = await naPasta(); return nomes.some((n) => n.endsWith('.mp4')) && nomes.some((n) => /^atomapa-.*\.(jpg|webp|png)$/.test(n)) && nomes.includes('mesa.json'); })) throw Error((await naPasta()).nomes.join());
  return [...dados.keys()].filter((k) => k.startsWith(chave(`/mesas/${mid}`) + '/arenaV21/') && /\/(ato|atomapa|cena)-/.test(k)).length === 1; // só a cópia antiga
});
await passo('A Arena, dentro do launcher, não fala com o computador sozinha', async () => {
  const a = await arena(p);
  return !await a.evaluate(() => 'MesArcanaLauncher' in window) && await p.evaluate(() => MesArcanaLauncher.ler('../../etc1', 'mesa').then(() => false, () => true));
});
await passo('Fechar e abrir o launcher: o ato e a Cena voltam da pasta', async () => {
  if (!await fecharArena(p)) return false;
  if (await p.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)) throw Error('sw.js registrado no launcher');
  await fechar(app); paginas.clear(); ({ app, p } = await abrir());
  if (!await texto(p, 'ficam neste computador')) return false;
  await clica(p, 'Preparar'); const a = await arena(p); await p.waitForTimeout(500);
  if (!await a.evaluate(async () => (await cenas40.abre(cutscenes18[0].media)).length > 800000)) return false;
  const troca = () => a.evaluate(() => { atos26('list'); const b = [...document.querySelectorAll('.act26')].find((x) => !x.classList.contains('here26')); const id = /'open','(\w+)'/.exec(b.getAttribute('onclick'))[1]; atos26('go', id); return b.textContent; });
  const nome = await troca();
  if (!nome.includes('gruta')) throw Error(nome);
  return ate(() => a.evaluate(() => { atos26('list'); return document.querySelector('.here26')?.textContent.includes('gruta') && !!document.querySelector('#pic25'); }));
});
await passo('Levar para a nuvem devolve tudo ao site', async () => {
  if (!await fecharArena(p)) return false;
  await clica(p, 'Levar para a nuvem');
  if (!await texto(p, 'ficam na nuvem')) return false;
  const k = chave(`/mesas/${mid}`) + '/arenaV21/', nomes = [...dados.keys()].filter((x) => x.startsWith(k)).map((x) => x.slice(k.length));
  return !nomes.includes('pasta') && nomes.filter((n) => n.startsWith('cena-')).length === 2 && nomes.some((n) => n.startsWith('atomapa-'));
});
await passo('Launcher antigo, que não se atualiza, recebe do site o pedido para trocar', async () => {
  let ultima = '0.1.1';
  await app.context().route('https://api.github.com/**', (r) => r.fulfill({ json: { tag_name: 'launcher-v' + ultima }, headers: { 'access-control-allow-origin': '*' } }));
  await app.evaluate(({ app: a }) => { a.getVersion = () => '0.1.1'; });
  await p.reload(); if (!await texto(p, 'A cripta')) return false; // a nova ainda não saiu: segue normal
  ultima = '0.2.0'; await p.reload();
  return await texto(p, 'Saiu a versão 0.2.0') && await p.evaluate(() => !document.querySelector('#painel-launcher .lista'));
});
if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO });
await passo('Sem ferramentas de teste, o programa abre o site publicado duas vezes seguidas', async () => {
  const limpo = await mkdtemp(join(tmpdir(), 'mesarcana-limpo-')), exe = createRequire(import.meta.url)('electron');
  for (const vez of [1, 2]) {
    const saida = await new Promise((ok) => {
      const f = spawn(exe, [join(AQUI, 'teste-abrir.cjs'), ...(process.platform === 'linux' ? ['--no-sandbox'] : [])], { env: { ...process.env, MESARCANA_PASTA: join(limpo, 'c'), MESARCANA_DADOS: join(limpo, 'p') } });
      let t = ''; f.stdout.on('data', (d) => { t += d; }); f.on('exit', () => ok(t)); setTimeout(() => f.kill(), 40000).unref();
    });
    if (!saida.includes('ABRIU ' + SITE)) throw Error(`${vez}ª vez: ${saida || 'não carregou'}`);
  }
  await rm(limpo, { recursive: true, force: true, maxRetries: 5 }).catch(() => {});
});
for (const e of new Set(erros)) { falhas++; console.log('✗ erro de script: ' + e); }
await app.close(); await navegador?.close();
for (const d of [pasta, perfil]) await rm(d, { recursive: true, force: true, maxRetries: 5 }).catch(() => {});
process.exit(falhas ? 1 : 0);
