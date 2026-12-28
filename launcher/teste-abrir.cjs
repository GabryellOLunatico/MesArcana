// Abre o launcher sem nenhuma ferramenta de teste ligada, no site publicado, e sai quando a página termina de carregar.
const { app } = require('electron');
app.on('browser-window-created', (_e, w) => w.webContents.on('did-finish-load', () => { const u = w.webContents.getURL(); setTimeout(() => { process.stdout.write('ABRIU ' + u + '\n'); app.quit(); }, 1500); }));
require('./main.js');
