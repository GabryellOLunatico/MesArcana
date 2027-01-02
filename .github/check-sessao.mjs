// Joga uma sessão curta com um Mestre e um jogador em Chromium headless e um Firebase de mentira.
// Depois, os dois excluem a conta. Falha se uma jogada se perde ou vale duas vezes quando o Mestre sai e volta, ou se
// sobra dado de conta excluída.
// Uso: node .github/check-sessao.mjs   (precisa do pacote "playwright")
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  try { const b = await readFile(join(process.cwd(), path || 'index.html')); res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'text/html; charset=utf-8' }); res.end(b); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;
const falso = await readFile(new URL('./firebase-falso.js', import.meta.url), 'utf8');

/* ── a "nuvem" ── */
const dados = new Map(), paginas = new Set();
const HORA = '__hora__', carimba = (v) => JSON.parse(JSON.stringify(v), (_k, x) => (x === HORA ? { __ms: Date.now() } : x));
const mapa = (v) => v && typeof v === 'object' && !Array.isArray(v) && !v.__ms;
const funde = (a, b) => { const r = { ...a }; for (const [k, v] of Object.entries(b)) if (v === '__apaga__') delete r[k]; else r[k] = mapa(v) ? funde(mapa(r[k]) ? r[k] : {}, v) : v; return r; };
async function nuvem(txt) {
  const [acao, a] = JSON.parse(txt);
  if (acao === 'get') return JSON.stringify(dados.get(a) ?? null);
  if (acao === 'list') { const n = a.split('/').length + 1; return JSON.stringify([...dados].filter(([k]) => k.startsWith(a + '/') && k.split('/').length === n)); }
  // a regra do convite direto, como em firestore.rules (check-regras.mjs testa as de verdade)
  for (const [, path, v] of a) if (/\/pedidos\//.test(path) && v?.codigo && v.codigo !== dados.get(path.replace(/pedidos\/.*/, 'convite/atual'))?.codigo) throw Error('permission-denied');
  for (const [tipo, path, v] of a) if (tipo === 'confere' && JSON.stringify(dados.get(path) ?? null) !== v) throw Error('mudou no meio ' + path);
  for (const [tipo, path, v, junta] of a) {
    if (tipo === 'confere') continue;
    if (tipo === 'delete') dados.delete(path);
    else if (tipo === 'update' && !dados.has(path)) throw Error('not-found ' + path);
    else dados.set(path, junta ? funde(dados.get(path) || {}, carimba(v)) : tipo === 'update' ? { ...dados.get(path), ...carimba(v) } : carimba(v));
  }
  const mudou = a.filter((x) => x[0] !== 'confere').map((x) => x[1]);
  for (const p of paginas) p.evaluate((m) => window.__mudou?.(m), mudou).catch(() => {});
  return 'null';
}
const acha = (fim) => [...dados].find(([k]) => k.endsWith(fim))?.[1];

/* ── páginas ── */
const browser = await chromium.launch();
const erros = [];
async function pessoa(uid, celular = true, visitante = false) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: celular, hasTouch: celular, serviceWorkers: 'block' });
  await ctx.exposeFunction('__nuvem', nuvem);
  await ctx.addInitScript(([u, v]) => { window.__uid = u; window.__visitante = v; }, [uid, visitante]);
  await ctx.route(/^https:/, (r) => (/firebasejs/.test(r.request().url())
    ? r.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: falso }) : r.abort()));
  const abrir = async (hash = '') => {
    const p = await ctx.newPage(); paginas.add(p); p.on('close', () => paginas.delete(p));
    p.on('pageerror', (e) => erros.push(`${uid}: ${e.message}`));
    await p.goto(base + hash); return p;
  };
  return { ctx, abrir };
}
const arena = async (p) => { await p.waitForFunction(() => document.querySelector('iframe[data-v21]')?.dataset.ready === '1', null, { timeout: 15000 }); return p.frames().find((f) => f.name() === 'arena-v18'); };
let falhas = 0;
async function passo(nome, f) {
  try { const r = await f(); if (r === false) throw Error('não aconteceu'); console.log('✓ ' + nome); }
  catch (e) { falhas++; console.log('✗ ' + nome + '\n    ' + String(e.message).split('\n')[0]); }
}
const ate = async (f, ms = 12000) => { const fim = Date.now() + ms; for (;;) { const r = await f(); if (r) return r; if (Date.now() > fim) return false; await new Promise((ok) => setTimeout(ok, 100)); } };
const visivel = (p, v) => p.evaluate((x) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => x }); document.dispatchEvent(new Event('visibilitychange')); }, v ? 'visible' : 'hidden');

const M = await pessoa('mestre'), J = await pessoa('jogador');
// guarda o que o site repete a cada 30 segundos, para o teste rodar na hora
await M.ctx.addInitScript(() => { const s = window.setInterval; window.__trinta = []; window.setInterval = (f, ms, ...a) => { if (ms === 30000) window.__trinta.push(f); return s(f, ms, ...a); }; });
let mestre = await M.abrir(), am, aj, jogador, mid;

const guia = (p) => p.evaluate(() => { const g = document.querySelector('#guia-mesas'); return g.hidden ? '' : g.textContent; });
await passo('Quem chega pela primeira vez vê o guia', async () => {
  if (!await ate(async () => (await guia(mestre)).includes('Vou mestrar'))) return false;
  await mestre.evaluate(() => document.querySelector('#guia-mesas [data-guia="mestre"]').click());
  return (await guia(mestre)).includes('passo 1 de 4');
});
await passo('Tocar numa aba leva a tela até o conteúdo dela', async () => {
  await mestre.evaluate(() => document.querySelector('.nav-tab-btn[data-tab="arquivo"]').click());
  const chegou = await ate(() => mestre.evaluate(() => { const t = document.querySelector('#panel-arquivo').getBoundingClientRect().top; return t >= 0 && t < innerHeight / 2; }));
  await mestre.evaluate(() => { document.querySelector('.nav-tab-btn[data-tab="mesas"]').click(); scrollTo({ top: 0, behavior: 'instant' }); });
  return chegou;
});
await passo('Quem não tem ficha vê a mesma ficha inicial no hub e na página de fichas', async () => {
  const campos = ['name', 'race', 'className', 'ac', 'hpMax', 'speed'], V = await pessoa('semficha', false), h = await V.abrir();
  if (!await ate(() => h.evaluate(() => !!localStorage.mesarcana_v4_user_semficha))) return false;
  const doHub = await h.evaluate((c) => { const s = JSON.parse(localStorage.mesarcana_v4_user_semficha).sheets[0]; return c.map((k) => String(s[k])).join(); }, campos);
  await h.goto(base + 'fichas.html');
  const daPagina = () => h.evaluate(() => ['name', 'race', 'class', 'ac', 'hpmax', 'speed'].map((k) => document.querySelector('#f-' + k)?.value).join());
  const igual = await ate(async () => await daPagina() === doHub);
  await V.ctx.close();
  for (const k of [...dados.keys()]) if (k.includes('semficha')) dados.delete(k); // não conta como sobra de conta excluída
  if (!igual) throw Error(doHub + ' / ' + await daPagina().catch(() => 'fechada'));
});
await passo('Mestre cria a mesa, monta a arena e inicia a sessão', async () => {
  await mestre.waitForTimeout(500);
  await mestre.evaluate(() => document.querySelector('#mesas-create-btn').click());
  await mestre.fill('#mesa-form-name', 'Mesa de teste');
  await mestre.evaluate(() => document.querySelector('#mesa-form').requestSubmit());
  await mestre.waitForSelector('[data-prep-mesa]', { state: 'attached' });
  await mestre.evaluate(() => document.querySelector('[data-prep-mesa]').click());
  await mestre.waitForTimeout(400);
  await mestre.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.offsetWidth && b.textContent.trim().startsWith('Entrar na arena para montar')).click());
  await arena(mestre);
  const faixa = (t) => ate(() => mestre.frames().find((f) => f.name() === 'arena-v18').evaluate((x) => { const g = document.querySelector('#guia36'); return !g.hidden && g.textContent.includes(x); }, t));
  if (!await faixa('Passo 2 de 4')) return false;
  mid = await mestre.evaluate(() => document.querySelector('[data-start-mesa]').dataset.startMesa);
  await mestre.evaluate(() => document.querySelector('.arena-barra [data-start-mesa]').click());
  await mestre.waitForTimeout(400);
  await mestre.evaluate(() => [...(document.querySelector('dialog[open]')?.querySelectorAll('button') || [])].at(-1)?.click());
  if (!await ate(() => acha(`${mid}/arenaV21/public`))) return false;
  am = await arena(mestre);
});
const base2 = [...dados.keys()].find((k) => k.endsWith('/mesas/' + mid));
dados.set(`${base2}/pedidos/jogador`, { uid: 'jogador', name: 'Jogador', status: 'aprovado' });

const unidade = (f) => f.evaluate(() => { const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18); return u && { id: u.id18, q: u.q, r: u.r }; });
const acaoNaNuvem = () => dados.has(`${base2}/arenaV21acoes/jogador`);
// anda uma casa pela mesma via do botão Confirmar
const andar = (f) => f.evaluate(() => {
  const i = units.findIndex((x) => x.owner18 === 'jogador' && !x.removed18), u = units[i];
  selectMode('move', i);
  target = [...paths()].filter(([k, p]) => p.length === 1 && k !== u.q + ',' + u.r)[0][0];
  move(); document.querySelector('#yes21').click(); return target ?? true;
});
const igual = async (antes, esperado = 1) => { const u = await unidade(am); return Math.max(Math.abs(u.q - antes.q), Math.abs(u.r - antes.r)) === esperado; };

