/* MesArcana · danos: os tipos de dano e quem sofre metade, nada ou o dobro.
   Usado por arena.html (contas do combate), fichas.html (tipo de cada ataque) e bestiario.html (defesas do monstro).

   Uma defesa é uma lista de palavras. Cada uma é um tipo de dano ('fogo') ou uma destas:
     'comum'              concussão, corte e perfuração de arma sem magia
     'comum-prata'        o mesmo, menos arma de prata        'comum-adamante'  o mesmo, menos arma de adamante
     'corte-adamante'     corte e perfuração de arma sem magia, menos de adamante (Xorn)
     'magia'              dano de magia (Arquimago)
     'perfurante-mágica'  perfuração de arma mágica na mão de um herói (Rakshasa)
   De onde o dano vem: { mat: '' | 'magica' | 'prata' | 'adamante', magia: true se é magia, heroi: true se quem bate é herói }.

   Dano extra em texto: "2d8 veneno, CON 11, metade" pede um teste de Constituição com CD 11; quem passa sofre metade.
   Sem "metade", quem passa não sofre nada. Sem o teste, entra direto: "1d6 fogo". */
(() => {
  'use strict';
  const TIPOS = ['ácido', 'concussão', 'cortante', 'elétrico', 'energia', 'fogo', 'frio', 'necrótico', 'perfurante', 'psíquico', 'radiante', 'trovão', 'veneno'];
  const ARMA = ['concussão', 'cortante', 'perfurante'];
  const ESPECIAIS = { comum: 'armas sem magia', 'comum-prata': 'armas sem magia (menos as de prata)', 'comum-adamante': 'armas sem magia (menos as de adamante)',
    'corte-adamante': 'corte e perfuração de armas sem magia (menos as de adamante)', magia: 'magias', 'perfurante-mágica': 'perfuração de arma mágica na mão de alguém bondoso' };
  const MATERIAIS = { comum: 'Comum', magica: 'Mágica', prata: 'De prata', adamante: 'De adamante' };
  const TESTES = { for: 'forca', des: 'destreza', con: 'constituicao', int: 'inteligencia', sab: 'sabedoria', car: 'carisma' };
  const simples = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  // outros nomes que aparecem nas magias e no que as pessoas escrevem
  const NOMES = [['ácido', /\bacid/], ['concussão', /\b(concuss|contus|contund|impacto)/], ['cortante', /\bcort(e|ante)/], ['elétrico', /\b(eletric|raio|relampago)/], ['energia', /\benergia/],
    ['fogo', /\bfogo/], ['frio', /\b(frio|gelo)/], ['necrótico', /\bnecrotic/], ['perfurante', /\bperfura/], ['psíquico', /\bpsiquic/], ['radiante', /\bradia/], ['trovão', /\b(trovao|trovejante|sonico)/], ['veneno', /\bvenen/]];

  /* todos os tipos citados, na ordem em que aparecem */
  function tipos(txt) {
    const t = simples(txt);
    return NOMES.map(([n, r]) => [n, t.search(r)]).filter(([, p]) => p >= 0).sort((a, b) => a[1] - b[1]).map(([n]) => n);
  }
  const tipo = (txt) => tipos(txt)[0] || '';

  /* "1d6 fogo + 2d8 veneno, CON 11, metade" -> [{ dice, sides, fixo, tipo, cd, teste, metade }, …] */
  function extras(txt) {
    return [...String(txt ?? '').matchAll(/(\d{0,2})d(\d{1,3})(?:\s*\+\s*(\d{1,2})(?![\dd]))?((?:(?!\d{0,2}d\d)[^;])*)/gi)].map(([, n, lados, fixo, resto]) => {
      const t = simples(resto), x = /\b(for(?:ca)?|des(?:treza)?|con(?:stituicao)?|int(?:eligencia)?|sab(?:edoria)?|car(?:isma)?)\s*(?:\(?\s*cd\s*)?(\d{1,2})\b/.exec(t) || (() => { const y = /\bcd\s*(\d{1,2})\s*(?:de\s+|em\s+)?(for|des|con|int|sab|car)/.exec(t); return y && [y[0], y[2], y[1]]; })();
      return { dice: n === '' ? 1 : +n, sides: +lados, ...(fixo && { fixo: +fixo }), tipo: tipo(resto), ...(x && { teste: TESTES[x[1].slice(0, 3)], cd: +x[2], metade: /\bmetade\b/.test(t) }) };
    }).filter((d) => d.dice >= 1 && d.dice <= 20 && d.sides >= 2 && d.sides <= 100).slice(0, 5);
  }

  const DEFESAS = [...TIPOS, ...Object.keys(ESPECIAIS)];
  const limpar = (l) => [...new Set(Array.isArray(l) ? l : [])].filter((x) => DEFESAS.includes(x));
  function pega(defesa, t, o) {
    if (defesa === t) return true;
    const magica = o.magia || o.mat === 'magica', arma = ARMA.includes(t) && !magica;
    switch (defesa) {
      case 'comum': return arma;
      case 'comum-prata': return arma && o.mat !== 'prata';
      case 'comum-adamante': return arma && o.mat !== 'adamante';
      case 'corte-adamante': return arma && t !== 'concussão' && o.mat !== 'adamante';
      case 'magia': return !!o.magia;
      case 'perfurante-mágica': return t === 'perfurante' && o.mat === 'magica' && !o.magia && !!o.heroi;
      default: return false;
    }
  }
  /* partes: [{ n, tipo }]; def: { rs: resiste, im: imune, vu: vulnerável }. Primeiro a metade, depois o dobro, como no livro.
     Duas resistências ao mesmo dano valem uma. Devolve o total e uma frase para cada mudança. */
  function aplicar(partes, def = {}, origem = {}) {
    const soma = new Map(), notas = [];
    for (const { n, tipo: t } of partes) soma.set(t || '', (soma.get(t || '') || 0) + Math.max(0, n));
    let total = 0, bruto = 0;
    for (const [t, n] of soma) {
      bruto += n;
      if (!n) continue;
      let nome = '';
      // a frase não conta qual arma funcionaria: isso o grupo descobre jogando
      const tem = (k) => { const d = limpar(def[k]).find((x) => pega(x, t, origem)); if (d) nome = d === t ? t : d === 'magia' ? 'magia' : d === 'perfurante-mágica' ? t : t + ' de arma sem magia'; return !!d; };
      if (tem('im')) { notas.push('imune a ' + nome); continue; }
      let v = n;
      if (tem('rs')) { v = Math.floor(v / 2); notas.push('resiste a ' + nome + ' (metade)'); }
      if (tem('vu')) { v *= 2; notas.push('vulnerável a ' + nome + ' (dobro)'); }
      total += v;
    }
    return { total, bruto, notas };
  }

  /* reparte um total menor (a metade de quem passou no teste) entre os tipos, sem perder ponto no arredondamento */
  function divide(partes, total) {
    const s = partes.reduce((n, p) => n + p.n, 0);
    if (s <= 0 || total === s) return partes;
    const r = partes.map((p) => ({ ...p, n: Math.floor(p.n * total / s) })); r[0].n += total - r.reduce((n, p) => n + p.n, 0);
    return r;
  }

  /* o que a raça resiste, lido dos traços de racas.js. Draconato depende do dragão: o Mestre marca na arena. */
  function daRaca(raca) {
    return [...new Set((Object.hasOwn(window.MesaRacas || {}, raca || '') ? window.MesaRacas[raca] : []).flatMap(([, t]) => { const x = /([^.]*)sofre metade do dano ([^.]*)/i.exec(t || ''); return x ? tipos(/^dele/.test(x[2]) ? x[1] : x[2]) : []; }))];
  }

  const texto = (l) => limpar(l).map((d) => ESPECIAIS[d] || d).join(', ');
  /* campos para marcar as defesas, um por tipo. Vale "", rs (metade), im (nada) ou vu (dobro); arma comum tem também o material. */
  const OPCOES = [['', 'Normal'], ['rs', 'Metade'], ['im', 'Nada'], ['vu', 'Dobro']];
  const COMUNS = [['', 'Normal'], ...['rs', 'im'].flatMap((k) => ['comum', 'comum-prata', 'comum-adamante'].map((d) => [k + ' ' + d, (k === 'rs' ? 'Metade' : 'Nada') + { comum: '', 'comum-prata': ', menos prata', 'comum-adamante': ', menos adamante' }[d]]))];
  function campos(def = {}) {
    const de = (d) => ['im', 'rs', 'vu'].find((k) => limpar(def[k]).includes(d)) || '', comum = COMUNS.find(([v]) => v && limpar(def[v.slice(0, 2)]).includes(v.slice(3)))?.[0] || '';
    const sel = (d, nome, l, v) => '<label>' + nome + '<select data-defesa="' + d + '">' + l.map(([k, n]) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>';
    const outras = ['corte-adamante', 'perfurante-mágica'].filter(de);
    return sel('comuns', 'Armas sem magia', COMUNS, comum) + [...TIPOS, 'magia', ...outras].map((d) => sel(d, d === 'magia' ? 'Magias' : ESPECIAIS[d] || d[0].toUpperCase() + d.slice(1), OPCOES, de(d))).join('');
  }
  function lerCampos(el) {
    const r = { rs: [], im: [], vu: [] };
    for (const s of el.querySelectorAll('[data-defesa]')) { const [k, comum] = s.value.split(' '); if (r[k]) r[k].push(comum || s.dataset.defesa); }
    return r;
  }
  window.MesaDanos = { TIPOS, MATERIAIS, DEFESAS, tipo, tipos, extras, limpar, aplicar, divide, daRaca, texto, campos, lerCampos };
})();
