// Versão nova é obrigatória: baixa, instala e reabre antes de o site aparecer.
const fs = require('node:fs');
const path = require('node:path');

const ESPERA = 10000;
const prazo = (p, ms) => { let t; return Promise.race([p, new Promise((_ok, no) => { t = setTimeout(no, ms, Error('demorou demais')); })]).finally(() => clearTimeout(t)); };

// true: pode abrir o site. false: há versão nova e ela ainda não entrou.
// Sem resposta sobre a versão, o site abre: uma falha do GitHub não pode impedir a sessão.
async function atualizar({ app, mostra, atualizador, espera = ESPERA }) {
  if (!atualizador) {
    if (!app.isPackaged) return true;
    atualizador = require('electron-updater').autoUpdater;
  }
  Object.assign(atualizador, { autoDownload: false, autoInstallOnAppQuit: false, allowDowngrade: false, disableDifferentialDownload: true });
  if (!atualizador.listenerCount('error')) atualizador.on('error', (e) => console.warn('MesArcana atualização:', e));
  let nova;
  try {
    const r = await prazo(atualizador.checkForUpdates(), espera);
    if (!r?.isUpdateAvailable) return true;
    nova = r.updateInfo.version;
  } catch (e) { console.warn('MesArcana atualização:', e); return true; }

  // se esta versão já foi instalada sozinha e o launcher continua antigo, repetir só faria abrir e fechar sem fim
  const marca = path.join(app.getPath('userData'), 'atualizacao.json');
  let tentada = '';
  try { tentada = JSON.parse(fs.readFileSync(marca, 'utf8')).versao; } catch { /* nenhuma tentativa */ }
  if (tentada === nova) {
    fs.rmSync(marca, { force: true }); // o F5 tenta de novo
    mostra('falhou', `A versão ${nova} não conseguiu se instalar sozinha.`);
    return false;
  }
  const progresso = (p) => mostra('baixando', `Baixando a versão ${nova}: ${Math.floor(p.percent)}%`);
  atualizador.on('download-progress', progresso);
  try {
    mostra('baixando', `Baixando a versão ${nova}: 0%`);
    await atualizador.downloadUpdate();
    mostra('instalando', `Instalando a versão ${nova}. O launcher vai fechar e abrir sozinho.`);
    fs.writeFileSync(marca, JSON.stringify({ versao: nova }));
    let erro = null; const falhou = (e) => { erro = e || Error('instalador'); };
    atualizador.once('error', falhou);
    try { atualizador.quitAndInstall(true, true); } finally { atualizador.off('error', falhou); }
    if (erro) throw erro;
  } catch (e) {
    console.warn('MesArcana atualização:', e);
    mostra('falhou', `Saiu a versão ${nova}, mas não deu para instalar.`);
  } finally { atualizador.off('download-progress', progresso); }
  return false;
}
module.exports = { atualizar };