await passo('Jogador entra com a ficha e o token aparece', async () => {
  jogador = await J.abrir(); await jogador.waitForTimeout(600);
  await jogador.evaluate((id) => document.querySelector(`[data-enter-arena="${id}"],[data-open-mesa="${id}"],[data-start-mesa="${id}"]`).click(), mid);
  aj = await arena(jogador);
  await aj.waitForSelector('[data-sheet21]'); await aj.evaluate(() => document.querySelector('[data-sheet21]').click());
  return ate(async () => await unidade(am) && await unidade(aj));
});
await passo('Imagem do token vai uma vez só: chega ao jogador e fica fora do estado de cada jogada', async () => {
  const img = 'data:image/webp;base64,' + 'QUJD'.repeat(1000), pub = `${base2}/arenaV21/public`, fig = `${base2}/arena/figuras`;
  await am.evaluate((i) => { units.find((u) => u.owner18 === 'jogador').img21 = i; savePresets(); }, img);
  if (!await ate(() => aj.evaluate((i) => units.find((u) => u.owner18 === 'jogador')?.img21 === i, img))) return false;
  if (dados.get(pub).json.includes('QUJDQUJD') || !dados.get(fig).json.includes(img)) throw Error('a imagem foi no estado');
  const quando = JSON.stringify(dados.get(fig).at), cor = await am.evaluate(() => { const u = units.find((x) => x.owner18 === 'jogador'), c = u.color; u.color = '#112233'; savePresets(); return c; });
  if (!await ate(() => aj.evaluate(() => { const u = units.find((x) => x.owner18 === 'jogador'); return u?.color === '#112233' && u.img21?.length > 3000; }))) return false;
  await am.evaluate((c) => { units.find((u) => u.owner18 === 'jogador').color = c; savePresets(); }, cor);
  return JSON.stringify(dados.get(fig).at) === quando;
});
await passo('O estado leva a lista de quem pode ler, e quem é removido sai dela na hora', async () => {
  const pub = `${base2}/arenaV21/public`, novo = { uid: 'saiu', name: 'Saiu', status: 'aprovado' };
  await nuvem(JSON.stringify(['write', [['set', `${base2}/pedidos/saiu`, novo]]])); await mestre.waitForTimeout(400);
  await am.evaluate(() => { round += 0; units[0].left = 1; savePresets(); });
  if (!await ate(() => dados.get(pub).jogadores?.includes('saiu') && dados.get(pub).jogadores.includes('jogador'))) return false;
  await mestre.evaluate((id) => { const b = document.createElement('button'); b.dataset.decide = `${id}|saiu|recusado`; document.body.append(b); b.click(); b.remove(); }, mid);
  const ok = await ate(() => dados.get(pub).jogadores.join() === 'jogador'); dados.delete(`${base2}/pedidos/saiu`); return ok;
});
await passo('Os painéis do jogador abrem sem piscar e o segundo toque fecha', async () => {
  await aj.evaluate(() => { for (const p of ['char', 'dice', 'actions', 'mini']) document.querySelector('#' + p).classList.add('hidden'); });
  for (const p of ['char', 'dice', 'actions', 'mini']) {
    const toque = () => aj.evaluate((x) => { document.querySelector(`nav button[data-panel="${x}"]`).click(); const e = document.querySelector('#' + x); return { aberto: !e.classList.contains('hidden'), opaco: getComputedStyle(e).opacity }; }, p);
    const abre = await toque(), fecha = await toque();
    if (!abre.aberto || abre.opaco !== '1') throw Error(p + ' abriu com opacidade ' + abre.opaco);
    if (fecha.aberto) throw Error(p + ' não fechou');
  }
  await aj.evaluate(() => toggle('actions'));
});
await passo('Passar o mouse nos botões não cria camada nova na tela', async () => {
  // animar transform, opacity ou filter no mouse cria e apaga camadas da placa de vídeo, o que pode piscar a tela em alguns computadores
  const ficha = await M.ctx.newPage(); await ficha.goto(new URL('fichas.html', mestre.url()).href); await ficha.waitForTimeout(600);
  await am.evaluate(() => document.querySelector('#dice').classList.remove('hidden'));
  const hub = await M.abrir(); await hub.waitForTimeout(600);
  const olha = async (pg, f, sel) => {
    const ruins = []; let vistos = 0;
    for (const e of await f.$$(sel)) {
      const b = await e.isVisible() && await e.boundingBox(), v = pg.viewportSize();
      if (!b || b.x < 0 || b.y < 0 || b.x + b.width > v.width || b.y + b.height > v.height || vistos >= 14) continue;
      await pg.mouse.move(b.x + b.width / 2, b.y + b.height / 2); vistos++;
      ruins.push(...await e.evaluate((x) => x.getAnimations({ subtree: true }).flatMap((a) => a.effect.getKeyframes().flatMap(Object.keys)).filter((k) => ['transform', 'opacity', 'filter'].includes(k)).map((k) => k + ' em ' + (x.id || x.className))));
    }
    if (!vistos) throw Error('nenhum botão visível: ' + sel);
    return ruins;
  };
  const ruins = [...await olha(mestre, am, 'nav.ribbon button'), ...await olha(mestre, am, '#dice button'), ...await olha(hub, hub, '.nav-tab-btn, .placa, .btn, .mesa-card'), ...await olha(ficha, ficha, 'button')];
  await am.evaluate(() => document.querySelector('#dice').classList.add('hidden')); await hub.close(); await ficha.close();
  if (ruins.length) throw Error([...new Set(ruins)].join(', '));
});
await passo('Com a arena aberta, a rotina de 30 segundos não redesenha o site atrás dela', async () => {
  const r = await mestre.evaluate(async () => {
    if (!document.querySelector('iframe[data-v21]') || !document.querySelector('#mesas-grid .mesa-card') || !window.__trinta.length) return 'nada para conferir';
    window.__trinta.forEach((f) => f()); await new Promise((ok) => setTimeout(ok, 50));
    const v = []; const o = new MutationObserver((l) => l.forEach((m) => v.push(m.target.id || m.target.className || m.target.tagName))); o.observe(document.body, { subtree: true, childList: true });
    window.__trinta.forEach((f) => f()); await new Promise((ok) => setTimeout(ok, 50)); o.disconnect();
    const pulsa = document.getAnimations().filter((a) => a.effect.getTiming().iterations === Infinity).map((a) => a.animationName);
    return [...v, ...pulsa].join(', ');
  });
  if (r) throw Error(r);
});
await passo('As animações do terreno só correm com terreno animado no mapa', async () => {
  const parado = () => am.evaluate(() => document.querySelector('#map').animationsPaused());
  if (!await parado()) throw Error('correm num mapa sem terreno animado');
  await am.evaluate(() => { const c = [...cells.values()].find((x) => !x.wall); c.anim = 'pulso'; draw(); });
  if (await parado()) throw Error('não correm com terreno animado');
  await am.evaluate(() => { for (const c of cells.values()) delete c.anim; draw(); });
  return parado();
});
await passo('Uma novidade da mesa desenha o mapa do jogador uma vez só', async () => {
  await jogador.waitForTimeout(600);
  await aj.evaluate(() => { const d = draw; window.__velho = d; window.__vezes = 0; draw = function () { window.__vezes++; return d.apply(this, arguments); }; });
  const msg = 'novidade' + Date.now();
  await am.evaluate((id) => { chat18.push({ id, from: 'Mestre', text: 'oi' }); savePresets(); }, msg);
  const chegou = await ate(() => aj.evaluate((id) => chat18.some((x) => x.id === id), msg)); await jogador.waitForTimeout(300);
  const n = await aj.evaluate(() => { draw = window.__velho; return window.__vezes; });
  if (chegou && n !== 1) throw Error(n + ' desenhos');
  return chegou;
});
await passo('Mestre toca no token e abre a edição direto; no herói abre o perfil, e o jogador não vê o botão', async () => {
  const botao = (f) => f.evaluate(() => { const b = document.querySelector('#editar46'); return b.hidden ? '' : b.textContent; });
  const toca = (f, id) => f.evaluate((x) => { const i = units.findIndex((u) => u.id18 === x); document.querySelector('#unit-' + i).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }, id);
  const janela = () => am.evaluate(() => { document.querySelector('#editar46').click(); const t = document.querySelector('#dialog18').open && document.querySelector('#title18').textContent; close18(); return t; });
  const [lobo, heroi] = await am.evaluate(() => { const u = newUnit18('Lobo do teste', 'inimigos', spawnCell18('inimigos')); units.push(u); draw(); focusCamera(600, 420, 1, false); return [u.id18, units.find((x) => x.owner18 === 'jogador' && !x.removed18).id18]; });
  await toca(am, lobo); if (await botao(am) !== '✎ Editar') throw Error('inimigo: ' + await botao(am));
  await toca(am, lobo); if (await botao(am)) throw Error('o segundo toque não tirou o botão');
  await toca(am, lobo); let t = await janela(); if (t !== 'Editar Lobo do teste') throw Error('abriu: ' + t);
  if (await botao(am)) throw Error('o botão ficou depois de abrir');
  await toca(am, heroi); if (await botao(am) !== '☰ Perfil') throw Error('herói: ' + await botao(am));
  t = await janela(); if (!String(t).startsWith('Perfil')) throw Error('abriu: ' + t);
  await toca(aj, heroi); if (await botao(aj)) throw Error('o jogador viu o botão');
  await am.evaluate(() => { units.splice(units.findIndex((u) => u.name === 'Lobo do teste'), 1); resetSelection(); savePresets(); draw(); });
});
// a ficha e o estado da mesa chegam de outro aparelho: campo de número com texto não pode virar parte da página
await passo('Texto no lugar de número não entra na página do Mestre nem na do jogador', async () => {
  const ruim = (n) => `'"><img src=x onerror="top.__invadiu='${n}'">`, ficha = { id: "x');top.__invadiu='id';('", name: 'Ruim', hpMax: 8, ac: 12, speed: '9m', abilities: {}, hpCurr: ruim('vida') };
  dados.set(`${base2}/pedidos/ruim`, { uid: 'ruim', name: 'Ruim', status: 'aprovado' });
  await nuvem(JSON.stringify(['write', [['set', `${base2}/arenaV21acoes/ruim`, { json: JSON.stringify({ jid: 'ruim1', type: 'join', sheet: ficha }), seq: 1, at: HORA }]]]));
  if (!await ate(() => am.evaluate(() => units.some((u) => u.owner18 === 'ruim')))) return false;
  // com dano, o herói aparece na lista de cura: o toque usa o código da ficha
  await am.evaluate(() => { const i = units.findIndex((u) => u.owner18 === 'ruim'); units[i].hp = 1; profile18(i); showTab(0); cura27('list'); document.querySelectorAll('#dialog18 .act26').forEach((b) => b.click()); close18(); });
  const estado = await am.evaluate(() => JSON.stringify({ units: units.map((u) => ({ ...u, attack: undefined })), phase, round, active }));
  const pub = JSON.parse(estado); for (const u of pub.units) Object.assign(u, { hp: ruim('hp'), max: ruim('max'), ca: ruim('ca'), color: ruim('cor'), attributes: { forca: ruim('forca') } });
  await aj.evaluate((d) => { parent.document.querySelector('iframe[data-v21]').contentWindow.dispatchEvent(new MessageEvent('message', { data: { t: 'host:data', data: d }, source: parent, origin: location.origin })); }, JSON.stringify(pub));
  await jogador.waitForTimeout(400);
  const invadiu = [await mestre.evaluate(() => window.__invadiu), await jogador.evaluate(() => window.__invadiu)];
  await am.evaluate(() => { units.splice(units.findIndex((u) => u.owner18 === 'ruim'), 1); turnOrder = units.map((_, i) => i); savePresets(); draw(); });
  dados.delete(`${base2}/pedidos/ruim`);
  if (invadiu.some(Boolean)) throw Error('entrou: ' + invadiu);
  return ate(() => aj.evaluate(() => !units.some((u) => u.owner18 === 'ruim') && units.every((u) => Number.isFinite(u.hp))));
});
// o que o jogador enxerga do mapa: casas claras e se o resto está só sombreado (claro) ou escondido
const mapaDoJogador = () => aj.evaluate(() => ({ vistas: cells.size - document.querySelectorAll('#fog18 polygon').length, claro: document.querySelector('#map').classList.contains('claro38') }));
const heroi = (muda) => am.evaluate((m) => { Object.assign(units.find((u) => u.owner18 === 'jogador'), m); draw(); }, muda);
await passo('Grupo caído ou escondido: a tela do jogador não fica toda preta', async () => {
  const vida = await am.evaluate(() => units.find((u) => u.owner18 === 'jogador').hp);
  await heroi({ hp: 0 });
  if (!await ate(() => aj.evaluate(() => units.find((u) => u.owner18 === 'jogador')?.hp === 0)) || !(await mapaDoJogador()).vistas) return false;
  await heroi({ hp: vida, hidden16: true });
  if (!await ate(() => aj.evaluate(() => !units.some((u) => u.owner18 === 'jogador'))) || !(await mapaDoJogador()).vistas) return false;
  await heroi({ hidden16: false });
  return ate(() => unidade(aj));
});
await passo('Botão Visão: o Mestre mostra o mapa todo, também no combate, e volta atrás', async () => {
  if ((await mapaDoJogador()).claro) return false;
  await am.evaluate(() => { phase = 'combat'; document.querySelector('#visao38').click(); });
  if (!await ate(async () => (await mapaDoJogador()).claro)) return false;
  await am.evaluate(() => { phase = 'idle'; document.querySelector('#visao38').click(); });
  return ate(async () => !(await mapaDoJogador()).claro);
});
await passo('Personagem posto como NPC: o jogador ainda vê o mapa', async () => {
  await heroi({ team: 'inimigos' });
  if (!await ate(async () => (await mapaDoJogador()).claro)) return false;
  await heroi({ team: 'herois' });
  return ate(async () => !(await mapaDoJogador()).claro);
});
const ZUMBI = '1,-2,3,-4,-2,-3', mods = (nome) => am.evaluate((n) => { const u = units.find((x) => x.name === n && !x.removed18); return u && ['forca', 'destreza', 'constituicao', 'inteligencia', 'sabedoria', 'carisma'].map((k) => u.attributes[k]).join(); }, nome);
await passo('Criatura criada pelo painel ou pelo roteiro entra com modificadores, e o Mestre pode mudar', async () => {
  const cria = (nome, muda = {}) => am.evaluate(([n, m]) => { npcNext18 = false; enemy18(); const e = document.querySelector('#name18'); e.value = n; e.dispatchEvent(new Event('input')); for (const [k, v] of Object.entries(m)) { const c = document.querySelector('#en41-' + k); c.value = v; c.dispatchEvent(new Event('input')); } saveEnemy18(-1); }, [nome, muda]);
  await cria('Zumbi'); await cria('Coisa sem nome'); await cria('Zumbi forte', { forca: 5 }); await cria('Parado', { forca: 0, destreza: 0, constituicao: 0, inteligencia: 0, sabedoria: 0, carisma: 0 });
  // a ficha pronta traz os ataques da criatura; com dano mudado à mão, fica um ataque com o nome dela
  await cria('Urso marrom'); await am.evaluate(() => { enemy18(); const e = document.querySelector('#name18'); e.value = 'Zumbi bravo'; e.dispatchEvent(new Event('input')); document.querySelector('#en24-max').value = 20; saveEnemy18(-1); });
  const at = await am.evaluate(() => ['Zumbi', 'Urso marrom', 'Zumbi bravo'].map((n) => { const u = units.find((x) => x.name === n); return [u.hp, u.ca, u.multi21 || 1, ...u.attacks.map((a) => `${a.name} ${a.fixedAttack} ${a.dice}d${a.sides}+${a.bonus}`)].join('|'); }).concat(units[viewing()].name));
  if (at[0] !== '22|8|1|Pancada · concussão 3 1d6+1' || at[1].split('|').length < 5 || !/Pancada.* 3 1d19\+1$/.test(at[2]) || at[3] !== 'Zumbi bravo') throw Error(JSON.stringify(at));
  // o zumbi antigo, com ataque genérico, recebe a ficha pronta pelo botão de editar
  const velho = await am.evaluate(() => { const u = units.find((x) => x.name === 'Zumbi bravo'), i = units.indexOf(u); u.attacks[0].name = 'Ataque da criatura'; enemy18(i); document.querySelector('#pronta41 button').click(); saveEnemy18(i); return `${u.name}|${u.max}|${u.attack.name}|${u.attacks.length}`; });
  if (velho !== 'Zumbi bravo|22|Pancada · concussão|1') throw Error(velho);
  await mestre.evaluate(() => document.querySelector('iframe[data-v21]').contentWindow.postMessage({ t: 'host:addMonsters', id: 'x', monsters: [{ nome: 'Zumbi', nd: '1/4', qtd: 2, ca: 8, pv: 22 }] }, location.origin));
  if (!await ate(() => mods('Zumbi 2'))) return false;
  const l = {}; for (const n of ['Zumbi', 'Zumbi 1', 'Zumbi 2', 'Coisa sem nome', 'Zumbi forte', 'Parado']) l[n] = await mods(n);
  if ([l.Zumbi, l['Zumbi 1'], l['Zumbi 2']].some((x) => x !== ZUMBI) || l['Zumbi forte'] !== ZUMBI.replace('1', '5') || l.Parado !== '0,0,0,0,0,0' || !/[1-9]/.test(l['Coisa sem nome'])) throw Error(JSON.stringify(l));
});
await passo('Zumbis de mesa salva com tudo em 0 ganham os modificadores ao reabrir, e o 0 escolhido fica', async () => {
  const chave = `${base2}/arenaV21/private`, naNuvem = (n) => JSON.parse(dados.get(chave).json).units.find((u) => u.name === n);
  await am.evaluate(() => { for (const u of units) if (/^Zumbi [12]$/.test(u.name)) { delete u.mods41; delete u.srd21; for (const k in u.attributes) u.attributes[k] = 0; } savePresets(); });
  if (!await ate(() => naNuvem('Zumbi 1')?.attributes.forca === 0)) return false;
  await mestre.evaluate(() => { delete document.querySelector('iframe[data-v21]').dataset.ready; });
  await am.evaluate(() => { setTimeout(() => location.reload()); }); am = await arena(mestre);
  if (!await ate(async () => await mods('Zumbi 1') === ZUMBI && await mods('Zumbi 2') === ZUMBI) || await mods('Parado') !== '0,0,0,0,0,0') return false;
  if (!await ate(() => naNuvem('Zumbi 1')?.attributes.constituicao === 3)) return false;
  await am.evaluate(() => { for (let i = units.length; i--;) if (/^Zumbi|^Coisa|^Parado|^Urso/.test(units[i].name)) units.splice(i, 1); turnOrder = units.map((_, i) => i); savePresets(); draw(); });
});
/* ── bestiário: página própria, ligada à arena e ao roteiro ── */
const ficha = (f, nome) => f.evaluate((n) => { const u = units.find((x) => x.name === n && !x.removed18); return u && { mods: Object.values(u.attributes).join(), ataques: u.attacks.map((a) => `${a.name} ${a.fixedAttack} ${a.dice}d${a.sides}+${a.bonus} ${a.range}`), pv: u.max, ca: u.ca, vezes: u.multi21, img: !!u.img21, texto: u.tracos46 || '' }; }, nome);
await passo('Ficha: Especialização, botões de rolagem, arma sem treino e as contas na Arena', async () => {
  const f = await M.abrir('fichas.html'); await f.waitForFunction(() => document.querySelector('#cloud').textContent === 'Google Online');
  await f.click('#btn-new'); await f.fill('#f-name', 'Sombra'); await f.selectOption('#f-class', 'Ladino');
  const marcadas = () => f.evaluate(() => [...document.querySelectorAll('[data-skill]:checked')].map((e) => e.dataset.skill).sort().join());
  if (await marcadas() !== 'acrobatics,investigation,perception,stealth') throw Error('perícias: ' + await marcadas());
  const antes = await f.textContent('[data-roll=stealth]'); await f.click('[data-dobra=stealth]');
  if (antes !== '+5' && antes !== '+6' || Number(await f.textContent('[data-roll=stealth]')) !== Number(antes) + 2) throw Error('dobro: ' + antes);
  if (!(await f.textContent('#dobra-dica')).includes('dá 2, você escolheu 1')) throw Error(await f.textContent('#dobra-dica'));
  if (await f.isVisible('[data-dobra=arcana]')) throw Error('×2 em perícia que não sabe');
  const registro = () => f.textContent('#dice-card .md-registro');
  for (const [b, t] of [['[data-savev=dex]', 'Salvaguarda de Destreza'], ['[data-mod=str]', 'Teste de Força'], ['#v-init', 'Iniciativa']]) { await f.evaluate((x) => document.querySelector(x).click(), b); if (!(await registro()).includes(t)) throw Error('não rolou ' + t); }
  await f.selectOption('#f-class', 'Mago');
  if (await marcadas() !== 'arcana,investigation') throw Error('mago: ' + await marcadas());
  await f.selectOption('#f-class', 'Ladino'); await f.click('[data-dobra=stealth]');
  await f.evaluate(() => document.querySelector('[data-pronto="Espada grande"]').click());
  if (!(await f.textContent('#atks')).includes('Espada grande')) throw Error('arma não entrou');
  let salva; if (!await ate(() => { salva = [...dados].find(([k, v]) => k.includes('/users/mestre/fichas/') && v.json?.includes('Espada grande')); return salva; })) return false;
  const ficha = JSON.parse(salva[1].json); if (ficha.expertise.join() !== 'stealth' || ficha.attackList[0].prof !== false) throw Error(JSON.stringify([ficha.expertise, ficha.attackList]));
  const n = await am.evaluate((s) => { const u = newUnit18('Sombra', 'herois', spawnCell18('herois')), r = MesaRegras.numeros(s); u.attributes.destreza = 3; u.level18 = 1; u.race = 'Humano'; u.trained18 = r.pericias.filter((p) => p.sabe).map((p) => p.nome); u.expertise18 = r.pericias.filter((p) => p.dobra).map((p) => p.nome); const a = skillMod18(u, 'Furtividade', 'destreza'); u.half18 = true; return [a, skillMod18(u, 'Arcanismo', 'inteligencia') - (u.attributes.inteligencia || 0), iniProf18(u)]; }, ficha);
  if (n.join() !== '7,1,1') throw Error('arena: ' + n);
  await f.close(); return true;
});
await passo('Ficha feita sem conta vai para a conta ao entrar, e a que nasce da última apagada fica salva', async () => {
  const V = await pessoa('visita9', true, true); const f = await V.abrir('fichas.html'); f.on('dialog', (d) => d.accept());
  const na = () => [...dados].filter(([k]) => k.includes('/users/visita9/fichas/')).map(([, v]) => JSON.parse(v.json).name).sort().join();
  const { json } = [...dados].find(([k]) => k.includes('/users/mestre/fichas/'))[1]; const antiga = { ...JSON.parse(json), id: 'velha', name: 'Antiga' };
  dados.set([...dados.keys()].find((k) => k.includes('/users/mestre/fichas/')).replace(/users\/mestre\/fichas\/.*/, 'users/visita9/fichas/velha'), { json: JSON.stringify(antiga), name: 'Antiga', updatedAt: 5 });
  await f.waitForFunction(() => document.querySelector('#cloud').textContent === 'Visitante');
  await f.fill('#f-name', 'Feita antes'); await f.click('#btn-login');
  if (!await ate(() => na() === 'Antiga,Feita antes')) throw Error('na conta: ' + na());
  if (!await ate(() => f.evaluate(() => !sessionStorage.getItem('mesarcana_fichas_guest')))) throw Error('a de visitante não foi esquecida');
  await f.click('#btn-del'); if (!await ate(() => na() === 'Antiga')) throw Error('apagar: ' + na());
  await f.click('#btn-del'); if (!await ate(() => na() === 'Novo Personagem')) throw Error('última: ' + na());
  await V.ctx.close(); return true;
});
await passo('Mestre cria um monstro no bestiário e erro de preenchimento aponta o campo', async () => {
  const b = await M.abrir('bestiario.html');
  await b.waitForFunction(() => document.querySelector('#cloud').textContent === 'Google Online');
  await b.click('#criar'); await b.fill('[name=n]', 'Zumbi do pântano'); await b.click('[data-faz=usar]');
  await b.fill('[name=pv]', '40'); await b.fill('[name=ab0]', '18'); await b.fill('[name=tx]', '<b>Fede</b> muito'); await b.click('[data-faz=mais-atq]');
  const ult = b.locator('.atq').last();
  await ult.locator('[data-a=nome]').fill('Mordida'); await ult.locator('[data-a=dano]').fill('2d'); await ult.locator('[data-a=acerto]').fill('6'); await ult.locator('[data-a=alcance]').fill('3');
  await b.setInputFiles('#arquivo', 'mar/icone-192.png'); await b.waitForSelector('#foto.tem');
  await b.click('#form [type=submit]');
  if (!(await b.textContent('#erro')).includes('Dano') || [...dados.keys()].some((k) => k.includes('/bestiario/'))) throw Error('salvou com dano errado');
  await ult.locator('[data-a=dano]').fill('2d8+4'); await ult.locator('[data-a=extra]').fill('1d6 fogo, DES 12, metade');
  await b.fill('[name=pe]', 'voar 3'); await b.click('#form [type=submit]');
  if (!(await b.textContent('#erro')).includes('Perícias')) throw Error('aceitou perícia que não existe');
  await b.fill('[name=pe]', 'furtividade +5'); await b.selectOption('[data-defesa=frio]', 'rs'); await b.click('#form [type=submit]');
  await b.waitForSelector('.topo h2:text("Zumbi do pântano")');
  const texto = await b.textContent('#ficha');
  for (const t of ['Furtividade +5', 'Sabedoria +0', 'frio', 'veneno', '1d6 fogo, com teste de Destreza CD 12 (quem passa sofre metade)']) if (!texto.includes(t)) throw Error('a ficha não mostra: ' + t);
  await b.close(); return [...dados.keys()].some((k) => k.includes('users/mestre/bestiario/'));
});
await passo('O monstro do bestiário entra na arena com modificadores, ataques e imagem, e o jogador não vê os números', async () => {
  if (!await ate(() => am.evaluate(() => meus46.length === 1))) throw Error('não chegou à arena');
  const nome = await am.evaluate(() => { srd21(-1); srdList21('pantano'); const b = document.querySelector('#srdlist21 button'), t = b.textContent; b.click(); return t; });
  const u = await ficha(am, 'Zumbi do pântano');
  if (!nome.includes('seu') || u?.mods !== '4,-2,3,-4,-2,-3' || u.pv !== 40 || !u.img || u.texto !== '<b>Fede</b> muito' || u.ataques.length !== 2 || !u.ataques[1].endsWith('6 2d8+4 3') || !u.ataques[0].startsWith('Pancada')) throw Error(JSON.stringify([nome, u]));
  // o painel Inimigo também acha o monstro do Mestre pelo nome
  await am.evaluate(() => { units.forEach((x) => { if (x.name === 'Zumbi do pântano') x.removed18 = true; }); npcNext18 = false; enemy18(); const e = document.querySelector('#name18'); e.value = 'Zumbi do pântano'; e.dispatchEvent(new Event('input')); saveEnemy18(-1); });
  const p = await ficha(am, 'Zumbi do pântano');
  if (!p || p.ataques.join() !== u.ataques.join() || p.mods !== u.mods || p.pv !== 40 || !p.img || !p.texto) throw Error('painel: ' + JSON.stringify(p));
  await am.evaluate(() => { tab = 3; player18 = selected = units.findIndex((x) => x.name === 'Zumbi do pântano'); });
  const d = await am.evaluate(() => { const x = units.find((u) => u.name === 'Zumbi do pântano' && !u.removed18); return [x.def50, x.attacks[1].extraDice, skillMod18(x, 'Furtividade', 'destreza'), x.saves18]; });
  if (JSON.stringify(d) !== JSON.stringify([{ rs: ['frio'], im: ['veneno'], vu: [] }, [{ dice: 1, sides: 6, tipo: 'fogo', teste: 'destreza', cd: 12, metade: true }], 5, ['sabedoria']])) throw Error('defesas: ' + JSON.stringify(d));
  if (!await ate(() => acha(`${mid}/arenaV21/public`).json.includes('Zumbi do pântano')) || /Fede|Mordida|def50|extra50/.test(acha(`${mid}/arenaV21/public`).json)) throw Error('o jogador recebeu o segredo');
});
await passo('Tipo de dano: o golpe rola o extra com teste, e a defesa do alvo muda o dano', async () => {
  const d = await am.evaluate(() => {
    const sorte = Math.random, h = units.find((u) => u.owner18 === 'jogador'), i = units.indexOf(h), j = units.findIndex((u) => u.name === 'Zumbi do pântano' && !u.removed18), m = units[j], antes = JSON.stringify(m.def50), raca = h.race, con = h.attributes.constituicao;
    const arma = { name: 'Espada longa', dice: 1, sides: 8, bonus: 3 }, r = {}; Math.random = () => 0.5; // todo dado cai no meio: d8 = 5, d20 = 11
    const bate = (def, a = {}) => { m.def50 = def; return golpe50(i, j, { ...arma, ...a }).dmg; };
    r.defesas = [bate({}), bate({ rs: ['comum'] }), bate({ rs: ['comum'] }, { mat: 'magica' }), bate({ im: ['comum-prata'] }), bate({ im: ['comum-prata'] }, { mat: 'prata' }), bate({ vu: ['cortante'] })];
    const ferrao = { name: 'Ferrão · perfurante', dice: 1, sides: 8, bonus: 3, extraDice: [{ dice: 2, sides: 8, tipo: 'veneno', cd: 11, teste: 'constituicao', metade: true }] };
    const pica = (raca, con, crit, metade = true) => { h.race = raca; h.attributes.constituicao = con; h.saves18 = []; return golpe50(j, i, { ...ferrao, extraDice: [{ ...ferrao.extraDice[0], metade }] }, crit).dmg; };
    const saves = h.saves18; r.ferrao = [pica('Humano', 0), pica('Humano', -1), pica('Anão', -1), pica('Humano', -1, true), pica('Humano', 0, false, false)];
    h.race = raca; h.attributes.constituicao = con; h.saves18 = saves; m.def50 = JSON.parse(antes); Math.random = sorte; return r;
  });
  // 1d8+3 = 8; veneno 10: passou 5, falhou 10, anão 5; no crítico o dado do ataque dobra e o do teste não
  return JSON.stringify(d) === JSON.stringify({ defesas: [8, 4, 8, 0, 8, 16], ferrao: [13, 18, 13, 23, 8] }) || Promise.reject(Error(JSON.stringify(d)));
});
await passo('Condições e efeitos mudam o ataque, a resistência, o movimento e as ações', async () => {
  const d = await am.evaluate(async () => {
    const volta = foto35(), sorte = Math.random, r = {}, grade = [...cells].filter(([, c]) => !c.wall).map(([k]) => k);
    // três em linha: herói, inimigo colado e inimigo longe
    const linha = grade.map((k) => cells.get(k)).find((c) => [1, 2, 3, 8].every((n) => cells.get(key(c.q + n, c.r)) && !cells.get(key(c.q + n, c.r)).wall));
    const novo = (nome, time, n, x = {}) => { const u = newUnit18(nome, time, { q: linha.q + n, r: linha.r }); Object.assign(u, { hp: 200, max: 200, ca: 15, buffs: [], effects: [], equipOK18: true }, x); u.attacks = [{ name: 'Espada longa', attribute: 'forca', range: 1.5, dice: 1, sides: 8, bonus: 0, damageAttribute: 'forca', animation: 'auto', proficient: true, tipo: 'cortante' }, { name: 'Arco longo', attribute: 'destreza', range: 6, dice: 1, sides: 8, bonus: 0, damageAttribute: '', animation: 'auto', proficient: true, tipo: 'perfurante' }]; u.attack = u.attacks[0]; return u; };
    const H = novo('H', 'herois', 0), P = novo('P', 'inimigos', 1), L = novo('L', 'inimigos', 8);
    units.splice(0, units.length, H, P, L); phase = 'combat'; turnOrder = [0, 1, 2]; active = 0; round = 1; init18(); beginTurn(0); resetSelection(); draw();
    let fila = []; Math.random = () => (fila.length ? fila.shift() : 0.5); // d20: 0.5 = 11, 0.95 = 20, 0 = 1
    const zera = () => { for (const u of units) { u.effects = []; u.hp = 200; } active = 0; beginTurn(0); };
    const poe = (i, n, x = {}) => addEffect(i, n, { kind: 'condition', value: 0, duration: 10, ...x });
    const ataca = (j, c = 0, dados = []) => { beginTurn(active); H.golpes47 = 0; startAttack(null, c); attackTarget = j; fila = dados; lastRoll30 = null; rollAttack(); const x = lastRoll30; fila = []; return x ? [x.trace.filter((t) => t.s === 20).length, x.kind, x.porque, x.dmg] : $('notice').textContent; };
    const modo = (i, j, c = 0) => { const m = modos51(i, j, units[i].attacks[c]); return (m.bom ? 'V' : '') + (m.ruim ? 'D' : '') + (m.critico ? 'C' : ''); };
    r.normal = ataca(1);
    r.condicoes = ['Caído', 'Cego', 'Paralisado', 'Invisível', 'Impedido', 'Envenenado'].map((n) => { zera(); poe(1, n); const alvo = modo(0, 1); zera(); poe(0, n); return [alvo, modo(0, 1)].join('/'); });
    zera(); poe(2, 'Caído'); r.caidoLonge = modo(0, 2, 1);
    zera(); poe(1, 'Paralisado'); r.paralisado = ataca(1, 0, [0.9, 0.9])[1];
    zera(); r.longe = [modo(0, 2, 1), modo(0, 1, 1)]; P.hp = 0; r.semColado = modo(0, 2, 1); H.attacks[1].range = 45; r.noAlcance = modo(0, 2, 1); H.attacks[1].range = 6;
    zera(); poe(0, 'Atordoado'); r.preso = [temAcao47(0), H.react18, H.left]; next(); r.passou = active; active = 0; beginTurn(0); r.presoNaVez = [H.attacksLeft, H.left, H.turnNote18];
    zera(); poe(0, 'Caído'); r.caido = [passos51(H).casas, H.speed]; levantar51(0); r.levantou = [H.left, H.effects.length];
    // buffs: cada um gasta o seu
    const usa = (key, alvo, custo, x = {}) => { const b = MesaBuffs.paraArena({ level: 5, className: 'Bárbaro', abilities: {}, buffList: [{ key }] })[0]; H.buffs = [{ ...b, ...x }]; beginTurn(0); const antes = [H.attacksLeft, H.bonusLeft18, H.react18]; useBuff(0, 0, alvo); return antes.map((n, k) => n - [H.attacksLeft, H.bonusLeft18, H.react18][k]).join(''); };
    zera(); r.custos = ['furia', 'escudo-arcano', 'bencao', 'ataque-descuidado'].map((k) => usa(k, 0)); r.ca = effectiveCA(H);
    zera(); H.attributes.forca = 3; const limpo = ataca(1)[3]; usa('furia', 0); r.furia = [ataca(1)[3] - limpo, danoFixo51(H, H.attacks[1], 12), danoFixo51(H, { ...H.attacks[0], magia: true }, 1.5), defesa50(H).rs.includes('cortante'), defesa50(H).rs.includes('fogo')];
    zera(); usa('ataque-descuidado', 0); r.descuidado = [modo(0, 1), modo(1, 0)]; active = 1; beginTurn(1); r.descuidadoDepois = modo(0, 1); active = 0; beginTurn(0); r.descuidadoFim = [modo(0, 1), modo(1, 0)];
    zera(); usa('invisibilidade', 0); r.invisivel = [modo(1, 0), ataca(1)[2], H.effects.length];
    zera(); usa('bencao', 0); r.bencao = [ataca(1, 0, [0.5, 0.99])[0], lastRoll30.total, resistir35(H, { teste: 'sabedoria', cd: 10 }).t.map((t) => t.s).join()];
    zera(); usa('marca-do-cacador', 1); r.marca = [ataca(1)[3] - limpo, ataca(1, 1)[2].includes('colado')]; L.hp = 200; r.marcaOutro = MesaCondicoes.extras(H, L).length;
    zera(); P.attributes.carisma = -5; usa('perdicao', 1); const falhou = P.effects.length; zera(); H.buffs = MesaBuffs.paraArena({ buffList: [{ key: 'perdicao' }], abilities: {} }); beginTurn(0); fila = [0.99]; useBuff(0, 0, 1); fila = []; r.perdicao = [P.effects.length, falhou, H.attacksLeft];
    zera(); poe(1, 'Santuário', { regra: 'santuario' }); r.santuario = [ataca(1, 0, [0]), H.attacksLeft, ataca(1, 0, [0])];
    zera(); usa('velocidade', 0); r.velocidade = [H.left / H.speed, H.golpes47, effectiveCA(H)]; beginTurn(0); r.velocidade.push(H.left / H.speed, H.golpes47);
    zera(); poe(0, 'Ajuda', { regra: 'ajudar', duration: 1 }); requests18.push({ id: 'x51', i: 0, attr: 'forca', label: 'Atletismo', tier: 0, result: null }); fila = [0.1, 0.9]; resolveTest33(requests18.at(-1), { mod: 0, prof: 0 }); fila = []; r.ajuda = [requests18.at(-1).result, H.effects.length]; requests18.pop();
    zera(); poeCondicao51(0, 'envenenado', ''); endEffects(0); r.fica = [H.effects.length, H.effects[0].fica]; showTab(5); pick(2); r.tela = $('poe51').textContent.includes('Pôr em L'); r.nomes = [effectLabel(H.effects[0]), effectLabel({ kind: 'attack', value: 2, regra: 'bencao' }), effectLabel({ kind: 'ca', value: 2 }), effectLabel({ kind: 'ca_half' })];
    Math.random = sorte; irPara35(volta); resetSelection(); savePresets(); draw(); return r;
  });
  const certo = { normal: [1, 'miss', '', null], condicoes: ['V/D', 'V/D', 'VC/', 'D/V', 'V/D', '/D'], caidoLonge: 'D', paralisado: 'critical', longe: ['D', 'D'], semColado: 'D', noAlcance: '', preso: [false, 0, 0], passou: 1,
    presoNaVez: [0, 0, 'Atordoado: não pode agir neste turno.'], caido: [3, 6], levantou: [3, 0], custos: ['010', '001', '100', '000'], ca: 15, furia: [2, 0, 0, true, false], descuidado: ['V', 'V'], descuidadoDepois: '', descuidadoFim: ['', ''],
    invisivel: ['D', 'vantagem: Invisibilidade', 0], bencao: [1, 20, '20,4'], marca: [4, true], marcaOutro: 0, perdicao: [0, 1, 0],
    santuario: ['H não conseguiu atacar P, por causa do Santuário. Escolha outro alvo.', 1, 'O Santuário protege P. Escolha outro alvo nesta vez.'], velocidade: [2, 1, 17, 2, 1], ajuda: [19, 0], fica: [1, true], tela: true, nomes: ['Desvantagem para atacar e em testes.', '+1d4 no acerto e nas resistências', 'Classe de armadura +2', 'CA −50%'] };
  for (const k of Object.keys(certo)) if (JSON.stringify(d[k]) !== JSON.stringify(certo[k])) throw Error(k + ': ' + JSON.stringify(d[k]));
  return true;
});
await passo('Jogador usa um buff de reação fora da vez, e a tela do Mestre gasta só a reação', async () => {
  await am.evaluate(() => { const i = units.findIndex((u) => u.owner18 === 'jogador'), u = units[i]; window.__volta51 = foto35(); u.hp = u.max; u.hidden16 = false; const j = units.push(newUnit18('Vez dele', 'inimigos', spawnCell18('inimigos'))) - 1;
    u.buffs = MesaBuffs.paraArena({ abilities: {}, buffList: [{ key: 'escudo-arcano' }, { key: 'bencao' }] }); phase = 'combat'; turnOrder = [i, j]; active = i; round = 1; init18(); beginTurn(i); active = j; beginTurn(j); savePresets(); draw(); });
  const pode = () => aj.evaluate(() => { const i = units.findIndex((u) => u.owner18 === 'jogador'); return phase === 'combat' && active !== i && units[i].buffs.map((b) => podeBuff51(i, b)).join(); });
  if (!await ate(async () => await pode() === 'true,false')) throw Error('botões: ' + await pode());
  await aj.evaluate(() => { const i = units.findIndex((u) => u.owner18 === 'jogador'); resetSelection(); selected = i; showTab(5); document.querySelector('[onclick="useBuff(' + i + ',0)"]').click(); document.querySelector('#yes21').click(); });
  const usou = await ate(() => aj.evaluate(() => { const u = units.find((x) => x.owner18 === 'jogador'); return u.effects.some((e) => e.regra === 'escudo-arcano') && !u.react18 && effectiveCA(u) === u.ca + 5; }));
  await am.evaluate(() => { irPara35(window.__volta51); resetSelection(); savePresets(); draw(); });
  return usou && ate(() => aj.evaluate(() => !units.some((u) => u.name === 'Vez dele')));
});
await passo('Criatura salva antes dos tipos de dano recebe defesas e o dano extra de verdade, e o ataque mudado fica', async () => {
  const d = await am.evaluate(() => {
    const c = spawnCell18('inimigos'), u = newUnit18('Dragão velho', 'inimigos', c); srdApply21(u, SRD21.find((m) => m.n === 'Adult Red Dragon')); units.push(u);
    delete u.def50; delete u.saves18; u.attacks = [{ name: 'Mordida (+2d6 fogo) · perfurante', dice: 2, sides: 10, bonus: 15, fixedAttack: 14 }, { name: 'Garra · cortante', dice: 2, sides: 6, bonus: 20, fixedAttack: 14 }];
    const r = [arruma41(), u.def50.im, u.saves18.length, ...u.attacks.map((a) => [a.bonus, a.extraDice?.length || 0, a.tipo || '']), arruma41()]; units.splice(units.indexOf(u), 1); return r;
  });
  return JSON.stringify(d) === JSON.stringify([true, ['fogo'], 4, [8, 1, 'perfurante'], [20, 0, ''], false]) || Promise.reject(Error(JSON.stringify(d)));
});
await passo('Pelo roteiro, os monstros do SRD e os do Mestre entram com os ataques próprios', async () => {
  await am.evaluate(() => { units.forEach((u) => { if (/^Zumbi/.test(u.name)) u.removed18 = true; }); });
  await mestre.evaluate((m) => document.querySelector(`[data-prep-mesa="${m}"]`)?.click(), mid);
  await ate(() => mestre.evaluate(() => [...document.querySelectorAll('#prep-bestiary option')].some((o) => o.value === 'Zumbi do pântano')));
  await mestre.evaluate(() => document.querySelector('#prep-body [data-prep="add-item"][data-target="encontros"]').click());
  const campo = (n, v) => mestre.evaluate(([i, x]) => { const e = document.querySelectorAll('.prep-monster [data-key=nome]')[i]; e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); const r = e.closest('.prep-monster'); return ['nd', 'ca', 'pv'].map((k) => r.querySelector(`[data-key=${k}]`).value).join(); }, [n, v]);
  const a = await campo(0, 'Zumbi do pântano'); await mestre.evaluate(() => document.querySelector('[data-prep="add-monster"]').click()); const b = await campo(1, 'Lobo');
  if (a !== '1/4,8,40' || b !== '1/4,13,11') throw Error(a + ' ' + b);
  await mestre.evaluate(() => { document.querySelector('[data-prep="to-arena"]').click(); document.querySelector('#prep-modal').classList.remove('open'); });
  if (!await ate(() => ficha(am, 'Lobo'))) return false;
  const l = await ficha(am, 'Lobo'), z = await ficha(am, 'Zumbi do pântano');
  if (!l.ataques[0].startsWith('Mordida') || z?.ataques.length !== 2) throw Error(JSON.stringify([l, z]));
  await am.evaluate(() => { for (let i = units.length; i--;) if (/^Zumbi|^Lobo/.test(units[i].name)) units.splice(i, 1); player18 = 0; selected = 0; tab = 0; turnOrder = units.map((_, i) => i); savePresets(); draw(); });
});
// a arena do jogador abre de novo, como no botão Recarregar
const reabre = async () => { await jogador.evaluate(() => { delete document.querySelector('iframe[data-v21]').dataset.ready; }); await aj.evaluate(() => { setTimeout(() => location.reload()); }); aj = await arena(jogador); };
const espera = (t) => ate(() => aj.evaluate((x) => { const e = document.querySelector('#espera39'); return !!e && !e.hidden && e.textContent.includes(x) && getComputedStyle(document.querySelector('#board')).visibility === 'hidden'; }, t).catch(() => false));
const mesaAberta = () => ate(async () => await unidade(aj) && aj.evaluate(() => document.querySelector('#espera39').hidden && getComputedStyle(document.querySelector('#board')).visibility === 'visible'));
await passo('Nuvem recusa o mapa: o jogador é avisado e ele abre sozinho quando a leitura volta', async () => {
  await jogador.evaluate(() => { window.__negado = 'arenaV21/public'; });
  await reabre(); if (!await espera('não liberou')) return false;
  await jogador.evaluate(() => { window.__negado = ''; });
  return mesaAberta();
});
await passo('Mestre ainda não enviou o mapa: o jogador espera sem ver o tabuleiro inicial', async () => {
  const chave = `${base2}/arenaV21/public`; dados.delete(chave);
  await reabre(); if (!await espera('ainda não enviou')) return false;
  await heroi({ color: '#123456' });
  return mesaAberta();
});
await passo('Gravação do Mestre falha: a arena avisa e reenvia', async () => {
  const aviso = (v) => ate(() => am.evaluate((x) => !document.querySelector('#envio39').hidden === x, v));
  await mestre.evaluate(() => { window.__negado = 'arenaV21/'; });
  await heroi({ color: '#51406f' }); if (!await aviso(true)) return false;
  await mestre.evaluate(() => { window.__negado = ''; });
  await am.evaluate(() => document.querySelector('#envio39 button').click());
  return await aviso(false) && ate(() => aj.evaluate(() => units.some((u) => u.owner18 === 'jogador' && u.color === '#51406f')));
});
await passo('Mesa com vídeo pesado: o Mestre cria e apaga ato, e a cópia do aparelho vale ao reabrir', async () => {
  const lista = () => am.evaluate(() => { atos26('list'); return [...document.querySelectorAll('.act26')].map((b) => b.textContent); });
  await mestre.evaluate(() => { window.__negado = 'arenaV21/cena-'; }); // sem o arquivo da Cena, o vídeo continua dentro da mesa
  await am.evaluate(() => { for (const n of [1, 2]) cutscenes18.push({ title: 'Vídeo ' + n, slides: [''], media: { kind: 'video', src: 'data:video/mp4;base64,' + 'A'.repeat(600000), name: 'v.mp4', local: false } }); savePresets(); });
  if (!await ate(() => am.evaluate(() => document.querySelector('#envio39').textContent.includes('pesada demais')))) return false;
  await lista(); await am.evaluate(() => { atos26('new'); document.querySelector('#name26').value = 'A gruta'; atos26('save'); });
  if (!await ate(async () => (await lista()).length === 2)) return false;
  // reabre a arena do Mestre: a nuvem ainda não tem esse ato, o aparelho tem
  await mestre.evaluate(() => { delete document.querySelector('iframe[data-v21]').dataset.ready; });
  await am.evaluate(() => { setTimeout(() => location.reload()); }); am = await arena(mestre); await mestre.waitForTimeout(500);
  if ((await lista()).length !== 2) return false;
  const id = await am.evaluate(() => /'open','(\w+)'/.exec([...document.querySelectorAll('.act26')].at(-1).getAttribute('onclick'))[1]);
  await am.evaluate((x) => atos26('dropped', x), id);
  if (!await ate(async () => (await lista()).length === 1)) return false;
  if (!await am.evaluate(() => cutscenes18.filter((c) => c.media?.src?.length > 600000).length === 2)) return false;
  await mestre.evaluate(() => { window.__negado = ''; });
  await am.evaluate(() => { cutscenes18.splice(cutscenes18.length - 2, 2); savePresets(); close18(); });
  return ate(() => am.evaluate(() => document.querySelector('#envio39').hidden));
});
await passo('Nuvem sem resposta: a arena avisa o Mestre e o aviso some quando ela volta', async () => {
  const aviso = (v) => ate(() => am.evaluate((x) => { const e = document.querySelector('#envio39'); return !e.hidden === x && (!x || e.textContent.includes('não está respondendo')); }, v), 14000);
  await mestre.evaluate(() => { window.__semRede = true; });
  await heroi({ color: '#234567' }); if (!await aviso(true)) return false;
  await mestre.evaluate(() => { window.__semRede = false; });
  return await aviso(false) && ate(() => aj.evaluate(() => units.some((u) => u.owner18 === 'jogador' && u.color === '#234567')));
});
await passo('Mapa importado com texturas pesadas demais encolhe e chega ao jogador', async () => {
  await am.evaluate(() => {
    const quadro = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), d = g.createImageData(128, 128); for (let i = 0; i < d.data.length; i++) d.data[i] = i % 4 === 3 ? 255 : Math.random() * 256; g.putImageData(d, 0, 0); return c.toDataURL('image/webp', 0.85); };
    const materials = Object.fromEntries(['Mar', 'Lava', 'Mata', 'Areia', 'Pedra', 'Gelo', 'Neve', 'Lodo'].map((n) => [n, { animate: true, fps: 8, frames: Array.from({ length: 12 }, quadro) }]));
    const nomes = Object.keys(materials), cells = Array.from({ length: 200 }, (_, i) => nomes[i % 8]);
    return importMap21(new File([JSON.stringify({ materials, cells, cols: 20 })], 'mapa.json')).then(() => document.querySelector('#go21').click());
  });
  return await ate(() => aj.evaluate(() => cells.size === 200 && Object.keys(mats21).length === 8 && units.some((u) => u.owner18 === 'jogador'))) && ate(() => am.evaluate(() => document.querySelector('#envio39').hidden));
});
await passo('Mapa em JPEG com Cenas pesadas chega ao jogador e a mesa volta a caber na nuvem', async () => {
  await am.evaluate(async () => {
    const foto = (w, h, q) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), d = g.createImageData(w, h); for (let i = 0; i < d.data.length; i++) d.data[i] = i % 4 === 3 ? 255 : Math.random() * 256; g.putImageData(d, 0, 0); return c.toDataURL('image/jpeg', q); };
    for (const n of [1, 2, 3]) cutscenes18.push({ title: 'Cena ' + n, slides: ['Oi'], media: { kind: 'image', src: foto(900, 700, 0.7), name: 'a.jpg', local: false } });
    await openMap25(); await takeMap25(new File([await (await fetch(foto(300, 200, 0.7))).blob()], 'mapa.jpg', { type: 'image/jpeg' })); await saveMap25();
  });
  if (!await ate(() => aj.evaluate(() => !!document.querySelector('#pic25') && units.some((u) => u.owner18 === 'jogador')))) return false;
  if (!await ate(() => (JSON.parse(acha(`${mid}/arenaV21/private`).json).cuts || []).length === 3)) return false;
  return ate(() => am.evaluate(() => document.querySelector('#envio39').hidden));
});
await passo('Trocar a imagem do mapa não deixa o tabuleiro do jogador vazio no meio', async () => {
  const pub = `${base2}/arenaV21/public`, mapa = `${base2}/arena/mapa`, antes = dados.get(pub), fig = dados.get(mapa), estado = JSON.parse(antes.json);
  await aj.evaluate(() => { window.__vazio = 0; const ver = () => { if (!document.querySelector('#pic25')) window.__vazio++; window.__vigia = requestAnimationFrame(ver); }; ver(); });
  const grava = (...ops) => nuvem(JSON.stringify(['write', ops.map(([p, v]) => ['set', p, v])])), noMapa = (id) => [pub, { ...antes, json: JSON.stringify({ ...estado, map25: { ...estado.map25, id } }) }];
  const chegou = (id) => ate(() => aj.evaluate((x) => pic25?.id === x && document.querySelector('#pic25')?.getAttribute('href') === url25, id));
  await grava([mapa, { ...fig, id: 'figura1' }]); await jogador.waitForTimeout(300); await grava(noMapa('figura1')); if (!await chegou('figura1')) return false; // a figura chega antes
  await grava(noMapa('figura2')); await jogador.waitForTimeout(300); await grava([mapa, { ...fig, id: 'figura2' }]); if (!await chegou('figura2')) return false; // o estado chega antes
  await grava([mapa, fig], [pub, antes]); if (!await chegou(fig.id)) return false;
  const vazio = await aj.evaluate(() => { cancelAnimationFrame(window.__vigia); return window.__vazio; });
  if (vazio) throw Error('vazio em ' + vazio + ' quadros');
});
const cenasNaNuvem = () => [...dados.keys()].filter((k) => k.startsWith(`${base2}/arenaV21/cena-`));
const mesaPrivada = () => JSON.parse(acha(`${mid}/arenaV21/private`).json);
await passo('Mesa antiga: a mídia das Cenas sai da mesa inteira, cada uma no seu arquivo', async () => {
  const antes = await am.evaluate(() => { const l = []; for (const c of cutscenes18) if (c.media?.src) l.push(c.media.src); return l; });
  const src = (n) => 'data:image/jpeg;base64,' + String(n).repeat(700000);
  // três imagens na qualidade máxima: juntas passam de 2 MB e nenhuma pode encolher
  await am.evaluate(() => { for (const n of [7, 8, 9]) cutscenes18.push({ title: 'Antiga ' + n, slides: ['Oi'], media: { kind: 'image', src: 'data:image/jpeg;base64,' + String(n).repeat(700000), name: n + '.jpg', local: false } }); savePresets(); });
  if (antes.length || !await ate(() => { const c = mesaPrivada().cuts; return c.length === 6 && c.every((x) => x.media.id && !x.media.src); })) return false;
  const c = mesaPrivada().cuts.slice(3);
  return c.every((x, i) => dados.get(`${base2}/arenaV21/cena-${x.media.id}`)?.src === src(7 + i)) && !JSON.stringify(acha(`${mid}/arenaV21/public`)).includes(c[0].media.id);
});
await passo('Cena guardada à parte abre depois de recarregar e chega ao jogador', async () => {
  await mestre.evaluate(() => { delete document.querySelector('iframe[data-v21]').dataset.ready; });
  await am.evaluate(() => { setTimeout(() => location.reload()); }); am = await arena(mestre); await mestre.waitForTimeout(500);
  await am.evaluate(() => { toggleCut18(); document.querySelector('#cutlist18').value = '4'; loadCut18(); });
  if (!await am.evaluate(() => document.querySelector('#cutmedia18').textContent.includes('8.jpg · 513 KB'))) return false;
  await mestre.evaluate(() => { window.__negado = 'arenaV21/cena-'; });
  await am.evaluate(() => playCut18()); // sem a nuvem, nada aparece pela metade para ninguém
  if (!await am.evaluate(() => document.querySelector('#cutplay18').classList.contains('hidden'))) return false;
  await mestre.evaluate(() => { window.__negado = ''; });
  await am.evaluate(() => playCut18());
  const ve = (f) => ate(() => f.evaluate(() => document.querySelector('#cutm18 img')?.getAttribute('src') === 'data:image/jpeg;base64,' + '8'.repeat(700000)));
  const ok = await ve(am) && await ve(aj);
  for (const f of [am, aj]) { await ate(() => f.evaluate(() => !document.querySelector('#cutc18').disabled)); await f.evaluate(() => closeCut18()); }
  return ok;
});
await passo('Trocar a mídia ou apagar a Cena tira o arquivo antigo da nuvem', async () => {
  const [a, b] = [4, 5].map((i) => mesaPrivada().cuts[i].media.id), tem = (id) => cenasNaNuvem().some((k) => k.endsWith(id));
  await am.evaluate(() => { document.querySelector('#cutlist18').value = '4'; loadCut18(); clearMedia18(); saveCut18(); document.querySelector('#cutlist18').value = '5'; loadCut18(); delCut18(); toggleCut18(); });
  return await ate(() => !tem(a) && !tem(b)) && cenasNaNuvem().length === 4 && mesaPrivada().cuts.length === 5;
});
await passo('Campanha guardada no launcher, aberta no site: a sessão segue e nenhum ato se perde', async () => {
  const pasta = `${base2}/arenaV21/pasta`, reabre = async () => { await mestre.evaluate(() => { delete document.querySelector('iframe[data-v21]').dataset.ready; }); await am.evaluate(() => { setTimeout(() => location.reload()); }); am = await arena(mestre); await mestre.waitForTimeout(500); };
  const lista = () => am.evaluate(() => { atos26('list'); return document.querySelectorAll('.act26').length; });
  dados.set(pasta, { id: 'abcdefgh12345' }); await reabre();
  const antes = [...dados.keys()].filter((k) => /arenaV21\/ato/.test(k)).length, n = await lista();
  await am.evaluate(() => { atos26('new'); document.querySelector('#name26').value = 'Fora'; atos26('save'); }); await mestre.waitForTimeout(800);
  const ok = await lista() === n && [...dados.keys()].filter((k) => /arenaV21\/ato/.test(k)).length === antes && await am.evaluate(() => units.length > 0) && dados.has(pasta);
  dados.delete(pasta); await am.evaluate(() => close18()); await reabre(); return ok;
});
await passo('Jogada com o Mestre presente vale e sai da nuvem', async () => {
  await ate(() => !acaoNaNuvem()); await jogador.waitForTimeout(3500);
  const antes = await unidade(am); await andar(aj);
  return await ate(() => igual(antes)) && await ate(() => aj.evaluate(() => !pending21)) && ate(() => !acaoNaNuvem());
});
await passo('Mestre troca de aplicativo: o jogador é avisado', async () => {
  await visivel(mestre, false);
  return ate(() => aj.evaluate(() => { const b = document.querySelector('#fora34'); return !b.hidden && b.textContent.includes('saiu da arena'); }));
});
await passo('Mestre volta: o aviso some', async () => { await visivel(mestre, true); return ate(() => aj.evaluate(() => document.querySelector('#fora34').hidden)); });
await passo('Celular do Mestre fecha a página: a jogada fica guardada', async () => {
  await visivel(mestre, false);
  await ate(() => aj.evaluate(() => !document.querySelector('#fora34').hidden));
  const url = await mestre.evaluate(() => sessionStorage.getItem('mesarcana.arenaAberta'));
  await mestre.close(); M.marca = url; M.antes = await unidade(aj);
  await andar(aj); await jogador.waitForTimeout(1000);
  return acaoNaNuvem() && aj.evaluate(() => pending21 && document.querySelector('#fora34').textContent.includes('guardada'));
});
await passo('Mestre reabre: a arena volta sozinha e a jogada guardada vale uma vez', async () => {
  await M.ctx.addInitScript((m) => { if (window === top && !sessionStorage.length) sessionStorage.setItem('mesarcana.arenaAberta', m); }, M.marca);
  mestre = await M.abrir(); am = await arena(mestre);
  if (!await ate(() => igual(M.antes))) return false;
  return await ate(() => aj.evaluate(() => !pending21 && document.querySelector('#fora34').hidden)) && ate(() => !acaoNaNuvem());
});
await passo('A mesma jogada entregue de novo não vale duas vezes', async () => {
  const antes = await unidade(am); await andar(aj); await ate(() => igual(antes)); await ate(() => aj.evaluate(() => !pending21));
  const depois = await unidade(am), jid = await am.evaluate(() => JSON.parse(takeState21() || 'null')?.feito?.jogador) || JSON.parse(acha(`${mid}/arenaV21/private`).json).feito.jogador;
  const volta = `${antes.q},${antes.r}`;
  await nuvem(JSON.stringify(['write', [['set', `${base2}/arenaV21acoes/jogador`, { json: JSON.stringify({ type: 'move', unit: depois.id, to: volta, jid }), seq: Date.now(), at: HORA }]]]));
  if (!await ate(() => !acaoNaNuvem())) return false;
  await mestre.waitForTimeout(800); const u = await unidade(am); return u.q === depois.q && u.r === depois.r;
});
await passo('Internet do Mestre cai: a jogada é guardada e vale quando a rede volta', async () => {
  const antes = await unidade(am); await mestre.evaluate(() => { window.__semRede = true; });
  await andar(aj);
  if (!await ate(() => aj.evaluate(() => { const b = document.querySelector('#fora34'); return !b.hidden && b.textContent.includes('guardada'); }), 20000)) return false;
  await mestre.evaluate(() => { window.__semRede = false; });
  return await ate(() => igual(antes)) && ate(() => aj.evaluate(() => !pending21 && document.querySelector('#fora34').hidden));
});
await passo('Jogador cancela a jogada guardada', async () => {
  await visivel(mestre, false); await ate(() => aj.evaluate(() => !document.querySelector('#fora34').hidden));
  await mestre.evaluate(() => { window.__semRede = true; });
  const antes = await unidade(am); await andar(aj); await ate(acaoNaNuvem);
  await aj.evaluate(() => document.querySelector('#fora34 button').click());
  if (!await ate(() => !acaoNaNuvem())) return false;
  await mestre.evaluate(() => { window.__semRede = false; }); await visivel(mestre, true); await mestre.waitForTimeout(800);
  return igual(antes, 0);
});
await passo('Mestre resolve uma bola de fogo em seis inimigos de uma vez e o jogador vê o resultado', async () => {
  const feito = await am.evaluate(() => {
    const livres = [...cells.values()].filter((c) => !c.wall && !units.some((u) => !u.removed18 && u.q === c.q && u.r === c.r)), centro = livres.sort((a, b) => Math.hypot(a.x - 600, a.y - 420) - Math.hypot(b.x - 600, b.y - 420))[0];
    const perto = livres.filter((c) => distance(centro, c) <= 6 && lineSight(centro, c)).slice(0, 7);
    perto.forEach((c, n) => { const u = newUnit18(n === 6 ? 'Espreitador' : 'Alvo ' + (n + 1), 'inimigos', c); u.max = u.hp = 99; u.hidden16 = n === 6; u.attacks = [{ name: 'Faca', attribute: 'forca', range: 1.5, dice: 1, sides: 4, bonus: 0 }]; units.push(u); });
    savePresets(); draw(); abrirArea35();
    document.querySelector('#a35-ir').click(); choose(key(centro.q, centro.r));
    return new Promise((ok) => setTimeout(() => { document.querySelector('[data-area35=rolar]').click(); ok(units.filter((u) => /^Alvo|^Espreitador/.test(u.name)).map((u) => u.hp)); }, 100));
  });
  if (feito.length !== 7 || feito.some((v) => v >= 99)) throw Error('vida depois da magia: ' + feito);
  if (JSON.stringify(acha(`${mid}/arenaV21/public`)).includes('Espreitador')) throw Error('o inimigo oculto apareceu para os jogadores');
  return ate(() => aj.evaluate(() => { const c = document.querySelector('#carta35'); return !c.hidden && [1, 2, 3, 4, 5, 6].every((n) => c.querySelector('ul').textContent.includes('Alvo ' + n)) && !c.textContent.includes('Espreitador'); }));
});
await passo('Mestre desfaz a magia e a vida volta nas duas telas', async () => {
  await am.evaluate(() => desfazer35());
  const cheia = (f) => f.evaluate(() => { const l = units.filter((u) => u.name.startsWith('Alvo ')); return l.length === 6 && l.every((u) => u.hp === 99); });
  return await cheia(am) && ate(() => cheia(aj));
});
await passo('Mestre desfaz a jogada de um jogador e ela não volta a valer sozinha', async () => {
  const antes = await unidade(am); await andar(aj); if (!await ate(() => igual(antes))) return false;
  await ate(() => aj.evaluate(() => !pending21)); await mestre.waitForTimeout(300);
  await am.evaluate(() => desfazer35()); await mestre.waitForTimeout(1200);
  return await igual(antes, 0) && ate(async () => { const u = await unidade(aj); return u.q === antes.q && u.r === antes.r; });
});
await passo('Sinal no mapa chega dos dois lados e sai da nuvem', async () => {
  await jogador.waitForTimeout(3000);
  const casa = await aj.evaluate(() => { const k = [...cells.keys()][5]; sinalizar35(k); return k; });
  if (!await ate(() => am.evaluate(() => document.querySelector('#sinal35').childElementCount > 0))) return false;
  await am.evaluate((k) => sinalizar35(k), casa);
  return await ate(() => aj.evaluate(() => document.querySelector('#sinal35').textContent === 'Mestre')) && ate(() => !acaoNaNuvem());
});
/* ── pistas, quadro e Discord ── */
const discord = [];
const jan = (p, q) => p.evaluate((x) => document.querySelector('.jan37 ' + x).click(), q);
const pistasNuvem = () => [...dados].filter(([k]) => k.startsWith(`${base2}/pistas/`)).map(([k, v]) => ({ id: k.split('/').pop(), ...v }));
await passo('Fala do jogador vira balão sobre o personagem nas duas telas; a do Mestre e a conversa antiga, não', async () => {
  const baloes = (f) => f.evaluate(() => [...document.querySelectorAll('.falas47:not([hidden]) .fala47')].map((e) => e.textContent));
  const fala = (f, t) => f.evaluate((x) => { document.querySelector('#chatin18').value = x; sendChat18(); }, t);
  const nome = await am.evaluate(() => units.find((u) => u.owner18 === 'jogador').name), oi = `${nome}: Abro a <b>porta</b>?`;
  await fala(aj, 'Abro a <b>porta</b>?');
  if ((await baloes(aj)).join() !== oi) throw Error('o próprio balão não apareceu na hora: ' + await baloes(aj));
  if (!await ate(async () => (await baloes(am)).includes(oi))) throw Error('não chegou ao Mestre: ' + await baloes(am));
  if (!await ate(() => aj.evaluate(() => chat18.some((m) => m.text.startsWith('Abro a'))))) throw Error('não voltou ao jogador');
  if ((await baloes(aj)).filter((t) => t === oi).length !== 1) throw Error('balão repetido');
  // fica preso ao token, também depois de a câmera se mover
  await am.evaluate(() => { const u = units.find((x) => x.owner18 === 'jogador'), c = cells.get(u.q + ',' + u.r); focusCamera(c.x, c.y, 2, false); });
  await mestre.waitForTimeout(200);
  const d = await am.evaluate(() => { const i = units.findIndex((x) => x.owner18 === 'jogador'), t = document.querySelector('#unit-' + i + ' circle').getBoundingClientRect(), b = document.querySelector('.falas47').getBoundingClientRect(); return Math.min(Math.abs(t.top - b.bottom), Math.abs(b.top - t.bottom)); });
  if (d > 25) throw Error('balão longe do token: ' + d);
  await fala(am, 'Está trancada.');
  if (!await ate(() => aj.evaluate(() => chat18.some((m) => m.text === 'Está trancada.')))) return false;
  if ([...await baloes(am), ...await baloes(aj)].some((t) => t.includes('trancada'))) throw Error('a fala do Mestre virou balão');
  // quem abre a arena depois lê a conversa no chat, sem balões velhos
  await reabre(); if (!await mesaAberta()) return false;
  if (!await aj.evaluate(() => chat18.some((m) => m.text.startsWith('Abro a'))) || (await baloes(aj)).length) throw Error('balão antigo ao reabrir');
  if (!await ate(async () => !(await baloes(am)).length, 9000)) throw Error('o balão não sumiu');
});
await passo('Mestre liga o Discord da mesa', async () => {
  await M.ctx.route('https://discord.com/**', (r) => { if (r.request().method() === 'POST') discord.push(r.request().postDataJSON()); return r.fulfill({ status: r.request().method() === 'POST' ? 204 : 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' }, body: '' }); });
  await mestre.evaluate(() => document.querySelector('.arena-barra [data-discord-mesa]').click());
  await mestre.waitForSelector('#url37');
  await mestre.fill('#url37', 'https://exemplo.com/api/webhooks/1/x'); await jan(mestre, '[data-d=guardar]');
  if (dados.has(`${base2}/anotacoesMestre/discord`)) throw Error('guardou um endereço que não é do Discord');
  await mestre.fill('#url37', 'https://discord.com/api/webhooks/123456789012345678/' + 'a'.repeat(68)); await jan(mestre, '[data-d=testar]');
  if (!await ate(() => discord.length === 1)) return false;
  await ate(() => mestre.evaluate(() => !document.querySelector('.jan37 [data-d=guardar]').disabled));
  await jan(mestre, '[data-d=guardar]');
  if (!await ate(() => dados.get(`${base2}/anotacoesMestre/discord`)?.rolagens === true)) return false;
  await jan(mestre, '[data-d=fechar]');
});
await passo('Mestre guarda uma carta e o jogador não vê', async () => {
  await am.evaluate(() => document.querySelector('#pistas37').click());
  await mestre.waitForSelector('.jan37 [data-p=novo]'); await jan(mestre, '[data-p=novo]');
  await mestre.fill('.jan37 [data-k=titulo]', 'Carta do prefeito'); await mestre.fill('.jan37 [data-k=texto]', 'Venham @everyone');
  await jan(mestre, '[data-p=guardar]');
  if (!await ate(() => pistasNuvem().length === 1) || pistasNuvem()[0].para.length) return false;
  await jogador.waitForTimeout(500);
  return aj.evaluate(() => !document.querySelector('#pistas37').hidden && document.querySelector('#pistasdot37').hidden);
});
await passo('Mestre mostra a carta no meio da sessão e ela chega ao jogador', async () => {
  await mestre.waitForSelector('.jan37 [data-p=todos]'); await jan(mestre, '[data-p=todos]');
  await jogador.waitForSelector('.nova37'); if (!(await jogador.textContent('.nova37')).includes('Carta do prefeito')) return false;
  if (!await ate(() => aj.evaluate(() => !document.querySelector('#pistasdot37').hidden))) return false;
  await jogador.click('.nova37 .forte');
  if (!(await jogador.textContent('.doc37')).includes('Venham @everyone')) return false;
  return ate(() => aj.evaluate(() => document.querySelector('#pistasdot37').hidden));
});
await passo('Quadro: jogador move, anota e liga; o Mestre vê', async () => {
  const quadro = () => dados.get(`${base2}/quadro/atual`), id = pistasNuvem()[0].id;
  await jan(jogador, '[data-p=voltar]'); await jan(jogador, '[data-p=quadro]'); await jan(mestre, '[data-p=quadro]');
  // o quadro é redesenhado quando chega da nuvem: só arrasta depois que o cartão está parado no lugar
  let antes = ''; const c = await ate(async () => { const x = await jogador.locator('.cartao37').boundingBox(), t = JSON.stringify(x), igual = x && t === antes; antes = t; return igual && x; });
  await jogador.mouse.move(c.x + 30, c.y + 30); await jogador.mouse.down(); await jogador.mouse.move(c.x + 90, c.y + 130, { steps: 5 }); await jogador.mouse.up();
  if (!await ate(() => quadro()?.p?.[id]?.y > 100)) return false;
  await jan(jogador, '[data-p=nota]'); await jogador.fill('.arc-dialog input', 'Quem escreveu?'); await jogador.click('.arc-dialog-primary');
  if (!await ate(() => mestre.evaluate(() => document.querySelectorAll('.cartao37').length === 2))) return false;
  await jan(jogador, '[data-p=fio]'); await jogador.click('.cartao37.nota'); await jogador.click('.cartao37:not(.nota)');
  return ate(() => mestre.evaluate(() => document.querySelectorAll('.mural37 line').length === 1));
});
await passo('Discord recebe a pista e a rolagem, sem chamar ninguém', async () => {
  await jan(jogador, '[data-p=fechar]'); await jan(mestre, '[data-p=fechar]');
  await am.evaluate(() => addRoll(units.findIndex((u) => u.owner18 === 'jogador' && !u.removed18), 'Percepção', [{ s: 20, n: 7 }], 9, ''));
  const tudo = () => discord.map((x) => x.content).join('\n');
  if (!await ate(() => tudo().includes('Carta do prefeito') && /Percepção: \*\*9\*\*|Percepção\*?\*?: \*\*9/.test(tudo()))) throw Error(tudo());
  return discord.every((x) => x.allowed_mentions.parse.length === 0);
});
await passo('Mestre recolhe a carta e ela some do jogador', async () => {
  await am.evaluate(() => document.querySelector('#pistas37').click()); await mestre.waitForSelector('.jan37 .item37'); await jan(mestre, '.item37');
  await jan(mestre, '[data-p=recolher]'); if (!await ate(() => !pistasNuvem()[0].para.length)) return false;
  await jan(mestre, '[data-p=fechar]');
  await aj.evaluate(() => document.querySelector('#pistas37').click());
  const ok = await ate(() => jogador.evaluate(() => document.querySelector('.jan37 .vazio37')?.textContent.includes('Nenhuma pista'))); await jan(jogador, '[data-p=fechar]'); return ok;
});
if (process.env.FOTO) { await visivel(mestre, false); await jogador.waitForTimeout(500); await jogador.screenshot({ path: process.env.FOTO }); await visivel(mestre, true); }
/* ── lista de mesas: só as recentes, as da conta e as em que a pessoa entrou ── */
await passo('Com muitas mesas, carrega as recentes, as próprias e as em que entrou; o resto vem no botão', async () => {
  const raiz = base2.replace(/[^/]+$/, ''), mesa = (n, dono, em) => dados.set(raiz + n, { name: n, ownerUid: dono, date: '2099-01-01', time: '20:00', updatedAt: em });
  for (let i = 0; i < 60; i++) mesa('cheia' + i, 'outro', Date.now() + 1000 + i);
  mesa('minha-velha', 'visita', 5); mesa('entrei-velha', 'outro', 6); mesa('convite-velha', 'outro', 7);
  dados.set(raiz + 'entrei-velha/pedidos/visita', { uid: 'visita', name: 'V', status: 'aprovado' });
  const V = await pessoa('visita'), nomes = (p) => p.evaluate(() => [...document.querySelectorAll('#mesas-grid h3')].map((h) => h.textContent));
  let p = await V.abrir();
  const confere = async () => ate(async () => { const n = await nomes(p); return n.length === 42 && n.includes('minha-velha') && n.includes('entrei-velha') && !n.includes('cheia3') && n.includes('cheia59'); });
  if (!await confere()) throw Error('primeira visita: ' + (await nomes(p)).length);
  const lista = () => [...dados].find(([k]) => k.endsWith('users/visita/estado/mesas'))?.[1];
  if (!await ate(() => lista()?.v === 1 && lista().m['entrei-velha'])) throw Error('não guardou a entrada');
  await p.close(); await V.ctx.clearCookies(); p = await V.abrir(); if (!await confere()) throw Error('segunda visita');
  await p.evaluate(() => document.querySelector('#mesas-mais-btn').click());
  if (!await ate(async () => (await nomes(p)).includes('cheia3'))) throw Error('mostrar mais');
  await p.evaluate(() => document.querySelector('[data-start-mesa="cheia3"],[data-ask-mesa="cheia3"],[data-request-mesa="cheia3"],[data-enter-arena="cheia3"]')?.click());
  if (!await ate(() => lista().m.cheia3)) throw Error('pedido novo não entrou na lista');
  // filtros e busca: data vencida não é agendada, e busca vazia não diz que o site está vazio
  const ontem = new Date(Date.now() - 864e5).toISOString().slice(0, 10), hoje = await p.evaluate(() => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-'); });
  dados.set(raiz + 'minha-velha', { ...dados.get(raiz + 'minha-velha'), date: hoje }); dados.set(raiz + 'cheia59', { ...dados.get(raiz + 'cheia59'), date: hoje }); dados.set(raiz + 'cheia58', { ...dados.get(raiz + 'cheia58'), date: ontem });
  await p.close(); p = await V.abrir(); if (!await ate(async () => (await nomes(p)).includes('cheia58'))) throw Error('as mesas não voltaram');
  await p.evaluate(() => document.querySelector('[data-mesa-filter=scheduled]').click());
  if (!await ate(async () => { const n = await nomes(p); return n.includes('cheia57') && !n.includes('cheia58'); })) throw Error('Agendadas mostra a data vencida');
  // as mesas da conta chegam numa consulta à parte, que pode vir depois das recentes
  const leAlerta = () => p.evaluate(() => document.querySelector('#today-gm-alerts-container').textContent);
  await ate(async () => (await leAlerta()).includes('minha-velha'));
  const alerta = await leAlerta();
  if (!alerta.includes('minha-velha') || alerta.includes('cheia59')) throw Error('sessão de hoje: ' + alerta.trim().slice(0, 200));
  const busca = await p.evaluate(() => { const b = document.querySelector('#mesa-search-input'); b.value = 'zzz'; b.dispatchEvent(new Event('input')); const t = document.querySelector('#mesas-grid').textContent; document.querySelector('#empty-ver-todas-btn').click(); return [t, b.value, document.querySelector('[data-mesa-filter].active').textContent]; });
  if (!busca[0].includes('Nenhuma mesa com esse nome') || busca[1] || busca[2] !== 'Todas' || !(await nomes(p)).includes('cheia58')) throw Error('busca: ' + JSON.stringify(busca));
  await p.close(); for (const k of [...dados.keys()]) if (/mesas\/(cheia|minha-velha|entrei-velha|convite-velha)|users\/visita/.test(k)) dados.delete(k);
});
/* ── outro sistema: um combate inteiro com a ficha livre ── */
const L = await pessoa('livre');
let pl, al, lista;
const doLivre = (f, x) => f.evaluate((k) => { const u = units.find((v) => v.owner18 === 'livre' && !v.removed18); return u && (k ? u[k] : { hp: u.hp, max: u.max, ca: u.ca, ataques: u.attacks.map((a) => a.name), d: u.attacks[0]?.d20s, ini: u.livre36?.ini, caido: u.stable18, morto: u.dead18 }); }, x);
await passo('Jogador faz a ficha de outro sistema', async () => {
  dados.set(`${base2}/pedidos/livre`, { uid: 'livre', name: 'Livre', status: 'aprovado' });
  pl = await L.abrir('fichas.html'); await pl.waitForTimeout(800);
  await pl.click('#btn-livre'); await pl.click('.livre-novo [value=varios]');
  await pl.waitForSelector('body.livre'); // sem esperar, o nome pode cair na ficha que estava aberta antes
  await pl.fill('#f-name', 'Lia'); await pl.fill('#f-jogo', 'Outro RPG');
  await pl.fill('[data-b=vig] [data-c=conta]', '4');
  await pl.fill('[data-b=for] [data-c=conta]', '3');
  if (await pl.textContent('[data-b=vida] [data-s=valor]') !== '/ 24') throw Error('a vida não acompanhou o Vigor');
  await pl.fill('[data-b=vida] [data-c=atual]', '24');
  return ate(() => { lista = [...dados].find(([k, v]) => k.includes('/users/livre/fichas/') && v.json?.includes('Outro RPG') && JSON.parse(v.json).hpCurr === 24)?.[0]; return lista; });
});
await passo('Entra na arena com a vida, a defesa e os ataques da ficha', async () => {
  await pl.goto(base); await pl.waitForTimeout(800);
  await pl.evaluate((id) => document.querySelector(`[data-enter-arena="${id}"],[data-open-mesa="${id}"],[data-start-mesa="${id}"]`).click(), mid);
  al = await arena(pl); await al.waitForSelector('[data-sheet21]');
  await al.evaluate(() => [...document.querySelectorAll('[data-sheet21]')].find((b) => b.textContent.includes('Lia')).click());
  if (!await ate(async () => await doLivre(am) && await doLivre(al))) return false;
  for (const f of [am, al]) { const u = await doLivre(f); if (u.hp !== 24 || u.max !== 24 || u.ca !== 12 || u.ataques.join() !== 'Faca,Pistola' || u.d !== 3 || u.ini.d !== 2) throw Error(JSON.stringify(u)); }
});
await passo('Rola iniciativa e ataca com vários d20, ficando com o maior', async () => {
  await am.evaluate(() => {
    let alvo = null; units.forEach((u) => { if (u.team === 'inimigos') { if (!alvo && u.name === 'Alvo 1') alvo = u; else u.removed18 = true; } });
    if (!alvo) { alvo = newUnit18('Alvo 1', 'inimigos', spawnCell18('inimigos')); units.push(alvo); }
    const l = units.find((u) => u.owner18 === 'livre'), c = [...cells.values()].find((x) => !x.wall && distance(x, l) <= 1.5 && !units.some((u) => !u.removed18 && u.q === x.q && u.r === x.r));
    Object.assign(alvo, { q: c.q, r: c.r, hp: 60, max: 60, ca: 1, hidden16: false }); savePresets(); draw(); startCombat();
  });
  for (const [f, uid] of [[aj, 'jogador'], [al, 'livre']]) { if (!await ate(() => f.evaluate(() => phase === 'initiative' && !pending21))) return false; await f.evaluate((u) => rollParticipantInitiative(units.findIndex((x) => x.owner18 === u && !x.removed18)), uid); }
  await am.evaluate(() => units.forEach((u, i) => { if (u.team === 'inimigos' && !u.removed18) rollParticipantInitiative(i); }));
  if (!await ate(() => am.evaluate(() => phase === 'combat'))) return false;
  await am.evaluate(() => setTurn(units.findIndex((u) => u.owner18 === 'livre' && !u.removed18)));
  if (!await ate(() => al.evaluate(() => phase === 'combat' && units[active].owner18 === 'livre' && !pending21))) return false;
  await al.evaluate(() => { startAttack(null, 0); attackTarget = units.findIndex((u) => u.name === 'Alvo 1'); rollAttack(); document.querySelector('#yes21')?.click(); });
  const r = await ate(() => am.evaluate(() => { const x = rollLog.find((e) => e.title === 'Faca'); return x && { t: x.trace.filter((d) => d.s === 20).map((d) => d.n), total: x.total }; }));
  if (!r || r.t.length !== 3 || r.total !== Math.max(...r.t) + 5) throw Error(JSON.stringify(r));
});
await passo('Quem está na vez tem a moldura e os números da iniciativa são iguais em todas as telas', async () => {
  const marcas = (f) => f.evaluate(() => ({ vez: [...document.querySelectorAll('#tokens .vez40')].map((e) => units[+e.parentNode.id.slice(5)].id18),
    ordem: Object.fromEntries([...document.querySelectorAll('#tokens .ordem40')].map((e) => [units[+e.parentNode.id.slice(5)].id18, e.textContent])) }));
  // dois inimigos de mesmo nome e um oculto, que não pode ganhar número nem deixar buraco na conta dos jogadores
  const id = await am.evaluate(() => {
    const novo = (nome, oculto) => { const u = newUnit18(nome, 'inimigos', spawnCell18('inimigos')); u.attacks = [{ name: 'Faca', attribute: 'forca', range: 1.5, dice: 1, sides: 4, bonus: 0 }]; units.push(u); join18(units.length - 1); u.hidden16 = oculto; return units.length - 1; };
    verTudo38 = true; novo('Goblin', true); novo('Goblin', false); const i = novo('Goblin', false); setTurn(i); savePresets(); draw(); return units[i].id18;
  });
  if (!await ate(async () => (await marcas(aj)).vez[0] === id && (await marcas(al)).vez[0] === id)) throw Error('a moldura não chegou aos jogadores');
  const m = await marcas(am), j = await marcas(aj), n = Object.values(m.ordem).map(Number).sort((a, b) => a - b);
  if (m.vez.join() !== id || j.vez.length !== 1 || n.some((x, k) => x !== k + 1) || !Object.keys(j.ordem).length || Object.entries(j.ordem).some(([k, v]) => m.ordem[k] !== v)) throw Error(JSON.stringify({ m, j }));
  if (!(await am.evaluate(() => document.querySelector('#turn').textContent)).endsWith(`Goblin (nº ${m.ordem[id]})`)) return false;
  // a fila gira: quem está na vez na ponta direita e o próximo logo à esquerda
  const fila = (f) => f.evaluate(() => [...document.querySelectorAll('#party > *')].slice(-2).map((b) => (b.classList.contains('active') ? 'vez ' : '') + (b.querySelector('.ordem40')?.textContent || b.textContent)));
  const total = n.length, prox = (Number(m.ordem[id]) % total) + 1;
  for (const f of [am, aj]) { const q = await fila(f); if (q[1] !== `vez ${m.ordem[id]}` || q[0] !== String(prox)) throw Error('fila: ' + q); }
  await am.evaluate(() => next());
  if ((await fila(am))[1] !== `vez ${prox}`) throw Error('a fila não girou: ' + await fila(am));
  // vez de um oculto: o jogador vê "?" na ponta, e não a bolha de outro
  await am.evaluate(() => { setTurn(units.findIndex((u) => u.name === 'Goblin' && u.hidden16)); savePresets(); });
  if (!await ate(async () => (await fila(aj))[1] === '?')) throw Error('oculto: ' + await fila(aj));
  await am.evaluate(() => { units.forEach((u) => { if (u.name === 'Goblin') u.removed18 = true; }); verTudo38 = false; setTurn(units.findIndex((u) => u.owner18 === 'livre' && !u.removed18)); savePresets(); draw(); });
  return ate(() => al.evaluate(() => units[active].owner18 === 'livre' && !pending21 && document.querySelectorAll('#tokens .vez40').length === 1));
});
await passo('Gasta um recurso na arena e fica guardado na ficha', async () => {
  await ate(() => al.evaluate(() => !pending21));
  await al.evaluate(() => { showTab(0); recurso36('esf', -1); recurso36('esf', -1); });
  if (!await ate(() => JSON.parse(dados.get(lista).json).livre.blocos.find((b) => b.id === 'esf').atual === 1)) return false;
  return ate(() => am.evaluate(() => units.find((u) => u.owner18 === 'livre' && !u.removed18).ficha32.livre.blocos.find((b) => b.id === 'esf').atual === 1), 30000);
});
await passo('Cai sem teste contra a morte, o Mestre cura e o combate termina', async () => {
  await am.evaluate(() => { const u = units.find((x) => x.owner18 === 'livre' && !x.removed18); applyDamage(u, 200); savePresets(); draw(); next(); });
  let u = await doLivre(am); if (u.hp !== 0 || !u.caido || u.morto) throw Error(JSON.stringify(u));
  await am.evaluate(() => { cura27('open', units.find((x) => x.owner18 === 'livre' && !x.removed18).id18); document.querySelector('#full27').click(); });
  u = await doLivre(am); if (u.hp !== 24 || u.caido) throw Error(JSON.stringify(u));
  await am.evaluate(() => { applyDamage(units.find((x) => x.name === 'Alvo 1' && !x.removed18), 999); draw(); finish16(); });
  return ate(() => al.evaluate(() => phase === 'idle' && units.find((x) => x.owner18 === 'livre' && !x.removed18).hp === 24));
});
/* ── Dhampir: a mordida suga sangue ── */
await passo('Dhampir morde na mesa online: cura, guarda o dano para o próximo ataque e respeita os usos', async () => {
  const sou = (f, g) => f.evaluate(g), eu = () => am.evaluate(() => { const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18); return { hp: u.hp, max: u.max, usos: u.sugou41 || 0, extra: bonus41(u), morde: u.attacks.filter((a) => a.sangue).map((a) => a.name), vez: units[active] === u }; });
  const id = (await unidade(am)).id, ficha = { id: 'dh', name: 'Vlad', race: 'Dhampir', className: 'Guerreiro', level: 1, hpMax: 40, ac: 12, speed: '9m', abilities: { str: 10, dex: 10, con: 16, int: 10, wis: 10, cha: 10 }, attackList: [] };
  await nuvem(JSON.stringify(['write', [['set', `${base2}/arenaV21acoes/jogador`, { json: JSON.stringify({ jid: 'dhampir1', type: 'ficha', unit: id, sheet: ficha }), seq: Date.now(), at: HORA }]]]));
  if (!await ate(async () => (await eu()).morde.join() === 'Mordida de vampiro')) throw Error('a mordida não entrou: ' + JSON.stringify(await eu()));
  await sou(am, () => {
    const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18), c = [...cells.values()].find((x) => !x.wall && distance(x, u) <= 1.5 && !units.some((v) => !v.removed18 && v.q === x.q && v.r === x.r));
    const alvo = newUnit18('Presa', 'inimigos', c); Object.assign(alvo, { hp: 500, max: 500, ca: 1 }); alvo.attacks = [{ name: 'Faca', attribute: 'forca', range: 1.5, dice: 1, sides: 4, bonus: 0 }]; units.push(alvo);
    u.hp = 5; startCombat(); units.forEach((x, i) => { if (!x.removed18 && initiativeResults[i] === undefined && phase === 'initiative') initiativeResults[i] = 10; });
    turnOrder = [units.indexOf(u), units.indexOf(alvo)]; phase = 'combat'; init18(); savePresets(); draw();
  });
  // morde até acertar: 1 natural erra
  const morde = async (modo) => {
    for (let k = 0; k < 8; k++) {
      const antes = await eu(), n = await am.evaluate(() => { const i = units.findIndex((x) => x.owner18 === 'jogador' && !x.removed18); active = i; beginTurn(i); savePresets(); draw(); return units.find((x) => x.name === 'Presa').hp; });
      if (!await ate(() => aj.evaluate(() => phase === 'combat' && !pending21 && canAttack(active) && units[active].owner18 === 'jogador' && !!document.querySelector('#attacks23 .list23')))) throw Error('a vez não chegou ao jogador');
      const jog = await aj.evaluate((m) => {
        const b = [...document.querySelectorAll('#attacks23 .sangue41 button')].find((x) => x.textContent === modos41[m]); b?.click();
        startAttack(null, units[active].attacks.findIndex((a) => a.sangue)); attackTarget = units.findIndex((u) => u.name === 'Presa'); rollAttack(); document.querySelector('#yes21').click(); return !!b;
      }, modo);
      if (!await ate(() => aj.evaluate(() => !pending21))) throw Error('sem resposta');
      const dano = n - await am.evaluate(() => units.find((x) => x.name === 'Presa').hp);
      if (dano) return { antes, depois: await eu(), dano, jog };
    }
    throw Error('não acertou');
  };
  const falha = (t, r) => { throw Error(t + ': ' + JSON.stringify(r)); };
  let r = await morde('cura'); if (!r.jog || r.depois.hp !== r.antes.hp + r.dano || r.depois.usos !== 1) falha('cura', r);
  if (!await ate(() => aj.evaluate(() => document.querySelector('#roll30').textContent.includes('Sugou sangue: recuperou')))) throw Error('o jogador não viu a cura');
  r = await morde('bonus'); if (r.depois.hp !== r.antes.hp || r.depois.extra !== r.dano || r.depois.usos !== 2) falha('bônus', r);
  if (!await ate(() => aj.evaluate(() => document.querySelector('#attacks23 .sangue41')?.textContent.includes('sem usos')))) throw Error('o jogador não viu os usos acabarem');
  if (process.env.FOTO41) { await ate(() => aj.evaluate(() => !pending21)); await jogador.screenshot({ path: process.env.FOTO41 + '-celular.png' }); }
  r = await morde('cura'); if (r.depois.extra || r.depois.hp !== r.antes.hp || r.depois.usos !== 2) falha('sem usos', r); // proficiência +2: acabou
  // vida cheia não gasta; morto-vivo não tem sangue; o descanso longo devolve os usos
  const regras = await sou(am, () => {
    const i = units.findIndex((x) => x.owner18 === 'jogador' && !x.removed18), u = units[i], j = units.findIndex((x) => x.name === 'Presa'), a = u.attacks.find((x) => x.sangue), v = units[j], o = {};
    u.modo41 = 'cura'; u.sugou41 = 0; u.hp = u.max; o.cheia = suga41(i, j, a, 5); u.hp = 5; v.race = 'Morto-vivo médio'; o.morto = suga41(i, j, a, 5); v.race = '—'; u.modo41 = 'nao'; o.nao = suga41(i, j, a, 5); o.usos = u.sugou41;
    u.modo41 = 'bonus'; suga41(i, j, a, 6); const t = (label) => resolveTest33({ i, label }, { mod: 0, prof: 0 });
    t('Resistência de Força'); o.guardou = bonus41(u); o.teste = t('Atletismo') > 6; o.gastou = bonus41(u); u.sugou41 = 2; applyDamage(v, 999); finish16(); cura27('long'); o.descanso = usos41(u); o.fase = phase; v.removed18 = true; savePresets(); draw(); return o;
  });
  if (regras.cheia || regras.morto || regras.nao || regras.usos || regras.guardou !== 6 || !regras.teste || regras.gastou || regras.descanso !== 2) falha('regras', regras);
  return ate(() => aj.evaluate(() => phase === 'idle' && !pending21));
});
/* ── Ataque Extra, vantagem e bônus do jogador ── */
await passo('Guerreiro 5 ataca duas vezes com uma ação, e vale a vantagem e o bônus que o jogador marcou, não os do Mestre', async () => {
  const id = (await unidade(am)).id, ficha = { id: 'dh', name: 'Vlad', race: 'Humano', className: 'Guerreiro', level: 5, hpMax: 44, ac: 16, speed: '9m', abilities: { str: 16, dex: 10, con: 14, int: 10, wis: 10, cha: 10 }, attackList: [{ id: 'e', name: 'Espada', ability: 'str', prof: true, dice: '1d8', addMod: true, hit: 0, dmg: 0, range: 1.5 }, { id: 'r', name: 'Raio de fogo', ability: 'int', prof: true, dice: '1d10', addMod: false, hit: 0, dmg: 0, range: 36 }] };
  await nuvem(JSON.stringify(['write', [['set', `${base2}/arenaV21acoes/jogador`, { json: JSON.stringify({ jid: 'guerreiro5', type: 'ficha', unit: id, sheet: ficha }), seq: Date.now(), at: HORA }]]]));
  if (!await ate(() => am.evaluate(() => units.find((x) => x.owner18 === 'jogador' && !x.removed18).attacks.some((a) => a.name === 'Espada')))) throw Error('a ficha não chegou');
  await am.evaluate(() => {
    const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18), c = [...cells.values()].find((x) => !x.wall && distance(x, u) <= 1.5 && !units.some((v) => !v.removed18 && v.q === x.q && v.r === x.r));
    const alvo = newUnit18('Boneco', 'inimigos', c); Object.assign(alvo, { hp: 500, max: 500, ca: 1 }); alvo.attacks = [{ name: 'Faca', attribute: 'forca', range: 1.5, dice: 1, sides: 4, bonus: 0 }]; units.push(alvo);
    turnOrder = [units.indexOf(u), units.indexOf(alvo)]; phase = 'combat'; init18(); active = turnOrder[0]; beginTurn(active); document.querySelector('#adv16').value = '-1'; document.querySelector('#extra').value = '+9'; savePresets(); draw();
  });
  const conta = () => am.evaluate(() => { const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18), l = rollLog.filter((e) => e.title === 'Espada'); return { acao: u.attacksLeft, golpes: u.golpes47, n: l.length, trace: l[0]?.trace.map((d) => d.s + (d.used18 ? '*' : '')).sort().join(), extra: l[0]?.detail.match(/([+-]\d+) \(extras\)/)?.[1] }; });
  const ataca = (nome, adv, extra) => aj.evaluate(([nome, adv, extra]) => {
    startAttack(null, units[active].attacks.findIndex((a) => a.name === nome)); if (!attackMode) return 'recusado';
    attackTarget = units.findIndex((u) => u.name === 'Boneco'); document.querySelector('#adv16').value = adv; document.querySelector('#extra').value = extra; rollAttack(); const t = document.querySelector('#dialog18').textContent; document.querySelector('#yes21').click();
    return [t.includes('com vantagem'), document.querySelector('#adv16').value, document.querySelector('#extra').value].join();
  }, [nome, adv, extra]);
  const pronto = (g) => ate(() => aj.evaluate((g) => phase === 'combat' && !pending21 && units[active].owner18 === 'jogador' && units[active].golpes47 === g, g));
  if (!await pronto(0)) throw Error('a vez não chegou');
  let t = await ataca('Espada', '1', '+2'); if (t !== 'true,0,0') throw Error('tela do jogador: ' + t);
  if (!await pronto(1)) throw Error('o segundo ataque não chegou: ' + JSON.stringify(await conta()));
  let r = await conta(); if (r.acao !== 0 || r.golpes !== 1 || r.n !== 1 || r.trace !== '20,20*' || r.extra !== '+2') throw Error(JSON.stringify(r));
  if (await ataca('Raio de fogo', '0', '0') !== 'recusado') throw Error('a magia entrou no Ataque Extra');
  t = await ataca('Espada', '0', '0'); if (t !== 'false,0,0') throw Error('segundo: ' + t);
  if (!await ate(async () => (await conta()).n === 2)) throw Error(JSON.stringify(await conta()));
  r = await conta(); if (r.golpes !== 0 || r.trace !== '20' || r.extra !== '+0') throw Error(JSON.stringify(r));
  if (await am.evaluate(() => canAttack(active) || document.querySelector('#extra').value !== '+9')) throw Error('sobrou ataque, ou o bônus do Mestre sumiu');
  await am.evaluate(() => { document.querySelector('#extra').value = '0'; const v = units.find((x) => x.name === 'Boneco'); applyDamage(v, 999); finish16(); v.removed18 = true; savePresets(); draw(); });
  return ate(() => aj.evaluate(() => phase === 'idle' && !pending21));
});
if (process.env.FOTO36) { await pl.screenshot({ path: process.env.FOTO36 }); }
await pl?.close();
for (const k of [...dados.keys()]) if (/\/livre(\/|$)/.test(k)) dados.delete(k);

/* ── homebrews oficiais ── */
await passo('Ficha: o campo Homebrew é separado da Classe, e Nenhum devolve a classe do livro', async () => {
  const f = await M.abrir('fichas.html'); await f.waitForFunction(() => document.querySelector('#cloud').textContent === 'Google Online');
  await f.click('#btn-new'); await f.fill('#f-name', 'Chef'); await f.selectOption('#f-class', 'Ladino');
  const ve = () => f.evaluate(() => [document.querySelector('#f-class').value, document.querySelector('#f-homebrew').value, !document.querySelector('#hb-card').hidden, document.querySelector('#v-hd').textContent, [...document.querySelectorAll('[data-save]:checked')].map((e) => e.dataset.save).join()].join('|'));
  const opcoes = await f.evaluate(() => [...document.querySelectorAll('#f-class option')].some((o) => o.textContent.includes('Cozinheiro')));
  const antes = await ve(); await f.selectOption('#f-homebrew', 'Cozinheiro'); const com = await ve();
  await f.fill('#f-level', '6'); await f.click('[data-pronto=Cutelo]'); await f.click('[data-tt=buffs]');
  const buffs = await f.evaluate(() => document.querySelector('#buff-classe').textContent), card = await f.evaluate(() => document.querySelector('#hb-card').textContent);
  await f.selectOption('#f-homebrew', ''); const depois = await ve();
  await f.selectOption('#multi-add', 'Cozinheiro'); const multi = await ve();
  await f.close();
  const r = { opcoes, antes, com, buffs: buffs.includes('Prato forte') && buffs.includes('Tempero ardido'), card: card.includes('Panelada') && card.includes('próximos níveis (9)'), depois, multi };
  return JSON.stringify(r) === JSON.stringify({ opcoes: false, antes: 'Ladino||false|1d8|dex,int', com: '|Cozinheiro|true|1d8|con,wis', buffs: true, card: true, depois: 'Ladino||false|6d8|dex,int', multi: 'Ladino||true|7d8|dex,int' }) || Promise.reject(Error(JSON.stringify(r)));
});
await passo('Cozinheiro na Arena: Petisco gasta uso e volta no descanso longo, e um prato tira o outro', async () => {
  const ficha = { id: 'cz', name: 'Chef', race: 'Humano', className: 'Cozinheiro', level: 6, hpMax: 40, ac: 13, speed: '9m', abilities: { str: 10, dex: 14, con: 14, int: 10, wis: 16, cha: 10 }, attackList: [], buffList: [{ key: 'prato-forte' }, { key: 'prato-leve' }, { key: 'tempero-ardido' }] };
  await nuvem(JSON.stringify(['write', [['set', `${base2}/arenaV21acoes/jogador`, { json: JSON.stringify({ jid: 'chef1', type: 'ficha', unit: (await unidade(am)).id, sheet: ficha }), seq: Date.now(), at: HORA }]]]));
  if (!await ate(() => am.evaluate(() => curas45(units.find((x) => x.owner18 === 'jogador' && !x.removed18)).length === 2))) throw Error('a ficha não chegou');
  const r = await am.evaluate(() => {
    const volta = foto35(), u = units.find((x) => x.owner18 === 'jogador' && !x.removed18), i = units.indexOf(u), o = {}; u.hp = u.max;
    const livre = () => [...cells.values()].find((x) => !x.wall && distance(x, u) === 1.5 && lineSight(u, x) && !units.some((v) => !v.removed18 && v.q === x.q && v.r === x.r));
    const a = newUnit18('Faminto', 'herois', livre()); Object.assign(a, { hp: 1, max: 99 }); units.push(a);
    const z = newUnit18('Azedo', 'inimigos', livre()); Object.assign(z, { hp: 99, max: 99, effects: [] }); z.attributes.constituicao = -9; units.push(z);
    turnOrder = [i, units.indexOf(a), units.indexOf(z)]; phase = 'combat'; round = 1; init18(); active = i; beginTurn(i); remote21 = i; draw();
    o.curas = curas45(u).map((m) => m.nome + ' ' + espacos45(u, m)[0].tem); o.golpes = golpesPorAcao47(u);
    const come = () => { a.hp = 1; u.bonusLeft18 = 1; return curar45(i, { magia: 'hb-petisco', espaco: 'hb-petisco', alvos: [a.id18] }); };
    const janela = () => { a.hp = 1; u.bonusLeft18 = 1; abrirCura45(i, 'hb-petisco'); document.querySelector('[data-a45="' + a.id18 + '"][aria-pressed=false]')?.click(); document.querySelector('#c45-ir').click(); return !document.querySelector('#dialog18').open; };
    o.ok = janela() && a.hp >= 6 && a.hp <= 12 && u.bonusLeft18 === 0; come(); come(); o.acabou = come().erro;
    descansa45([u], 'short'); o.curto = espacos45(u, curas45(u)[0])[0].tem; descansa45([u], 'long'); o.longo = espacos45(u, curas45(u)[0])[0].tem;
    const usa = (n, j) => { beginTurn(i); useBuff(i, u.buffs.findIndex((b) => b.name === n), j); };
    const ja = units.indexOf(a), jz = units.indexOf(z), limpa = a.ca;
    usa('Prato forte', ja); o.forte = MesaCondicoes.dano(a); usa('Prato leve', ja); o.leve = [MesaCondicoes.dano(a), effectiveCA(a) - limpa, a.effects.length];
    usa('Tempero ardido', jz); o.tempero = MesaCondicoes.acerto(z);
    remote21 = null; o.aba = classData30(u).includes('Homebrew: Cozinheiro');
    irPara35(volta); rollLog = rollLog.filter((e) => e.i === undefined || units[e.i]); units.forEach((x) => { if (['Faminto', 'Azedo'].includes(x.name)) x.removed18 = true; }); resetSelection(); savePresets(); draw(); return o;
  });
  const certo = { curas: ['Petisco 3', 'Panelada 1'], golpes: 2, ok: true, acabou: 'Acabou. Volta no descanso longo.', curto: 0, longo: 3, forte: 2, leve: [0, 1, 1], tempero: -2, aba: true };
  return JSON.stringify(r) === JSON.stringify(certo) || Promise.reject(Error(JSON.stringify(r)));
});

/* ── Artífice ── */
await passo('Ficha: o Artífice fica junto das classes do livro, com traços, espaços e magias', async () => {
  const f = await M.abrir('fichas.html'); await f.waitForFunction(() => document.querySelector('#cloud').textContent === 'Google Online');
  await f.click('#btn-new'); await f.fill('#f-name', 'Inventora'); await f.selectOption('#f-class', 'Artífice'); await f.fill('#f-level', '7');
  const r = await f.evaluate(() => ({ hb: document.querySelector('#f-homebrew').value, sub: [...document.querySelectorAll('[data-sub] option')].filter((e) => e.value).length, dado: document.querySelector('#v-hd').textContent,
    salva: [...document.querySelectorAll('[data-save]:checked')].map((e) => e.dataset.save).join(), card: /Lampejo de genialidade/.test(document.querySelector('#hb-card').textContent), espacos: document.querySelector('#multi-card').textContent.includes('4 de 1º') && document.querySelector('#multi-card').textContent.includes('3 de 2º') }));
  if (process.env.FOTO9) await f.screenshot({ path: process.env.FOTO9, fullPage: true });
  await f.close();
  return JSON.stringify(r) === JSON.stringify({ hb: '', sub: 4, dado: '7d8', salva: 'con,int', card: true, espacos: true }) || Promise.reject(Error(JSON.stringify(r)));
});
await passo('Artífice na Arena: a infusão soma em ataque e dano, e o Lampejo vale para um teste só', async () => {
  const ficha = { id: 'ar', name: 'Inventora', race: 'Humano', className: 'Artífice', level: 10, hpMax: 60, ac: 16, speed: '9m', abilities: { str: 10, dex: 14, con: 14, int: 18, wis: 10, cha: 10 }, attackList: [], buffList: [{ key: 'arma-aprimorada' }, { key: 'lampejo-genialidade' }] };
  await nuvem(JSON.stringify(['write', [['set', `${base2}/arenaV21acoes/jogador`, { json: JSON.stringify({ jid: 'art1', type: 'ficha', unit: (await unidade(am)).id, sheet: ficha }), seq: Date.now(), at: HORA }]]]));
  if (!await ate(() => am.evaluate(() => units.some((x) => x.owner18 === 'jogador' && !x.removed18 && x.buffs?.some((b) => b.regra === 'arma-aprimorada'))))) throw Error('a ficha não chegou');
  const r = await am.evaluate(() => {
    const volta = foto35(), u = units.find((x) => x.owner18 === 'jogador' && !x.removed18), i = units.indexOf(u), o = {}; u.hp = u.max; u.effects = [];
    const casa = [...cells.values()].find((x) => !x.wall && distance(x, u) === 1.5 && lineSight(u, x) && !units.some((v) => !v.removed18 && v.q === x.q && v.r === x.r));
    const z = newUnit18('Alvo9', 'inimigos', casa); Object.assign(z, { hp: 99, max: 99, effects: [] }); units.push(z);
    turnOrder = [i, units.indexOf(z)]; phase = 'combat'; round = 1; init18(); active = i; beginTurn(i); remote21 = i; draw();
    const usa = (n) => useBuff(i, u.buffs.findIndex((b) => b.name.includes(n)), i);
    usa('arma aprimorada'); o.arma = [MesaCondicoes.acerto(u), MesaCondicoes.dano(u), MesaCondicoes.acerto(u, false)];
    usa('Lampejo'); const antes = MesaCondicoes.teste(u, 'forca').soma; testa51(u, 'forca', []); o.lampejo = [antes, MesaCondicoes.teste(u, 'forca').soma];
    u.reaction18 = true; u.effects.push({ name: 'L', kind: 'attack', value: 4, left: 1, regra: 'lampejo-genialidade' }); const t = resistir35(u, { teste: 'forca', cd: 5 }); o.salva = [t.total - MesaCondicoes.salva(u, 'forca').soma > 4, MesaCondicoes.salva(u, 'forca').soma];
    remote21 = null; o.aba = classData30(u).includes('Classe: Artífice');
    irPara35(volta); rollLog = rollLog.filter((e) => e.i === undefined || units[e.i]); units.forEach((x) => { if (x.name === 'Alvo9') x.removed18 = true; }); resetSelection(); savePresets(); draw(); return o;
  });
  return JSON.stringify(r) === JSON.stringify({ arma: [2, 2, 0], lampejo: [4, 0], salva: [true, 0], aba: true }) || Promise.reject(Error(JSON.stringify(r)));
});

/* ── subclasses ── */
await passo('Ficha: a subclasse abre no nível certo, muda as contas e põe as magias na lista', async () => {
  const f = await M.abrir('fichas.html'); await f.waitForFunction(() => document.querySelector('#cloud').textContent === 'Google Online');
  await f.click('#btn-new'); await f.fill('#f-name', 'Devota'); await f.selectOption('#f-class', 'Clérigo');
  const campo = () => f.evaluate(() => [...document.querySelectorAll('[data-sub]')].map((e) => `${e.dataset.sub}:${e.disabled ? 'fechado' : e.value}`).join());
  const r = { clerigo1: await campo() };
  await f.selectOption('[data-sub]', 'life'); await f.fill('#f-level', '5');
  r.carta = await f.evaluate(() => document.querySelector('#sub-card').textContent.includes('divida 25 de cura'));
  await f.click('[data-submag=life]'); r.magias = await f.evaluate(() => [document.querySelectorAll('#mags [data-mag], #mags .atk').length, !document.querySelector('[data-submag]')]);
  await f.selectOption('#f-class', 'Druida'); await f.selectOption('[data-sub]', 'land'); await f.selectOption('#sub-terreno', 'Floresta');
  r.terra = await f.evaluate(() => document.querySelector('[data-submag]').textContent);
  await f.selectOption('#multi-add', 'Guerreiro'); r.multi = await campo();
  await f.fill('[data-mlevel="0"]', '3'); await f.selectOption('[data-sub=Guerreiro]', 'eldritch-knight'); const espacos = () => f.evaluate(() => document.querySelector('#multi-info').textContent), comMagia = await espacos();
  await f.selectOption('[data-sub=Guerreiro]', 'champion'); r.arcano = comMagia.includes('Espaços de magia') && comMagia !== await espacos();
  await f.fill('[data-mlevel="0"]', '1'); await f.selectOption('#f-homebrew', 'Cozinheiro'); r.homebrew = await campo();
  await f.selectOption('#f-class', 'Bruxo'); await f.selectOption('[data-sub=Bruxo]', 'great-old-one'); r.fora = await f.evaluate(() => document.querySelector('#sub-card').textContent.includes('O livro também dá: Sussurros dissonantes'));
  await f.selectOption('[data-sub=Bruxo]', 'genie'); await f.selectOption('#sub-terreno', 'Marid (água)'); r.genio = await f.evaluate(() => document.querySelector('#sub-card').textContent.includes('Névoa')); await f.close();
  const certo = { clerigo1: 'Clérigo:', carta: true, magias: [6, true], terra: 'Pôr na ficha as magias que faltam (4)', multi: 'Druida:land,Guerreiro:fechado', arcano: true, homebrew: 'Guerreiro:fechado', fora: true, genio: true };
  return JSON.stringify(r) === JSON.stringify(certo) || Promise.reject(Error(JSON.stringify(r)));
});
await passo('Subclasses na Arena: crítico do Campeão, só com arma, e cura a mais do Domínio da Vida', async () => {
  const manda = async (jid, x) => nuvem(JSON.stringify(['write', [['set', `${base2}/arenaV21acoes/jogador`, { json: JSON.stringify({ jid, type: 'ficha', unit: (await unidade(am)).id, sheet: { id: 'sb', name: 'Sub', race: 'Humano', level: 3, hpMax: 30, ac: 16, speed: '9m', abilities: { str: 16, dex: 10, con: 10, int: 10, wis: 16, cha: 10 }, attackList: [], ...x } }), seq: Date.now(), at: HORA }]]]));
  const limiar = () => am.evaluate(() => { const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18); return [critico52(u, {}), critico52(u, { magia: true })].join(); });
  await manda('camp1', { className: 'Guerreiro', multi: { list: [], arcane: [], sub: { Guerreiro: 'champion' } } });
  if (!await ate(async () => await limiar() === '19,20')) throw Error('crítico: ' + await limiar());
  const bate = await am.evaluate(() => {
    const volta = foto35(), sorte = Math.random, u = units.find((x) => x.owner18 === 'jogador' && !x.removed18), c = [...cells.values()].find((x) => !x.wall && distance(x, u) === 1.5 && lineSight(u, x) && !units.some((v) => !v.removed18 && v.q === x.q && v.r === x.r));
    const z = newUnit18('Saco', 'inimigos', c); Object.assign(z, { hp: 500, max: 500, ca: 5, effects: [] }); units.push(z); u.hp = u.max; u.effects = [];
    const arma = { name: 'Espada', attribute: 'forca', range: 1.5, dice: 1, sides: 8, bonus: 0 }; Math.random = () => 0.92; // d20: 19
    const golpe = (ca) => { z.ca = ca; const antes = z.hp; direct18(units.indexOf(u), units.indexOf(z), arma); return antes - z.hp; };
    const r = [golpe(5), golpe(60)]; Math.random = sorte; irPara35(volta); rollLog = rollLog.filter((e) => e.i === undefined || units[e.i]); units.forEach((x) => { if (x.name === 'Saco') x.removed18 = true; }); savePresets(); draw(); return r;
  });
  if (bate.join() !== '16,0') throw Error('golpe: ' + bate); // 2d8 de 8; com CA 60, o 19 não acerta sozinho
  await manda('vida1', { className: 'Clérigo', spellList: [{ id: 'cf', key: 'cure-wounds' }], multi: { list: [], arcane: [], sub: { 'Clérigo': 'life' } } });
  if (!await ate(() => am.evaluate(() => MesaSubclasses.curaMais(sheetData30(units.find((x) => x.owner18 === 'jogador' && !x.removed18)), 2) === 4))) throw Error('cura da Vida');
  await manda('tempo1', { className: 'Mago', abilities: { str: 10, dex: 12, con: 10, int: 16, wis: 10, cha: 10 }, multi: { list: [], arcane: [], sub: { Mago: 'chronurgy' } } });
  return ate(() => am.evaluate(() => { const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18); return iniMod36(u) === 4 && iniDe18(u) === ' (DES + subclasse)'; }));
});

