// Launcher do Mestre: uma janela com o site do MesArcana e uma pasta do computador para a biblioteca da campanha.
const { app, BrowserWindow, Menu, dialog, ipcMain, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { Biblioteca } = require('./biblioteca.js');
const { pedirLogin } = require('./login.js');
const { atualizar } = require('./atualizar.js');

// Os testes abrem uma cópia local do site; o programa instalado só abre o endereço oficial.
const SITE = (!app.isPackaged && process.env.MESARCANA_SITE) || 'https://mesarcana.github.io/MesArcana/';
if (!app.isPackaged && process.env.MESARCANA_DADOS) app.setPath('userData', process.env.MESARCANA_DADOS);
const doSite = (url) => { try { const u = new URL(url), s = new URL(SITE); return u.origin === s.origin && u.pathname.startsWith(s.pathname); } catch { return false; } };

let janela = null, biblioteca = null, login = null;
const configArquivo = () => path.join(app.getPath('userData'), 'launcher.json');
const pastaPadrao = () => (!app.isPackaged && process.env.MESARCANA_PASTA) || path.join(app.getPath('documents'), 'MesArcana');
function lerPasta() { try { const p = JSON.parse(fs.readFileSync(configArquivo(), 'utf8')).pasta; if (typeof p === 'string' && path.isAbsolute(p)) return p; } catch { /* primeira vez */ } return pastaPadrao(); }
function usarPasta(p) { fs.mkdirSync(p, { recursive: true }); biblioteca = new Biblioteca(p); }
const abrirFora = (url) => { if (/^https:\/\//i.test(url) || (!app.isPackaged && doSite(url))) shell.openExternal(url); };

const acoes = {
  versao: () => ({ versao: app.getVersion(), pasta: biblioteca.raiz }),
  async entrar() {
    login?.cancelar();
    const meu = login = pedirLogin({ site: SITE, abrir: abrirFora });
    try { return await meu.fim; } finally { if (login === meu) login = null; if (janela?.isMinimized()) janela.restore(); janela?.focus(); }
  },
  codigoLogin: () => login?.codigo || '',
  mostrarPasta: () => shell.openPath(biblioteca.raiz).then(() => true),
  async escolherPasta() {
    const r = await dialog.showOpenDialog(janela, { title: 'Escolha a pasta das campanhas', defaultPath: biblioteca.raiz, properties: ['openDirectory', 'createDirectory'] });
    if (r.canceled || !r.filePaths[0]) return null;
    await biblioteca.tudoGravado();
    usarPasta(r.filePaths[0]);
    fs.writeFileSync(configArquivo(), JSON.stringify({ pasta: r.filePaths[0] }));
    return biblioteca.raiz;
  },
  existe: (id) => biblioteca.existe(id),
  criar: (nome) => biblioteca.criar(nome),
  copiar: (id) => biblioteca.copiar(id),
  listar: (id) => biblioteca.listar(id),
  ler: (id, nome) => biblioteca.ler(id, nome),
  gravar: async (id, nome, dados) => { await biblioteca.gravar(id, nome, dados); return true; },
  apagar: async (id, nome) => { await biblioteca.apagar(id, nome); return true; },
};
ipcMain.handle('mesarcana', (e, acao, a) => {
  // só a página principal do site fala com o computador: nem quadros internos, nem outra janela, nem outro endereço
  if (!janela || e.sender !== janela.webContents || e.senderFrame !== janela.webContents.mainFrame || !doSite(e.senderFrame.url)) throw Error('Recusado');
  if (!Object.hasOwn(acoes, acao) || !Array.isArray(a)) throw Error('Recusado');
  return acoes[acao](...a);
});

const PERMITE = new Set(['fullscreen', 'clipboard-read', 'clipboard-sanitized-write', 'screen-wake-lock']);
app.on('web-contents-created', (_e, c) => {
  c.on('will-navigate', (e, url) => { if (!doSite(url)) { e.preventDefault(); abrirFora(url); } });
  c.on('will-redirect', (e) => { if (e.isMainFrame && !doSite(e.url)) e.preventDefault(); });
  c.on('will-attach-webview', (e) => e.preventDefault());
  c.setWindowOpenHandler(({ url }) => {
    if (doSite(url)) return { action: 'allow', overrideBrowserWindowOptions: { autoHideMenuBar: true, webPreferences: { preload: undefined, contextIsolation: true, sandbox: true, nodeIntegration: false } } };
    abrirFora(url); return { action: 'deny' };
  });
  c.on('will-prevent-unload', (e) => {
    const r = dialog.showMessageBoxSync(BrowserWindow.fromWebContents(c), { type: 'warning', message: 'Há mudanças ainda não salvas. Sair mesmo assim?', buttons: ['Ficar', 'Sair'], defaultId: 0, cancelId: 0 });
    if (r === 1) e.preventDefault();
  });
});

// O site só abre depois de conferir a versão. Com versão nova, ela é instalada antes; no meio da sessão, nada é interrompido.
let conferida = false, conferindo = false;
async function abrirSite() {
  if (conferindo) return;
  if (conferida) return janela?.loadURL(SITE);
  conferindo = true;
  try {
    await janela.loadFile(path.join(__dirname, 'atualizar.html'));
    const mostra = (estado, texto) => janela?.webContents.executeJavaScript(`mostra(${JSON.stringify(estado)}, ${JSON.stringify(texto)})`).catch(() => {});
    conferida = await atualizar({ app, mostra });
    if (conferida) janela?.loadURL(SITE);
  } catch (e) { console.warn('MesArcana atualização:', e); } finally { conferindo = false; }
}

function abrirJanela() {
  janela = new BrowserWindow({
    width: 1280, height: 800, minWidth: 900, minHeight: 600, backgroundColor: '#09090b', autoHideMenuBar: true, title: 'MesArcana',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false,
      backgroundThrottling: false, // com a janela minimizada, as jogadas continuam sendo resolvidas
    },
  });
  const s = janela.webContents.session;
  s.setPermissionRequestHandler((wc, p, ok) => ok(PERMITE.has(p) && doSite(wc?.getURL() || '')));
  s.setPermissionCheckHandler((wc, p) => PERMITE.has(p) && doSite(wc?.getURL() || ''));
  janela.webContents.on('did-fail-load', (_e, codigo, _d, _u, principal) => { if (principal && codigo !== -3) janela?.loadFile(path.join(__dirname, 'erro.html')); });
  janela.webContents.on('did-navigate', (_e, url, http) => { if (http >= 400 && doSite(url)) janela?.loadFile(path.join(__dirname, 'erro.html')); });
  janela.on('closed', () => { login?.cancelar(); janela = null; });
  if (!app.isPackaged && process.env.MESARCANA_PARADO) janela.loadURL('about:blank'); // o teste ainda vai trocar a rede
  else abrirSite();
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (janela?.isMinimized()) janela.restore(); janela?.focus(); });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(Menu.buildFromTemplate([{ label: 'MesArcana', submenu: [
      { label: 'Recarregar', accelerator: 'F5', click: () => abrirSite() },
      { label: 'Tela cheia', role: 'togglefullscreen' }, { label: 'Aumentar', role: 'zoomIn' }, { label: 'Diminuir', role: 'zoomOut' },
      { type: 'separator' }, { label: 'Sair', role: 'quit' }] }, { label: 'Editar', role: 'editMenu' }]));
    try { usarPasta(lerPasta()); } catch { usarPasta(pastaPadrao()); }
    abrirJanela();
  });
  app.on('window-all-closed', () => app.quit());
  let gravado = false; // fechar o programa espera o último arquivo
  app.on('before-quit', (e) => { if (gravado || !biblioteca) return; e.preventDefault(); biblioteca.tudoGravado().then(() => { gravado = true; app.quit(); }); });
}
