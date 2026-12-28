// O que a página do MesArcana enxerga do computador: só isto. Nada de caminhos, comandos ou outros arquivos.
const { contextBridge, ipcRenderer } = require('electron');
const pede = (acao, ...a) => ipcRenderer.invoke('mesarcana', acao, a);
contextBridge.exposeInMainWorld('MesArcanaLauncher', {
  versao: () => pede('versao'),
  entrar: () => pede('entrar'),
  codigoLogin: () => pede('codigoLogin'),
  mostrarPasta: () => pede('mostrarPasta'),
  escolherPasta: () => pede('escolherPasta'),
  existe: (id) => pede('existe', id),
  criar: (nome) => pede('criar', nome),
  copiar: (id) => pede('copiar', id),
  listar: (id) => pede('listar', id),
  ler: (id, nome) => pede('ler', id, nome),
  gravar: (id, nome, dados) => pede('gravar', id, nome, dados),
  apagar: (id, nome) => pede('apagar', id, nome),
});