/* ── magias de cura ── */
await passo('Jogador cura com magia na mesa online: espaço, alcance, quem caiu, ação bônus e descanso', async () => {
  const cla = () => am.evaluate(() => { const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18), v = units.find((x) => x.name === 'Ferido' && !x.removed18); return { hp: v?.hp, gastos: u.gastos45 || {}, acao: u.attacksLeft, bonus: u.bonusLeft18, magias: curas45(u).map((m) => m.id) }; });
  const spellList = [['cf', 'cure-wounds'], ['pc', 'healing-word'], ['oc', 'prayer-of-healing'], ['vf', 'false-life']].map(([id, key]) => ({ id, key }));
  const ficha = { id: 'cl', name: 'Clara', race: 'Humano', className: 'Clérigo', level: 3, hpMax: 20, ac: 14, speed: '9m', abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 16, cha: 10 }, attackList: [], spellList };
  await nuvem(JSON.stringify(['write', [['set', `${base2}/arenaV21acoes/jogador`, { json: JSON.stringify({ jid: 'clerigo1', type: 'ficha', unit: (await unidade(am)).id, sheet: ficha }), seq: Date.now(), at: HORA }]]]));
  if (!await ate(async () => (await cla()).magias.join() === 'cf,pc,oc')) throw Error('as curas não entraram: ' + JSON.stringify(await cla()));
  // na tela do jogador a ficha vem da conta dele; aqui ela é a que o Mestre acabou de receber
  await aj.evaluate((f) => { const eu = units.find((x) => x.owner18 === 'jogador' && !x.removed18).id18; ownSheet30 = (u) => (u.id18 === eu ? f : null); draw(); }, ficha);
  // um aliado caído a 3 m: longe para o toque, perto para a palavra; um inimigo mantém o combate vivo
  const poe = await am.evaluate(() => {
    const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18), livre = (d) => [...cells.values()].find((x) => !x.wall && distance(x, u) === d && lineSight(u, x) && !units.some((v) => !v.removed18 && v.q === x.q && v.r === x.r));
    const v = newUnit18('Ferido', 'herois', livre(3)); Object.assign(v, { hp: 0, max: 200, stable18: false, deathFail18: 2 }); units.push(v);
    const z = newUnit18('Zumbi', 'inimigos', livre(3)); Object.assign(z, { hp: 500, max: 500 }); units.push(z); u.hp = u.max;
    startCombat(); units.forEach((x, i) => { if (!x.removed18 && initiativeResults[i] === undefined && phase === 'initiative') initiativeResults[i] = 10; });
    turnOrder = [u, v, z].map((x) => units.indexOf(x)); phase = 'combat'; init18(); active = units.indexOf(u); beginTurn(active); savePresets(); draw(); return { acao: u.attacksLeft, bonus: u.bonusLeft18 };
  });
  if (poe.acao !== 1 || poe.bonus !== 1) throw Error('sem ação bônus: ' + JSON.stringify(poe));
  const pronto = () => ate(() => aj.evaluate(() => phase === 'combat' && !pending21 && units[active].owner18 === 'jogador' && document.querySelectorAll('#curas45 button').length === 3));
  if (!await pronto()) throw Error('o painel de cura não apareceu para o jogador');
  const painel = await aj.evaluate(() => [...document.querySelectorAll('#curas45 button')].map((b) => b.disabled));
  if (painel.join() !== 'true,false,true') throw Error('painel: ' + painel); // toque longe demais; oração leva 10 minutos
  if (process.env.FOTO45) { await jogador.waitForTimeout(2500); await aj.evaluate(() => showRoll30(null)); await jogador.screenshot({ path: process.env.FOTO45 + '-painel.png' }); }
  await aj.evaluate(() => { document.querySelectorAll('#curas45 button')[1].click(); const s = document.querySelector('#c45-esp'); s.value = '2'; s.onchange(); });
  const janela = await aj.evaluate(() => ({ t: document.querySelector('#c45-resumo').textContent, m: document.querySelectorAll('[data-a45][aria-pressed=true]').length }));
  if (!janela.t.includes('2d4 + 3') || janela.m !== 1) throw Error('janela: ' + JSON.stringify(janela));
  if (process.env.FOTO45) { await jogador.waitForTimeout(600); await jogador.screenshot({ path: process.env.FOTO45 + '-janela.png' }); }
  await aj.evaluate(() => document.querySelector('#c45-ir').click());
  if (!await ate(async () => (await cla()).hp > 0)) throw Error('não curou: ' + await am.evaluate(() => document.querySelector('#notice').textContent));
  let r = await cla(); if (r.hp < 5 || r.hp > 11 || r.gastos['2'] !== 1 || r.bonus !== 0 || r.acao !== 1) throw Error(JSON.stringify(r));
  if (!await ate(() => aj.evaluate((hp) => { const v = units.find((x) => x.name === 'Ferido'); return !pending21 && v.hp === hp && units.find((x) => x.owner18 === 'jogador').gastos45?.['2'] === 1; }, r.hp))) throw Error('o jogador não viu a cura');
  // o Mestre confere: pedido forjado não passa
  const forja = (a) => am.evaluate((x) => { const i = units.findIndex((u) => u.owner18 === 'jogador' && !u.removed18), id = (n) => units.find((u) => u.name === n && !u.removed18).id18; remote21 = i; try { return curar45(i, { ...x, alvos: x.alvos.map(id) }).erro || ''; } finally { remote21 = null; } }, a);
  for (const a of [{ magia: 'pc', espaco: '1', alvos: ['Ferido'] }, { magia: 'cf', espaco: '1', alvos: ['Ferido'] }, { magia: 'cf', espaco: '9', alvos: ['Ferido'] }, { magia: 'oc', espaco: '2', alvos: ['Ferido'] }, { magia: 'cf', espaco: '1', alvos: ['Zumbi'] }, { magia: 'vf', espaco: '1', alvos: ['Ferido'] }]) if (!await forja(a)) throw Error('passou: ' + JSON.stringify(a));
  // encostado, o toque cura e gasta a ação; sem espaço, não cura
  await am.evaluate(() => { const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18), v = units.find((x) => x.name === 'Ferido'), c = [...cells.values()].find((x) => !x.wall && distance(x, u) === 1.5 && lineSight(u, x) && !units.some((w) => !w.removed18 && w.q === x.q && w.r === x.r)); v.q = c.q; v.r = c.r; });
  const antes = r.hp, erro = await forja({ magia: 'cf', espaco: '1', alvos: ['Ferido'] }); r = await cla();
  if (erro || r.hp < antes + 4 || r.hp > antes + 11 || r.acao !== 0 || r.gastos['1'] !== 1) throw Error('toque: ' + erro + JSON.stringify(r));
  // os dados ainda rolam na tela do jogador quando o combate acaba: o "Vitória!" espera, e nada cai em cima de nada
  await aj.evaluate(() => {
    const cruza = (a, b) => { const x = a?.getBoundingClientRect(), y = b?.getBoundingClientRect(); return !!x?.width && !!y?.width && x.left < y.right && x.right > y.left && x.top < y.bottom && x.bottom > y.top; };
    window.visto45 = { dado: 0, aviso: 0, erro: '' }; const q = (s) => document.querySelector(s);
    diceQueue14.length = 0; queueDice14('Teste', [{ s: 20, n: 7 }], 7, '');
    const t = setInterval(() => { const d = q('#dice-show14:not(.hidden)'), a = q('#card26'); visto45.dado += !!d; visto45.aviso += !!a;
      if (d && a) visto45.erro = 'aviso com dados'; if (cruza(a, q('#roll30'))) visto45.erro = 'aviso no resultado'; if (d && [...document.querySelectorAll('#party > *')].some((p) => cruza(d, p))) visto45.erro = 'dado na fila'; }, 150);
    setTimeout(() => clearInterval(t), 20000);
  });
  const fim = await am.evaluate(() => {
    const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18), i = units.indexOf(u), v = units.find((x) => x.name === 'Ferido'), o = {};
    u.attacksLeft = 1; u.gastos45 = { 1: 4, 2: 2 }; remote21 = i; o.semEspaco = curar45(i, { magia: 'cf', espaco: '1', alvos: [v.id18] }).erro; remote21 = null;
    applyDamage(units.find((x) => x.name === 'Zumbi'), 999); finish16(); cura27('short'); o.curto = JSON.stringify(u.gastos45); cura27('long'); o.longo = u.gastos45;
    v.dead18 = true; v.hp = 0; o.morto = recusa45(i, units.indexOf(v), curas45(u)[0]);
    units.forEach((x) => { if (['Ferido', 'Zumbi'].includes(x.name)) x.removed18 = true; }); savePresets(); draw(); return { ...o, fase: phase };
  });
  if (!fim.semEspaco || fim.curto !== '{"1":4,"2":2}' || fim.longo || !fim.morto || fim.fase !== 'idle') throw Error(JSON.stringify(fim));
  if (!await ate(() => aj.evaluate(() => visto45.dado && visto45.aviso > 5), 15000)) throw Error('o aviso de vitória não apareceu: ' + JSON.stringify(await aj.evaluate(() => visto45)));
  if (process.env.FOTO45) await jogador.screenshot({ path: process.env.FOTO45 + '-vitoria.png' });
  const visto = await aj.evaluate(() => visto45); if (visto.erro) throw Error(visto.erro);
  return ate(() => aj.evaluate(() => phase === 'idle' && !pending21));
});

