/* MesArcana · ataques da ficha
   Usado por fichas.html (escrever e rolar) e por arena.html (levar para o personagem).

   Na ficha: sheet.attackList = [{ id, name, ability, prof, dice, addMod, hit, dmg, range }]
     ability: atributo do ataque (str, dex, …)     prof:   soma a proficiência no acerto
     dice:    dados do dano, como "1d8 + 1d6"      addMod: soma o atributo no dano
     hit/dmg: bônus extra no acerto e no dano      range:  alcance em metros
   Ficha antiga não tem attackList: os ataques saem do texto livre (sheet.attacks), que continua guardado. */
(() => {
  'use strict';
  const ATRIBUTOS = { str: 'forca', dex: 'destreza', con: 'constituicao', int: 'inteligencia', wis: 'sabedoria', cha: 'carisma' };
  const SIGLAS = { for: 'str', des: 'dex', con: 'con', int: 'int', sab: 'wis', car: 'cha' };
  const MAX = 20;

  /* [nome, dado, alcance em metros, tipo]
     tipo: 'f' força · 'd' destreza · 'a' acuidade (o maior dos dois) · 'm' magia · 't' truque (ganha dados no nível 5, 11 e 17) */
  const ARMAS = {
    'Armas de perto': [
      ['Adaga', '1d4', 6, 'a'], ['Alabarda', '1d10', 3, 'f'], ['Azagaia', '1d6', 9, 'f'], ['Bordão', '1d6', 1.5, 'f'],
      ['Chicote', '1d4', 3, 'a'], ['Cimitarra', '1d6', 1.5, 'a'], ['Clava', '1d4', 1.5, 'f'], ['Clava grande', '1d8', 1.5, 'f'],
      ['Espada curta', '1d6', 1.5, 'a'], ['Espada grande', '2d6', 1.5, 'f'], ['Espada longa', '1d8', 1.5, 'f'],
      ['Foice curta', '1d4', 1.5, 'f'], ['Glaive', '1d10', 3, 'f'], ['Lança', '1d6', 6, 'f'], ['Lança de montaria', '1d12', 3, 'f'],
      ['Lança longa', '1d10', 3, 'f'], ['Maça', '1d6', 1.5, 'f'], ['Maça estrela', '1d8', 1.5, 'f'], ['Machadinha', '1d6', 6, 'f'],
      ['Machado de batalha', '1d8', 1.5, 'f'], ['Machado grande', '1d12', 1.5, 'f'], ['Malho', '2d6', 1.5, 'f'], ['Mangual', '1d8', 1.5, 'f'],
      ['Martelo de guerra', '1d8', 1.5, 'f'], ['Martelo leve', '1d4', 6, 'f'], ['Picareta de guerra', '1d8', 1.5, 'f'],
      ['Rapieira', '1d8', 1.5, 'a'], ['Tridente', '1d6', 6, 'f']
    ],
    'Armas de longe': [
      ['Arco curto', '1d6', 24, 'd'], ['Arco longo', '1d8', 45, 'd'], ['Besta de mão', '1d6', 9, 'd'], ['Besta leve', '1d8', 24, 'd'],
      ['Besta pesada', '1d10', 30, 'd'], ['Dardo', '1d4', 6, 'a'], ['Funda', '1d4', 9, 'd']
    ],
    'Magias de ataque': [
      ['Chicote de espinhos', '1d6', 9, 't'], ['Rajada mística', '1d10', 36, 'm'], ['Raio de fogo', '1d10', 36, 't'],
      ['Raio de gelo', '1d8', 18, 't'], ['Raio guia', '4d6', 36, 'm'], ['Toque arrepiante', '1d8', 36, 't'], ['Toque chocante', '1d8', 1.5, 't']
    ]
  };
  const MAGIA = { Mago: 'int', Clérigo: 'wis', Druida: 'wis', 'Guardiao (Ranger)': 'wis', Guerreiro: 'int', Ladino: 'int' };
  const todas = Object.values(ARMAS).flat();

  const simples = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const mod = (sheet, k) => Math.floor(((Number(sheet.abilities?.[k]) || 10) - 10) / 2);
  const prof = (sheet) => Math.ceil(Math.max(1, Math.min(20, Number(sheet.level) || 1)) / 4) + 1;
  const inteiro = (v, max) => Math.max(-max, Math.min(max, Math.trunc(Number(v)) || 0));
  const comSinal = (n) => (n < 0 ? '-' : '+') + Math.abs(n);

  /* "1d8 + 2d4" -> [{ dice, sides }, …]; o que não for dado vira null */
  function dados(txt) {
    const l = String(txt ?? '').toLowerCase().replace(/\s/g, '').split('+').map((p) => {
      const m = /^(\d{0,2})d(\d{1,3})$/.exec(p);
      return m && { dice: m[1] === '' ? 1 : +m[1], sides: +m[2] };
    });
    return l.length <= 6 && l.every((d) => d && d.dice >= 1 && d.dice <= 20 && d.sides >= 2 && d.sides <= 100) ? l : null;
  }
  const textoDados = (l) => l.map((d) => d.dice + 'd' + d.sides).join(' + ');

  function limpar(lista) {
    const ids = new Set();
    return (Array.isArray(lista) ? lista : []).filter((a) => a && typeof a === 'object').slice(0, MAX).map((a, i) => {
      let id = String(a.id || '').replace(/[^\w-]/g, '').slice(0, 40) || 'a' + (i + 1);
      while (ids.has(id)) id += 'x';
      ids.add(id);
      const alcance = Number(a.range);
      return {
        id, name: String(a.name ?? '').slice(0, 40), ability: ATRIBUTOS[a.ability] ? a.ability : 'str', prof: a.prof !== false,
        dice: String(a.dice ?? '').slice(0, 40), addMod: a.addMod !== false, hit: inteiro(a.hit, 50), dmg: inteiro(a.dmg, 50),
        range: Number.isFinite(alcance) && alcance > 0 ? Math.max(1.5, Math.min(100, alcance)) : 1.5
      };
    });
  }

  function daArma(sheet, [name, dice, range, tipo]) {
    const magia = tipo === 'm' || tipo === 't', nivel = Number(sheet.level) || 1;
    const ability = magia ? MAGIA[sheet.className] || 'cha' : tipo === 'f' ? 'str' : tipo === 'd' ? 'dex' : mod(sheet, 'dex') > mod(sheet, 'str') ? 'dex' : 'str';
    const n = tipo === 't' ? 1 + (nivel >= 5) + (nivel >= 11) + (nivel >= 17) : 0;
    return { name, ability, prof: true, dice: n ? dice.replace(/^\d+/, n) : dice, addMod: !magia, hit: 0, dmg: 0, range };
  }
  const arma = (sheet, nome) => { const a = todas.find((x) => x[0] === nome); return a ? daArma(sheet, a) : null; };
  /* a arma de nome mais longo que aparece no texto: "Espada longa +1" é a Espada longa */
  const reconhecer = (txt) => todas.filter((a) => (' ' + simples(txt) + ' ').includes(' ' + simples(a[0]) + ' ')).sort((a, b) => b[0].length - a[0].length)[0];

  /* Lê o texto livre das fichas antigas, um ataque por linha: "Espada longa +5, 1d8+3 cortante".
     Linha sem dado de dano e sem nome de arma conhecida é só anotação. */
  function lerTexto(sheet) {
    const lista = [];
    for (const linha of String(sheet.attacks || '').replace(/[−–]/g, '-').split(/[\n;]/)) {
      const achados = [...linha.matchAll(/(\d{0,2})d(\d{1,3})((?:\s*\+\s*\d{0,2}d\d{1,3})*)(?:\s*([+-])\s*(\d{1,2}(?!\d*d)|for\b|des\b|con\b|int\b|sab\b|car\b))?/gi)];
      const d20 = achados.length > 1 ? achados.find((m) => m[2] === '20') : null;
      const dano = achados.find((m) => m !== d20), conhecida = reconhecer(linha);
      if (!dano && !conhecida) continue;
      const a = conhecida ? daArma(sheet, conhecida) : { ability: '', prof: true, dice: '', addMod: true, hit: 0, dmg: 0, range: 1.5 };
      const resto = achados.reduce((t, m) => t.replace(m[0], ' | '), linha);

      const longe = /(\d{1,3}(?:[.,]\d+)?)(?:\s*\/\s*\d+(?:[.,]\d+)?)?\s*(m|metros?|p[eé]s|ft)(?![a-zà-ú])/i.exec(resto);
      if (longe) { const n = parseFloat(longe[1].replace(',', '.')); a.range = /^m/i.test(longe[2]) ? n : n * 0.3; }

      const acerto = d20?.[5] && /^\d/.test(d20[5]) ? Number(d20[4] + d20[5]) : undefined;
      // "Espada mágica +1: +6 para acertar": vale o maior
      const soltos = [...resto.replace(longe?.[0] || '', '').matchAll(/[+-]\s*\d{1,2}(?!\d)/g)].map((x) => Number(x[0].replace(/\s/g, '')));
      const hit = acerto ?? (soltos.length ? Math.max(...soltos) : null);
      const sigla = dano?.[5] && SIGLAS[dano[5].toLowerCase()];
      if (sigla) a.ability = sigla;
      // atributo não escrito: o que bate com o acerto; senão, destreza para longe e o maior para perto
      if (!a.ability) {
        const perto = mod(sheet, 'dex') > mod(sheet, 'str') ? ['dex', 'str'] : ['str', 'dex'];
        a.ability = (hit !== null && [...(a.range > 3 ? ['dex', 'str'] : perto), 'int', 'wis', 'cha'].find((k) => mod(sheet, k) + prof(sheet) === hit)) || (a.range > 3 ? 'dex' : perto[0]);
      }
      const m = mod(sheet, a.ability);
      if (hit !== null) { a.prof = hit !== m; a.hit = a.prof ? hit - m - prof(sheet) : 0; }
      if (dano) {
        // "1d8+3 + 1d6 de fogo": os dados somados depois do bônus também contam
        const extra = achados.filter((x) => x.index > dano.index && x !== d20 && /\+\s*$/.test(linha.slice(0, x.index))).map((x) => '+' + (x[1] || '1') + 'd' + x[2]).join('');
        const l = dados((dano[1] || '1') + 'd' + dano[2] + dano[3] + extra);
        if (!l) continue;
        a.dice = textoDados(l);
        if (dano[5] && !sigla) { const b = Number(dano[4] + dano[5]); a.addMod = b >= m; a.dmg = b >= m ? b - m : b; }
        else if (!dano[5] && !conhecida) a.addMod = hit === null;
      }
      const nome = resto.replace(longe?.[0] || '', '').split(/[|:,(+\d]|\s-|\s*$/)[0].replace(/^[\s•*·-]+|[\s-]+$/g, '');
      a.name = nome || conhecida?.[0] || 'Ataque';
      a.id = 'a' + (lista.length + 1);
      lista.push(a);
    }
    return limpar(lista);
  }
  const daFicha = (sheet) => (Array.isArray(sheet?.attackList) ? limpar(sheet.attackList) : lerTexto(sheet || {}));

  /* números prontos para mostrar e rolar */
  function conta(sheet, a) {
    const m = mod(sheet, a.ability), l = dados(a.dice), bonus = (a.addMod ? m : 0) + a.dmg;
    return { acerto: m + (a.prof ? prof(sheet) : 0) + a.hit, dados: l, bonus, dano: l ? textoDados(l) + (bonus ? (bonus < 0 ? ' - ' : ' + ') + Math.abs(bonus) : '') : '' };
  }

  /* ===== Arena ===== */
  const paraArena = (sheet) => daFicha(sheet).flatMap((a) => {
    const l = dados(a.dice), name = a.name.trim();
    if (!l || !name) return []; // ataque ainda pela metade na ficha
    return [{ name, attribute: ATRIBUTOS[a.ability], range: a.range, dice: l[0].dice, sides: l[0].sides, ...(l.length > 1 && { extraDice: l.slice(1) }),
      bonus: a.dmg, ...(a.hit && { hitBonus: a.hit }), damageAttribute: a.addMod ? ATRIBUTOS[a.ability] : '', animation: 'auto', proficient: a.prof, ficha: true }];
  });
  const basico = () => ({ name: 'Ataque básico', attribute: 'forca', range: 1.5, dice: 1, sides: 6, bonus: 0 });
  const ehBasico = (a) => a.name === 'Ataque básico' && a.dice === 1 && a.sides === 6 && !a.bonus && !a.damageAttribute && !a.extraDice?.length && !a.onHit;
  /* Troca só o que veio da ficha. O que o Mestre criou ou editou na Arena fica, e vale mais quando o nome é igual. */
  function juntar(atuais, novos) {
    const mestre = (atuais || []).filter((a) => !a.ficha && !ehBasico(a)), dele = new Set(mestre.map((a) => simples(a.name)));
    const ficha = novos.filter((a) => !dele.has(simples(a.name))).map((a) => {
      const antes = (atuais || []).find((x) => x.ficha && x.name === a.name);
      return antes?.keepHidden16 ? { ...a, keepHidden16: true } : a;
    });
    const lista = [...ficha, ...mestre];
    return lista.length ? lista : [basico()];
  }
  /* o que a Arena precisa saber da ficha; a assinatura muda quando algo disso muda */
  const resumo = (s) => ({ id: s.id, level: s.level, className: s.className, abilities: s.abilities, attacks: s.attacks, attackList: s.attackList, features: s.features, feats: s.feats });
  function assinatura(sheet) {
    const t = JSON.stringify([paraArena(sheet), sheet.features || '', sheet.feats || '']);
    let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
    return h.toString(36) + '.' + t.length;
  }

  window.MesaAtaques = { armas: ARMAS, max: MAX, arma, dados, limpar, daFicha, conta, paraArena, juntar, resumo, assinatura, comSinal };
})();
