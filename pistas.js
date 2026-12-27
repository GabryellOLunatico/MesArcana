/* MesArcana · pistas: carta, bilhete ou foto que o Mestre prepara e mostra na hora, e o quadro de investigação.
   Usado por index.html, que entrega o Firebase em `api`.
   mesas/{id}/pistas/{pista}: { tipo, titulo, texto, img, em, para }. "para" diz quem lê: [] só o Mestre,
   ['*'] todos os aprovados, ou a lista de contas. Quem garante isso são as regras do Firebase, não esta tela.
   mesas/{id}/quadro/atual: { p: posições, f: fios, n: anotações }, que todos da mesa mexem. */
'use strict';
window.MesaPistas = (api) => {
  const TIPOS = { carta: ['Carta', '✉️'], bilhete: ['Bilhete', '📝'], foto: ['Foto', '🖼️'], texto: ['Documento', '📄'] };
  const MAX = 60, LARG = 1500, ALT = 1100, IMG_MAX = 180000;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const idOk = (id) => /^[a-z0-9]{6,24}$/.test(id);
  const novoId = (pre = '') => pre + Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => (b % 36).toString(36)).join('');
  const refDe = (mid, id) => api.doc(api.db(), ...api.caminho(mid, 'pistas', id));
  const quadroDe = (mid) => api.doc(api.db(), ...api.caminho(mid, 'quadro', 'atual'));
  const semRegra = (err) => /permission/i.test(`${err?.code} ${err?.message}`);

  function limpar(id, d) {
    if (!d || !idOk(id)) return null;
    return {
      id, tipo: TIPOS[d.tipo] ? d.tipo : 'texto', titulo: String(d.titulo || '').slice(0, 120), texto: String(d.texto || '').slice(0, 6000),
      img: /^data:image\/(webp|jpeg|png);base64,[\w+/=]+$/.test(d.img || '') ? d.img : '', em: Number(d.em) || 0,
      para: Array.isArray(d.para) ? d.para.map(String) : []
    };
  }
  const nome = (d) => d.titulo || (d.texto.split('\n')[0].slice(0, 60)) || TIPOS[d.tipo][0];

  /* ── o que já foi visto, por conta e mesa, neste aparelho ── */
  const chaveVistas = (mid) => `mesarcana.pistas:${api.uid()}:${mid}`;
  const vistas = (mid) => { try { return new Set(JSON.parse(localStorage.getItem(chaveVistas(mid))) || []); } catch (_e) { return new Set(); } };
  function marcarVista(mid, id) {
    const v = vistas(mid); if (v.has(id)) return;
    try { localStorage.setItem(chaveVistas(mid), JSON.stringify([...v, id].slice(-300))); } catch (_e) { /* sem armazenamento */ }
    contar();
  }
  const novasDe = () => (S && !api.dono(S.mid) ? S.docs.filter((d) => !vistas(S.mid).has(d.id)) : []);

  /* ── escuta: uma mesa por vez. O jogador escuta enquanto a arena está aberta; o Mestre, só com a janela aberta ── */
  let S = null, naArena = null, J = null;
  function ligar(mid) {
    if (S?.mid === mid && S.uid === api.uid()) return;
    desligar();
    const s = S = { mid, uid: api.uid(), docs: [], pronto: false, erro: '', parar: () => {} };
    const col = api.collection(api.db(), ...api.caminho(mid, 'pistas'));
    // a consulta tem de pedir só o que as regras deixam ler
    const alvo = api.dono(mid) ? col : api.query(col, api.where('para', 'array-contains-any', ['*', s.uid]));
    s.parar = api.onSnapshot(alvo, (snap) => {
      if (S !== s) return;
      s.docs = snap.docs.map((d) => limpar(d.id, d.data())).filter(Boolean).sort((a, b) => a.em - b.em);
      s.erro = ''; s.pronto = true;
      contar(); avisarNovas(); desenhar();
    }, (err) => {
      if (S !== s) return;
      console.warn('MesArcana: pistas', err);
      s.erro = semRegra(err) ? (api.dono(mid) ? 'As pistas ainda não funcionam: falta publicar as regras novas no Firebase.' : 'As pistas desta mesa não estão liberadas para você agora.') : 'Sem conexão agora. Tente de novo daqui a pouco.';
      s.pronto = true; desenhar();
    });
  }
  function desligar() { S?.parar(); S = null; cartao?.remove(); cartao = null; }
  const soltar = () => { if (!J && !naArena) desligar(); };

  let cartao = null, avisadas = new Set();
  const contar = () => api.contagem(novasDe().length);
  function avisarNovas() {
    if (!naArena) return;
    const novas = novasDe(), frescas = novas.filter((d) => !avisadas.has(d.id));
    if (!novas.length) { cartao?.remove(); cartao = null; return; }
    if (!frescas.length || J) return;
    frescas.forEach((d) => avisadas.add(d.id));
    cartao?.remove();
    const c = cartao = document.createElement('div'); c.className = 'nova37'; c.setAttribute('role', 'status');
    c.innerHTML = `<b>${novas.length === 1 ? 'Nova pista: ' + esc(nome(novas[0])) : novas.length + ' pistas novas'}</b><div><button type="button">Depois</button><button type="button" class="forte">Ver</button></div>`;
    const [depois, ver] = c.querySelectorAll('button');
    depois.onclick = () => { c.remove(); cartao = null; };
    ver.onclick = () => { const mid = S.mid; c.remove(); cartao = null; abrir(mid, novas.length === 1 ? { ver: novas[0].id } : {}); };
    if (c.showPopover) c.popover = 'manual'; // por cima até da tela cheia
    document.body.append(c); c.showPopover?.();
  }

  /* ── imagem: reduzida até caber, para a mesa abrir rápido no celular ── */
  async function reduzir(file) {
    const url = URL.createObjectURL(file);
    try {
      const im = new Image(); im.src = url; await im.decode();
      const c = document.createElement('canvas');
      for (const lado of [1400, 1100, 850, 600]) {
        const k = Math.min(1, lado / Math.max(im.naturalWidth, im.naturalHeight));
        c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
        for (const q of [.82, .65, .5]) {
          let s = c.toDataURL('image/webp', q); if (!s.startsWith('data:image/webp')) s = c.toDataURL('image/jpeg', q);
          if (s.length <= IMG_MAX) return s;
        }
      }
      throw Error('grande');
    } finally { URL.revokeObjectURL(url); }
  }

  /* ── janela ── */
  function abrir(mid, { ver = '', novo = null } = {}) {
    if (!api.db() || !api.uid()) return api.avisar('Entre com o Google para ver as pistas.');
    fechar();
    const d = document.createElement('dialog'); d.className = 'jan37'; d.setAttribute('aria-label', 'Pistas');
    J = { d, mid, tela: ver ? 'ver' : novo ? 'editar' : 'lista', id: ver, rascunho: novo && { tipo: 'carta', titulo: '', texto: '', img: '', ...novo }, zoom: innerWidth < 700 ? .65 : 1, fio: null, quadro: null, pararQuadro: null };
    d.innerHTML = '<div class="topo37"><button type="button" data-p="voltar" aria-label="Voltar">←</button><h2></h2><button type="button" data-p="fechar" aria-label="Fechar">✕</button></div><div class="abas37" role="tablist"><button type="button" role="tab" data-p="lista">Documentos</button><button type="button" role="tab" data-p="quadro">Quadro</button></div><p class="aviso37" role="status"></p><div class="corpo37"></div><div class="pe37"></div>';
    d.addEventListener('cancel', (e) => { e.preventDefault(); J.tela === 'lista' || J.tela === 'quadro' ? sair() : voltar(); });
    d.addEventListener('click', aoTocar);
    d.addEventListener('input', (e) => { const k = e.target.dataset.k; if (k && J.rascunho) { J.rascunho[k] = e.target.value; J.mexeu = true; } });
    d.addEventListener('change', async (e) => {
      if (e.target.type !== 'file' || !e.target.files[0]) return;
      const r = J.rascunho; aviso('Preparando a imagem…');
      try { const img = await reduzir(e.target.files[0]); if (J?.rascunho !== r) return; r.img = img; J.mexeu = true; aviso(''); desenhar(true); }
      catch (err) { console.warn('MesArcana: imagem da pista', err); if (J) aviso('Não deu para abrir esta imagem. Tente uma foto JPG ou PNG.'); }
    });
    // a arena em tela cheia é outra página: a janela abre por cima dela
    document.body.append(d); d.showModal();
    cartao?.remove(); cartao = null;
    ligar(mid); desenhar(true);
  }
  function fechar() { if (!J) return; J.pararQuadro?.(); J.d.close(); J.d.remove(); J = null; soltar(); }
  async function sair() {
    if (J.tela === 'editar' && J.mexeu && !await api.confirmar('Sair sem guardar este documento?', 'Sair')) return;
    fechar();
  }
  async function voltar() {
    if (J.tela === 'editar' && J.mexeu && !await api.confirmar('Sair sem guardar este documento?', 'Sair')) return;
    if (!J) return;
    ir(J.tela === 'escolher' || (J.tela === 'editar' && J.rascunho?.id) ? 'ver' : J.volta === 'quadro' ? 'quadro' : 'lista');
  }
  function ir(tela, x = {}) { if (!J) return; if (tela === 'lista' || tela === 'quadro') J.volta = tela; Object.assign(J, { tela, fio: null, mexeu: false }, x); aviso(''); desenhar(true); }
  const aviso = (t) => { if (J) J.d.querySelector('.aviso37').textContent = t; };
  const achar = (id) => S?.docs.find((x) => x.id === id);
  const quemVe = (d) => {
    if (d.para.includes('*')) return 'Todos podem ver';
    if (!d.para.length) return 'Só você vê';
    const j = api.jogadores(J.mid), n = d.para.map((u) => j.find((x) => x.uid === u)?.name).filter(Boolean);
    return 'Mostrado para ' + (n.join(', ') || d.para.length + ' jogador(es)');
  };

  function desenhar(forca) {
    if (!J || !S) return;
    if (!forca && (J.tela === 'editar' || J.tela === 'escolher')) return; // não apaga o que a pessoa está escrevendo
    const { d } = J, dono = api.dono(J.mid), el = (s) => d.querySelector(s), corpo = el('.corpo37'), pe = el('.pe37'), raiz = J.tela === 'lista' || J.tela === 'quadro';
    if (J.tela !== 'quadro' && J.pararQuadro) { J.pararQuadro(); J.pararQuadro = J.quadro = null; }
    if ((J.tela === 'ver' || J.tela === 'escolher') && !achar(J.id)) {
      if (!S.pronto) { corpo.innerHTML = '<p class="vazio37">Abrindo…</p>'; return; }
      J.tela = 'lista'; aviso(S.erro || 'O Mestre recolheu este documento.'); return desenhar(true);
    }
    el('.abas37').hidden = !raiz; el('[data-p=voltar]').hidden = raiz;
    d.querySelectorAll('[role=tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.p === J.tela)));
    corpo.className = 'corpo37' + (J.tela === 'quadro' ? ' liso' : '');
    if (S.erro) aviso(S.erro);
    let titulo = 'Pistas', rodape = '';
    if (J.tela === 'lista') {
      const v = vistas(J.mid);
      corpo.innerHTML = !S.pronto ? '<p class="vazio37">Abrindo…</p>' : S.docs.length ? '<ul class="lista37">' + S.docs.map((x) => `<li><button type="button" class="item37" data-p="ver" data-id="${x.id}">${x.img ? `<img src="${x.img}" alt="">` : `<i>${TIPOS[x.tipo][1]}</i>`}<span><b>${esc(nome(x))}</b>${dono ? `<small class="${x.para.length ? 'visto' : ''}">${esc(quemVe(x))}</small>` : `<small class="${v.has(x.id) ? '' : 'nova'}">${v.has(x.id) ? TIPOS[x.tipo][0] : 'Nova'}</small>`}</span></button>${dono && !x.para.length ? `<button type="button" class="forte" data-p="todos" data-id="${x.id}">Mostrar</button>` : ''}</li>`).join('') + '</ul>'
        : S.erro ? '' : `<p class="vazio37">${dono ? 'Prepare uma carta, um bilhete ou uma foto. Os jogadores só veem quando você mostrar.' : 'Nenhuma pista ainda. Quando o Mestre mostrar uma, ela aparece aqui.'}</p>`;
      if (dono && !S.erro) rodape = '<button type="button" class="forte" data-p="novo">+ Novo documento</button>';
    } else if (J.tela === 'ver') {
      const x = achar(J.id); titulo = TIPOS[x.tipo][0];
      corpo.innerHTML = `<article class="doc37 ${x.tipo}">${x.img ? `<img src="${x.img}" alt="${esc(nome(x))}">` : ''}${x.titulo ? `<h3>${esc(x.titulo)}</h3>` : ''}${x.texto ? `<p>${esc(x.texto)}</p>` : ''}</article>`;
      if (dono) {
        aviso(quemVe(x) + '.');
        rodape = (x.para.includes('*') ? '' : '<button type="button" class="forte" data-p="todos">Mostrar a todos</button><button type="button" data-p="escolher">Mostrar a um jogador</button>') + (x.para.length ? '<button type="button" data-p="recolher">Recolher</button>' : '') + '<button type="button" data-p="editar">Editar</button><button type="button" class="perigo" data-p="apagar">Apagar</button>';
      } else marcarVista(J.mid, x.id);
    } else if (J.tela === 'escolher') {
      const x = achar(J.id), js = api.jogadores(J.mid); titulo = 'Mostrar para quem?';
      corpo.innerHTML = js.length ? js.map((j) => `<label class="marca37"><input type="checkbox" value="${esc(j.uid)}" ${x.para.includes(j.uid) ? 'checked' : ''}>${esc(j.name || 'Jogador')}</label>`).join('') : '<p class="vazio37">Ainda não há jogadores aprovados nesta mesa.</p>';
      if (js.length) rodape = '<button type="button" class="forte" data-p="marcados">Mostrar aos marcados</button>';
    } else if (J.tela === 'editar') {
      const r = J.rascunho; titulo = r.id ? 'Editar documento' : 'Novo documento';
      corpo.innerHTML = `<label class="campo37">Tipo<select data-k="tipo">${Object.entries(TIPOS).map(([k, [t]]) => `<option value="${k}" ${k === r.tipo ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="campo37">Título<input data-k="titulo" maxlength="120" placeholder="Ex.: Carta do prefeito" value="${esc(r.titulo)}"></label>
        <label class="campo37">Texto<textarea data-k="texto" maxlength="6000" placeholder="O que está escrito nele">${esc(r.texto)}</textarea></label>
        <div class="foto37">${r.img ? `<img src="${r.img}" alt="Imagem escolhida">` : ''}<button type="button" data-p="foto">${r.img ? 'Trocar imagem' : 'Pôr imagem'}</button>${r.img ? '<button type="button" data-p="semfoto">Tirar imagem</button>' : ''}<input type="file" accept="image/*" hidden></div>`;
      rodape = '<button type="button" data-p="guardar">Guardar</button>' + (r.para?.length ? '' : '<button type="button" class="forte" data-p="guardar-mostrar">Guardar e mostrar a todos</button>');
    } else desenharQuadro(corpo);
    el('h2').textContent = titulo; pe.innerHTML = rodape; pe.hidden = !rodape;
  }

  async function gravar(oque, f) {
    const j = J; if (j.ocupado) return false;
    j.ocupado = true; j.d.querySelectorAll('.pe37 button').forEach((b) => { b.disabled = true; });
    try { await f(); return J === j; }
    catch (err) {
      console.warn('MesArcana: ' + oque, err);
      if (J === j) aviso(semRegra(err) ? 'O Firebase recusou. Falta publicar as regras novas.' : 'Não deu para guardar. Confira a internet e tente de novo.');
      return false;
    } finally { j.ocupado = false; if (J === j) j.d.querySelectorAll('.pe37 button').forEach((b) => { b.disabled = false; }); }
  }
  // só o que acabou de ficar visível a todos vai para o Discord: pista de um jogador só continua segredo
  async function mostrar(x, para) {
    const mid = J.mid, antes = x.para;
    if (!await gravar('mostrar pista', () => api.updateDoc(refDe(mid, x.id), { para }))) return;
    if (para.includes('*') && !antes.includes('*')) api.mostrou(mid, x);
    ir(J.tela === 'lista' ? 'lista' : 'ver', { id: x.id });
    aviso(!para.length ? 'Recolhido. Só você vê agora.' : para.includes('*') ? 'Pronto! Todos os jogadores já podem ver.' : 'Pronto! ' + quemVe({ para }) + '.');
  }

  async function aoTocar(e) {
    // teclado e leitor de tela: Enter no cartão chega como clique sem ponteiro
    const c = e.detail === 0 && e.target.closest('.cartao37'); if (c && J) return tocarCartao(cartoes().find((k) => k.id === c.dataset.c));
    const b = e.target.closest('[data-p]'); if (!b || !J) return;
    const a = b.dataset.p, mid = J.mid, x = achar(b.dataset.id || J.id);
    if (a === 'fechar') return sair();
    if (a === 'voltar') return voltar();
    if (a === 'lista' || a === 'quadro') return ir(a);
    if (a === 'ver') return ir('ver', { id: b.dataset.id });
    if (a === 'novo') { if (S.docs.length >= MAX) return aviso(`Esta mesa já tem ${MAX} documentos. Apague um antigo para criar outro.`); return ir('editar', { id: '', rascunho: { tipo: 'carta', titulo: '', texto: '', img: '' } }); }
    if (a === 'editar') return ir('editar', { rascunho: { ...x } });
    if (a === 'escolher') return ir('escolher');
    if (a === 'todos') return mostrar(x, ['*']);
    if (a === 'recolher') return mostrar(x, []);
    if (a === 'marcados') return mostrar(x, [...J.d.querySelectorAll('.marca37 :checked')].map((i) => i.value));
    if (a === 'foto') return J.d.querySelector('input[type=file]').click();
    if (a === 'semfoto') { J.rascunho.img = ''; J.mexeu = true; return desenhar(true); }
    if (a === 'apagar') {
      if (!await api.confirmar(`Apagar "${nome(x)}"? Os jogadores também deixam de ver.`, 'Apagar') || !J) return;
      if (await gravar('apagar pista', async () => { await api.deleteDoc(refDe(mid, x.id)); })) { tirarDoQuadro(mid, x.id); ir('lista'); }
      return;
    }
    if (a === 'guardar' || a === 'guardar-mostrar') {
      const r = J.rascunho, id = r.id || novoId(), todos = a === 'guardar-mostrar';
      if (!r.titulo.trim() && !r.texto.trim() && !r.img) return aviso('Escreva algo ou ponha uma imagem.');
      const novo = { tipo: r.tipo, titulo: r.titulo.trim(), texto: r.texto, img: r.img };
      const ok = await gravar('guardar pista', () => (r.id ? api.updateDoc(refDe(mid, id), { ...novo, ...(todos && { para: ['*'] }) }) : api.setDoc(refDe(mid, id), { ...novo, em: Date.now(), para: todos ? ['*'] : [] })));
      if (todos && ok) api.mostrou(mid, { id, ...novo });
      if (ok) { ir('lista'); aviso(todos ? 'Pronto! Todos os jogadores já podem ver.' : 'Guardado. Só você vê até mostrar.'); }
      return;
    }
    quadroTocar(a);
  }

  /* ── quadro de investigação ── */
  const limparQuadro = (q) => {
    const n = (v, max) => Math.max(0, Math.min(max, Math.round(Number(v) || 0))), pos = {}, notas = {}, fios = [];
    for (const [k, v] of Object.entries(q?.p || {})) if (idOk(k)) pos[k] = { x: n(v?.x, LARG - 150), y: n(v?.y, ALT - 80) };
    for (const [k, v] of Object.entries(q?.n || {})) if (idOk(k) && v?.t) notas[k] = String(v.t).slice(0, 200);
    for (const k of Object.keys(q?.f || {})) { const l = k.split('_'); if (l.length === 2 && l.every(idOk)) fios.push(l); }
    return { pos, notas, fios };
  };
  const mexer = (x) => { const j = J; return api.setDoc(quadroDe(J.mid), x, { merge: true }).catch((err) => { console.warn('MesArcana: quadro', err); if (J === j) aviso(semRegra(err) ? 'O quadro ainda não funciona: falta publicar as regras novas no Firebase.' : 'Não deu para guardar o quadro. Confira a internet.'); }); };
  const fioDe = (a, b) => [a, b].sort().join('_');
  // sem isso, a posição e os fios de cartões apagados encheriam o quadro
  async function tirarDoQuadro(mid, id) {
    try {
      const q = limparQuadro((await api.getDoc(quadroDe(mid))).data()), some = api.deleteField(), f = {};
      q.fios.filter((l) => l.includes(id)).forEach(([a, b]) => { f[fioDe(a, b)] = some; });
      if (q.pos[id] || q.notas[id] || Object.keys(f).length) await api.setDoc(quadroDe(mid), { p: { [id]: some }, n: { [id]: some }, f }, { merge: true });
    } catch (err) { console.warn('MesArcana: quadro', err); }
  }
  function cartoes() {
    const q = J.quadro || limparQuadro(null), itens = [...S.docs.filter((d) => d.para.length).map((d) => ({ id: d.id, d })), ...Object.entries(q.notas).map(([id, t]) => ({ id, t }))];
    return itens.map((it, i) => ({ ...it, ...(q.pos[it.id] || { x: 30 + (i % 3) * 180, y: 30 + (Math.floor(i / 3) * 190) % 900 }) }));
  }
  function desenharQuadro(corpo) {
    const j = J;
    if (!j.pararQuadro) {
      j.pararQuadro = api.onSnapshot(quadroDe(j.mid), (s) => { if (J !== j) return; j.quadro = limparQuadro(s.data()); if (!j.arrasta) desenhar(); }, (err) => { console.warn('MesArcana: quadro', err); if (J === j && semRegra(err)) aviso('O quadro ainda não funciona: falta publicar as regras novas no Firebase.'); });
    }
    if (!corpo.querySelector('.rola37')) {
      corpo.innerHTML = '<div class="barra37"><button type="button" data-p="nota">+ Anotação</button><button type="button" data-p="fio" aria-pressed="false">Ligar</button><button type="button" class="fim" data-p="menos" aria-label="Diminuir">−</button><button type="button" data-p="mais" aria-label="Aumentar">+</button></div><div class="rola37"><div class="mural37"><div><svg aria-hidden="true"></svg></div></div></div>';
      corpo.querySelector('.mural37>div').addEventListener('pointerdown', pegar);
    }
    const mural = corpo.querySelector('.mural37'), dentro = mural.firstElementChild, cs = cartoes(), z = j.zoom;
    mural.style.width = LARG * z + 'px'; mural.style.height = ALT * z + 'px'; dentro.style.transform = `scale(${z})`;
    corpo.querySelector('[data-p=fio]').setAttribute('aria-pressed', String(j.fio !== null));
    dentro.querySelectorAll('.cartao37').forEach((c) => c.remove());
    for (const c of cs) {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.c = c.id;
      b.className = 'cartao37' + (c.d ? '' : ' nota') + (j.fio === c.id ? ' pego' : ''); b.style.left = c.x + 'px'; b.style.top = c.y + 'px';
      b.innerHTML = c.d ? (c.d.img ? `<img src="${c.d.img}" alt="">` : '') + esc(nome(c.d)) : esc(c.t);
      dentro.append(b);
    }
    tracar(dentro, cs);
    if (S.pronto && !S.erro && j.quadro && !cs.length) aviso('As pistas mostradas pelo Mestre aparecem aqui. Arraste para arrumar e ligue uma na outra.');
  }
  function tracar(dentro, cs) {
    const m = new Map(cs.map((c) => [c.id, c]));
    dentro.querySelector('svg').innerHTML = (J.quadro?.fios || []).filter(([a, b]) => m.has(a) && m.has(b)).map(([a, b]) => { const p = m.get(a), q = m.get(b); return `<line x1="${p.x + 75}" y1="${p.y + 2}" x2="${q.x + 75}" y2="${q.y + 2}"/>`; }).join('');
  }
  function pegar(e) {
    const b = e.target.closest('.cartao37'); if (!b || e.button || J.arrasta) return;
    const j = J, dentro = e.currentTarget, cs = cartoes(), c = cs.find((x) => x.id === b.dataset.c); if (!c) return;
    const x0 = e.clientX, y0 = e.clientY, cx = c.x, cy = c.y; let andou = false;
    j.arrasta = true; b.setPointerCapture(e.pointerId);
    const move = (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      const dx = ev.clientX - x0, dy = ev.clientY - y0;
      if (!andou && Math.hypot(dx, dy) < 7) return;
      andou = true; b.classList.add('arrasta');
      c.x = Math.max(0, Math.min(LARG - 150, Math.round(cx + dx / j.zoom))); c.y = Math.max(0, Math.min(ALT - 80, Math.round(cy + dy / j.zoom)));
      b.style.left = c.x + 'px'; b.style.top = c.y + 'px'; tracar(dentro, cs);
    };
    const fim = (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      ['pointermove', 'pointerup', 'pointercancel'].forEach((t, i) => b.removeEventListener(t, i ? fim : move));
      j.arrasta = false; if (J !== j) return;
      if (ev.type === 'pointercancel') return desenhar();
      if (!andou) return tocarCartao(c);
      j.quadro ||= limparQuadro(null); j.quadro.pos[c.id] = { x: c.x, y: c.y };
      mexer({ p: { [c.id]: { x: c.x, y: c.y } } }); desenhar();
    };
    b.addEventListener('pointermove', move); b.addEventListener('pointerup', fim); b.addEventListener('pointercancel', fim);
  }
  async function tocarCartao(c) {
    const j = J;
    if (j.fio !== null) {
      if (!j.fio) { j.fio = c.id; aviso('Agora toque na outra pista.'); return desenhar(); }
      const de = j.fio; j.fio = ''; aviso('Toque em outra pista para ligar mais, ou em Ligar para terminar.');
      if (de !== c.id) {
        const k = fioDe(de, c.id), tem = j.quadro?.fios.some(([a, b]) => fioDe(a, b) === k);
        j.quadro ||= limparQuadro(null); j.quadro.fios = tem ? j.quadro.fios.filter(([a, b]) => fioDe(a, b) !== k) : [...j.quadro.fios, k.split('_')];
        mexer({ f: { [k]: tem ? api.deleteField() : 1 } });
      }
      return desenhar();
    }
    if (c.d) return ir('ver', { id: c.id });
    const t = await api.perguntar('Mudar a anotação (deixe vazio para apagar)', c.t);
    if (t === null || J !== j) return;
    const v = t.trim().slice(0, 200);
    if (v) mexer({ n: { [c.id]: { t: v } } }); else tirarDoQuadro(j.mid, c.id);
  }
  async function quadroTocar(a) {
    const j = J;
    if (a === 'mais' || a === 'menos') { j.zoom = Math.max(.4, Math.min(1.4, j.zoom + (a === 'mais' ? .2 : -.2))); return desenhar(); }
    if (a === 'fio') { j.fio = j.fio === null ? '' : null; aviso(j.fio === '' ? 'Toque em duas pistas para ligar. Repita para tirar o fio.' : ''); return desenhar(); }
    if (a === 'nota') {
      if (Object.keys(j.quadro?.notas || {}).length >= 80) return aviso('O quadro já tem 80 anotações. Apague uma antes.');
      const t = (await api.perguntar('O que você quer anotar?'))?.trim().slice(0, 200); if (!t || J !== j) return;
      const id = novoId('n'), r = j.d.querySelector('.rola37');
      mexer({ n: { [id]: { t } }, p: { [id]: { x: Math.round(Math.min(LARG - 150, (r.scrollLeft + 40) / j.zoom)), y: Math.round(Math.min(ALT - 80, (r.scrollTop + 40) / j.zoom)) } } });
    }
  }

  return {
    abrir, fechar,
    /* a arena abriu ou fechou: mid vazio desliga */
    arena(mid) {
      const m = mid || null; if (naArena === m) return;
      naArena = m; avisadas = new Set();
      if (m && !api.dono(m)) ligar(m); else soltar();
      if (!m) { cartao?.remove(); cartao = null; }
    },
    contar
  };
};