/* ── convite ── */
const convidar = async (modo) => {
  await mestre.evaluate((id) => document.querySelector(`[data-share-mesa="${id}"]`).click(), mid);
  await mestre.waitForSelector('.convite36[open]');
  if (!await ate(() => mestre.evaluate(() => document.querySelector('#link36').value.includes('#mesa=')))) throw Error('o link não apareceu');
  await mestre.evaluate((m) => document.querySelector(`.convite36 [value=${m}]`).click(), modo);
  const link = await mestre.evaluate(() => document.querySelector('#link36').value);
  await mestre.evaluate(() => document.querySelector('.convite36 [data-c36=fechar]').click());
  return link.slice(link.indexOf('#'));
};
const status = (uid) => dados.get(`${base2}/pedidos/${uid}`)?.status;
const convidado = await pessoa('convidado', true, true), atrasado = await pessoa('atrasado'), comum = await pessoa('comum');
let linkVelho, pc;
await passo('Magia gasta espaço: raios, ataque com círculo maior, área, avulsa, Arcano Místico e descanso', async () => {
  const fichaDe = (className, level, spells, mais = {}) => ({ id: 'mg', name: 'Magda', race: 'Humano', className, level, hpMax: 60, ac: 14, speed: '9m', abilities: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 18 }, attackList: [], spellList: spells.map((key) => ({ id: key, key })), ...mais });
  const mago = fichaDe('Mago', 5, ['scorching-ray', 'fireball', 'sleep', 'hold-person', 'ray-of-frost']), bruxo = fichaDe('Bruxo', 11, ['eldritch-blast', 'circle-of-death']), paladino = fichaDe('Paladino', 1, ['cure-wounds']);
  const r = await am.evaluate(async ({ mago, bruxo, paladino }) => {
    const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18), i = units.indexOf(u), o = {}, sorte = Math.random;
    const ficha0 = u.ficha32, ataques0 = u.attacks, arruma = (f) => { u.ficha32 = f; u.attacks = MesaAtaques.paraArena(MesaRegras.completar(f)); u.level18 = f.level; u.attributes = { ...u.attributes, inteligencia: 4, carisma: 4 }; u.spell18 = f.className === 'Mago' ? 'inteligencia' : 'carisma'; delete u.gastos45; delete u.raios52; delete u.ativa52; u.effects = []; u.hp = u.max = 60; u.dead18 = u.removed18 = false; };
    const livre = (d) => [...cells.values()].find((x) => !x.wall && distance(x, u) === d && lineSight(u, x) && !units.some((v) => !v.removed18 && v.q === x.q && v.r === x.r));
    editorMode = false; u.owner18 = null; arruma(mago); const z = newUnit18('Saco', 'inimigos', livre(3)); Object.assign(z, { hp: 900, max: 900, ca: 5 }); units.push(z);
    turnOrder = [i, units.indexOf(z)]; phase = 'combat'; init18(); active = i; beginTurn(i); const j = units.indexOf(z);
    const bate = (nome, v) => { startAttack(null, u.attacks.findIndex((a) => a.name === nome)); if (v) escolhe52(v); attackTarget = j; rollAttack(); };
    Math.random = () => 0.5;
    const ra = u.attacks.find((a) => a.name === 'Raio ardente').name;
    bate(ra, '3'); o.raio1 = [u.gastos45, u.raios52.n, u.attacksLeft]; o.fim = readyEnd(); bate(ra); bate(ra); bate(ra); o.raio4 = [u.gastos45, u.raios52 || null, canAttack(i)];
    // sem espaço: o jogador não solta; o truque continua livre
    u.gastos45 = { 1: 4, 2: 3, 3: 2 }; u.attacksLeft = 1; remote21 = i; o.sem = [canAttack(i, u.attacks.find((a) => a.name === ra)), canAttack(i, u.attacks.find((a) => a.name === 'Raio de gelo'))]; remote21 = null;
    // área: Bola de fogo com espaço de 3º; Sono pega quem tem menos vida
    delete u.gastos45; u.attacksLeft = 1; abrirArea35(i); const sel = document.querySelector('#a35-magia'), muda = (e, v) => { e.value = v; e.onchange(); }, da = (k) => String(opcoes35.findIndex((x) => x.s && x.m.key === k));
    muda(sel, da('fireball')); o.bola = [document.querySelector('#a35-dano').value, document.querySelector('#a35-circ').value]; document.querySelector('#a35-ir').click(); mirar35(key(z.q, z.r)); rolarArea35(); o.bolaGasta = u.gastos45;
    u.attacksLeft = 1; z.hp = 5; abrirArea35(i); muda(document.querySelector('#a35-magia'), da('sleep')); muda(document.querySelector('#a35-circ'), '2'); o.sono = document.querySelector('#a35-dano').value; document.querySelector('#a35-ir').click(); mirar35(key(z.q, z.r)); rolarArea35(); o.dorme = [MesaCondicoes.chaves(z), z.hp, u.gastos45]; z.hp = 900; z.effects = [];
    // avulsa: preenche com a ficha, gasta e deixa paralisado
    Math.random = () => 0; u.attacksLeft = 1; spell18(i); const f = document.querySelector('#spell-ficha52'); f.value = 'hold-person'; enche52(); document.querySelector('#spell-target18').value = j; o.avulsa = [document.querySelector('#spell-type18').value, +document.querySelector('#spell-cd47').value]; cast18(i); o.preso = [MesaCondicoes.chaves(z), u.gastos45, z.hp]; z.effects = [];
    // formas novas no mapa
    const area = (forma, tam) => casasArea35({ forma, tam, at: key(z.q, z.r), quem: '', giro: 0 }).length; o.formas = [area('quadrado', 3), area('muro', 9) > 2];
    Math.random = () => 0.5; arruma(bruxo); u.attacksLeft = 1; bate('Rajada mística'); o.rajada = [u.raios52.n, u.gastos45 || null]; o.arcano = [espacos45(u, { id: 'x', circulo: 6 }).map((e) => e.v), espacos45(u, { id: 'x', circulo: 5 }).map((e) => e.v)];
    mexe52(i, 'a6', 1); mexe52(i, 'p', 1); descansa45([u], 'short'); o.curto = u.gastos45; descansa45([u], 'long'); o.longo = u.gastos45 || null;
    arruma(paladino); const um = espacos45(u, { id: 'cure-wounds', circulo: 1 }); gasta52(u, um[0]); o.pal = [um.length, espacos45(u, { id: 'cure-wounds', circulo: 1 })[0].tem];
    Math.random = sorte; u.owner18 = 'jogador'; u.ficha32 = ficha0; u.attacks = ataques0; z.removed18 = true; delete u.gastos45; phase = 'idle'; resetSelection(); savePresets(); draw(); return o;
  }, { mago, bruxo, paladino });
  const quer = { raio1: [{ 3: 1 }, 3, 0], fim: false, raio4: [{ 3: 1 }, null, false], sem: [false, true], bola: ['8d6', '3'], bolaGasta: { 3: 1 }, sono: '5d8+2d8', dorme: [['inconsciente'], 5, { 2: 1, 3: 1 }], avulsa: ['sabedoria', 15], preso: [['paralisado'], { 2: 2, 3: 1 }, 900], formas: [4, true], rajada: [2, null], arcano: [['a6'], ['p']], curto: { a6: 1 }, longo: null, pal: [1, 0] };
  for (const k of Object.keys(quer)) if (JSON.stringify(r[k]) !== JSON.stringify(quer[k])) throw Error(k + ': ' + JSON.stringify(r[k]) + ', era ' + JSON.stringify(quer[k]));
  // na mesa online: o jogador pede com o espaço que escolheu, e o Mestre confere
  await am.evaluate((f) => {
    const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18), i = units.indexOf(u), c = [...cells.values()].find((x) => !x.wall && distance(x, u) === 3 && lineSight(u, x) && !units.some((v) => !v.removed18 && v.q === x.q && v.r === x.r));
    window.volta52 = [u.ficha32, u.attacks, u.attributes]; u.ficha32 = f; u.attacks = MesaAtaques.paraArena(MesaRegras.completar(f)); u.hp = u.max; const z = newUnit18('Saco 2', 'inimigos', c); Object.assign(z, { hp: 900, max: 900 }); units.push(z);
    turnOrder = [i, units.indexOf(z)]; phase = 'combat'; init18(); active = i; beginTurn(i); savePresets(); draw();
  }, mago);
  const pede = async (n, a) => { const q = await am.evaluate(() => ({ unit: units.find((x) => x.owner18 === 'jogador' && !x.removed18).id18, target: units.find((x) => x.name === 'Saco 2' && !x.removed18).id18 }));
    await nuvem(JSON.stringify(['write', [['set', `${base2}/arenaV21acoes/jogador`, { json: JSON.stringify({ jid: 'mago52' + n, ...q, ...a }), seq: Date.now(), at: HORA }]]])); };
  const gastos = () => am.evaluate(() => { const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18); return JSON.stringify([u.gastos45 || {}, u.raios52?.n || 0, u.attacksLeft]); });
  const raio = { type: 'attack', name: 'Raio ardente', choice: 0 };
  for (const [n, a, fica] of [[1, { ...raio, espaco: '3' }, '[{"3":1},3,0]'], [2, raio, '[{"3":1},2,0]'], [3, { type: 'espaco', v: '1' }, '[{"1":1,"3":1},2,0]']]) {
    await pede(n, a); if (!await ate(async () => await gastos() === fica)) throw Error('online ' + n + ': ' + await gastos() + ' ' + await am.evaluate(() => document.querySelector('#notice').textContent));
  }
  if (!await ate(() => aj.evaluate(() => { const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18); return u.raios52?.n === 2 && u.gastos45?.['3'] === 1; }))) throw Error('o jogador não viu os raios que faltam');
  await am.evaluate(() => { const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18); delete u.raios52; u.attacksLeft = 1; u.gastos45 = { 1: 1, 3: 2 }; });
  await pede(4, { ...raio, espaco: '3' }); await mestre.waitForTimeout(1500);
  if (await gastos() !== '[{"1":1,"3":2},0,1]') throw Error('soltou sem espaço: ' + await gastos());
  await am.evaluate(() => { const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18); [u.ficha32, u.attacks, u.attributes] = volta52; delete u.gastos45; units.forEach((x) => { if (x.name === 'Saco 2') x.removed18 = true; }); phase = 'idle'; resetSelection(); savePresets(); draw(); });
});

