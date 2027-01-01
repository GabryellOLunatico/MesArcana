/* MesArcana · ataques da ficha
   Usado por fichas.html (escrever e rolar) e por arena.html (levar para o personagem).

   Na ficha: sheet.attackList = [{ id, name, ability, prof, dice, addMod, hit, dmg, range }]
     ability: atributo do ataque (str, dex, …)     prof:   soma a proficiência no acerto
     dice:    dados do dano, como "1d8 + 1d6"      addMod: soma o atributo no dano
     hit/dmg: bônus extra no acerto e no dano      range:  alcance em metros
     tipo:    tipo de dano que a pessoa escolheu; sem ele, vale o escrito nos dados ou o da arma com aquele nome (tipoDe)
     mat:     'comum', 'magica', 'prata' ou 'adamante'; sem ele, o nome e os bônus decidem (materialDe)
     anim:    animação que o jogador escolheu (animacoes.js); sem ela, o nome do ataque decide
   Ficha antiga não tem attackList: os ataques saem do texto livre (sheet.attacks), que continua guardado. */
(() => {
  'use strict';
  const ATRIBUTOS = { str: 'forca', dex: 'destreza', con: 'constituicao', int: 'inteligencia', wis: 'sabedoria', cha: 'carisma' };
  const SIGLAS = { for: 'str', des: 'dex', con: 'con', int: 'int', sab: 'wis', car: 'cha' };
  const MAX = 20;

  /* [nome, dado, alcance em metros, tipo]
     tipo: 'f' força · 'd' destreza · 'r' rede (destreza, sem dano) · 'c' constituição · 'a' acuidade (o maior dos dois) · 'g' golpe de monge (acuidade, o dado cresce com o nível)
           'm' magia · 'n' magia que soma o atributo no dano · 't' truque (ganha dados no nível 5, 11 e 17)
     Só entram magias em que se rola ataque; as que pedem salvaguarda ou acertam sozinhas não são ataque na Arena. */
  const ARMAS = {
    'Armas de perto': [
      ['Adaga', '1d4', 6, 'a'], ['Alabarda', '1d10', 3, 'f'], ['Azagaia', '1d6', 9, 'f'], ['Bordão', '1d6', 1.5, 'f'], ['Bordão (2 mãos)', '1d8', 1.5, 'f'],
      ['Chicote', '1d4', 3, 'a'], ['Cimitarra', '1d6', 1.5, 'a'], ['Clava', '1d4', 1.5, 'f'], ['Clava grande', '1d8', 1.5, 'f'],
      ['Espada curta', '1d6', 1.5, 'a'], ['Espada grande', '2d6', 1.5, 'f'], ['Espada longa', '1d8', 1.5, 'f'], ['Espada longa (2 mãos)', '1d10', 1.5, 'f'],
      ['Foice curta', '1d4', 1.5, 'f'], ['Glaive', '1d10', 3, 'f'], ['Lança', '1d6', 6, 'f'], ['Lança (2 mãos)', '1d8', 1.5, 'f'], ['Lança de montaria', '1d12', 3, 'f'],
      ['Lança longa', '1d10', 3, 'f'], ['Maça', '1d6', 1.5, 'f'], ['Maça estrela', '1d8', 1.5, 'f'], ['Machadinha', '1d6', 6, 'f'],
      ['Machado de batalha', '1d8', 1.5, 'f'], ['Machado de batalha (2 mãos)', '1d10', 1.5, 'f'], ['Machado grande', '1d12', 1.5, 'f'], ['Malho', '2d6', 1.5, 'f'], ['Mangual', '1d8', 1.5, 'f'],
      ['Martelo de guerra', '1d8', 1.5, 'f'], ['Martelo de guerra (2 mãos)', '1d10', 1.5, 'f'], ['Martelo leve', '1d4', 6, 'f'], ['Picareta de guerra', '1d8', 1.5, 'f'],
      ['Rapieira', '1d8', 1.5, 'a'], ['Tridente', '1d6', 6, 'f'], ['Tridente (2 mãos)', '1d8', 1.5, 'f']
    ],
    'Armas de longe': [
      ['Arco curto', '1d6', 24, 'd'], ['Arco longo', '1d8', 45, 'd'], ['Besta de mão', '1d6', 9, 'd'], ['Besta leve', '1d8', 24, 'd'],
      ['Besta pesada', '1d10', 30, 'd'], ['Dardo', '1d4', 6, 'a'], ['Funda', '1d4', 9, 'd'], ['Rede', '0', 1.5, 'r'], ['Zarabatana', '1', 7.5, 'd']
    ],
    'Sem arma': [
      ['Garras', '1d6', 1.5, 'f'], ['Golpe de monge', '1d4', 1.5, 'g'], ['Mordida', '1d6', 1.5, 'f'], ['Mordida de vampiro', '1d4', 1.5, 'c']
    ],
    'Magias de ataque': [
      ['Arma espiritual', '1d8', 18, 'n'], ['Chicote de espinhos', '1d6', 9, 't'], ['Flecha ácida', '4d4', 27, 'm'], ['Infligir ferimentos', '3d10', 1.5, 'm'],
      ['Lâmina de chamas', '3d6', 1.5, 'm'], ['Orbe cromático', '3d8', 27, 'm'], ['Produzir chama', '1d8', 9, 't'], ['Raio adoecente', '2d8', 18, 'm'],
      ['Raio ardente', '2d6', 36, 'm'], ['Raio de bruxa', '1d12', 9, 'm'], ['Raio de fogo', '1d10', 36, 't'], ['Raio de gelo', '1d8', 18, 't'],
      ['Raio guia', '4d6', 36, 'm'], ['Rajada mística', '1d10', 36, 'm'], ['Toque arrepiante', '1d8', 36, 't'], ['Toque chocante', '1d8', 1.5, 't'],
      ['Toque vampírico', '3d6', 1.5, 'm']
    ]
  };
  /* homebrews oficiais (homebrew.js): armas, ataques e treino de cada um */
  const HB = window.MesaHomebrew?.classes || [], ARMAS_HB = HB.flatMap((c) => c.armas);
  if (ARMAS_HB.length) ARMAS['Homebrew (de perto)'] = ARMAS_HB.map((a) => a.slice(0, 4));
  /* os que cada classe mais usa: aparecem primeiro para escolher */
  const DA_CLASSE = {
    Guerreiro: ['Espada longa', 'Espada grande', 'Machado de batalha', 'Lança', 'Arco longo', 'Besta leve'],
    Ladino: ['Adaga', 'Espada curta', 'Rapieira', 'Arco curto', 'Besta de mão'],
    Mago: ['Raio de fogo', 'Raio de gelo', 'Toque chocante', 'Toque arrepiante', 'Raio ardente', 'Bordão', 'Adaga'],
    Clérigo: ['Maça', 'Bordão', 'Raio guia', 'Arma espiritual', 'Infligir ferimentos', 'Besta leve'],
    Paladino: ['Espada longa', 'Espada grande', 'Martelo de guerra', 'Maça', 'Azagaia'],
    Bárbaro: ['Machado grande', 'Espada grande', 'Malho', 'Machadinha', 'Azagaia'],
    Bardo: ['Rapieira', 'Espada curta', 'Adaga', 'Besta de mão'],
    Bruxo: ['Rajada mística', 'Raio de bruxa', 'Toque arrepiante', 'Toque vampírico', 'Adaga', 'Besta leve'],
    Druida: ['Produzir chama', 'Chicote de espinhos', 'Lâmina de chamas', 'Cimitarra', 'Bordão'],
    Feiticeiro: ['Raio de fogo', 'Raio de gelo', 'Orbe cromático', 'Raio adoecente', 'Raio ardente', 'Adaga'],
    'Guardiao (Ranger)': ['Arco longo', 'Espada curta', 'Espada longa', 'Arco curto', 'Machadinha'],
    Monge: ['Golpe de monge', 'Bordão', 'Espada curta', 'Dardo'],
    ...Object.fromEntries(HB.map((c) => [c.nome, c.ataques]))
  };
  /* nomes que as pessoas usam no lugar do nome do livro */
  const APELIDOS = { faca: 'Adaga', punhal: 'Adaga', cajado: 'Bordão', espadao: 'Espada grande', 'espada bastarda': 'Espada longa', espada: 'Espada longa', katana: 'Espada longa',
    florete: 'Rapieira', machadao: 'Machado grande', machado: 'Machado de batalha', martelo: 'Martelo de guerra', marreta: 'Malho', arco: 'Arco curto', besta: 'Besta leve',
    garra: 'Garras', 'eldritch blast': 'Rajada mística', 'fire bolt': 'Raio de fogo', 'explosao mistica': 'Rajada mística' };
  const todas = Object.values(ARMAS).flat();

  /* tipo de dano de cada arma e magia da lista. Orbe cromático fica de fora: quem conjura escolhe. */
  const TIPO_DANO = Object.fromEntries(Object.entries({
    concussão: 'Bordão|Bordão (2 mãos)|Clava|Clava grande|Maça|Malho|Mangual|Martelo de guerra|Martelo de guerra (2 mãos)|Martelo leve|Funda|Golpe de monge',
    cortante: 'Alabarda|Chicote|Cimitarra|Espada grande|Espada longa|Espada longa (2 mãos)|Foice curta|Glaive|Machadinha|Machado de batalha|Machado de batalha (2 mãos)|Machado grande|Garras',
    perfurante: 'Adaga|Azagaia|Espada curta|Lança|Lança (2 mãos)|Lança de montaria|Lança longa|Maça estrela|Picareta de guerra|Rapieira|Tridente|Tridente (2 mãos)|Arco curto|Arco longo|Besta de mão|Besta leve|Besta pesada|Dardo|Zarabatana|Mordida|Mordida de vampiro|Chicote de espinhos',
    energia: 'Arma espiritual|Rajada mística', ácido: 'Flecha ácida', necrótico: 'Infligir ferimentos|Toque arrepiante|Toque vampírico', fogo: 'Lâmina de chamas|Produzir chama|Raio ardente|Raio de fogo',
    veneno: 'Raio adoecente', elétrico: 'Raio de bruxa|Toque chocante', frio: 'Raio de gelo', radiante: 'Raio guia'
  }).flatMap(([t, l]) => l.split('|').map((n) => [n, t])));

  for (const a of ARMAS_HB) TIPO_DANO[a[0]] = a[4];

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
  /* O dano do jeito que a pessoa escreve: "1D8+3", "2d6 cortante", "1d8/1d10" (vale o primeiro).
     Volta { dados, soma }, ou null quando não há dado nenhum. */
  function dano(txt) {
    // dano sem dado: a zarabatana dá sempre 1, e a rede não dá nenhum
    if (/^\s*[01]\s*$/.test(txt ?? '')) return { dados: [{ dice: 1, sides: 1 }], soma: Number(txt) - 1, seco: true };
    let resto = String(txt ?? '').toLowerCase().replace(/[−–]/g, '-').split(/\/|\bou\b/)[0];
    const l = [];
    resto = resto.replace(/([+-]?)\s*(\d*)d(\d+)/g, (all, s, n, f) => { l.push(s === '-' ? 'x' : (n || 1) + 'd' + f); return ' '; });
    const d = l.length ? dados(l.join('+')) : null;
    return d && { dados: d, soma: [...resto.matchAll(/([+-])\s*(\d{1,2})(?!\d)/g)].reduce((t, m) => t + Number(m[1] + m[2]), 0) };
  }
  /* bônus fixo além dos dados; "1d8+3" com o atributo já somando 3 é o mesmo 3, não soma duas vezes */
  const fixo = (sheet, a, soma, seco) => a.dmg + (!seco && a.addMod && soma === mod(sheet, a.ability) ? 0 : soma);
  const textoDados = (l) => l.map((d) => d.dice + 'd' + d.sides).join(' + ');

  /* só o formato; o que não existir em animacoes.js vale como automático */
  const limparAnim = (v) => (/^[a-z]{0,12}\.[a-z]{0,12}$/.test(v) && v !== '.' ? v : '');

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
        range: Number.isFinite(alcance) && alcance > 0 ? Math.max(1.5, Math.min(100, alcance)) : 1.5,
        ...(window.MesaDanos?.TIPOS.includes(a.tipo) && { tipo: a.tipo }), ...(Object.hasOwn(window.MesaDanos?.MATERIAIS || {}, a.mat || '') && { mat: a.mat }),
        ...(limparAnim(a.anim) && { anim: a.anim })
      };
    });
  }

  /* Armas que cada classe aprende: 's' simples, 'm' marciais, ou pelo nome. outra = o que dá quando não é a primeira classe. */
  const SIMPLES = ['Adaga', 'Azagaia', 'Bordão', 'Clava', 'Clava grande', 'Dardo', 'Foice curta', 'Funda', 'Lança', 'Maça', 'Machadinha', 'Martelo leve', 'Arco curto', 'Besta leve', ...ARMAS_HB.filter((a) => a[5]).map(([n]) => n)];
  const MAGO = ['Adaga', 'Dardo', 'Funda', 'Bordão', 'Besta leve'], LADINO = ['s', 'Besta de mão', 'Espada longa', 'Rapieira', 'Espada curta'], TODAS = ['s', 'm'], MONGE = ['s', 'Espada curta'];
  const TREINO = { Guerreiro: [TODAS, TODAS], Paladino: [TODAS, TODAS], Bárbaro: [TODAS, TODAS], 'Guardiao (Ranger)': [TODAS, TODAS], Monge: [MONGE, MONGE], Bruxo: [['s'], ['s']], Clérigo: [['s'], []],
    Bardo: [LADINO, []], Ladino: [LADINO, []], Mago: [MAGO, []], Feiticeiro: [MAGO, []], Druida: [['Clava', 'Adaga', 'Dardo', 'Azagaia', 'Maça', 'Bordão', 'Cimitarra', 'Foice curta', 'Funda', 'Lança'], []], ...Object.fromEntries(HB.map((c) => [c.nome, c.treino])) };
  const DE_ARMA = new Set([...ARMAS['Armas de perto'], ...ARMAS['Armas de longe'], ...ARMAS_HB].map(([n]) => n.replace(' (2 mãos)', '')));
  /* A classe ou a raça ensina esta arma? Magia e golpe sem arma, sempre. Classe que não está na lista não é julgada. */
  function sabeUsar(sheet, nome) {
    const n = String(nome).replace(' (2 mãos)', ''); if (!DE_ARMA.has(n)) return true;
    const treino = [TREINO[sheet.className]?.[0], ...(sheet.multi?.list || []).map((c) => TREINO[c.name]?.[1])].filter(Boolean);
    if (!TREINO[sheet.className] || treino.some((l) => l.includes(n) || l.includes('m') || l.includes('s') && SIMPLES.includes(n))) return true;
    if (window.MesaSubclasses?.marciais(sheet)) return true;
    const raca = (window.MesaRacas?.[sheet.race] || []).flatMap(([, t]) => /Sabe usar ([^.]*)/.exec(t)?.[1].split(/, | e /) || []);
    return raca.some((x) => simples(x) === simples(n));
  }

  /* De perto, de arremesso (a arma de perto que também se joga) ou de longe; '' = não é arma nem magia da lista */
  const DE_LONGE = new Set(ARMAS['Armas de longe'].map(([n]) => n)), DE_PERTO = new Set([...ARMAS['Armas de perto'], ...ARMAS['Sem arma'], ...ARMAS_HB].map(([n]) => n)), MAGIA_DE_PERTO = ['Arma espiritual', 'Chicote de espinhos'];
  function jeito(nome) {
    const a = reconhecer(nome); if (!a) return '';
    if (DE_LONGE.has(a[0])) return 'longe';
    return DE_PERTO.has(a[0]) ? (a[2] > 3 ? 'arremesso' : 'perto') : MAGIA_DE_PERTO.includes(a[0]) || a[2] <= 1.5 ? 'perto' : 'longe';
  }
  /* até onde a arma vai com desvantagem, em metros */
  const LONGO = { Adaga: 18, Azagaia: 36, Lança: 18, Machadinha: 18, 'Martelo leve': 18, Tridente: 18, 'Arco curto': 96, 'Arco longo': 180, 'Besta de mão': 36, 'Besta leve': 96, 'Besta pesada': 120, Dardo: 18, Funda: 36, Rede: 4.5, Zarabatana: 30 };
  function longo(a) { const x = !a.magia && reconhecer(a.name); return x && (a.range > 3 || x[0] === 'Rede') && LONGO[x[0]] || 0; }

  function daArma(sheet, [name, dice, range, tipo]) {
    const magia = 'mnt'.includes(tipo), nivel = tipo === 'g' ? window.MesaRegras.nivelDe(sheet, 'Monge') : Number(sheet.level) || 1;
    const ability = magia ? window.MesaMagias.atributoDe(sheet, name) : tipo === 'f' ? 'str' : 'dr'.includes(tipo) ? 'dex' : tipo === 'c' ? 'con' : mod(sheet, 'dex') > mod(sheet, 'str') ? 'dex' : 'str';
    const n = tipo === 't' ? 1 + (nivel >= 5) + (nivel >= 11) + (nivel >= 17) : 0;
    const golpe = tipo === 'g' && '1d' + (nivel >= 17 ? 10 : nivel >= 11 ? 8 : nivel >= 5 ? 6 : 4);
    return { name, ability, prof: sabeUsar(sheet, name), dice: golpe || (n ? dice.replace(/^\d+/, n) : dice), addMod: !magia && tipo !== 'r' || tipo === 'n', hit: 0, dmg: 0, range };
  }
  const arma = (sheet, nome) => { const a = todas.find((x) => x[0] === nome); return a ? daArma(sheet, a) : null; };
  /* pronto = igual ao da lista; o que o jogador mudou é dele. Quando nível, classe ou atributo muda, os prontos acompanham:
     prontos() anota quais eram antes da mudança, e acompanhar() refaz os que a pessoa não mexeu */
  const prontos = (sheet) => new Map((sheet.attackList || []).filter((a) => pronto(sheet, a)).map((a) => [a.id, JSON.stringify(a)]));
  const acompanhar = (sheet, antes) => { sheet.attackList = (sheet.attackList || []).map((a) => (antes.get(a.id) === JSON.stringify(a) && !pronto(sheet, a) ? { ...a, ...arma(sheet, a.name) } : a)); };
  const pronto = (sheet, a) => { const p = arma(sheet, a.name); return !!p && !a.tipo && !a.mat && Object.keys(p).every((k) => p[k] === a[k]); };
  /* a arma de nome mais longo que aparece no texto: "Espada longa +1" é a Espada longa. Sem ela, vale o apelido ("Faca"),
     só em linha curta, para não pegar anotação como "treinar com o arco do meu pai" */
  const chave = (txt) => ' ' + simples(txt).split(' ').map((p) => (p.length > 3 ? p.replace(/s$/, '') : p)).join(' ') + ' ';
  const maior = (l) => l.sort((a, b) => b[0].length - a[0].length)[0];
  function reconhecer(txt) {
    const k = chave(txt), a = maior(todas.filter((x) => k.includes(chave(x[0]))));
    if (a) return a;
    const nomes = simples(txt).split(' ').filter((p) => p && !/\d/.test(p));
    const ap = nomes.length <= 5 && maior(Object.entries(APELIDOS).filter(([x]) => k.includes(chave(x))));
    return ap ? todas.find((x) => x[0] === ap[1]) : undefined;
  }

  /* O tipo do dano principal: o escolhido, o escrito depois do primeiro dado ("2d6 fogo") ou o da arma ou magia com esse nome */
  const tiposDosDados = (txt) => [...String(txt ?? '').split(/\/|\bou\b/i)[0].matchAll(/\d*d\d+((?:(?!\d*d\d).)*)/gi)].map((m) => window.MesaDanos.tipo(m[1]));
  function tipoDe(a) { const x = a.tipo || tiposDosDados(a.dice)[0]; return x || TIPO_DANO[reconhecer(a.name)?.[0]] || ''; }
  /* Arma mágica, de prata ou de adamante. Bônus no acerto e no dano juntos é arma +1, +2 ou +3. */
  function materialDe(sheet, a) {
    const n = simples(a.name);
    if (a.mat) return a.mat;
    if (/\+\s*[1-3]\b/.test(a.name) || a.hit > 0 && a.dmg > 0 || /\b(magic|encantad)/.test(n) || /golpe de monge/.test(n) && window.MesaRegras?.nivelDe(sheet, 'Monge') >= 6) return 'magica';
    return /\bprata\b|\bpratead/.test(n) ? 'prata' : /\badamant/.test(n) ? 'adamante' : 'comum';
  }

  /* Lê o texto livre das fichas antigas, um ataque por linha: "Espada longa +5, 1d8+3 cortante".
     Linha sem dado de dano e sem nome de arma conhecida é só anotação. */
  function lerTexto(sheet, texto = sheet.attacks, serve = () => true) {
    const lista = [];
    for (const linha of String(texto || '').replace(/[−–]/g, '-').split(/[\n;]/)) {
      const achados = [...linha.matchAll(/(\d{0,2})d(\d{1,3})((?:\s*\+\s*\d{0,2}d\d{1,3})*)(?:\s*([+-])\s*(\d{1,2}(?!\d*d)|for\b|des\b|con\b|int\b|sab\b|car\b))?/gi)];
      const d20 = achados.length > 1 ? achados.find((m) => m[2] === '20') : null;
      const dano = achados.find((m) => m !== d20), conhecida = reconhecer(linha);
      if (!dano && !conhecida || !serve(linha, dano, conhecida)) continue;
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

  /* Ataques que a pessoa escreveu num campo de texto e que ainda não estão na lista, para virar ataque com um toque.
     Fica de fora o que tem dado mas não é ataque: cura, bônus, magia que pede salvaguarda. */
  const NAO_ATAQUE = /\bcur(a|ar|o|e)\b|salvaguarda|resist|metade|m[ií]sse|bola de fogo|furtiv|inspira|\bpv\b|b[eê]n[cç][aã]o|dado de vida|(^|[^\dd\s])\s*\+\s*\d{0,2}d\d+\s+(em|de|no|na|nos|nas)\b/i;
  const CAMPOS = { attacks: () => true, features: (l, d) => d, feats: (l, d) => d, inventory: (l, d, c) => c };
  function sugestoes(sheet, campo) {
    const tem = new Set(limpar(sheet.attackList).map((a) => chave(a.name)));
    return Object.keys(CAMPOS).filter((k) => k === campo || campo === 'attacks')
      .flatMap((k) => lerTexto(sheet, sheet[k], (l, d, c) => (c && 'mnt'.includes(c[3])) || !NAO_ATAQUE.test(l) && CAMPOS[k](l, d, c)))
      .filter((a) => a.dice !== '0' && dano(a.dice) && !tem.has(chave(a.name)) && tem.add(chave(a.name))).slice(0, 8);
  }

  /* números prontos para mostrar e rolar */
  function conta(sheet, a) {
    const m = mod(sheet, a.ability), d = dano(a.dice), l = d && d.dados, bonus = (a.addMod ? m : 0) + (d ? fixo(sheet, a, d.soma, d.seco) : a.dmg);
    return { acerto: m + (a.prof ? prof(sheet) : 0) + a.hit, dados: l, bonus, repetido: !!(d && !d.seco && d.soma && a.addMod && d.soma === m), dano: d?.seco ? String(Math.max(0, 1 + bonus)) : l ? textoDados(l) + (bonus ? (bonus < 0 ? ' - ' : ' + ') + Math.abs(bonus) : '') : '' };
  }

  /* Dhampir: a mordida suga sangue (arena.html). Vale qualquer ataque de morder da ficha; sem nenhum, entra a mordida da raça. */
  const DA_RACA = { Dhampir: ['Mordida de vampiro'] };
  const morde = (sheet, a) => sheet.race === 'Dhampir' && /\b(mordidas?|presas?)\b/.test(simples(a.name));

  /* ===== Arena ===== */
  const MAGICOS = new Set(ARMAS['Magias de ataque'].map(([n]) => chave(n)));
  function paraArena(sheet) {
    if (window.MesaLivre?.daFicha(sheet)) return window.MesaLivre.ataques(sheet);
    const usados = new Set();
    // magia em que se rola ataque entra sozinha; se o mesmo nome já está nos ataques, vale o de lá
    const lista = daFicha(sheet), nomes = new Set(lista.map((a) => chave(a.name)));
    const daLista = window.MesaMagias && sheet.className ? window.MesaMagias.ataques(sheet) : [], magias = daLista.filter((a) => !nomes.has(chave(a.name)));
    // conjurar gasta a ação toda: a Arena não deixa usar magia nos golpes do Ataque Extra
    const ehMagia = (a) => MAGICOS.has(chave(a.name)) || daLista.some((m) => chave(m.name) === chave(a.name));
    const esp = (a) => window.MesaMagias?.gasto(sheet, a.name);
    const daRaca = (DA_RACA[sheet.race] || []).filter(() => !lista.some((a) => morde(sheet, a) && dano(a.dice))).map((n) => arma(sheet, n));
    return [...lista, ...daRaca, ...magias].flatMap((a) => {
      const d = dano(a.dice);
      if (!d) return []; // sem dado de dano não dá para rolar; a ficha avisa
      const l = d.dados, base = a.name.trim() || 'Ataque', tipo = tipoDe(a), porDado = tiposDosDados(a.dice), mat = materialDe(sheet, a);
      let name = base; // a jogada é achada pelo nome, então dois ataques não podem ter o mesmo
      for (let i = 2; usados.has(simples(name)); i++) name = base + ' ' + i;
      usados.add(simples(name));
      return [{ name, attribute: ATRIBUTOS[a.ability], range: a.range, dice: l[0].dice, sides: l[0].sides, ...(l.length > 1 && { extraDice: l.slice(1).map((x, i) => ({ ...x, ...(porDado[i + 1] && { tipo: porDado[i + 1] }) })) }),
        bonus: inteiro(fixo(sheet, a, d.soma, d.seco), 50), ...(reconhecer(a.name)?.[0] === 'Rede' && { onHit: { name: 'Impedido pela rede', kind: 'condition', value: 0, duration: 20 } }), ...(a.hit && { hitBonus: a.hit }), damageAttribute: a.addMod ? ATRIBUTOS[a.ability] : '', animation: 'auto', ...(limparAnim(a.anim) && { anim: a.anim }), ...(morde(sheet, a) && { sangue: true }), ...(ehMagia(a) && { magia: true, ...(esp(a) && { esp: esp(a) }) }), ...(tipo && { tipo }), ...(mat !== 'comum' && { mat }), proficient: a.prof, ficha: true }];
    });
  }
  const basico = () => ({ name: 'Ataque básico', attribute: 'forca', range: 1.5, dice: 1, sides: 6, bonus: 0 });
  const ehBasico = (a) => a.name === 'Ataque básico' && a.dice === 1 && a.sides === 6 && !a.bonus && !a.damageAttribute && !a.extraDice?.length && !a.onHit;
  /* Troca só o que veio da ficha. O que o Mestre criou na Arena fica. Com nome igual, vale a ficha se o personagem
     é de um jogador (deJogador), porque só ele muda os ataques dele; nos outros, vale o do Mestre. */
  function juntar(atuais, novos, deJogador) {
    const daFicha = new Set(deJogador ? novos.map((a) => simples(a.name)) : []);
    const mestre = (atuais || []).filter((a) => !a.ficha && !ehBasico(a) && !daFicha.has(simples(a.name))), dele = new Set(mestre.map((a) => simples(a.name)));
    const ficha = novos.filter((a) => !dele.has(simples(a.name))).map((a) => {
      const antes = (atuais || []).find((x) => x.ficha && x.name === a.name);
      return antes?.keepHidden16 ? { ...a, keepHidden16: true } : a;
    });
    const lista = [...ficha, ...mestre];
    return lista.length ? lista : [basico()];
  }
  window.MesaAtaques = { armas: ARMAS, max: MAX, daClasse: DA_CLASSE, daRaca: DA_RACA, limparAnim, arma, pronto, prontos, acompanhar, sugestoes, dados, limpar, daFicha, conta, sabeUsar, reconhecer, jeito, longo, tipoDe, materialDe, paraArena, juntar, comSinal };
})();
