/* MesArcana · botão "Reportar bug" (data-bug), usado por index.html, fichas.html e arena.html.
   Os relatos ficam no Firestore em artifacts/{appId}/public/data/bugs, sem nome nem conta de quem enviou.
   A arena não tem Firebase próprio: dentro do hub ela envia pela página de fora. */
(() => {
  const FB = 'https://www.gstatic.com/firebasejs/11.6.1/firebase-';
  const APP_ID = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
  const MAX = 2000, ESPERA = 12000;
  const PAGINA = { fichas: 'Fichas', arena: 'Arena' }[location.pathname.split('/').pop().replace(/\.html$/, '')] || 'Mesas';

  /* Últimos erros de script desta página: ajudam a achar a causa. */
  const erros = [];
  function guardarErro(msg, arquivo, linha) {
    const onde = arquivo ? ` (${String(arquivo).split(/[?#]/)[0].split('/').pop() || 'página'}:${linha || 0})` : '';
    erros.push((String(msg).slice(0, 200) + onde));
    if (erros.length > 5) erros.shift();
  }
  window.addEventListener('error', (e) => { if (e.message) guardarErro(e.message, e.filename, e.lineno); });
  window.addEventListener('unhandledrejection', (e) => guardarErro(e.reason?.message || e.reason || 'promessa rejeitada'));

  /* Relatos enviados deste aparelho: o jogador vê o seu na lista mesmo antes do selo. */
  const MEUS = 'mesarcana.bugs.meus';
  function meus() {
    try { const l = JSON.parse(localStorage.getItem(MEUS)); return Array.isArray(l) ? l : []; } catch (e) { return []; }
  }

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
      const novo = await F.addDoc(col, { ...relato, status: 'novo', criadoEm: F.serverTimestamp() });
      try { localStorage.setItem(MEUS, JSON.stringify([novo.id, ...meus()].slice(0, 50))); } catch (e) { /* só perde o "Seu relato" */ }
    },
    listar: async () => {
      const { F, col } = await nuvem();
      const s = await F.getDocs(F.query(col, F.orderBy('criadoEm', 'desc'), F.limit(200)));
      return s.docs.map((d) => ({ id: d.id, ...d.data() }));
    },
    marcar: async (id, status) => { const { F, col } = await nuvem(); await F.updateDoc(F.doc(col, id), { status }); },
    dono: () => false // o hub troca esta função: só o dono do site vê todos os relatos e põe os selos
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
.bug-dlg .bug-acoes button{width:auto;height:auto;min-height:40px;padding:8px 14px;font:600 14px/1.2 Inter,system-ui,sans-serif;text-shadow:none;border:1px solid #a98546;border-radius:6px;background:#211d23;color:#eee;cursor:pointer}
.bug-dlg .bug-acoes button.arc-dialog-primary{background:#c5a15e;color:#17120a}
.bug-dlg button:disabled{opacity:.55;cursor:default}
.bug-dlg :focus-visible{outline:2px solid #fff;outline-offset:2px}
.bug-lista{margin-top:18px;padding-top:14px;border-top:1px solid #4a3d22}
.bug-item{position:relative;margin-top:22px;padding:14px 12px 10px;border:1px solid #3a3340;border-radius:8px;background:#1a171d}
.bug-item.com-selo{border-color:#a98546}
.bug-item p{margin:0 0 4px;white-space:pre-wrap;overflow-wrap:anywhere}
.bug-item small{display:block;color:#b4b4be;overflow-wrap:anywhere}
.bug-selo{position:absolute;top:-14px;right:10px;display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 12px 5px;border:1px solid #fff0bd;border-radius:10px 10px 22px 22px;background:linear-gradient(180deg,#f3dc92,#d9b44a 45%,#b98d2f);box-shadow:0 0 0 2px #7d5d1d,0 3px 10px #000a;color:#2a1d08;font:700 12px/1.2 Cinzel,Georgia,serif;text-shadow:none}
.bug-selo svg{width:32px;height:16px}
.bug-selo .d20{width:36px;height:39px}
.bug-item.resolvido{min-height:62px}
.bug-item.com-selo p{min-height:21px;padding-right:112px}
.bug-item.resolvido small{padding-right:112px}
.bug-item .bug-acoes{margin-top:10px;justify-content:flex-start}`;
  const ICONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 9.5a4 4 0 0 1 8 0v5a4 4 0 0 1-8 0ZM8 12H3.5M20.5 12H16M8.3 8.5 5 6M15.7 8.5 19 6M8.3 16 5 18.5M15.7 16l3.3 2.5M12 9.5v9M10 5.8 8.5 3.5M14 5.8l1.5-2.3"/></svg>';

  // Selos: o nome do site e, embaixo, um olho (relato visto) ou um D20 (bug resolvido).
  const SELOS = {
    visto: { fala: 'MesArcana viu este relato', svg: '<svg viewBox="0 0 32 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 8C6 2.7 11 1.5 16 1.5S26 2.7 30.5 8C26 13.3 21 14.5 16 14.5S6 13.3 1.5 8Z"/><circle cx="16" cy="8" r="4.3"/><circle cx="16" cy="8" r="1.7" fill="currentColor" stroke="none"/></svg>' },
    resolvido: { fala: 'Bug resolvido pela MesArcana', svg: '<svg class="d20" viewBox="0 0 48 52" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><path d="M24 2 45 14v24L24 50 3 38V14Z"/><path d="M24 11 39 36H9Z"/><path d="M24 2v9M3 14l21-3 21 3M3 14l6 22-6 2M45 14l-6 22 6 2M9 36l15 14 15-14"/><text x="24" y="33" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="14" font-weight="800" letter-spacing="-.5" fill="currentColor" stroke="none">20</text></svg>' }
  };

  let dlg = null, q, enviando = false;
  function montarJanela() {
    dlg = document.createElement('dialog');
    dlg.className = 'bug-dlg';
    dlg.setAttribute('aria-labelledby', 'bug-titulo');
    dlg.innerHTML = `<h2 id="bug-titulo">Reportar bug</h2>
<form><label for="bug-texto">O que aconteceu?</label>
<textarea id="bug-texto" maxlength="${MAX}" required placeholder="Ex.: cliquei em Atacar e o dano não apareceu."></textarea>
<p class="bug-nota">Vão junto a página, o tipo de aparelho e os últimos erros do site. Seu nome não é enviado, mas o relato fica público: não escreva dados pessoais. Para falar em particular, escreva para <a href="mailto:MesArcana.suport@gmail.com">MesArcana.suport@gmail.com</a>.</p>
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
    mostrarLista(p);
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
      mostrarLista(p);
    } catch (e) {
      console.warn('MesArcana reportar bug:', e);
      avisar(explicar(e));
    } finally {
      clearTimeout(lento);
      enviando = false; botao.disabled = false; q('textarea').readOnly = false;
    }
  }

  /* ── Lista ──
     status: novo → visto (selo do olho) → resolvido (selo do D20). O dono vê tudo; os jogadores veem os relatos
     com selo e os que enviaram deste aparelho. O texto vem dos jogadores: textContent sempre. */
  const ORDEM = { novo: 0, visto: 1, resolvido: 2 };
  async function mostrarLista(p) {
    const secao = q('.bug-lista'), lugar = q('.bug-lista div'), dono = p.dono();
    try {
      const enviados = meus();
      const itens = (await p.listar())
        .filter((b) => dono || b.status !== 'novo' || enviados.includes(b.id))
        .sort((a, b) => ORDEM[a.status] - ORDEM[b.status]);
      lugar.replaceChildren(...itens.map((b) => itemDaLista(p, b, dono, enviados.includes(b.id))));
      if (!itens.length) lugar.textContent = 'Nenhum bug reportado ainda.';
      secao.hidden = !dono && !itens.length;
    } catch (e) {
      console.warn('MesArcana lista de bugs:', e);
      lugar.textContent = 'Não deu para carregar a lista agora.';
      secao.hidden = !dono;
    }
  }
  function itemDaLista(p, b, dono, meu) {
    const el = document.createElement('div'), t = document.createElement('p'), d = document.createElement('small');
    const selo = SELOS[b.status];
    el.className = `bug-item ${b.status}` + (selo ? ' com-selo' : '');
    if (selo) {
      const s = document.createElement('span');
      s.className = 'bug-selo';
      s.innerHTML = 'MesArcana' + selo.svg;
      s.setAttribute('role', 'img');
      s.setAttribute('aria-label', selo.fala);
      el.append(s);
    }
    t.textContent = b.texto;
    d.textContent = [b.criadoEm?.toDate?.().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }), b.pagina, meu ? 'Seu relato' : '', b.status === 'resolvido' ? 'Resolvido' : ''].filter(Boolean).join(' · ');
    el.append(t, d);
    if (dono) {
      const acoes = document.createElement('div');
      acoes.className = 'bug-acoes';
      const botao = (rotulo, status) => {
        const bt = document.createElement('button');
        bt.type = 'button';
        bt.textContent = rotulo;
        bt.onclick = async () => {
          bt.disabled = true;
          try { await p.marcar(b.id, status); avisar(''); await mostrarLista(p); }
          catch (e) {
            bt.disabled = false;
            avisar(e?.code === 'permission-denied'
              ? 'O Firebase recusou. Publique o firestore.rules atual e tente de novo.'
              : 'Não deu para atualizar esse bug.');
          }
        };
        acoes.append(bt);
      };
      if (b.status === 'novo') botao('Marcar como visto', 'visto');
      if (b.status === 'visto') botao('Desmarcar visto', 'novo');
      if (b.status === 'resolvido') botao('Reabrir', 'visto');
      else botao('Marcar como resolvido', 'resolvido');
      el.append(acoes);
    }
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