await passo('Jogador age sozinho na mesa online: corre, ajuda, se esconde, prepara, conjura e recebe vida temporária', async () => {
  const ficha = { id: 'm7', name: 'Magda', race: 'Humano', className: 'Mago', level: 5, hpMax: 40, ac: 14, speed: '9m', hpCurr: 40, xp: 100, abilities: { str: 10, dex: 14, con: 14, int: 18, wis: 10, cha: 10 }, attackList: [{ id: 'a', name: 'Adaga', ability: 'dex', prof: true, dice: '1d4', addMod: true, hit: 0, dmg: 0, range: 1.5 }], spellList: ['magic-missile', 'fireball', 'hold-person', 'false-life', 'shield'].map((key) => ({ id: key, key })) };
  const base = await am.evaluate((f) => {
    const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18), i = units.indexOf(u), livre = (d, de = u) => [...cells.values()].find((x) => !x.wall && distance(x, de) === d && lineSight(de, x) && !units.some((v) => !v.removed18 && v.q === x.q && v.r === x.r));
    window.volta53 = [u.ficha32, u.attacks, u.attributes, u.hp, u.max, u.spell18, u.level18]; window.sorte53 = Math.random;
    u.ficha32 = f; u.attacks = MesaAtaques.paraArena(MesaRegras.completar(f)); u.attributes = { forca: 0, destreza: 2, constituicao: 2, inteligencia: 4, sabedoria: 0, carisma: 0 }; u.hp = u.max = 40; u.dead18 = false; u.effects = []; u.spell18 = 'inteligencia'; u.level18 = 5; delete u.gastos45; delete u.temp38;
    const a = newUnit18('Ajudado', 'herois', livre(1.5)); Object.assign(a, { hp: 50, max: 50 }); units.push(a);
    const z = newUnit18('Saco 7', 'inimigos', livre(3)); Object.assign(z, { hp: 900, max: 900, ca: 5 }); units.push(z);
    turnOrder = [i, units.indexOf(a), units.indexOf(z)]; phase = 'combat'; init18(); active = i; beginTurn(i); savePresets(); draw();
    return { unit: u.id18, alvo: a.id18, saco: z.id18, at: key(z.q, z.r) };
  }, ficha);
  await aj.evaluate((f) => { const eu = units.find((x) => x.owner18 === 'jogador' && !x.removed18).id18; ownSheet30 = (u) => (u.id18 === eu ? f : null); }, ficha);
  // pedido que passa pela conferência do Mestre, com a ação devolvida
  const joga = (a, mais = {}) => am.evaluate(({ a, mais }) => { const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18), i = units.indexOf(u); Object.assign(u, { attacksLeft: 1, react18: 1, bonusLeft18: 1, ...mais }); busy = false; remote21 = i; Math.random = () => 0.5; let r; try { r = mesa53(i, { unit: u.id18, ...a }); } finally { remote21 = null; Math.random = sorte53; } const z = units.find((x) => x.name === 'Saco 7' && !x.removed18); return { ...r, acao: u.attacksLeft, reacao: u.react18, gastos: u.gastos45 || {}, hp: z.hp, temp: u.temp38 || 0 }; }, { a, mais });
  const quer = async (nome, a, f, mais) => { const r = await joga(a, mais); if (!f(r)) throw Error(nome + ': ' + JSON.stringify(r)); };
  const acao = (k, m = {}) => ({ type: 'acao', k, ...m }), magia = (id, m = {}) => ({ type: 'magia', magia: id, ...m });
  await quer('esquiva', acao('dodge'), (r) => r.texto && r.acao === 0);
  await quer('esquiva sem ação', acao('dodge'), (r) => r.erro, { attacksLeft: 0 });
  await quer('ajuda', acao('help', { alvo: base.alvo }), (r) => r.texto && r.acao === 0);
  await quer('ajuda a inimigo', acao('help', { alvo: base.saco }), (r) => r.erro && r.acao === 1);
  await quer('esconder à vista', acao('hide'), (r) => r.erro && r.acao === 1);
  await quer('procurar', acao('search'), (r) => r.texto && r.acao === 0);
  await quer('extra sem ter', acao('extra'), (r) => r.erro);
  await quer('objeto', acao('object', { texto: 'porta' }), (r) => r.texto);
  await quer('inventada', acao('matar'), (r) => r.erro && r.acao === 1);
  await quer('três dardos', magia('magic-missile', { espaco: '1', alvo: base.saco }), (r) => r.texto && r.acao === 0 && r.hp === 900 - 12 && r.gastos['1'] === 1);
  await quer('quatro dardos', magia('magic-missile', { espaco: '2', alvo: base.saco }), (r) => r.hp === 900 - 28 && r.gastos['2'] === 1);
  await quer('bola de fogo', magia('fireball', { espaco: '3', at: base.at, fora: [base.saco] }), (r) => r.texto && r.acao === 0 && r.hp < 872 && r.gastos['3'] === 1);
  await quer('espaço que não existe', magia('fireball', { espaco: '9', at: base.at }), (r) => r.erro && r.acao === 1);
  await quer('lugar que não existe', magia('fireball', { espaco: '3', at: '99,99' }), (r) => r.erro && r.acao === 1 && r.gastos['3'] === 1);
  await quer('magia que não tem', magia('wish', { espaco: '3' }), (r) => r.erro);
  await quer('vida falsa', magia('false-life', { espaco: '1' }), (r) => r.temp === 7 && r.gastos['1'] === 2);
  await quer('escudo', magia('shield', { espaco: '1' }), (r) => r.texto && r.acao === 1 && r.reacao === 0);
  const t = await am.evaluate(() => { const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18), o = []; u.hp = 40; applyDamage(u, 5); o.push(u.hp, u.temp38); applyDamage(u, 5); o.push(u.hp, u.temp38 || 0); temp38(u, 4); temp38(u, 3); o.push(u.temp38); return o; });
  if (t.join() !== '40,2,37,0,4') throw Error('vida temporária: ' + t);
  await quer('preparar', { type: 'preparar', name: 'Adaga', t: 'se vier' }, (r) => r.texto && r.acao === 0);
  await quer('disparar longe', { type: 'disparar', target: base.saco }, (r) => r.erro && r.reacao === 1);
  await am.evaluate(() => { const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18), z = units.find((x) => x.name === 'Saco 7' && !x.removed18), c = [...cells.values()].find((x) => !x.wall && distance(x, u) === 1.5 && !units.some((v) => !v.removed18 && v.q === x.q && v.r === x.r)); z.q = c.q; z.r = c.r; draw(); });
  await quer('disparar', { type: 'disparar', target: base.saco }, (r) => r.texto && r.reacao === 0);
  // mapa: passa por aliado, terreno difícil custa o dobro, a cobertura conta, e o teste usa os números da mesa
  const mapa = await am.evaluate(() => {
    const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18), i = units.indexOf(u), a = units.find((x) => x.name === 'Ajudado' && !x.removed18), z = units.find((x) => x.name === 'Saco 7' && !x.removed18), o = {}, mats0 = mats21, dono = u.owner18, antes = [u.q, u.r, a.q, a.r, z.q, z.r, z.cover18];
    const anda = (c, n) => cells.get(key(c.q + (gridSquare ? dirsSquare : dirs)[0][0] * n, c.r + (gridSquare ? dirsSquare : dirs)[0][1] * n));
    const ini = [...cells.values()].find((c) => [0, 1, 2, 3].every((n) => { const x = anda(c, n); return x && !x.wall && !x.mat && !units.some((v) => ![u, a, z].includes(v) && !v.removed18 && v.q === x.q && v.r === x.r); }));
    const [c0, c1, c2, c3] = [0, 1, 2, 3].map((n) => anda(ini, n)), poe = (v, c) => { v.q = c.q; v.r = c.r; }, chega = (c) => { resetSelection(); selectMode('move', i); return paths().get(key(c.q, c.r))?.custo || 0; };
    u.owner18 = null; poe(u, c0); poe(a, c1); poe(z, c3); phase = 'combat'; active = i; u.attacksLeft = 1; u.left = 9;
    const volta = [...cells.values()].filter((c) => c !== c0 && c !== c1 && c !== c2 && !c.wall); volta.forEach((c) => { c.wall = true; });
    o.passa = chega(c2); o.para = chega(c1); u.left = 2; o.curto = chega(c2); u.left = 9; poe(a, c3); poe(z, volta[0]); mats21 = { lama: { cost: 2 }, meio: { cover: 'half' }, cheio: { cover: 'total' } }; c1.mat = 'lama'; o.lama = chega(c1);
    volta.forEach((c) => { c.wall = false; }); poe(a, volta.find((c) => distance(c, c0) > 9)); poe(z, c2); o.livre = cover18(i, units.indexOf(z)); c1.mat = 'meio'; o.meia = cover18(i, units.indexOf(z)); c1.mat = 'cheio'; o.total = cover18(i, units.indexOf(z));
    delete c1.mat; mats21 = mats0; [u.q, u.r, a.q, a.r, z.q, z.r, z.cover18] = antes; u.owner18 = dono; resetSelection();
    const t = readTest33({ mod: 50, prof: 50, extra: '', adv: true }, { i, attr: 'sabedoria' }); o.teste = [t.mod, t.prof, t.marcou]; o.muito = typeof readTest33({ extra: '+50' }, { i, attr: 'sabedoria' }); return o;
  });
  const mapaCerto = { passa: 3, para: 0, curto: 0, lama: 2, livre: 0, meia: 2, total: 99, teste: [0, 0, 'marcou vantagem'], muito: 'string' };
  for (const k of Object.keys(mapaCerto)) if (JSON.stringify(mapa[k]) !== JSON.stringify(mapaCerto[k])) throw Error('mapa ' + k + ': ' + JSON.stringify(mapa[k]) + ', era ' + JSON.stringify(mapaCerto[k]));
  // agora pela tela do jogador, do botão até a mesa
  await am.evaluate(() => { const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18); beginTurn(active); delete u.gastos45; delete u.temp38; savePresets(); draw(); });
  // a marca na vida máxima do saco garante que o estado visto é o de agora, não o de antes
  let marca7 = 0;
  const vez = async () => { const n = 900 + ++marca7; await am.evaluate((n) => { units.find((x) => x.name === 'Saco 7' && !x.removed18).max = n; savePresets(); draw(); }, n); return ate(() => aj.evaluate((n) => phase === 'combat' && !pending21 && !busy && units[active].owner18 === 'jogador' && units[active].attacksLeft === 1 && units.find((x) => x.name === 'Saco 7' && !x.removed18)?.max === n, n)); };
  if (!await vez()) throw Error('a vez não chegou no jogador');
  const abriu = await aj.evaluate(() => { joga53('spell'); const q = document.querySelector('#m53-qual'); q.value = 'magic-missile'; q.onchange(); return [q.options.length, document.querySelector('#m53-alvo').options.length, document.querySelector('#m53-diz').textContent, document.querySelector('#m53-ir').disabled]; });
  if (abriu[0] !== 5 || abriu[1] !== 1 || abriu[3]) throw Error('janela: ' + JSON.stringify(abriu));
  if (process.env.FOTO53) { await jogador.waitForTimeout(500); await jogador.screenshot({ path: process.env.FOTO53 + '-magia.png' }); }
  await aj.evaluate(() => document.querySelector('#m53-ir').click());
  const estado = () => am.evaluate(() => { const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18); return [u.attacksLeft, JSON.stringify(u.gastos45 || {})].join(); });
  if (!await ate(async () => await estado() === '0,{"1":1}')) throw Error('magia pela tela: ' + await estado() + await am.evaluate(() => busy + ' ' + document.querySelector('#notice').textContent) + ' | ' + await aj.evaluate(() => pending21 + ' ' + document.querySelector('#notice').textContent));
  await am.evaluate(() => { beginTurn(active); savePresets(); draw(); }); if (!await vez()) throw Error('a segunda vez não chegou');
  const marca = await aj.evaluate((at) => { abre53(viewing(), 'fireball'); document.querySelector('#m53-ir').click(); mirar35(at); return [!!area35, document.querySelector('.faixa35')?.textContent]; }, await am.evaluate(() => { const z = units.find((x) => x.name === 'Saco 7' && !x.removed18); return key(z.q, z.r); }));
  if (!marca[0]) throw Error('a área não abriu no jogador');
  if (process.env.FOTO53) { await jogador.waitForTimeout(500); await jogador.screenshot({ path: process.env.FOTO53 + '-area.png' }); }
  await aj.evaluate(() => document.querySelector('[data-area35=rolar]').click());
  if (!await ate(async () => await estado() === '0,{"1":1,"3":1}')) throw Error('área pela tela: ' + await estado() + marca[1]);
  // preparar e correr pelos botões
  await am.evaluate(() => { const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18); beginTurn(active); u.dead18 = false; savePresets(); draw(); }); if (!await vez()) throw Error('a terceira vez não chegou');
  if (await aj.evaluate(() => document.querySelector('#prepare-command').disabled)) throw Error('Preparar segue apagado');
  await aj.evaluate(() => { prepareAttack(viewing()); confirmReady18(viewing()); });
  if (!await ate(() => aj.evaluate(() => !pending21 && !!units.find((x) => x.owner18 === 'jogador' && !x.removed18).prepared18))) throw Error('não preparou pela tela');
  await am.evaluate(() => { window.vez53 = active; active = units.findIndex((x) => x.name === 'Saco 7' && !x.removed18); savePresets(); draw(); });
  if (!await ate(() => aj.evaluate(() => units[active].name === 'Saco 7' && !document.querySelector('#prepare-command').disabled))) throw Error('fora da vez, a reação preparada segue apagada');
  await am.evaluate(() => { active = vez53; });
  await am.evaluate(() => { beginTurn(active); savePresets(); draw(); }); if (!await vez()) throw Error('a quarta vez não chegou');
  await aj.evaluate(() => action18('dash')); await jogador.waitForTimeout(300); if (process.env.FOTO53) await jogador.screenshot({ path: process.env.FOTO53 + '-correr.png' });
  const passos = await am.evaluate(() => units[active].left); await aj.evaluate(() => document.querySelector('#yes21').click());
  if (!await ate(() => am.evaluate((n) => units[active].left === n * 2 && units[active].attacksLeft === 0, passos))) throw Error('não correu pela tela: ' + await aj.evaluate(() => document.querySelector('dialog[open]')?.innerHTML.slice(0, 500)));
  // a vida e o XP voltam para a ficha de quem joga
  await aj.evaluate(() => { window.posta53 = []; const p = mesa45.posta; mesa45.posta = (m) => { posta53.push(m); p(m); }; voltar38(); posta53.length = 0; });
  await am.evaluate(() => { const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18); u.hp = 21; u.xp18 = (u.xp18 || 0) + 50; temp38(u, 6); savePresets(); draw(); });
  if (!await ate(() => aj.evaluate(() => posta53.some((m) => m.t === 'v38:volta' && m.sheetId === 'm7' && m.hp === 21 && m.temp === 6 && m.xp === 50)))) throw Error('não voltou: ' + JSON.stringify(await aj.evaluate(() => posta53)));
  // dados de vida: cada d6 soma a Constituição; o descanso longo devolve metade
  const dv = await am.evaluate(() => {
    const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18), o = {}; phase = 'idle'; u.hp = 10; o.tem = dados60(u); o.sugere = sugere60(u);
    Math.random = () => 0.5; curto60(new Map([[u.id18, 3]])); Math.random = sorte53; o.hp = u.hp; o.gastou = { ...u.dv60 }; descansa60([u], 'long'); o.volta = { ...u.dv60 }; o.temp = u.temp38 || 0; return o; });
  if (JSON.stringify(dv) !== '{"tem":[{"d":6,"n":5,"tem":5}],"sugere":5,"hp":28,"gastou":{"d6":3},"volta":{"d6":1},"temp":0}') throw Error('dados de vida: ' + JSON.stringify(dv));
  const janela = await am.evaluate(() => { abre60(); return [...document.querySelectorAll('#dialog18 [data-dv60]')].map((e) => e.max).join(); });
  if (!janela.split(',').includes('4')) throw Error('janela do descanso: ' + janela);
  if (process.env.FOTO53) { await mestre.setViewportSize({ width: 390, height: 844 }); await mestre.waitForTimeout(600); await mestre.screenshot({ path: process.env.FOTO53 + '-descanso.png' }); }
  await am.evaluate(() => document.querySelector('#dialog18').close());
  await am.evaluate(() => { const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18); [u.ficha32, u.attacks, u.attributes, u.hp, u.max, u.spell18, u.level18] = volta53; delete u.gastos45; delete u.dv60; u.effects = []; units.forEach((x) => { if (['Saco 7', 'Ajudado'].includes(x.name)) x.removed18 = true; }); phase = 'idle'; resetSelection(); savePresets(); draw(); });
  return ate(() => aj.evaluate(() => phase === 'idle' && !pending21));
});

