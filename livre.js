/* MesArcana · ficha livre, para jogar qualquer sistema
   Usado por fichas.html (com livre-editor.js) e por arena.html.

   Na ficha: sheet.system = 'livre' e sheet.livre = { sistema, blocos, usos }
     blocos: [{ id, tipo, nome, … }]
       atributo: conta                      um número, ou uma conta com outros blocos: "10 + Agilidade"
       pericia:  conta, d20                 o bônus do teste e quantos d20 rola
       recurso:  atual, conta               vida, mana, sanidade…; a conta diz o máximo
       ataque:   conta, d20, dano, alcance  dano aceita dados e blocos: "1d8 + Força"
       texto:    texto
       lista:    itens                      um item por linha
     d20: vazio = 1. Com mais de 1, fica o maior. Com 0 ou menos, rola 2 ou mais e fica o menor.
     usos: qual bloco a Arena usa como vida, defesa, iniciativa… { vida: id, defesa: id, … }
   A vida de agora fica em sheet.hpCurr, como nas outras fichas: o bloco da vida só mostra. */
(() => {
  'use strict';
  const ID = 'livre', MAX = 80;
  const TIPOS = { atributo: 'Atributos', pericia: 'Perícias e testes', recurso: 'Recursos', ataque: 'Ataques', texto: 'Textos', lista: 'Listas' };
  /* [nome na tela, tipos que servem, explicação] */
  const USOS = {
    vida: ['Vida', ['recurso'], 'Quando chega a 0, o personagem cai.'],
    defesa: ['Defesa', ['atributo', 'pericia'], 'O ataque acerta quando iguala ou passa.'],
    iniciativa: ['Iniciativa', ['pericia', 'atributo'], 'Quem tira mais joga primeiro.'],
    desloc: ['Deslocamento (metros)', ['atributo'], 'Sem escolher, anda 9 metros.'],
    corpo: ['Resistir com o corpo', ['pericia', 'atributo'], 'Vale quando o Mestre pede Força ou Constituição.'],
    reflexo: ['Resistir com reflexo', ['pericia', 'atributo'], 'Vale quando o Mestre pede Destreza.'],
    mente: ['Resistir com a mente', ['pericia', 'atributo'], 'Vale quando o Mestre pede Inteligência, Sabedoria ou Carisma.'],
    cd: ['Dificuldade das suas magias', ['atributo', 'pericia'], 'O número que o alvo precisa igualar para resistir.']
  };
  const RESISTE = { forca: 'corpo', constituicao: 'corpo', destreza: 'reflexo', inteligencia: 'mente', sabedoria: 'mente', carisma: 'mente' };
  const daFicha = (s) => s?.system === ID && !!s.livre;
  const simples = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const txt = (v, n) => String(v ?? '').slice(0, n);
  const prende = (n, min, max) => Math.max(min, Math.min(max, n));
  const novoId = () => 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  function limpar(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    const ids = new Set(), blocos = [];
    for (const b of (Array.isArray(raw.blocos) ? raw.blocos : []).slice(0, MAX)) {
      if (!b || !Object.hasOwn(TIPOS, b.tipo)) continue;
      let id = String(b.id || '').replace(/[^\w-]/g, '').slice(0, 24) || 'b' + (blocos.length + 1);
      while (ids.has(id)) id += 'x';
      ids.add(id);
      const x = { id, tipo: b.tipo, nome: txt(b.nome, 40).trim() };
      if (['atributo', 'pericia', 'recurso', 'ataque'].includes(b.tipo)) x.conta = txt(b.conta, 120);
      if (['pericia', 'ataque'].includes(b.tipo)) x.d20 = txt(b.d20, 60);
      if (b.tipo === 'recurso') x.atual = Math.trunc(prende(Number(b.atual) || 0, -9999, 9999));
      if (b.tipo === 'ataque') { x.dano = txt(b.dano, 120); const m = Number(b.alcance); x.alcance = m > 0 ? prende(m, 1.5, 100) : 1.5; const a = window.MesaAtaques?.limparAnim(b.anim); if (a) x.anim = a; }
      if (b.tipo === 'texto') x.texto = txt(b.texto, 2000);
      if (b.tipo === 'lista') x.itens = (Array.isArray(b.itens) ? b.itens : []).slice(0, 60).map((i) => txt(i, 100));
      blocos.push(x);
    }
    const usos = {};
    for (const [k, [, tipos]] of Object.entries(USOS)) { const b = blocos.find((x) => x.id === raw.usos?.[k]); if (b && tipos.includes(b.tipo)) usos[k] = b.id; }
    return { sistema: txt(raw.sistema, 40), blocos, usos };
  }

  /* ===== contas =====
     Números, nomes de blocos, + - * / e parênteses. A divisão arredonda para baixo. */
  const NOMEAVEL = ['atributo', 'pericia', 'recurso'];
  function nomes(livre) { // do mais longo para o mais curto: "Força de vontade" antes de "Força"
    return livre.blocos.filter((b) => NOMEAVEL.includes(b.tipo) && b.nome).map((b) => ({ b, n: simples(b.nome) })).filter((x) => /[a-z]/.test(x.n)).sort((x, y) => y.n.length - x.n.length);
  }
  /* parte o texto em pedaços: { v: número } | { b: bloco } | { op } */
  function partir(texto, lista) {
    const t = simples(texto).replace(/[−–]/g, '-').replace(/×/g, '*').replace(/÷/g, '/'), out = [];
    for (let i = 0; i < t.length;) {
      const c = t[i];
      if (c === ' ') { i++; continue; }
      const achou = /[^a-z0-9]/.test(t[i - 1] ?? ' ') && lista.find(({ n }) => t.startsWith(n, i) && !/[a-z0-9]/.test(t[i + n.length] ?? ' '));
      if (achou) { out.push({ b: achou.b }); i += achou.n.length; continue; }
      if ('+-*/()'.includes(c)) { out.push({ op: c }); i++; continue; }
      const num = /^\d{1,6}(?:[.,]\d{1,3})?/.exec(t.slice(i));
      if (num && !/[a-z]/.test(t[i + num[0].length] ?? ' ')) { out.push({ v: Number(num[0].replace(',', '.')) }); i += num[0].length; continue; }
      const p = /^[^\s+\-*/()]+/.exec(t.slice(i));
      throw Error('Não achei “' + (p ? p[0] : c) + '” na ficha.');
    }
    return out;
  }
  function resolver(ps, valor) {
    let i = 0;
    const vez = (o) => ps[i]?.op === o && ++i;
    const fator = () => {
      if (vez('-')) return -fator();
      if (vez('+')) return fator();
      if (vez('(')) { const v = soma(); if (!vez(')')) throw Error('Falta fechar o parêntese.'); return v; }
      const p = ps[i++];
      if (p?.v !== undefined) return p.v;
      if (p?.b) return valor(p.b);
      throw Error('A conta está incompleta.');
    };
    const termo = () => { let v = fator(); for (;;) { if (vez('*')) v *= fator(); else if (vez('/')) { const d = fator(); if (!d) throw Error('Não dá para dividir por zero.'); v = Math.floor(v / d); } else return v; } };
    const soma = () => { let v = termo(); for (;;) { if (vez('+')) v += termo(); else if (vez('-')) v -= termo(); else return v; } };
    const v = soma();
    if (i < ps.length) throw Error('Falta um sinal entre os números.');
    return prende(Math.trunc(v), -99999, 99999);
  }
  /* calculadora de uma ficha; cada bloco é calculado uma vez só */
  function calc(livre) {
    const lista = nomes(livre), feito = new Map(), abertos = new Set();
    const conta = (t, vazio = 0) => (String(t ?? '').trim() ? resolver(partir(t, lista), valor) : vazio);
    function valor(b) {
      if (feito.has(b.id)) return feito.get(b.id);
      if (abertos.has(b.id)) throw Error('“' + b.nome + '” depende dele mesmo.');
      abertos.add(b.id);
      try { const v = conta(b.conta); feito.set(b.id, v); return v; } finally { abertos.delete(b.id); }
    }
    const seguro = (f, reserva) => { try { return { v: f() }; } catch (e) { return { v: reserva, erro: e.message }; } };
    /* "2d6 + Força + 1d4": os dados de um lado e a soma do outro */
    function dano(t) {
      const l = [], cru = simples(t).replace(/[−–]/g, '-');
      const resto = cru.replace(/(^|[^a-z0-9])(\d{0,2})d(\d{1,3})(?![a-z0-9])/g, (tudo, antes, n, f, onde) => {
        if (/[-*/(]\s*$/.test(cru.slice(0, onde) + antes)) throw Error('Os dados só podem ser somados.');
        l.push({ dice: n === '' ? 1 : +n, sides: +f }); return antes + '0';
      });
      if (l.length > 6 || !l.every((d) => d.dice >= 1 && d.dice <= 20 && d.sides >= 2 && d.sides <= 100)) throw Error('Confira os dados do dano.');
      return { dados: l, bonus: conta(resto) };
    }
    return {
      /* { v, erro? } de um bloco */
      de: (b) => seguro(() => valor(b), 0),
      d20: (b) => { const r = seguro(() => conta(b.d20, 1), 1); return { ...r, v: prende(r.v, -4, 10) }; },
      dano: (b) => seguro(() => dano(b.dano), { dados: [], bonus: 0 })
    };
  }
  /* Troca o nome de um bloco nas contas dos outros. As contas guardam o nome como a pessoa escreveu. */
  function renomear(livre, b, nome) {
    const antes = simples(b.nome), usados = new Set(livre.blocos.filter((x) => x !== b).map((x) => simples(x.nome)));
    let novo = txt(nome, 40).replace(/[+*/()−×÷]/g, ' ').replace(/\s+/g, ' ').trim();
    if (novo) for (let n = 2, base = novo.slice(0, 36); usados.has(simples(novo)); n++) novo = base + ' ' + n;
    if (antes && novo && NOMEAVEL.includes(b.tipo)) {
      const lista = nomes(livre).map((x) => x.n);
      const troca = (t) => {
        // compara sem acento, letra por letra, para achar o lugar no texto original
        const letras = [...String(t).normalize('NFC')], s = letras.map((c) => simples(c) || (/\s/.test(c) ? ' ' : c.toLowerCase())), junto = s.join('');
        if (junto.length !== letras.length) return t;
        let out = '';
        for (let i = 0; i < letras.length;) {
          const n = /[^a-z0-9]/.test(junto[i - 1] ?? ' ') && lista.find((x) => junto.startsWith(x, i) && !/[a-z0-9]/.test(junto[i + x.length] ?? ' '));
          if (n) { out += n === antes ? novo : letras.slice(i, i + n.length).join(''); i += n.length; } else out += letras[i++];
        }
        return out;
      };
      for (const x of livre.blocos) for (const k of ['conta', 'd20', 'dano']) if (x[k]) x[k] = txt(troca(x[k]), 120);
    }
    b.nome = novo;
  }

  const achar = (livre, uso) => livre.blocos.find((b) => b.id === livre.usos[uso]);
  /* copia vida, defesa e deslocamento para os campos que o resto do site lê */
  function espelhar(s) {
    const l = s.livre, c = calc(l), n = (uso, reserva) => { const b = achar(l, uso); return b ? c.de(b).v : reserva; }, vida = achar(l, 'vida');
    s.hpMax = prende(n('vida', 10), 1, 5000);
    s.hpCurr = prende(Math.trunc(Number(s.hpCurr) || 0), -999, 5000);
    if (vida) vida.atual = s.hpCurr;
    s.ac = prende(n('defesa', 10), 1, 200);
    s.speed = prende(n('desloc', 9), 1, 60) + 'm';
    s.race = l.sistema || 'Ficha livre';
    s.level = 1; s.attackList = []; s.spellList = []; s.buffList = [];
    return s;
  }

  /* ===== Arena ===== */
  function numeros(sheet) {
    const l = limpar(sheet.livre), c = calc(l);
    const teste = (b) => ({ b: prende(c.de(b).v, -999, 999), d: b.d20 === undefined ? 1 : c.d20(b).v }), uso = (k) => { const b = achar(l, k); return b ? teste(b) : { b: 0, d: 1 }; };
    const s = espelhar({ ...sheet, livre: l }), r = { corpo: uso('corpo'), reflexo: uso('reflexo'), mente: uso('mente') };
    return {
      max: s.hpMax, ca: s.ac, speed: s.speed, titulo: [sheet.className, l.sistema].map((x) => txt(x, 60).trim()).filter(Boolean).join(' · ') || 'Personagem',
      attributes: Object.fromEntries(Object.entries(RESISTE).map(([k, p]) => [k, r[p].b])),
      livre36: { ini: uso('iniciativa'), r, cd: achar(l, 'cd') ? uso('cd').b : 10, t: l.blocos.filter((b) => b.tipo === 'pericia' && b.nome).map((b) => ({ n: b.nome, ...teste(b) })) }
    };
  }
  function ataques(sheet) {
    const l = limpar(sheet.livre), c = calc(l), usados = new Set();
    return l.blocos.filter((b) => b.tipo === 'ataque').slice(0, 20).flatMap((b) => {
      const { dados, bonus } = c.dano(b).v;
      if (!dados.length) return []; // sem dado de dano não dá para rolar; a ficha avisa
      let name = b.nome || 'Ataque'; // a jogada é achada pelo nome
      for (let i = 2; usados.has(simples(name)); i++) name = (b.nome || 'Ataque') + ' ' + i;
      usados.add(simples(name));
      return [{ name, attribute: 'forca', range: b.alcance, dice: dados[0].dice, sides: dados[0].sides, ...(dados.length > 1 && { extraDice: dados.slice(1) }), bonus: prende(bonus, -50, 50),
        fixedAttack: prende(c.de(b).v, -999, 999), d20s: c.d20(b).v, damageAttribute: '', animation: 'auto', ...(b.anim && { anim: b.anim }), proficient: false, ficha: true }];
    });
  }
  /* o que vai para a Arena: cabe no limite de cada pedido e não muda quando só a vida de agora muda */
  function resumo(livre, limite) {
    const l = limpar(livre), vida = achar(l, 'vida');
    if (vida) vida.atual = 0;
    for (let k = 0; k < 100; k++) {
      const sobra = JSON.stringify(l).length - limite;
      if (sobra <= 0) break;
      const maior = l.blocos.filter((b) => b.texto || b.itens?.length).sort((a, b) => JSON.stringify(b).length - JSON.stringify(a).length)[0];
      if (!maior) break;
      if (maior.itens) maior.itens.pop(); else maior.texto = maior.texto.slice(0, Math.max(0, maior.texto.length - Math.max(sobra, 50)));
    }
    return l;
  }
  const dadosTexto = (d) => (d === 1 ? '1d20' : d > 1 ? d + 'd20, fica o maior' : 2 - d + 'd20, fica o menor');
  const danoTexto = ({ dados, bonus }) => dados.map((d) => d.dice + 'd' + d.sides).join(' + ') + (bonus ? (bonus < 0 ? ' - ' : ' + ') + Math.abs(bonus) : '');

  /* ===== pontos de partida =====
     Genéricos, sem nome nem regra de livro nenhum: a pessoa troca os nomes e os números pelos do sistema dela. */
  const A = (id, nome, conta) => ({ id, tipo: 'atributo', nome, conta }), P = (id, nome, conta, d20 = '') => ({ id, tipo: 'pericia', nome, conta, d20 });
  const R = (id, nome, atual, conta) => ({ id, tipo: 'recurso', nome, atual, conta }), T = (id, nome) => ({ id, tipo: 'texto', nome, texto: '' });
  const MODELOS = {
    bonus: { nome: 'd20 + bônus', sobre: 'Rola 1d20 e soma. Serve para a maioria dos RPGs de fantasia.', livre: {
      blocos: [A('niv', 'Nível', '1'), A('for', 'Força', '2'), A('agi', 'Agilidade', '2'), A('vig', 'Vigor', '1'), A('int', 'Intelecto', '1'), A('pre', 'Presença', '0'), A('def', 'Defesa', '10 + Agilidade'),
        R('vida', 'Vida', 14, '12 + Vigor * 2 * Nível'), R('ene', 'Energia', 4, '3 + Nível'),
        P('ini', 'Iniciativa', 'Agilidade'), P('lut', 'Luta', 'Força + 2'), P('pon', 'Pontaria', 'Agilidade + 2'), P('fur', 'Furtividade', 'Agilidade'), P('per', 'Percepção', 'Presença'), P('res', 'Resistência', 'Vigor + 2'), P('ref', 'Reflexos', 'Agilidade'), P('von', 'Vontade', 'Presença'),
        { id: 'esp', tipo: 'ataque', nome: 'Espada', conta: 'Luta', d20: '', dano: '1d8 + Força', alcance: 1.5 }, { id: 'arc', tipo: 'ataque', nome: 'Arco', conta: 'Pontaria', d20: '', dano: '1d6', alcance: 30 },
        T('hab', 'Habilidades'), { id: 'moc', tipo: 'lista', nome: 'Mochila', itens: [] }],
      usos: { vida: 'vida', defesa: 'def', iniciativa: 'ini', corpo: 'res', reflexo: 'ref', mente: 'von' } } },
    varios: { nome: 'Vários d20, fica o maior', sobre: 'O atributo diz quantos d20 você rola. Comum em RPGs de investigação e terror.', livre: {
      blocos: [A('for', 'Força', '1'), A('agi', 'Agilidade', '2'), A('vig', 'Vigor', '1'), A('int', 'Intelecto', '2'), A('pre', 'Presença', '1'), A('def', 'Defesa', '10 + Agilidade'),
        R('vida', 'Vida', 18, '16 + Vigor * 2'), R('san', 'Sanidade', 16, '16'), R('esf', 'Esforço', 3, '2 + Presença'),
        P('ini', 'Iniciativa', '0', 'Agilidade'), P('lut', 'Luta', '5', 'Força'), P('pon', 'Pontaria', '5', 'Agilidade'), P('inv', 'Investigação', '5', 'Intelecto'), P('per', 'Percepção', '0', 'Presença'), P('fur', 'Furtividade', '0', 'Agilidade'), P('for2', 'Resistência', '0', 'Vigor'), P('ref', 'Reflexos', '0', 'Agilidade'), P('von', 'Vontade', '0', 'Presença'),
        { id: 'fac', tipo: 'ataque', nome: 'Faca', conta: 'Luta', d20: 'Força', dano: '1d4 + Força', alcance: 1.5 }, { id: 'pis', tipo: 'ataque', nome: 'Pistola', conta: 'Pontaria', d20: 'Agilidade', dano: '1d12', alcance: 18 },
        T('hab', 'Habilidades'), { id: 'moc', tipo: 'lista', nome: 'Mochila', itens: [] }],
      usos: { vida: 'vida', defesa: 'def', iniciativa: 'ini', corpo: 'for2', reflexo: 'ref', mente: 'von' } } },
    branco: { nome: 'Em branco', sobre: 'Só a vida e a defesa. Você monta o resto.', livre: { blocos: [A('def', 'Defesa', '10'), R('vida', 'Vida', 10, '10')], usos: { vida: 'vida', defesa: 'def' } } }
  };
  const modelo = (k) => limpar(MODELOS[k]?.livre || MODELOS.branco.livre);

  window.MesaLivre = { ID, MAX, TIPOS, USOS, RESISTE, MODELOS, modelo, novoId, daFicha, limpar, calc, renomear, espelhar, achar, numeros, ataques, resumo, dadosTexto, danoTexto };
})();
