/* Painel do launcher do Mestre. Só existe dentro do programa: no navegador window.MesArcanaLauncher não existe
   e este arquivo não faz nada. index.html entrega as mesas e as ações por MesArcanaPainel.ligar. */
(function () {
  const L = window.MesArcanaLauncher;
  if (!L) return;
  let hub = null, velho = '', escolhida = null, fechado = false, ocupado = '', modos = {}, pasta = '', codigo = '', vez = 0;
  const el = (tag, props = {}, ...filhos) => { const e = Object.assign(document.createElement(tag), props); e.append(...filhos.filter((x) => x != null)); return e; };
  const css = el('style', { textContent: `
#painel-launcher{position:fixed;inset:0;z-index:55;display:grid;grid-template-columns:300px 1fr;background:radial-gradient(circle at 70% 20%,#2b2140,#09090b 65%);color:#f4f4f6}
html:has(#painel-launcher:not([hidden])){overflow:hidden}
#painel-launcher[hidden]{display:none}
#painel-launcher aside{background:#111115ee;border-right:1px solid #32323c;display:flex;flex-direction:column;min-height:0}
#painel-launcher aside h1{font:700 24px Cinzel,Georgia,serif;color:#d4af37;padding:22px 20px 12px;margin:0}
#painel-launcher .lista{flex:1;overflow:auto;padding:0 10px}
#painel-launcher .lista button{display:block;width:100%;text-align:left;background:none;border:1px solid transparent;border-radius:10px;color:inherit;padding:12px;margin-bottom:4px;cursor:pointer}
#painel-launcher .lista button:hover{background:#23232a}
#painel-launcher .lista button[aria-current=true]{background:#2a2a33;border-color:#8c7328}
#painel-launcher .lista small{display:block;color:#b4b4be}
#painel-launcher .pe{padding:12px;border-top:1px solid #32323c;display:grid;gap:6px;font-size:14px}
#painel-launcher main{display:flex;flex-direction:column;justify-content:flex-end;padding:48px;min-width:0;overflow:auto}
#painel-launcher main h2{font:700 42px/1.15 Cinzel,Georgia,serif;margin:0 0 8px;overflow-wrap:anywhere}
#painel-launcher main p{color:#b4b4be;max-width:620px;margin:0 0 14px}
#painel-launcher .jogar{align-self:flex-start;background:#d4af37;color:#141106;border:0;border-radius:12px;font:700 22px Cinzel,Georgia,serif;padding:18px 54px;cursor:pointer;margin:8px 0 16px}
#painel-launcher .jogar:disabled{opacity:.5;cursor:default}
#painel-launcher .linha{display:flex;flex-wrap:wrap;gap:8px}
#painel-launcher .codigo{font-size:34px;letter-spacing:8px;color:#f4f4f6}
#voltar-launcher{position:fixed;left:12px;bottom:12px;z-index:54}` });
  const painel = el('section', { id: 'painel-launcher' }), voltar = el('button', { id: 'voltar-launcher', className: 'btn btn-sm', type: 'button', textContent: '◂ Campanhas', hidden: true });
  painel.setAttribute('aria-label', 'Campanhas');
  voltar.onclick = () => { fechado = false; desenha(); };
  const botao = (textContent, onclick, className = 'btn btn-sm') => el('button', { type: 'button', textContent, onclick, className, disabled: !!ocupado });

  async function faz(texto, f, falha) {
    if (ocupado) return;
    ocupado = texto; desenha();
    try { return await f(); } catch (e) { console.warn('MesArcana launcher:', e); hub.aviso(falha); return null; } finally { ocupado = ''; desenha(); }
  }
  async function vejaModo(id) {
    const n = ++vez;
    try { const m = await hub.modo(id); if (n === vez) { modos[id] = m; desenha(); } } catch (e) { console.warn('MesArcana launcher:', e); }
  }
  const guardar = (m) => faz('Guardando a campanha no computador…', async () => { await hub.guardar(m.id); modos[m.id] = await hub.modo(m.id); }, 'Não deu para guardar no computador. A campanha continua na nuvem, como estava.');
  const levar = (m) => faz('Levando a campanha para a nuvem…', async () => { await hub.levar(m.id); modos[m.id] = await hub.modo(m.id); }, 'Não deu para levar para a nuvem. A campanha continua neste computador.');
  async function entrar() {
    const t = setInterval(async () => { codigo = await L.codigoLogin().catch(() => ''); desenha(); }, 400);
    try { await faz('Termine o login no navegador que abriu.', () => hub.entrar(), 'O login não terminou. Tente de novo.'); } finally { clearInterval(t); codigo = ''; desenha(); }
  }

  function centro(m) {
    if (!hub.conta()) return [el('h2', { textContent: 'MesArcana' }), el('p', { textContent: ocupado || 'Entre com o Google para ver as suas campanhas.' }),
      codigo ? el('p', { className: 'codigo', textContent: codigo }) : null, el('button', { type: 'button', className: 'jogar', textContent: ocupado ? 'Abrir de novo' : 'Entrar', onclick: () => { if (!ocupado) entrar(); else hub.entrar().catch(() => {}); } })];
    if (!m) return [el('h2', { textContent: 'Nenhuma campanha ainda' }), el('p', { textContent: 'Crie a primeira para começar a preparar.' }), el('button', { type: 'button', className: 'jogar', textContent: 'Nova campanha', onclick: nova })];
    const modo = modos[m.id], longe = modo === 'longe';
    const texto = { computador: 'Atos, mapas e Cenas ficam neste computador. Os jogadores recebem só o que está em cena.', nuvem: 'Atos, mapas e Cenas ficam na nuvem, como no site.',
      longe: 'Os arquivos desta campanha não estão nesta pasta. Copie a pasta das campanhas do outro computador ou escolha onde ela está.' }[modo] || 'Conferindo onde estão os arquivos…';
    return [el('h2', { textContent: m.name }), el('p', { textContent: [m.model, m.theme, m.quando].filter(Boolean).join(' · ') }), el('p', { textContent: ocupado || texto }),
      el('button', { type: 'button', className: 'jogar', textContent: m.started ? 'Voltar à sessão' : 'Preparar', disabled: !!ocupado || !modo || longe, onclick: () => { hub.abrir(m.id); desenha(); } }),
      el('div', { className: 'linha' }, modo === 'nuvem' ? botao('Guardar neste computador', () => guardar(m)) : null, modo === 'computador' ? botao('Levar para a nuvem', () => levar(m)) : null,
        botao('Convidar jogadores', () => hub.convidar(m.id)), botao('Editar', () => { fechado = true; desenha(); hub.editar(m.id); }))];
  }
  // Até a 0.1.1 o launcher não se atualizava: aqui o site pede a troca. Sem resposta do GitHub, segue como está.
  const INSTALADOR = 'https://github.com/MesArcana/MesArcana/releases/latest/download/MesArcana-Instalador.exe';
  async function confereVersao(versao) {
    if (!/^0\.1\./.test(versao)) return;
    const r = await fetch('https://api.github.com/repos/MesArcana/MesArcana/releases/latest'); if (!r.ok) return;
    const ultima = /^launcher-v([\d.]+)$/.exec((await r.json()).tag_name)?.[1];
    if (ultima && !ultima.startsWith('0.1.')) { velho = ultima; desenha(); }
  }
  const nova = () => { fechado = true; desenha(); hub.editar(null); };

  function desenha() {
    if (!hub) return;
    const dentro = hub.arenaAberta();
    if (velho && !dentro) {
      painel.hidden = false; voltar.hidden = true;
      return painel.replaceChildren(el('main', { style: 'grid-column:1/-1' }, el('h2', { textContent: 'Atualize o launcher' }),
        el('p', { textContent: `Saiu a versão ${velho}. Baixe, feche o launcher e instale por cima. Depois desta, as próximas entram sozinhas.` }), el('p', { textContent: 'Suas campanhas continuam no computador.' }),
        el('button', { type: 'button', className: 'jogar', textContent: 'Baixar', onclick: () => window.open(INSTALADOR) })));
    }
    painel.hidden = dentro || fechado; voltar.hidden = dentro || !fechado;
    if (painel.hidden) return;
    const mesas = hub.conta() ? hub.campanhas() : [];
    if (!mesas.some((m) => m.id === escolhida)) escolhida = mesas[0]?.id || null;
    if (escolhida && !(escolhida in modos)) { modos[escolhida] = ''; vejaModo(escolhida); }
    const foco = painel.contains(document.activeElement) ? document.activeElement.textContent : '';
    painel.replaceChildren(
      el('aside', {}, el('h1', { textContent: 'MesArcana' }),
        el('div', { className: 'lista' }, ...mesas.map((m) => {
          const b = el('button', { type: 'button', disabled: !!ocupado, onclick: () => { escolhida = m.id; delete modos[m.id]; desenha(); } }, el('b', { textContent: m.name }), el('small', { textContent: m.started ? 'Em sessão' : m.quando || '' }));
          b.setAttribute('aria-current', String(m.id === escolhida)); return b;
        })),
        el('div', { className: 'pe' }, hub.conta() ? botao('+ Nova campanha', nova) : null, botao('Abrir a pasta', () => L.mostrarPasta()),
          botao('Trocar de pasta', async () => { const p = await L.escolherPasta().catch(() => null); if (p) { pasta = p; modos = {}; desenha(); } }),
          botao('Ir para o site completo', () => { fechado = true; desenha(); }), el('span', { textContent: pasta, style: 'color:#7a7a86;overflow-wrap:anywhere;font-size:12px' }))),
      el('main', {}, ...centro(mesas.find((m) => m.id === escolhida)).filter(Boolean)));
    if (foco) [...painel.querySelectorAll('button')].find((b) => b.textContent === foco)?.focus();
  }
  window.MesArcanaPainel = {
    ligar(h) {
      hub = h; document.head.append(css); document.body.append(painel, voltar);
      L.versao().then((v) => { pasta = v.pasta; desenha(); return confereVersao(v.versao); }).catch(() => {});
      desenha();
    },
    atualizar: () => desenha(),
  };
})();
