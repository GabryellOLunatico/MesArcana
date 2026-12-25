/* MesArcana · botão "Reportar bug" (data-bug), usado por index.html, fichas.html e arena.html.
   Os relatos ficam no Firestore em artifacts/{appId}/public/data/bugs, sem nome nem conta de quem enviou.
   A arena não tem Firebase próprio: dentro do hub ela envia pela página de fora. */
(() => {
  const FB = 'https://www.gstatic.com/firebasejs/11.6.1/firebase-';
  const APP_ID = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
  const MAX = 2000, ESPERA = 12000;
  const PAGINA = { 'fichas.html': 'Fichas', 'arena.html': 'Arena' }[location.pathname.split('/').pop()] || 'Mesas';

  /* Últimos erros de script desta página: ajudam a achar a causa. */
  const erros = [];
  function guardarErro(msg, arquivo, linha) {
    const onde = arquivo ? ` (${String(arquivo).split(/[?#]/)[0].split('/').pop() || 'página'}:${linha || 0})` : '';
    erros.push((String(msg).slice(0, 200) + onde));
    if (erros.length > 5) erros.shift();
  }
  window.addEventListener('error', (e) => { if (e.message) guardarErro(e.message, e.filename, e.lineno); });
  window.addEventListener('unhandledrejection', (e) => guardarErro(e.reason?.message || e.reason || 'promessa rejeitada'));

  /* ── Nuvem ── */
  async function nuvem() {
    const [A, U, F] = await Promise.all(['app', 'auth', 'firestore'].map((m) => import(`${FB}${m}.js`)));
    const app = A.getApp(), auth = U.getAuth(app), db = F.getFirestore(app);
    await auth.authStateReady();
    const google = auth.currentUser?.providerData.some((p) => p.providerId === 'google.com');
    return { F, logado: Boolean(google), col: F.collection(db, 'artifacts', APP_ID, 'public', 'data', 'bugs') };
  }
  const api = {
    logado: async () => (await nuvem()).logado,
    enviar: async (relato) => {
      const { F, col } = await nuvem();
      await F.addDoc(col, { ...relato, status: 'novo', criadoEm: F.serverTimestamp() });
    },
    listar: async () => {
      const { F, col } = await nuvem();
      const s = await F.getDocs(F.query(col, F.orderBy('criadoEm', 'desc'), F.limit(200)));
      return s.docs.map((d) => ({ id: d.id, ...d.data() }));
    },
    marcar: async (id, status) => { const { F, col } = await nuvem(); await F.updateDoc(F.doc(col, id), { status }); },
    dono: () => false // o hub troca esta função: só o dono do site vê a lista
  };
  window.MesaBug = api;

  function hospedeira() {
    if (window.parent === window) return null;
    try { return window.parent.MesaBug || null; } catch (e) { return null; }
  }
  const naArena = () => document.body.classList.contains('arena-orn');
  const ponte = () => (naArena() ? hospedeira() : api);

  function explicar(e) {
    if (e?.code === 'permission-denied') return 'A nuvem recusou o relato. Seu texto continua aqui; tente de novo mais tarde.';
    return 'Não deu para enviar. Confira a internet e tente de novo; seu texto continua aqui.';
  }

  /* ── Janela ── */
  const CSS = `
.bug-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px}
.bug-btn svg{width:16px;height:16px;flex:none}
.bug-dlg{box-sizing:border-box;width:min(480px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;margin:auto;padding:22px;color:#eee;background:#141216;border:1px solid #a98546;border-radius:12px;box-shadow:0 18px 70px #000b;font:14px/1.5 Inter,system-ui,sans-serif;text-align:left}
.bug-dlg::backdrop{background:#000b}
.bug-dlg h2{margin:0 0 6px;font:700 18px/1.3 Cinzel,Georgia,serif;color:#dfbd78}
.bug-dlg p{margin:0 0 12px}
.bug-dlg label{display:block;margin:0 0 6px;font-weight:600;font-size:14px;color:#eee}
.bug-dlg textarea{box-sizing:border-box;display:block;width:100%;min-height:130px;resize:vertical;padding:10px;font:16px/1.45 Inter,system-ui,sans-serif;color:#eee;background:#09090b;border:1px solid #a98546;border-radius:6px}
.bug-dlg .bug-nota{margin:8px 0 14px;font-size:12.5px;color:#b4b4be}
.bug-dlg .bug-aviso{padding:8px 10px;border-radius:6px;background:#2b2114;color:#f0d28f}
.bug-dlg .bug-aviso:empty{display:none}
.bug-acoes{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px}
.bug-dlg .bug-acoes button,.bug-dlg .bug-item button{width:auto;height:auto;min-height:40px;padding:8px 14px;font:600 14px/1.2 Inter,system-ui,sans-serif;text-shadow:none;border:1px solid #a98546;border-radius:6px;background:#211d23;color:#eee;cursor:pointer}
.bug-dlg .bug-acoes button.arc-dialog-primary{background:#c5a15e;color:#17120a}
.bug-dlg button:disabled{opacity:.55;cursor:default}
.bug-dlg :focus-visible{outline:2px solid #fff;outline-offset:2px}
.bug-lista{margin-top:18px;padding-top:14px;border-top:1px solid #4a3d22}
.bug-item{padding:10px 0;border-bottom:1px solid #2c2730}
.bug-item p{margin:0 0 4px;white-space:pre-wrap;overflow-wrap:anywhere}
.bug-item small{display:block;margin-bottom:8px;color:#b4b4be;overflow-wrap:anywhere}
.bug-item.ok p{color:#8d8d98}`;
  const ICONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 9.5a4 4 0 0 1 8 0v5a4 4 0 0 1-8 0ZM8 12H3.5M20.5 12H16M8.3 8.5 5 6M15.7 8.5 19 6M8.3 16 5 18.5M15.7 16l3.3 2.5M12 9.5v9M10 5.8 8.5 3.5M14 5.8l1.5-2.3"/></svg>';

  let dlg = null, q, enviando = false;
  function montarJanela() {
    dlg = document.createElement('dialog');
    dlg.className = 'bug-dlg';
    dlg.setAttribute('aria-labelledby', 'bug-titulo');
    dlg.innerHTML = `<h2 id="bug-titulo">Reportar bug</h2>
<form><label for="bug-texto">O que aconteceu?</label>
<textarea id="bug-texto" maxlength="${MAX}" required placeholder="Ex.: cliquei em Atacar e o dano não apareceu."></textarea>
<p class="bug-nota">Vão junto a página, o tipo de aparelho e os últimos erros do site. Seu nome não é enviado, mas o relato pode ser lido por outras pessoas: não escreva dados pessoais.</p>
<p class="bug-aviso" role="status"></p>
<div class="bug-acoes"><button type="button" class="arc-dialog-secondary">Fechar</button><button type="submit" class="arc-dialog-primary">Enviar</button></div></form>
<section class="bug-lista" hidden><h2>Bugs reportados</h2><div></div></section>`;
    q = (s) => dlg.querySelector(s);
    q('.arc-dialog-secondary').onclick = () => dlg.close();
    q('form').onsubmit = (e) => { e.preventDefault(); enviar(); };
    // Os atalhos de teclado da arena não podem disparar enquanto a pessoa escreve.
    dlg.addEventListener('keydown', (e) => e.stopPropagation());
  }
  const avisar = (t) => { q('.bug-aviso').textContent = t; };

  async function abrir() {
    if (!dlg) montarJanela();
    if (dlg.open) return;
    if (!enviando) avisar('');
    (document.fullscreenElement || document.body).append(dlg);
    dlg.showModal();
    q('textarea').focus();
    const p = ponte();
    const dono = p.dono();
    q('.bug-lista').hidden = !dono;
    if (dono) mostrarLista(p);
    try {
      if (!(await p.logado()) && !enviando) avisar('Para enviar, entre com o Google na página inicial.');
    } catch (e) { /* sem nuvem: o envio explica */ }
  }

  async function enviar() {
    const texto = q('textarea').value.trim();
    if (!texto || enviando) return;
    const botao = q('[type=submit]'), p = ponte();
    enviando = true; botao.disabled = true; q('textarea').readOnly = true; avisar('Enviando…');
    const lento = setTimeout(() => avisar('Sem resposta da nuvem. Deixe esta página aberta: o relato vai assim que a internet voltar.'), ESPERA);
    try {
      if (!(await p.logado())) { avisar('Para enviar, entre com o Google na página inicial. Seu texto continua aqui.'); return; }
      await p.enviar({
        texto, pagina: PAGINA,
        aparelho: `${innerWidth}x${innerHeight} · ${navigator.userAgent}`.slice(0, 400),
        erros: erros.join('\n').slice(0, 1500)
      });
      q('textarea').value = '';
      avisar('Relato enviado. Obrigado por avisar!');
      if (p.dono()) mostrarLista(p);
    } catch (e) {
      console.warn('MesArcana reportar bug:', e);
      avisar(explicar(e));
    } finally {
      clearTimeout(lento);
      enviando = false; botao.disabled = false; q('textarea').readOnly = false;
    }
  }

  /* ── Lista do dono: textContent sempre, porque o texto vem dos jogadores ── */
  async function mostrarLista(p) {
    const lugar = q('.bug-lista div');
    if (!lugar.childElementCount) lugar.textContent = 'Carregando…';
    try {
      const itens = await p.listar();
      itens.sort((a, b) => (a.status === 'resolvido') - (b.status === 'resolvido'));
      lugar.replaceChildren(...itens.map((b) => itemDaLista(p, b)));
      if (!itens.length) lugar.textContent = 'Nenhum bug reportado ainda.';
    } catch (e) {
      lugar.textContent = e?.code === 'permission-denied'
        ? 'Sem permissão para ler a lista: publique o firestore.rules atual no Firebase.'
        : 'Não deu para carregar a lista agora.';
    }
  }
  function itemDaLista(p, b) {
    const el = document.createElement('div'), t = document.createElement('p'), d = document.createElement('small'), bt = document.createElement('button');
    const ok = b.status === 'resolvido';
    el.className = 'bug-item' + (ok ? ' ok' : '');
    t.textContent = b.texto;
    d.textContent = [b.criadoEm?.toDate?.().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }), b.pagina, ok ? 'Resolvido' : ''].filter(Boolean).join(' · ');
    bt.type = 'button';
    bt.textContent = ok ? 'Reabrir' : 'Marcar como resolvido';
    bt.onclick = async () => {
      bt.disabled = true;
      try { await p.marcar(b.id, ok ? 'novo' : 'resolvido'); await mostrarLista(p); }
      catch (e) { bt.disabled = false; avisar('Não deu para atualizar esse bug.'); }
    };
    el.append(t, d, bt);
    return el;
  }

  function montarBotoes() {
    const css = document.createElement('style');
    css.textContent = CSS;
    document.head.append(css);
    document.querySelectorAll('[data-bug]').forEach((lugar) => {
      if (!ponte()) { lugar.remove(); return; } // arena aberta sozinha: não há para onde enviar
      const b = document.createElement('button');
      b.type = 'button';
      b.className = ('bug-btn ' + lugar.dataset.bug).trim();
      b.title = 'Reportar bug';
      b.setAttribute('aria-label', 'Reportar bug');
      b.innerHTML = ICONE + (naArena() ? '' : '<span>Reportar bug</span>'); // na arena o topo é apertado: só o ícone
      b.addEventListener('click', abrir);
      lugar.replaceWith(b);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montarBotoes);
  else montarBotoes();
})();