await passo('Efeito de campo: só o Mestre vê, e vale para o jogador no movimento, no ataque e na área', async () => {
  const c = await am.evaluate(() => {
    const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18), i = units.indexOf(u), dir = (gridSquare ? dirsSquare : dirs)[0], anda = (x, n) => cells.get(key(x.q + dir[0] * n, x.r + dir[1] * n));
    const ini = [...cells.values()].find((x) => [0, 1, 2, 3, 4].every((n) => { const y = anda(x, n); return y && !y.wall && !y.mat && !units.some((v) => v !== u && !v.removed18 && v.q === y.q && v.r === y.r); })), l = [0, 1, 2, 3, 4].map((n) => anda(ini, n));
    window.antes54 = [u.q, u.r, u.hp, u.max, u.speed, [...cells.values()].filter((x) => x.wall)]; u.q = l[0].q; u.r = l[0].r; u.hp = u.max = 40; u.dead18 = false; u.effects = [];
    const z = newUnit18('Saco 8', 'inimigos', l[4]); Object.assign(z, { hp: 900, max: 900, ca: 5, react18: 0 }); units.push(z);
    // corredor: só dá para andar em linha reta
    const volta = [...cells.values()].filter((x) => !l.includes(x) && !x.wall && !units.some((v) => !v.removed18 && v.q === x.q && v.r === x.r)); volta.forEach((x) => { x.wall = true; }); window.volta54 = volta;
    turnOrder = [i, units.indexOf(z)]; phase = 'idle'; editorMode = true; const ks = l.map((x) => key(x.q, x.r)), bota = (v, k) => { document.querySelector('[data-t=campo54]').click(); document.querySelector('#campo54-qual').value = v; editHex(k); };
    bota('dif', ks[1]); bota('dif', ks[2]); bota('5', ks[3]); bota('5', ks[1]); bota('5', ks[1]); savePresets(); draw(); return { ks, desenhou: document.querySelectorAll('#campo54 polygon').length, dados: campo54() };
  });
  if (c.desenhou !== 3 || JSON.stringify(c.dados) !== JSON.stringify({ [c.ks[1]]: [1, 0], [c.ks[2]]: [1, 0], [c.ks[3]]: [0, 5] })) throw Error(JSON.stringify(c));
  if (process.env.FOTO54) { await am.evaluate(() => { editorMode = false; toggleEditor(); document.querySelector('[data-t=campo54]').click(); }); await mestre.setViewportSize({ width: 390, height: 844 }); await mestre.waitForTimeout(700); await mestre.screenshot({ path: process.env.FOTO54 }); }
  await am.evaluate(() => { const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18); if (editorMode) toggleEditor(); editorMode = false; phase = 'combat'; init18(); active = units.indexOf(u); beginTurn(active); u.left = 3; u.attacksLeft = 1; savePresets(); draw(); });
  if (!await ate(() => aj.evaluate(() => phase === 'combat' && !pending21 && units[active].owner18 === 'jogador' && units[active].left === 3 && units.some((x) => x.name === 'Saco 8')))) throw Error('o jogador não recebeu a mesa');
  // nada do efeito chega ao aparelho do jogador
  const publico = dados.get(`${base2}/arenaV21/public`).json, vazou = await aj.evaluate(() => [...cells.values()].filter((x) => x.dif54 || x.cob54).length + document.querySelectorAll('#campo54 polygon').length);
  if (vazou || publico.includes('campo')) throw Error('o jogador recebeu as casas marcadas');
  if (!dados.get(`${base2}/arenaV21/private`).json.includes('"campo":{"')) throw Error('o efeito não foi guardado');
  // com 3 casas de movimento ele pede para andar 3; o terreno segura na primeira
  if (await aj.evaluate((k) => { resetSelection(); selectMode('move', active); return paths().get(k)?.length; }, c.ks[3]) !== 3) throw Error('a tela do jogador entregou o terreno');
  await aj.evaluate((k) => mesa45.envia({ type: 'move', unit: units[active].id18, to: k }), c.ks[3]);
  const onde = () => am.evaluate(() => { const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18); return key(u.q, u.r) + ' ' + u.left; });
  if (!await ate(async () => await onde() === c.ks[1] + ' 1')) throw Error('andou errado: ' + await onde() + ' ' + JSON.stringify(c.ks));
  const r = await am.evaluate((ks) => {
    const u = units.find((x) => x.owner18 === 'jogador' && !x.removed18), i = units.indexOf(u), z = units.find((x) => x.name === 'Saco 8' && !x.removed18), j = units.indexOf(z), m = cells.get(ks[3]), o = { visao: lineSight(u, z) }, a = { forma: 'raio', tam: 6, at: ks[1], quem: '', fora: new Set() };
    o.cob = cover18(i, j); o.area = coberto35(a, z); m.cob54 = 99; o.total = cover18(i, j); o.fora = naArea35(a).includes(j); o.visao2 = lineSight(u, z); delete m.cob54; o.dentro = naArea35(a).includes(j);
    const s = snap54(); poeCampo54({}); o.limpo = Object.keys(campo54()).length; poeCampo54(s); o.voltou = Object.keys(campo54()).length;
    poeCampo54({}); volta54.forEach((x) => { x.wall = false; }); z.removed18 = true; [u.q, u.r, u.hp, u.max, u.speed] = antes54; phase = 'idle'; resetSelection(); savePresets(); draw(); return o; function snap54() { return JSON.parse(JSON.stringify(campo54())); }
  }, c.ks);
  const certo = { visao: true, cob: 5, area: 5, total: 99, fora: false, visao2: true, dentro: true, limpo: 0, voltou: 2 };
  if (JSON.stringify(r) !== JSON.stringify(certo)) throw Error(JSON.stringify(r));
  return ate(() => aj.evaluate(() => phase === 'idle' && !pending21));
});
await passo('Convite direto: o visitante entra com o Google e já está na mesa', async () => {
  linkVelho = await convidar('direto');
  pc = await convidado.abrir(linkVelho);
  await pc.waitForSelector('#registration-modal.open'); if (pc.url().includes('#mesa=')) throw Error('o código ficou no endereço');
  await pc.evaluate(() => document.querySelector('#google-login-btn').click());
  if (!await ate(() => status('convidado') === 'aprovado')) return false;
  await pc.waitForSelector('dialog[open] .arc-dialog-primary'); await pc.evaluate(() => document.querySelector('dialog[open] .arc-dialog-primary').click());
  return arena(pc);
});
await passo('Convite com aprovação: continua esperando o Mestre', async () => {
  const link = await convidar('aprovar'), p = await comum.abrir(link); await p.waitForTimeout(1200);
  const ok = !status('comum'); await p.close(); return ok;
});
await passo('Mestre remove o convidado: o link antigo não entra mais', async () => {
  const antes = acha(`${mid}/convite/atual`).codigo;
  await mestre.evaluate((id) => document.querySelector(`[data-players-mesa="${id}"]`).click(), mid);
  await mestre.evaluate(() => document.querySelector('[data-decide$="|convidado|recusado"]').click());
  await mestre.waitForTimeout(300);
  await mestre.evaluate(() => document.querySelector('dialog[open] .arc-dialog-primary')?.click());
  if (!await ate(() => status('convidado') === 'recusado') || acha(`${mid}/convite/atual`).codigo === antes) return false;
  const p = await atrasado.abrir(linkVelho), ok = await ate(() => status('atrasado') === 'pendente'); await p.close(); await pc.close(); return ok;
});
for (const k of [...dados.keys()]) if (/\/(convidado|atrasado|comum)(\/|$)/.test(k)) dados.delete(k);
const fechar = async (p) => {
  await p.evaluate(() => { document.querySelector('#v34-voltar')?.click(); document.querySelector('#close-session-arena-btn')?.click(); });
  await p.waitForTimeout(400);
  await p.evaluate(() => [...(document.querySelector('dialog[open]')?.querySelectorAll('button') || [])].find((b) => b.textContent === 'Salvar e finalizar')?.click());
  await ate(() => p.evaluate(() => !document.querySelector('iframe[data-v21]')));
};
const excluir = async (p) => {
  await fechar(p);
  await p.evaluate(() => document.querySelector('#delete-account-btn').click());
  await p.fill('dialog[open] input', 'excluir');
  await p.evaluate(() => document.querySelector('dialog[open] .arc-dialog-primary').click());
  return ate(() => p.evaluate(() => window.__contaApagada));
};
const sobrou = (uid) => [...dados].filter(([k, v]) => k.split('/').includes(uid) || v.ownerUid === uid || v.authorUid === uid).map(([k]) => k);
await passo('Jogador exclui a conta e não sobra nada dele na nuvem', async () => {
  if (!await excluir(jogador)) return false;
  await jogador.waitForTimeout(1500);
  const resto = [...sobrou('jogador'), ...await jogador.evaluate(() => Object.keys(localStorage).filter((k) => k.includes('jogador')))];
  if (resto.length) throw Error('sobrou ' + resto.join(', '));
});
await passo('Mestre exclui a mesa com cópia e restaura: as mídias das Cenas voltam', async () => {
  const midias = () => [...dados].filter(([k]) => k.includes('/arenaV21/cena-')).map(([k, v]) => k.split('/').pop() + v.src).sort().join();
  const antes = midias(), copias = () => [...dados.keys()].filter((k) => k.includes('/campanhasAtos/') && k.includes('~cena-')).length;
  if (cenasNaNuvem().length !== 4) return false;
  const orfa = `${base2}/arenaV21/cena-sobra`; dados.set(orfa, { kind: 'image', src: 'data:image/jpeg;base64,x' }); // de uma Cena que não existe mais
  await fechar(mestre);
  const botao = (t) => ate(() => mestre.evaluate((x) => { const b = [...(document.querySelector('dialog[open]')?.querySelectorAll('button') || [])].find((e) => e.textContent.trim() === x); b?.click(); return !!b; }, t));
  await mestre.evaluate((id) => { const b = document.createElement('button'); b.dataset.deleteMesa = id; document.body.append(b); b.click(); b.remove(); }, mid);
  // o painel pode pedir uma confirmação antes de oferecer a cópia
  if (!await ate(() => mestre.evaluate(() => { const l = [...(document.querySelector('dialog[open]')?.querySelectorAll('button') || [])], s = l.find((b) => b.textContent.trim() === 'Salvar e excluir'); if (s) { s.click(); return true; } l.find((b) => b.matches('.arc-dialog-primary'))?.click(); return false; }))) throw Error('sem cópia');
  if (!await ate(() => !dados.has(base2)) || cenasNaNuvem().length || copias() !== 4) throw Error('exclusão');
  await mestre.evaluate(() => document.querySelector('#recover-open').click());
  await ate(() => mestre.evaluate(() => { const b = [...document.querySelectorAll('#recover-list button')].find((e) => e.textContent === 'Restaurar'); b?.click(); return !!b; }));
  for (const v of ['2099-01-01', '20:00']) { await mestre.waitForSelector('dialog[open] input'); await mestre.fill('dialog[open] input', v); await mestre.evaluate(() => document.querySelector('dialog[open] .arc-dialog-primary').click()); await mestre.waitForTimeout(300); }
  return ate(() => midias() === antes);
});
await passo('Mestre exclui a conta e a mesa vai junto', async () => {
  dados.delete(`${base2.split('/mesas/')[0]}/presenca/visita`); // o sinal de outra conta, de um passo anterior, não sai com a do Mestre
  dados.set(`${base2.split('/mesas/')[0]}/cronicas/c1`, { authorUid: 'mestre', summary: 'x' });
  if (!await excluir(mestre)) return false;
  await mestre.waitForTimeout(1500);
  const resto = [...dados.keys(), ...await mestre.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(':mestre') || k.endsWith('_mestre')))];
  if (resto.length) throw Error('sobrou ' + resto.join(', '));
});
await passo('Jogador e Mestre se veem online, e quem se esconde some', async () => {
  dados.clear();
  const raiz = 'artifacts/default-app-id', mesa = `${raiz}/public/data/mesas/online1`, presenca = (u) => `${raiz}/public/data/presenca/${u}`;
  dados.set(mesa, { id: 'online1', name: 'Mesa online', model: 'x', theme: 'x', date: '2099-01-01', time: '20:00', gmName: 'Corvo', ownerUid: 'mestre4', started: false, updatedAt: 1, activityAt: { __ms: Date.now() } });
  dados.set(`${mesa}/pedidos/jogador4`, { uid: 'jogador4', name: 'Ana', status: 'aprovado', requestedAt: 1 });
  dados.set(`${raiz}/users/jogador4/estado/mesas`, { v: 1, m: { online1: true } });
  // o relógio da página anda quando o teste manda, para não esperar os minutos de verdade
  const M4 = await pessoa('mestre4'), J4 = await pessoa('jogador4'), V4 = await pessoa('visita4', true, true);
  for (const x of [M4, J4]) await x.ctx.addInitScript(() => { const d = Date.now; window.__adianta = 0; Date.now = () => d() + window.__adianta; });
  const m = await M4.abrir();
  if (!await ate(() => dados.has(presenca('mestre4')))) throw Error('o Mestre não gravou a hora');
  if (Object.keys(dados.get(presenca('mestre4'))).join() !== 'em') throw Error('gravou mais do que a hora');
  const j = await J4.abrir(), v = await V4.abrir(), selo = (p) => p.evaluate(() => !!document.querySelector('#mesas-grid .online'));
  if (!await ate(() => selo(j))) throw Error('o jogador não vê o Mestre online');
  if (!await ate(() => v.evaluate(() => document.querySelector('#mesas-grid')?.textContent.includes('Mesa online'))) || await selo(v)) throw Error('visitante');
  if ([...dados.keys()].some((k) => k.endsWith('/visita4'))) throw Error('visitante gravou presença');
  if (!await ate(() => dados.has(presenca('jogador4')))) throw Error('o jogador não gravou a hora');
  const jogadores = () => m.evaluate(() => { document.querySelector('[data-players-mesa]').click(); return !!document.querySelector('#players-list .online'); });
  if (!await ate(jogadores)) throw Error('o Mestre não vê o jogador online');
  if (!await m.evaluate(() => window.MesaPresenca.ver('jogador4'))) throw Error('MesaPresenca');
  // o jogador se esconde: a hora sai da nuvem, e a escolha vale depois de recarregar
  await j.evaluate(() => { document.querySelector('#open-registration-btn').click(); document.querySelector('#mostra-online').click(); });
  if (!await ate(() => !dados.has(presenca('jogador4')) && dados.get(`${raiz}/users/jogador4`)?.escondeOnline === true)) throw Error('não escondeu');
  await j.reload(); if (!await ate(() => j.evaluate(() => { const c = document.querySelector('#mostra-online'); return !!c && !c.disabled && !c.checked; }))) throw Error('esqueceu a escolha');
  await j.waitForTimeout(500); if (dados.has(presenca('jogador4'))) throw Error('voltou a aparecer sozinho');
  await m.evaluate(() => { window.__adianta = 6 * 60000; });
  if (await m.evaluate(() => window.MesaPresenca.ver('jogador4'))) throw Error('o Mestre ainda vê quem se escondeu');
  // sem sinal novo, o Mestre deixa de aparecer
  if (!await ate(() => selo(j))) throw Error('o selo sumiu cedo');
  await m.close(); await j.evaluate(() => { window.__adianta = 8 * 60000; });
  if (await j.evaluate(() => window.MesaPresenca.ver('mestre4'))) throw Error('continuou online depois de sair');
});
await passo('Dono do site corrige o nome e o preço de uma skin que já está na loja', async () => {
  dados.clear();
  const skin = 'artifacts/default-app-id/public/data/skins/teste';
  dados.set(skin, { active: true, creatorUid: 'x', skin: { schema: 'mesarcana.dice-skin', version: 1, name: 'Dado de teste', slug: 'teste', price: 5, ink: '#112233' } });
  const D = await pessoa('dono3', false), J = await pessoa('jogador3');
  await D.ctx.addInitScript((u) => { window.__nome = window.__uid; window.__uid = u; }, /DONO_UID='([^']+)'/.exec(await readFile('index.html', 'utf8'))[1]);
  const dono = await D.abrir(), jogador = await J.abrir();
  const carta = (p) => p.evaluate(() => document.querySelector('#skin-list [data-skin=teste]')?.innerText || '');
  for (const p of [dono, jogador]) {
    await p.waitForFunction(() => document.querySelector('.vitrine-ver'));
    await p.evaluate(() => document.querySelector('#vitrine-loja').click());
    if (!await ate(async () => (await carta(p)).includes('R$ 5,00'))) throw Error('loja sem a skin: ' + await carta(p));
  }
  if ((await carta(jogador)).includes('Editar nome')) throw Error('jogador vê Editar nome e preço');
  const abre = () => dono.click('#skin-list [data-skin=teste] button:text-is("Editar nome e preço")');
  const salva = async (nome, preco) => { await dono.fill('#skin-edita [name=nome]', nome); await dono.fill('#skin-edita [name=preco]', preco); await dono.click('#skin-edita [data-salvar]'); };
  const agora = () => { const { name, price } = dados.get(skin).skin; return name + ' ' + price; };
  await abre();
  for (const ruim of ['abc', '-3', '1,999']) {
    await salva('Dado de teste', ruim);
    if (!(await dono.textContent('#skin-edita [role=status]')).includes('Preço inválido') || agora() !== 'Dado de teste 5') throw Error(`aceitou "${ruim}"`);
  }
  await salva('Dragão Rubro', 'R$ 1.234,56'); if (!await ate(() => agora() === 'Dragão Rubro 1234.56')) throw Error('não gravou: ' + agora());
  await abre(); await salva('Dragão Rubro', '12,90'); if (!await ate(() => agora() === 'Dragão Rubro 12.9')) throw Error('não gravou: ' + agora());
  const d = dados.get(skin); if (d.skin.ink !== '#112233' || d.skin.slug !== 'teste' || d.creatorUid !== 'x' || d.active !== true) throw Error('mudou mais que nome e preço');
  if (!await ate(async () => { const c = await carta(jogador); return c.includes('R$ 12,90') && c.includes('Dragão Rubro'); })) throw Error('jogador não viu a mudança');
  await abre(); await salva('Dragão Rubro', '0'); await dono.click('.arc-dialog:not(#skin-edita) .arc-dialog-secondary'); await dono.waitForTimeout(150);
  if (agora() !== 'Dragão Rubro 12.9') throw Error('ficou gratuita sem confirmar');
  await dono.click('#skin-edita [data-salvar]'); await dono.click('.arc-dialog:not(#skin-edita) .arc-dialog-primary');
  return ate(() => agora() === 'Dragão Rubro 0');
});
await passo('O dado com efeito da vitrine para quando ninguém o vê, e a página traz só as crônicas recentes', async () => {
  const guardados = new Map(dados), raiz = 'artifacts/default-app-id/public/data/'; dados.clear();
  dados.set(raiz + 'skins/fogo', { active: true, creatorUid: 'x', skin: { schema: 'mesarcana.dice-skin', version: 1, name: 'Fogo', slug: 'fogo', price: 5, effect: 'fire', effectStrength: 75 } });
  for (let i = 0; i < 25; i++) dados.set(raiz + 'cronicas/c' + i, { title: 'Crônica ' + i, summary: 'x', authorUid: 'x', updatedAt: 1000 + i });
  const V = await pessoa('visita', false);
  await V.ctx.addInitScript(() => { window.__desenhos = 0; const c = CanvasRenderingContext2D.prototype.clearRect; CanvasRenderingContext2D.prototype.clearRect = function () { if (this.canvas.closest('#vitrine')) window.__desenhos++; return c.apply(this, arguments); }; });
  const p = await V.abrir(); await p.waitForSelector('.vitrine-dado canvas', { state: 'attached' });
  const conta = async () => { await p.waitForTimeout(400); await p.evaluate(() => { window.__desenhos = 0; }); await p.waitForTimeout(700); return p.evaluate(() => window.__desenhos); };
  await p.evaluate(() => document.querySelector('#vitrine').scrollIntoView({ block: 'center' }));
  if (!await conta()) throw Error('não anima à vista');
  await p.evaluate(() => document.querySelector('#skin-modal').classList.add('open')); if (await conta()) throw Error('anima atrás da loja');
  await p.evaluate(() => document.querySelector('#skin-modal').classList.remove('open')); if (!await conta()) throw Error('não voltou ao fechar a loja');
  await p.evaluate(() => document.querySelector('#vitrine-face-loja').classList.add('fora')); if (await conta()) throw Error('anima atrás do aviso');
  await p.evaluate(() => { document.querySelector('#vitrine-face-loja').classList.remove('fora'); const d = document.createElement('div'); d.id = 'cobre'; document.body.append(d); });
  await p.evaluate(() => { document.onclick = (e) => { if (e.target.id === 'cobre') e.target.requestFullscreen(); }; Object.assign(document.querySelector('#cobre').style, { position: 'fixed', inset: 0, zIndex: 9999 }); });
  await p.click('#cobre'); if (!await ate(() => p.evaluate(() => !!document.fullscreenElement))) throw Error('sem tela cheia');
  if (await conta()) throw Error('anima atrás da tela cheia');
  await p.evaluate(() => { document.querySelector('#cobre').remove(); });
  const cartas = () => p.evaluate(() => document.querySelectorAll('#chronicles-grid .chronicle-card').length);
  if (await cartas() !== 20) throw Error(await cartas() + ' crônicas de início');
  await p.evaluate(() => document.querySelector('#cronicas-mais-btn').click());
  const ok = await ate(async () => await cartas() === 25 && await p.evaluate(() => document.querySelector('#cronicas-mais').hidden));
  await V.ctx.close(); dados.clear(); guardados.forEach((v, k) => dados.set(k, v)); return ok;
});
await passo('A pedra do topo acende, vibra e apaga com o dono do site, e para com a arena aberta', async () => {
  dados.clear();
  const D = await pessoa('dono', false), V = await pessoa('visita', false, true), J2 = await pessoa('outro', false);
  await D.ctx.addInitScript((u) => { window.__nome = window.__uid; window.__uid = u; }, /DONO_UID='([^']+)'/.exec(await readFile('index.html', 'utf8'))[1]);
  // anota a ordem das cenas que entram na página
  await V.ctx.addInitScript(() => { window.__cenas = []; new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((n) => { if (n.dataset?.cena) window.__cenas.push(n.dataset.cena); }))).observe(document, { childList: true, subtree: true }); });
  await V.ctx.clock.install();
  const visita = await V.abrir(); await visita.setViewportSize({ width: 1440, height: 800 });
  // a primeira busca da vibração falha: a pedra espera e tenta de novo, sem acender e cortar para o repouso
  let falhas = 0; await visita.route('**/mar/runa/online.webp*', (r) => (falhas++ ? r.fallback() : r.fulfill({ status: 404, body: '' })));
  const baixados = []; visita.on('request', (r) => { if (/mar\/runa\/(acende|online|apaga)/.test(r.url())) baixados.push(r.url()); });
  const anda = (s) => visita.clock.runFor(s * 1000), cenas = () => visita.evaluate(() => window.__cenas.join()), agora = () => visita.evaluate(() => [...document.querySelectorAll('.pedra-anima')].map((n) => n.dataset.cena).join());
  const chega = (f) => ate(async () => { await anda(1); return f(); });
  await J2.abrir(); await anda(30); if (await cenas() || baixados.length) throw Error('acendeu ou baixou animação sem o dono');
  if (acha('/presenca/dono')) throw Error('outra conta marcou presença');
  await D.abrir(); if (!await ate(() => acha('/presenca/dono'))) throw Error('o dono não marcou presença');
  await D.ctx.close();
  if (!await chega(async () => await agora() === 'online') || await cenas() !== 'acende,online') throw Error('ao entrar: ' + await cenas());
  await anda(20); if (await cenas() !== 'acende,online') throw Error('não ficou vibrando: ' + await cenas());
  await visita.evaluate(() => { const f = document.createElement('iframe'); f.setAttribute('data-v21', ''); f.id = 'falsa'; document.body.append(f); });
  await anda(30); if (await agora()) throw Error('animou atrás da arena');
  await visita.evaluate(() => document.querySelector('#falsa').remove());
  if (!await chega(async () => await agora() === 'online') || await cenas() !== 'acende,online,online') throw Error('ao fechar a arena: ' + await cenas());
  await anda(8 * 60); if (!await chega(async () => !await agora()) || await cenas() !== 'acende,online,online,apaga') throw Error('ao sair: ' + await cenas());
  await V.ctx.close(); await J2.ctx.close();
});
await passo('Dono do site publica um aviso, e a vitrine alterna loja e avisos a cada 30 segundos', async () => {
  dados.clear();
  dados.set('artifacts/default-app-id/public/data/skins/teste', { active: true, creatorUid: 'x', skin: { schema: 'mesarcana.dice-skin', version: 1, name: 'Dado de teste', slug: 'teste', price: 5 } });
  const D = await pessoa('dono', false), V = await pessoa('visita', false, true);
  await D.ctx.addInitScript((u) => { window.__nome = window.__uid; window.__uid = u; }, /DONO_UID='([^']+)'/.exec(await readFile('index.html', 'utf8'))[1]);
  await V.ctx.clock.install();
  const dono = await D.abrir(), visita = await V.abrir();
  const mostra = () => visita.evaluate(() => { const f = [...document.querySelectorAll('.vitrine-face:not(.fora):not([hidden])')]; return f.length === 1 ? f[0].querySelector('h3').textContent : f.length + ' faces'; });
  const vira = (t) => ate(async () => (await mostra()) === t, 3000), espera = (s) => visita.clock.runFor(s * 1000);
  const loja = 'Dados da Loja Arcana', launcher = 'Hospede a arena no seu computador';
  await visita.clock.runFor(3000); // carrega a loja e os avisos
  if (!await ate(async () => { await espera(1); return visita.evaluate(() => document.querySelectorAll('.vitrine-item').length === 1); })) throw Error('loja vazia');
  await visita.evaluate(() => document.querySelector('#vitrine').click()); // zera a contagem
  if (!await vira(loja)) throw Error('não começou pela loja: ' + await mostra());
  await espera(28); if (!await vira(loja)) throw Error('trocou cedo demais');
  await espera(3); if (!await vira(launcher)) throw Error('não mostrou o aviso: ' + await mostra());
  await espera(30); if (!await vira(loja)) throw Error('não voltou à loja: ' + await mostra());
  if (await visita.evaluate(() => getComputedStyle(document.querySelector('#painel-nav')).display !== 'none')) throw Error('visitante vê o Painel do site');
  await dono.waitForFunction(() => document.querySelector('#painel-nav')?.offsetWidth);
  await dono.click('#painel-nav'); await dono.click('#painel-abas [data-aba=avisos]');
  await dono.fill('#painel-avisos [name=titulo]', 'Sessão aberta <b>sábado</b>'); await dono.fill('#painel-avisos [name=texto]', 'Venha jogar.'); await dono.fill('#painel-avisos [name=link]', 'http://inseguro.example');
  await dono.click('#painel-avisos [data-enviar]');
  if (!await ate(() => dono.evaluate(() => document.querySelector('#painel-avisos [role=status]').textContent.includes('https://')))) throw Error('aceitou link sem https');
  await dono.fill('#painel-avisos [name=link]', ''); await dono.click('#painel-avisos [data-enviar]');
  if (!await ate(() => [...dados].some(([k, v]) => k.includes('/avisos/') && v.titulo.startsWith('Sessão aberta')))) throw Error('não gravou');
  await espera(1); await visita.waitForTimeout(300);
  await visita.click('#vitrine-troca [data-face=aviso]'); await visita.mouse.move(0, 0);
  if (!await vira('Sessão aberta <b>sábado</b>')) throw Error('aviso novo não chegou: ' + await mostra());
  await dono.evaluate(() => [...document.querySelectorAll('.avisos-lista>div')].find((d) => d.textContent.includes('Hospede')).querySelectorAll('button')[1].click());
  if (!await ate(() => acha('/avisos/launcher')?.ativo === false)) throw Error('não ocultou o aviso do launcher');
  await espera(30); if (!await vira(loja)) throw Error('não voltou à loja depois do aviso novo');
  await espera(30); if (!await vira('Sessão aberta <b>sábado</b>')) throw Error('aviso oculto continuou: ' + await mostra());
  await visita.evaluate(() => document.querySelector('#vitrine-troca [data-face=parar]').click());
  await espera(90); return vira('Sessão aberta <b>sábado</b>');
});
await passo('Dono cria um código de presente, e o jogador resgata o dado uma vez só', async () => {
  dados.clear();
  dados.set('artifacts/default-app-id/public/data/skins/legacy', { active: false, creatorUid: 'x', skin: { schema: 'mesarcana.dice-skin', version: 1, name: 'Dado Legacy', slug: 'legacy', price: 5 } });
  const D = await pessoa('dono2', false), N = await pessoa('novato');
  await D.ctx.addInitScript((u) => { window.__nome = window.__uid; window.__uid = u; }, /DONO_UID='([^']+)'/.exec(await readFile('index.html', 'utf8'))[1]);
  const dono = await D.abrir(), novato = await N.abrir();
  await dono.waitForFunction(() => document.querySelector('#painel-nav')?.offsetWidth);
  await dono.click('#painel-nav'); await dono.click('#painel-abas [data-aba=presentes]');
  await dono.waitForFunction(() => document.querySelector('#painel-presentes [name=skin]').value === 'legacy');
  await dono.fill('#painel-presentes [name=limite]', '1'); await dono.click('#painel-presentes [data-criar]');
  if (!await ate(() => dono.evaluate(() => !!document.querySelector('.presente-codigo')))) throw Error('código não apareceu');
  const codigo = await dono.textContent('.presente-codigo');
  if (!/^LEGACY-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(codigo)) throw Error('código ' + codigo);
  if (await novato.evaluate(() => getComputedStyle(document.querySelector('#painel-nav')).display !== 'none')) throw Error('jogador vê o Painel do site');
  const tenta = async (t, resposta) => {
    await novato.fill('#presente-codigo', t); await novato.click('#presente-enviar');
    if (!await ate(() => novato.evaluate((x) => document.querySelector('#presente-aviso').textContent.includes(x), resposta), 4000)) throw Error(`${t}: ${await novato.textContent('#presente-aviso')}`);
  };
  await novato.waitForSelector('#skin-list', { state: 'attached' }); await novato.evaluate(() => document.querySelector('#vitrine-presente').click());
  await novato.waitForFunction(() => document.querySelector('#skin-account').textContent.includes('novato'));
  await tenta('LEGACY-ZZZZ-ZZZZ', 'não existe');
  await tenta(' ' + codigo.toLowerCase().replaceAll('-', ' ') + ' ', 'Presente resgatado! Dado Legacy');
  if (!dados.has('artifacts/default-app-id/users/novato/skinLicenses/legacy')) throw Error('sem licença');
  if (!await ate(() => novato.evaluate(() => !!document.querySelector('#skin-list [data-skin=legacy]')))) throw Error('não está em Minhas skins');
  await tenta(codigo, 'já usou');
  return ate(() => dono.evaluate(() => document.querySelector('.avisos-lista').textContent.includes('usado por 1 de 1')));
});
await passo('Trocar de aba no painel guarda o texto, e o criador vê só Publicar dados', async () => {
  dados.clear();
  dados.set('artifacts/default-app-id/builders/criador', { active: true });
  const D = await pessoa('dono3', false), C = await pessoa('criador');
  await D.ctx.addInitScript((u) => { window.__nome = window.__uid; window.__uid = u; }, /DONO_UID='([^']+)'/.exec(await readFile('index.html', 'utf8'))[1]);
  const dono = await D.abrir(), criador = await C.abrir();
  const ve = (p, s) => p.evaluate((x) => !!document.querySelector(x)?.offsetWidth, s);
  await dono.waitForFunction(() => document.querySelector('#painel-nav')?.offsetWidth); await dono.click('#painel-nav');
  if (!await ve(dono, '#skin-json')) throw Error('o painel não abriu nos dados');
  await dono.click('#painel-abas [data-aba=avisos]'); await dono.fill('#painel-avisos [name=titulo]', 'Pela metade');
  if (await ve(dono, '#skin-json')) throw Error('os dados continuaram na aba de avisos');
  await dono.click('#painel-abas [data-aba=presentes]'); await dono.click('#painel-abas [data-aba=avisos]');
  if (await dono.inputValue('#painel-avisos [name=titulo]') !== 'Pela metade') throw Error('perdeu o texto');
  await dono.click('#skin-close'); if (await dono.$('#painel-avisos')) throw Error('fechar deixou a aba montada');
  await criador.waitForFunction(() => document.querySelector('#painel-nav')?.offsetWidth);
  if (await criador.textContent('#painel-nav') !== 'Publicar dados') throw Error('nome errado para o criador');
  await criador.click('#painel-nav');
  return await ve(criador, '#skin-json') && !await ve(criador, '#painel-abas');
});
await passo('Até 3 mesas por conta, todas preparadas, e uma sessão aberta por vez', async () => {
  const L = await pessoa('limite', false), p = await L.abrir(); await p.waitForTimeout(600);
  const minhas = () => [...dados].filter(([k, v]) => /\/mesas\/[^/]+$/.test(k) && v.ownerUid === 'limite');
  const criar = async (nome) => { await p.evaluate(() => document.querySelector('#mesas-create-btn').click()); await p.fill('#mesa-form-name', nome); await p.evaluate(() => document.querySelector('#mesa-form').requestSubmit()); };
  for (const [i, n] of ['Um', 'Dois', 'Tres'].entries()) { await criar(n); if (!await ate(() => minhas().length === i + 1)) throw Error('não criou ' + n); await p.waitForTimeout(300); }
  await p.evaluate(() => document.querySelector('#mesas-create-btn').click()); await p.waitForTimeout(300);
  if (await p.evaluate(() => document.querySelector('#mesa-modal').classList.contains('open'))) throw Error('deixou criar a quarta');
  const id = (n) => minhas().find(([, v]) => v.name === n)[1].id, abertas = () => minhas().filter(([, v]) => v.started).map(([, v]) => v.name).join();
  const abrir = (n) => p.evaluate((m) => { const b = document.createElement('button'); b.dataset.startMesa = m; document.body.append(b); b.click(); b.remove(); }, id(n));
  await abrir('Um'); if (!await ate(() => abertas() === 'Um')) throw Error('não abriu a primeira');
  await arena(p); await abrir('Dois'); await p.waitForSelector('dialog[open] .arc-dialog-primary');
  if (abertas() !== 'Um') throw Error('trocou sem perguntar');
  await p.click('dialog[open] .arc-dialog-primary'); if (!await ate(() => abertas() === 'Dois')) throw Error('abertas: ' + abertas());
  const lim = acha('/users/limite/limites/mesas');
  // a encerrada sai da lista principal, mas continua em Encerradas e na aba Mestre
  await arena(p); const naLista = (f, n) => p.evaluate(([x, t]) => { document.querySelector(`[data-mesa-filter="${x}"]`).click(); return [...document.querySelectorAll('#mesas-grid h3')].some((h) => h.textContent === t); }, [f, n]);
  if (await naLista('all', 'Um') || !await naLista('all', 'Tres')) throw Error('lista principal errada');
  if (!await naLista('ended', 'Um') || await naLista('ended', 'Tres')) throw Error('filtro Encerradas errado');
  await p.evaluate(() => document.querySelector('.nav-tab-btn[data-tab="mestre"]').click());
  if (!await ate(() => p.evaluate(() => document.querySelector('#panel-mestre').textContent.includes('Um')))) throw Error('sumiu da aba Mestre');
  await L.ctx.close();
  return lim.mesas.length === 3 && lim.aberta === id('Dois');
});
await passo('No celular, a barra de navegação fica no pé da tela no hub, em Fichas, no bestiário e na Arena', async () => {
  const B = await pessoa('barra'), p = await B.abrir(); await p.waitForTimeout(400);
  const noPe = (q, sel) => q.evaluate((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return !!r?.height && Math.abs(r.bottom - innerHeight) < 2 && r.top > innerHeight - 90; }, sel);
  if (!await noPe(p, '.nav-cluster')) throw Error('hub');
  for (const [pg, nome, aba] of [['fichas.html', 'Mestre', 'mestre'], ['bestiario.html', 'Livros', 'arquivo']]) {
    await p.goto(base + pg); if (!await ate(() => noPe(p, '.barra-celular'))) throw Error(pg);
    await p.click(`.barra-celular a:has-text("${nome}")`);
    if (!await ate(() => p.evaluate((t) => document.querySelector('.nav-tab-btn.active')?.dataset.tab === t, aba))) throw Error(nome);
  }
  await p.goto(base + 'fichas.html'); await p.click('.barra-celular a:has-text("Loja")');
  if (!await ate(() => p.evaluate(() => !!document.querySelector('#skin-modal.open')))) throw Error('loja');
  await p.goto(base + 'arena.html'); if (!await ate(() => noPe(p, 'nav.ribbon'))) throw Error('arena');
  // o painel de ações fica inteiro acima da fila de botões
  const ok = await p.evaluate(() => document.querySelector('#actions').getBoundingClientRect().bottom <= document.querySelector('nav.ribbon').getBoundingClientRect().top);
  await B.ctx.close(); return ok;
});
await passo('O bestiário abre pelos Livros e volta para eles', async () => {
  const p = await M.abrir(); await p.click('.nav-cluster [data-tab=arquivo]'); await p.click('#livro-bestiario');
  await p.waitForSelector('#back-link'); await p.click('#back-link');
  return ate(() => p.evaluate(() => !!document.querySelector('#livro-bestiario')?.offsetWidth));
});
for (const e of new Set(erros)) { falhas++; console.log('✗ erro de script: ' + e); }
await browser.close(); server.close();
process.exit(falhas ? 1 : 0);
