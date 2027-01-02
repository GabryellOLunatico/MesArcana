/* MesArcana · sons e faíscas das interações, usados por index.html, fichas.html e arena.html.
   Os sons são sintetizados na hora (Web Audio), sem arquivos de áudio.
   A preferência fica em localStorage e vale para as três páginas, inclusive a arena dentro do hub. */
(() => {
  const CHAVE = 'mesarcana.som';
  const pref = { on: true, vol: 35 };
  let temPref = false;
  const ouvintes = [];
  const botoes = [];

  function ler(json) {
    try {
      const p = JSON.parse(json);
      if (!p) return;
      if (typeof p.on === 'boolean') pref.on = p.on;
      if (Number.isFinite(p.vol)) pref.vol = Math.max(0, Math.min(100, p.vol));
      temPref = true;
    } catch (e) { /* valor inválido: fica o padrão */ }
  }
  try { ler(localStorage.getItem(CHAVE)); } catch (e) { /* sem armazenamento local */ }

  function definir(mudanca) {
    Object.assign(pref, mudanca);
    temPref = true;
    try { localStorage.setItem(CHAVE, JSON.stringify(pref)); } catch (e) { /* vale só nesta visita */ }
    avisar();
  }
  function avisar() { pintarBotoes(); ouvintes.forEach((fn) => fn(pref)); }
  window.addEventListener('storage', (e) => { if (e.key === CHAVE) { ler(e.newValue); avisar(); } });

  /* ── Síntese ── */
  let ctx = null, saida = null, ruido = null;
  function preparar() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    saida = ctx.createGain();
    saida.connect(ctx.destination);
    ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  function envelope(t, dur, pico) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(pico, t + Math.min(0.012, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(saida);
    return g;
  }
  function tom(t, freq, dur, pico, tipo = 'sine', ate = freq) {
    const o = ctx.createOscillator();
    o.type = tipo;
    o.frequency.setValueAtTime(freq, t);
    if (ate !== freq) o.frequency.exponentialRampToValueAtTime(ate, t + dur);
    o.connect(envelope(t, dur, pico));
    o.start(t); o.stop(t + dur + 0.02);
  }
  function sopro(t, freq, dur, pico, ate = freq, q = 1) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    s.buffer = ruido;
    f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    if (ate !== freq) f.frequency.exponentialRampToValueAtTime(ate, t + dur);
    s.connect(f); f.connect(envelope(t, dur, pico));
    s.start(t, Math.random() * 0.4, dur + 0.02);
  }
  // Sino: harmônicos levemente desafinados, como metal dourado.
  function sino(t, freq, dur, pico) {
    tom(t, freq, dur, pico);
    tom(t, freq * 2.01, dur * 0.6, pico * 0.4);
    tom(t, freq * 3.02, dur * 0.35, pico * 0.18);
  }

  const SONS = {
    toque: (t) => { sopro(t, 2400, 0.03, 0.22, 1500, 2); tom(t, 520, 0.05, 0.1, 'triangle', 380); },
    ouro: (t) => { sopro(t, 4200, 0.025, 0.14); sino(t, 988, 0.22, 0.16); sino(t + 0.06, 1319, 0.3, 0.14); },
    pagina: (t) => { sopro(t, 900, 0.14, 0.26, 3200, 0.8); },
    fechar: (t) => { sopro(t, 1800, 0.09, 0.2, 600, 0.9); tom(t, 330, 0.08, 0.1, 'triangle', 220); },
    perigo: (t) => { tom(t, 165, 0.18, 0.26, 'triangle', 98); },
    marca: (t) => { sino(t, 784, 0.12, 0.14); },
    desmarca: (t) => { sino(t, 523, 0.12, 0.14); },
    // Quiques cada vez mais curtos e fracos, até o dado parar.
    dado: (t, dur = 0.55) => {
      for (let i = 0, x = 0, passo = dur * 0.27; i < 7; i++) {
        const forca = 1 - i / 8;
        sopro(t + x, 1500 + Math.random() * 1400, 0.035, 0.5 * forca, 900, 3);
        tom(t + x, 260 + Math.random() * 120, 0.05, 0.2 * forca, 'triangle', 150);
        x += passo; passo *= 0.74;
      }
    },
    critico: (t) => { [659, 831, 988, 1319].forEach((f, i) => sino(t + i * 0.08, f, 0.55, 0.2)); },
    falha: (t) => { [294, 233, 175].forEach((f, i) => tom(t + i * 0.14, f, 0.26, 0.2, 'triangle', f * 0.94)); },
    passo: (t) => { sopro(t, 420, 0.06, 0.5, 200, 1.2); },
    golpe: (t) => { sopro(t, 2600, 0.07, 0.35, 700); tom(t, 180, 0.16, 0.4, 'triangle', 70); },
    contra: (t) => { sino(t, 1480, 0.14, 0.12); SONS.golpe(t + 0.07); },
    esquiva: (t) => { sopro(t, 500, 0.2, 0.35, 3000, 1.4); },
    magia: (t) => { [523, 659, 784, 1047].forEach((f, i) => tom(t + i * 0.055, f, 0.28, 0.12)); },
    turno: (t) => { sino(t, 440, 0.7, 0.22); sino(t + 0.13, 659, 0.8, 0.18); },
    vitoria: (t) => { [392, 523, 659, 784].forEach((f, i) => sino(t + i * 0.13, f, i === 3 ? 1.1 : 0.4, 0.22)); }
  };

  let ultimo = 0; // conta sons específicos, para o clique genérico não tocar por cima deles
  function tocar(nome, atraso = 0, ...args) {
    if (!SONS[nome]) return false;
    ultimo++;
    if (!pref.on || !pref.vol || document.hidden) return true;
    try {
      if (!preparar()) return true;
      const emitir = () => {
        saida.gain.value = pref.vol / 100;
        SONS[nome](ctx.currentTime + 0.01 + atraso, ...args);
      };
      if (ctx.state === 'running') emitir();
      // Sem gesto do usuário o navegador segura o áudio: melhor calar do que tocar atrasado.
      else if (!navigator.userActivation || navigator.userActivation.isActive) ctx.resume().then(emitir).catch(() => {});
    } catch (e) { /* áudio bloqueado: o site segue normal */ }
    return true;
  }

  /* Dado com resultado: 20 e 1 naturais no D20 ganham som próprio quando o dado para. */
  function dado(lados, valor, dur = 0.55) {
    tocar('dado', 0, dur);
    if (lados === 20 && valor === 20) tocar('critico', dur + 0.05);
    if (lados === 20 && valor === 1) tocar('falha', dur + 0.05);
  }

  /* ── Interações ── */
  const semMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement.classList.contains('sem-anim');

  function faiscas(x, y, n) {
    const pai = document.querySelector('dialog[open]') || document.fullscreenElement || document.body;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i'), a = (i / n) * Math.PI * 2 + Math.random() * 0.6, r = 18 + Math.random() * 20;
      s.className = 'orn-faisca';
      s.style.left = x + 'px'; s.style.top = y + 'px';
      s.style.setProperty('--fx-x', Math.cos(a) * r + 'px');
      s.style.setProperty('--fx-y', Math.sin(a) * r + 'px');
      s.addEventListener('animationend', () => s.remove());
      pai.append(s);
    }
  }

  const FECHAR = '.close, #close18, .arc-dialog-secondary, [id^="close-"], [id^="cancel-"], [id^="collapse-"]';
  const PRINCIPAL = '.btn-primary, .pri, .go-d20-btn, .arc-dialog-primary, #endturn, #confirm, #join21';
  const ABA = '.nav-tab-btn, .chip, .tab, .medallion, #tabs button';
  const PERIGO = '.btn-danger, .dng, .danger18';

  document.addEventListener('click', (e) => {
    if (!(e.target instanceof Element)) return;
    const el = e.target.closest('button, a[href], [role="button"], summary, label.badge, .token');
    if (!el || el.disabled || el.classList.contains('som-btn')) return;
    const principal = el.matches(PRINCIPAL);
    const som = el.matches(PERIGO) ? 'perigo' : el.matches(FECHAR) ? 'fechar' : principal ? 'ouro' : el.matches(ABA) ? 'pagina' : 'toque';
    const antes = ultimo;
    setTimeout(() => { if (ultimo === antes) tocar(som); }, 0);
    // clientX/Y zerados: clique veio do teclado, então as faíscas saem do centro do botão.
    if (principal && !semMovimento()) {
      const r = el.getBoundingClientRect(), teclado = !e.clientX && !e.clientY;
      faiscas(teclado ? r.left + r.width / 2 : e.clientX, teclado ? r.top + r.height / 2 : e.clientY, 9);
    }
  }, true);

  document.addEventListener('change', (e) => {
    const el = e.target;
    if (!(el instanceof Element)) return;
    const antes = ultimo;
    const som = el.matches('input[type="checkbox"], input[type="radio"]') ? (el.checked ? 'marca' : 'desmarca') : el.matches('select') ? 'toque' : null;
    if (som) setTimeout(() => { if (ultimo === antes) tocar(som); }, 0);
  }, true);

  /* ── Botão de ligar/desligar: aparece onde a página tiver [data-som] ── */
  const ICONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5Z"/>';
  function pintarBotoes() {
    const ligado = pref.on && pref.vol > 0;
    for (const { b, rotulo } of botoes) {
      b.innerHTML = ICONE + (ligado ? '<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>' : '<path d="m16 9.5 5 5M21 9.5l-5 5"/>') + '</svg>' +
        (rotulo ? `<span class="${rotulo}">Som</span>` : '');
      b.setAttribute('aria-pressed', String(ligado));
      b.setAttribute('aria-label', 'Sons do site');
      b.title = ligado ? 'Desligar os sons' : 'Ligar os sons';
    }
  }
  function montarBotoes() {
    document.querySelectorAll('[data-som]').forEach((lugar) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = ('som-btn ' + lugar.dataset.som).trim();
      b.addEventListener('click', () => {
        const ligar = !(pref.on && pref.vol > 0);
        definir({ on: ligar, vol: ligar && !pref.vol ? 35 : pref.vol });
        if (ligar) tocar('ouro');
      });
      botoes.push({ b, rotulo: lugar.dataset.somRotulo || '' });
      lugar.replaceWith(b);
    });
    pintarBotoes();
  }

  /* ── Pedra da assinatura, no topo do hub ──
     Em repouso é só a imagem de ornamentos.css. Quando o dono do site entra, ela acende, vibra enquanto ele estiver
     online e apaga quando ele sai. As animações só são baixadas nessa hora e saem da página com a arena aberta ou a
     pedra fora da tela, para não ocupar a placa de vídeo à toa. */
  const parada = matchMedia('(prefers-reduced-motion: reduce)');
  const larga = matchMedia('(min-width: 1240px)'); // mesma medida de ornamentos.css: abaixo dela a pedra não aparece
  const CENAS = { acende: 2499, online: 2499, apaga: 1999 }; // duração de cada arquivo de mar/runa, em ms
  const filmes = {};
  let onlineAte = 0, cena = '', desde = 0, acesa = false, relogio = 0, trocando = false, quadro = null, pausa = 0, falhou = false;
  const pedraAparece = () => larga.matches && !parada.matches && !document.hidden && !document.querySelector('iframe[data-v21]');
  // Ao trocar um arquivo, suba o ?v=. 'reload' não reaproveita uma resposta de erro que o navegador tenha guardado.
  const filme = (nome) => filmes[nome] ||= fetch(`mar/runa/${nome}.webp?v=1`, { cache: falhou ? 'reload' : 'default' }).then((r) => { if (!r.ok) throw Error(r.status); return r.blob(); })
    .catch((e) => { delete filmes[nome]; falhou = true; throw e; });
  function tiraQuadro(img, suave) {
    if (!img) return;
    const fim = () => { img.remove(); URL.revokeObjectURL(img.src); };
    if (suave) { img.classList.add('some'); setTimeout(fim, 300); } else fim();
  }
  function repousa(suave) { tiraQuadro(quadro, suave); quadro = null; cena = ''; }
  async function passa(nome, topo) {
    trocando = true;
    try {
      if (nome === 'acende') await filme('online'); // só acende com a vibração já baixada, para não cortar no meio
      // Endereço novo a cada vez: com o mesmo, o navegador não recomeça a animação do primeiro quadro.
      const img = new Image(); img.alt = ''; img.className = 'pedra-anima'; img.dataset.cena = nome;
      img.src = URL.createObjectURL(await filme(nome));
      await img.decode();
      if (!pedraAparece()) { URL.revokeObjectURL(img.src); return; }
      const velho = quadro;
      if (!velho) img.classList.add('some');
      topo.append(img); quadro = img; cena = nome; desde = Date.now(); acesa = nome !== 'apaga';
      if (velho) tiraQuadro(velho); else { img.offsetWidth; img.classList.remove('some'); }
    } catch (e) { console.warn('Pedra', e); pausa = Date.now() + 10000; if (nome === 'apaga') repousa(true); } // a pedra fica como está e tenta de novo
    finally { trocando = false; }
  }
  function cuida() {
    clearTimeout(relogio);
    const topo = document.querySelector('.hero-section'), online = Date.now() < onlineAte;
    let espera = 1000;
    if (topo && !trocando) {
      const r = topo.getBoundingClientRect();
      if (!pedraAparece() || !topo.offsetParent || r.bottom <= 0) { repousa(); if (!online) acesa = false; }
      else if (Date.now() >= pausa) {
        const passou = Date.now() - desde, falta = CENAS[cena] - passou % CENAS[cena];
        const fim = passou >= CENAS[cena];
        if (!cena) { if (online) { passa(acesa ? 'online' : 'acende', topo); filme('apaga').catch(() => {}); } }
        else if (cena === 'acende') { if (fim) passa(online ? 'online' : 'apaga', topo); else espera = falta; }
        else if (cena === 'apaga') { if (fim) { repousa(true); espera = 300; } else espera = falta; }
        // A vibração começa e termina no mesmo quadro: apaga no fim da volta, para não dar salto.
        else if (!online) { if (passou % CENAS.online < 120 && fim) passa('apaga', topo); else espera = falta; }
      }
    }
    if (online || cena || trocando) relogio = setTimeout(cuida, trocando ? 100 : Math.min(espera + 10, 1000));
  }
  // index.html diz até quando o dono do site conta como online.
  window.MesaPedra = { aparece: pedraAparece, onlineAte: (ms) => { onlineAte = ms; cuida(); } };

  window.MesaSom = {
    tocar, dado, definir, pref,
    temPreferencia: () => temPref,
    aoMudar: (fn) => { ouvintes.push(fn); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montarBotoes);
  else montarBotoes();
})();
