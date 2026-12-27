/* MesArcana · editor da ficha livre, na página de fichas (fichas.html)
   As contas e o formato ficam em livre.js. Aqui só a tela: desenha os blocos e guarda o que a pessoa muda. */
'use strict';
window.MesaLivreEditor = ({ raiz, ficha, mudar, rolar, avisar, confirmar }) => {
  const L = window.MesaLivre, A = window.MesaAnim;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), sinal = (n) => (n < 0 ? '' : '+') + n;
  const NOVO = { atributo: ['Novo atributo', { conta: '0' }], pericia: ['Novo teste', { conta: '0', d20: '' }], recurso: ['Novo recurso', { atual: 10, conta: '10' }], ataque: ['Novo ataque', { conta: '0', d20: '', dano: '1d6', alcance: 1.5 }], texto: ['Novo texto', { texto: '' }], lista: ['Nova lista', { itens: [] }] };
  const BOTAO = { atributo: '+ Atributo', pericia: '+ Teste', recurso: '+ Recurso', ataque: '+ Ataque', texto: '+ Texto', lista: '+ Lista' };
  const DICA = { atributo: 'Um número, ou uma conta como 10 + Agilidade.', pericia: 'Toque em Rolar para testar.', recurso: 'Vida, mana, sanidade, munição.', ataque: 'Aparecem nas ações da Arena.' };
  let aberto = '', desenho = '', campoAtivo = null;
  const saiu = new Map();
  const campo = (rotulo, c, extra = '', cls = '') => `<div class="${cls}"><label class="f">${rotulo}<input data-c="${c}" ${extra}></label></div>`;
  const D20 = campo('Quantos d20 rola', 'd20', 'maxlength="60" placeholder="1"') + '<p class="dica larga">Vazio rola 1. Com 2 ou mais, fica o maior. Com 0, rola 2 e fica o menor. Pode ser um atributo.</p>';

  function abertoHtml(b, i, total) {
    const nome = campo('Nome', 'nome', 'maxlength="40"');
    const corpo = { atributo: campo('Valor ou conta', 'conta', 'maxlength="120"'),
      pericia: campo('Bônus', 'conta', 'maxlength="120" placeholder="Ex.: Agilidade + 2"') + D20,
      recurso: campo('Máximo', 'conta', 'maxlength="120" placeholder="Ex.: 10 + Vigor * 2"'),
      ataque: campo('Bônus para acertar', 'conta', 'maxlength="120" placeholder="Ex.: Luta"') + campo('Dano', 'dano', 'maxlength="120" placeholder="Ex.: 1d8 + Força"') + campo('Alcance em metros', 'alcance', 'type="number" inputmode="decimal" min="1.5" max="100" step="0.5"') + D20
        + `<div><label class="f">Animação<select data-c="forma">${A.opcoes('forma')}</select></label></div><div><label class="f">Elemento<select data-c="elemento">${A.opcoes('elemento')}</select></label></div>`,
      texto: '', lista: '' }[b.tipo];
    return `<div class="campos">${nome}${corpo}${['texto', 'lista'].includes(b.tipo) ? '' : '<div class="larga"><p class="dica">Toque para pôr na conta:</p><div class="escolhas nomes"></div></div>'}
      <div class="botoes"><button data-a="subir" ${i ? '' : 'disabled'}>Subir</button><button data-a="descer" ${i < total - 1 ? '' : 'disabled'}>Descer</button><button data-a="copiar">Duplicar</button><button data-a="tirar" class="dng">Tirar</button></div></div>`;
  }
  function blocoHtml(b, i, total) {
    const on = aberto === b.id, nome = `<button class="nome" data-a="abrir" aria-expanded="${on}"></button>`;
    const linha = { atributo: `${nome}<input class="curto" data-c="conta" maxlength="120" aria-label="Valor"><span class="num igual"></span>`,
      pericia: `${nome}<span class="num"><b data-s="valor"></b></span><button class="pri rolar" data-a="rolar">Rolar</button>`,
      recurso: `${nome}<span class="conta"><button data-a="menos" aria-label="Tirar 1">−</button><input data-c="atual" type="number" inputmode="numeric" aria-label="Agora"><span data-s="valor"></span><button data-a="mais" aria-label="Somar 1">+</button></span>`,
      ataque: `${nome}<span class="num">Acerto<b data-s="valor"></b></span><span class="num">Dano<b data-s="dano"></b></span><button class="pri rolar" data-a="rolar">Rolar</button>`,
      texto: nome, lista: nome }[b.tipo];
    return `<div class="atk bloco ${on ? 'aberto' : ''}" data-b="${b.id}" data-tipo="${b.tipo}"><div class="linha">${linha}</div>`
      + (b.tipo === 'texto' ? '<textarea data-c="texto" maxlength="2000" aria-label="Texto"></textarea>' : b.tipo === 'lista' ? '<textarea data-c="itens" maxlength="6000" aria-label="Itens, um por linha" placeholder="Um item por linha"></textarea>' : '')
      + `<p class="aviso" hidden></p><p class="saiu" aria-live="polite"></p>${on ? abertoHtml(b, i, total) : ''}</div>`;
  }
  function html(l) {
    const secoes = Object.entries(L.TIPOS).map(([tipo, titulo]) => {
      const bs = l.blocos.filter((b) => b.tipo === tipo);
      return `<section class="card"><h3>${titulo}</h3>${DICA[tipo] ? `<p class="dica">${DICA[tipo]}</p>` : ''}<div class="blocos ${tipo}">${bs.map((b, i) => blocoHtml(b, i, bs.length)).join('')}</div><button data-novo="${tipo}">${BOTAO[tipo]}</button></section>`;
    });
    const uso = ([k, [nome, tipos, sobre]]) => `<div><label class="f">${nome}<select data-uso="${k}"><option value="">Nenhum</option>${l.blocos.filter((b) => tipos.includes(b.tipo) && b.nome).map((b) => `<option value="${b.id}">${esc(b.nome)}</option>`).join('')}</select></label><p class="dica">${sobre}</p></div>`;
    const us = Object.entries(L.USOS);
    return secoes.join('') + `<section class="card arena-livre"><h3>Na Arena</h3><p class="dica">Diga qual número a Arena usa. O combate rola d20 e compara com a Defesa. Tirar 20 no dado dobra os dados do dano. Tirar 1 erra.</p><p class="aviso" id="livre-falta" hidden></p>
      <div class="usos">${us.slice(0, 3).map(uso).join('')}</div><details class="todos"><summary>Mais ligações</summary><div class="usos">${us.slice(3).map(uso).join('')}</div></details></section>`;
  }
  const valorDe = (b, c) => (c === 'itens' ? b.itens.join('\n') : c === 'forma' || c === 'elemento' ? A.partes(b.anim)[c === 'forma' ? 0 : 1] : b[c] ?? '');
  const por = (el, v) => { if (document.activeElement !== el && el.value !== String(v)) el.value = v; };

  function atualizar() {
    const s = ficha(); if (!L.daFicha(s)) return;
    const l = s.livre;
    // só refaz a tela quando os blocos mudam; ao digitar, trocam só os números
    const agora = JSON.stringify([s.id, aberto, l.blocos.map((b) => [b.id, b.nome])]);
    if (agora !== desenho) {
      const mais = raiz.querySelector('.arena-livre details')?.open; desenho = agora; raiz.innerHTML = html(l);
      if (mais) raiz.querySelector('.arena-livre details').open = true;
    }
    const c = L.calc(l);
    raiz.querySelectorAll('[data-uso]').forEach((el) => por(el, l.usos[el.dataset.uso] || ''));
    const falta = ['vida', 'defesa', 'iniciativa'].filter((k) => !l.usos[k]).map((k) => L.USOS[k][0]), av = raiz.querySelector('#livre-falta');
    av.hidden = !falta.length; av.textContent = 'Falta escolher: ' + falta.join(', ') + '.';
    raiz.querySelectorAll('[data-b]').forEach((box) => {
      const b = l.blocos.find((x) => x.id === box.dataset.b), q = (x) => box.querySelector(x); if (!b) return;
      box.querySelectorAll('[data-c]').forEach((el) => por(el, valorDe(b, el.dataset.c)));
      q('.nome').textContent = b.nome || 'Sem nome';
      if (b.tipo === 'texto' || b.tipo === 'lista') return;
      const r = c.de(b), d = 'd20' in b ? c.d20(b) : { v: 1 }, dn = b.tipo === 'ataque' ? c.dano(b) : {}, v = q('[data-s="valor"]');
      if (b.tipo === 'atributo') q('.igual').textContent = /^\s*-?\d+\s*$/.test(b.conta) ? '' : '= ' + r.v;
      else v.textContent = b.tipo === 'recurso' ? '/ ' + r.v : sinal(r.v) + (d.v === 1 ? '' : ' · ' + (d.v > 1 ? d.v : 2 - d.v) + 'd20');
      if (b.tipo === 'ataque') q('[data-s="dano"]').textContent = L.danoTexto(dn.v) || '—';
      const erro = r.erro || d.erro || dn.erro || (b.tipo === 'ataque' && !dn.v.dados.length ? 'Falta o dado do dano, como 1d8. Sem ele, o ataque não aparece na Arena.' : ''), p = q('.aviso');
      p.hidden = !erro; p.textContent = erro || '';
      q('.saiu').innerHTML = saiu.get(s.id + b.id) || '';
      const nomes = q('.nomes');
      if (nomes) { const h = l.blocos.filter((x) => x !== b && x.nome && ['atributo', 'pericia', 'recurso'].includes(x.tipo)).map((x) => `<button data-nome="${esc(x.nome)}">${esc(x.nome)}</button>`).join(''); if (nomes.dataset.h !== h) { nomes.dataset.h = h; nomes.innerHTML = h; } }
    });
  }
  const guarda = (fn) => mudar((s) => { fn(s.livre, s); L.espelhar(s); });
  const doBloco = (l, el) => l.blocos.find((b) => b.id === el.closest('[data-b]')?.dataset.b);

  function gravaCampo(el) {
    const c = el.dataset.c;
    guarda((l, s) => {
      const b = doBloco(l, el); if (!b) return;
      if (c === 'itens') b.itens = el.value.split('\n').slice(0, 60).map((x) => x.slice(0, 100));
      else if (c === 'atual') { b.atual = Math.trunc(Math.max(-999, Math.min(9999, Number(el.value) || 0))); if (l.usos.vida === b.id) s.hpCurr = b.atual; }
      else if (c === 'alcance') b.alcance = Math.max(1.5, Math.min(100, Number(el.value) || 1.5));
      else if (c === 'forma' || c === 'elemento') { const p = A.partes(b.anim); p[c === 'forma' ? 0 : 1] = el.value; const a = window.MesaAtaques.limparAnim(p.join('.')); if (a) b.anim = a; else delete b.anim; }
      else b[c] = el.value;
    });
  }
  raiz.addEventListener('focusin', (e) => { if (['conta', 'd20', 'dano'].includes(e.target.dataset.c)) campoAtivo = e.target; });
  raiz.addEventListener('input', (e) => { if (e.target.dataset.c && e.target.dataset.c !== 'nome') gravaCampo(e.target); });
  raiz.addEventListener('change', (e) => {
    const t = e.target;
    // o nome só vale ao sair do campo: as contas que usam o nome antigo mudam junto
    if (t.dataset.c === 'nome') { const novo = t.value; guarda((l) => { const b = doBloco(l, t); if (b) L.renomear(l, b, novo); }); }
    else if (t.dataset.uso) guarda((l, s) => {
      const k = t.dataset.uso; if (t.value) l.usos[k] = t.value; else delete l.usos[k];
      if (k === 'vida') { const b = L.achar(l, 'vida'); if (b) s.hpCurr = b.atual; }
    });
  });
  raiz.addEventListener('focusout', () => setTimeout(atualizar));
  raiz.addEventListener('click', async (e) => {
    const t = e.target.closest('button'), s = ficha(); if (!t || !L.daFicha(s)) return;
    if (t.dataset.novo) {
      if (s.livre.blocos.length >= L.MAX) return avisar('A ficha já tem ' + L.MAX + ' blocos. Tire um para pôr outro.');
      const [nome, resto] = NOVO[t.dataset.novo], id = L.novoId(); aberto = id;
      guarda((l) => { const b = { id, tipo: t.dataset.novo, nome: '', ...structuredClone(resto) }; l.blocos.push(b); L.renomear(l, b, nome); });
      const n = raiz.querySelector(`[data-b="${id}"] [data-c="nome"]`); n.focus(); n.select(); return;
    }
    if (t.dataset.nome) {
      const box = t.closest('[data-b]'), el = campoAtivo?.isConnected && box.contains(campoAtivo) ? campoAtivo : box.querySelector('.campos [data-c="conta"]');
      const v = el.value.trim(); el.value = !v || v === '0' ? t.dataset.nome : v + (/[-+*/(]$/.test(v) ? ' ' : ' + ') + t.dataset.nome;
      return gravaCampo(el);
    }
    const b = doBloco(s.livre, t), a = t.dataset.a; if (!b || !a) return;
    if (a === 'abrir') { aberto = aberto === b.id ? '' : b.id; return atualizar(); }
    if (a === 'mais' || a === 'menos') return guarda((l, x) => { const k = doBloco(l, t); k.atual = Math.max(-999, Math.min(9999, k.atual + (a === 'mais' ? 1 : -1))); if (l.usos.vida === k.id) x.hpCurr = k.atual; });
    if (a === 'rolar') {
      const c = L.calc(s.livre), d = c.d20(b).v, r = b.tipo === 'ataque' ? rolar.ataque({ quem: s.name, titulo: b.nome || 'Ataque', acerto: c.de(b).v, d, ...(({ dados, bonus }) => ({ dados, bonus }))(c.dano(b).v) }) : rolar.teste({ quem: s.name, titulo: b.nome || 'Teste', mod: c.de(b).v, d });
      saiu.set(s.id + b.id, r); return atualizar();
    }
    if (a === 'copiar') {
      if (s.livre.blocos.length >= L.MAX) return avisar('A ficha já tem ' + L.MAX + ' blocos.');
      const id = L.novoId(); aberto = id;
      return guarda((l) => { const x = { ...structuredClone(doBloco(l, t)), id, nome: '' }; l.blocos.splice(l.blocos.findIndex((y) => y.id === b.id) + 1, 0, x); L.renomear(l, x, b.nome); });
    }
    if (a === 'tirar') {
      if (!await confirmar(`Tirar “${b.nome || 'Sem nome'}” da ficha?`)) return;
      aberto = ''; return guarda((l) => { l.blocos = l.blocos.filter((x) => x.id !== b.id); for (const k in l.usos) if (l.usos[k] === b.id) delete l.usos[k]; });
    }
    if (a === 'subir' || a === 'descer') guarda((l) => {
      const irmaos = l.blocos.filter((x) => x.tipo === b.tipo), outro = irmaos[irmaos.findIndex((x) => x.id === b.id) + (a === 'subir' ? -1 : 1)]; if (!outro) return;
      const i = l.blocos.findIndex((x) => x.id === b.id), j = l.blocos.indexOf(outro); [l.blocos[i], l.blocos[j]] = [l.blocos[j], l.blocos[i]]; desenho = '';
    });
  });

  /* o que vai na imagem JPEG: [título, linhas] */
  function resumo(s) {
    const l = s.livre, c = L.calc(l), de = (t) => l.blocos.filter((b) => b.tipo === t);
    return [['Atributos', [de('atributo').map((b) => `${b.nome} ${c.de(b).v}`).join('  ·  ')]],
      ['Recursos', [de('recurso').map((b) => `${b.nome} ${b.atual}/${c.de(b).v}`).join('  ·  ')]],
      ['Testes', [de('pericia').map((b) => { const d = c.d20(b).v; return `${b.nome} ${sinal(c.de(b).v)}${d === 1 ? '' : ' (' + L.dadosTexto(d) + ')'}`; }).join('  ·  ')]],
      ['Ataques', de('ataque').map((b) => `${b.nome}: acerto ${sinal(c.de(b).v)}, dano ${L.danoTexto(c.dano(b).v) || '—'}`)],
      ...de('texto').map((b) => [b.nome || 'Texto', [b.texto]]), ...de('lista').map((b) => [b.nome || 'Lista', b.itens.filter((x) => x.trim()).map((x) => '• ' + x)])
    ].filter(([, x]) => x.join('').trim());
  }
  return { atualizar, resumo };
};
