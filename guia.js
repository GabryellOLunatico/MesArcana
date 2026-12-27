/* MesArcana · guia da primeira sessão, na arena (arena.html).
   O painel principal diz em que passo o Mestre está (host:guia) e recebe os toques (v36:guia).
   Passos: 2 mapa, 3 convite, 4 iniciar, 5 sessão aberta. 0 esconde. */
(() => {
  if (window.parent === window || window.name !== 'arena-v18') return;
  const caixa = document.createElement('section');
  caixa.id = 'guia36'; caixa.hidden = true; caixa.setAttribute('aria-label', 'Guia da primeira sessão'); document.body.append(caixa);
  const PASSOS = {
    2: ['Passo 2 de 4 · Monte o mapa', 'Ponha uma imagem sua ou fique com este mapa.', [['usar-mapa', 'Pôr minha imagem'], ['usar-inimigo', 'Pôr inimigo'], ['mapa-pronto', 'Mapa pronto', 1]]],
    3: ['Passo 3 de 4 · Convide', 'Mande o link para os jogadores.', [['convite-depois', 'Depois'], ['convidar', 'Convidar', 1]]],
    4: ['Passo 4 de 4 · Comece', 'Os jogadores passam a ver este mapa.', [['convidar', 'Convidar mais'], ['iniciar', 'Iniciar sessão', 1]]],
    5: ['A sessão começou!', 'Os personagens aparecem quando os jogadores entram. Para lutar, toque em Combate, no alto.', [['fechar', 'Entendi', 1]]]
  };
  addEventListener('message', (e) => {
    if (e.source !== parent || e.origin !== location.origin || e.data?.t !== 'host:guia') return;
    const p = PASSOS[e.data.passo]; caixa.hidden = !p; if (!p) return;
    caixa.innerHTML = '<div><b>' + p[0] + '</b>' + (e.data.passo === 5 ? '' : '<button type="button" data-g36="fechar" aria-label="Fechar o guia">✕</button>') + '</div><p>' + p[1] + '</p><nav>' + p[2].map(([a, t, forte]) => '<button type="button" data-g36="' + a + '"' + (forte ? ' class="forte36"' : '') + '>' + t + '</button>').join('') + '</nav>';
  });
  caixa.addEventListener('click', (e) => {
    const acao = e.target.closest('[data-g36]')?.dataset.g36; if (!acao) return;
    if (acao === 'usar-mapa') return openMap25();
    if (acao === 'usar-inimigo') { npcNext18 = false; return enemy18(-1); }
    parent.postMessage({ t: 'v36:guia', acao }, location.origin === 'null' ? '*' : location.origin);
  });
})();
