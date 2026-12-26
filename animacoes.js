/* MesArcana · animações de combate da Arena

   O nome do ataque escolhe a animação: "Machado grande" gira pesado, "Mordida" fecha os dentes, "Raio de gelo" é um feixe azul.
   Um estilo é "forma.elemento" (ex.: "mordida.veneno"). O Mestre manda esse texto junto com o ataque, e a mesa toda vê igual.

   Quem joga pode trocar a animação de um ataque, mesmo sem combinar com a arma: fica em ataque.anim, no mesmo formato.
   Um lado vazio é automático: "circulo." muda só o desenho e ".fogo" muda só o elemento.

   MesaAnim.estilo(ataque, metros)  -> estilo do ataque; metros = distância até o alvo
   MesaAnim.estiloBuff(buff)        -> estilo do buff
   MesaAnim.opcoes(qual, valor)     -> <option>s para escolher; qual = 'forma' ou 'elemento'
   MesaAnim.partes(anim)            -> [forma, elemento] escolhidos; '' = automático
   MesaAnim.nome(estilo)            -> "Círculo mágico, Fogo"
   MesaAnim.tocar(caixa, opções)    -> desenha no <g> do mapa e limpa sozinho */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';

  /* cores de cada elemento: [clara, viva, escura] */
  const CORES = {
    fisico: ['#fff3d6', '#f0bd74', '#96643c'], fogo: ['#fff0b0', '#ff8a2b', '#d23a1c'], gelo: ['#f2fdff', '#8fd9ff', '#3f86c8'],
    eletrico: ['#ffffff', '#b4c6ff', '#6f70ff'], trovao: ['#eef7ff', '#a9c1de', '#5b7599'], acido: ['#f3ffb8', '#b4e63c', '#5d961e'],
    veneno: ['#dcffc0', '#62c65a', '#8447ab'], necrotico: ['#dcccff', '#8a57c9', '#33194d'], radiante: ['#fffbe0', '#ffe07a', '#e0a526'],
    arcano: ['#f5e2ff', '#c484ff', '#7039cf'], psiquico: ['#ffe3f5', '#ff83ca', '#a83684'], natureza: ['#e8ffcf', '#84d460', '#3f8037'],
    agua: ['#e2fbff', '#55c8de', '#1f7299']
  };
  const ELEMENTOS = [
    ['radiante', /radiant|sagrad|divin|raio guia|espiritual|\bluz\b|\bsol(ar)?\b|holy/], ['trovao', /trov[ae]|thunder|sonic|estrond/],
    ['fogo', /fogo|chama|flamej|ardente|incend|\bfire|flame|brasa/], ['gelo', /gelo|gelid|\bfrio|congel|nevasca|\bice\b|frost|glacial/],
    ['eletrico', /eletric|relampago|chocante|choque|raio de bruxa|^raio$|shock|lightning/], ['acido', /\bacid/],
    ['veneno', /venen|poison|toxic|adoecente|peconh/], ['necrotico', /necrot|arrepiante|vampir|infligir|drain|rotting|withering|profan|sombri|trevas/],
    ['psiquico', /psiqui|mental|\bmente\b|zombaria/], ['natureza', /espinho|natureza|vinha|cipo\b|folhas?\b/], ['agua', /\bagua|\bmare\b|\bonda\b/],
    ['arcano', /arcan|mistic|magic|eldritch|cromatic|misseis|missil/]
  ];
  /* a primeira que combinar vale; por isso "Lança-chamas" vem antes de "Lança" */
  const FORMAS = [
    ['misseis', /misseis|missil|missile/], ['sopro', /sopro|baforada|\bcone\b|lanca chamas|maos flamejantes|breath/],
    ['mordida', /mordida|\bpresas?\b|\bbicos?\b|\bbite|\bbeak/], ['garras', /garra|\bunhas?\b|\brake\b|\bclaw/],
    ['chicote', /chicote|tentacul|pseudopod|\bcauda|constric|\bwhip|\bchain\b|snake hair/],
    ['flecha', /\barcos?\b|\bbestas?\b|flecha|virote|bow\b/], ['pedra', /rocha|pedra|pedregulho|\bfunda\b|\brock\b|\bsling\b/],
    ['pesado', /\bmachad(o|ao)\b|glaive|alabarda|\bfoice\b(?! curta)|espada grande|espadao|montante/],
    ['lanca', /\blancas?\b|azagaia|tridente|forquilha|\bpique\b|arpao|harpoon|ferrao|stinger|spike\b|\bdardos?\b|\bdart\b/],
    ['estocada', /adaga|punhal|\bfaca\b|rapieira|florete|chifr|\bhorn|picareta|estocada/],
    ['corte', /espada|cimitarra|lamina|katana|sabre|\bsword|cutelo|machadinha|foice|arma espiritual|\bcorte\b/],
    ['impacto', /\bmaca\b|clava|martel|malho|marreta|bordao|cajado|mangual|\bsoco|punho|pancada|casco|pisao|stomp|ariete|crush|slam|bash|fist|\bclub\b|unarmed|pinca|chute|investida|escudo|golpe de monge/],
    ['relampago', /relampago|raio de bruxa|^raio$|lightning/], ['feixe', /\braios?\b|rajada|eldritch|\bray\b|\bbeam\b|feixe|olhar/],
    ['orbe', /\bbola|\borbe|\bglobo|esfera|jato|\bcusp|\bflame\b|chama\b/], ['toque', /toque|touch|drain|infligir|shock/]
  ];
  const DE_PERTO = ['corte', 'pesado', 'estocada', 'lanca', 'impacto', 'garras', 'mordida', 'chicote', 'toque'];
  const DE_LONGE = ['flecha', 'dardo', 'arremesso', 'pedra', 'orbe', 'feixe', 'relampago', 'sopro', 'misseis', 'circulo'];
  const MAGICAS = ['circulo', 'orbe', 'feixe', 'misseis', 'toque', 'sopro'];
  const BUFFS = ['protecao', 'forca', 'bencao', 'maldicao'];

  /* nomes que aparecem para escolher */
  const NOMES = {
    Armas: { corte: 'Corte', pesado: 'Golpe pesado', estocada: 'Estocada', lanca: 'Lança', impacto: 'Pancada', chicote: 'Chicote', flecha: 'Flecha', dardo: 'Lança arremessada', arremesso: 'Arma arremessada', pedra: 'Pedra' },
    Criaturas: { garras: 'Garras', mordida: 'Mordida', sopro: 'Sopro' },
    Magia: { circulo: 'Círculo mágico', orbe: 'Bola de energia', feixe: 'Raio de energia', relampago: 'Relâmpago', misseis: 'Mísseis mágicos', toque: 'Toque mágico' }
  };
  const NOMES_ELEMENTO = { fisico: 'Sem elemento', fogo: 'Fogo', gelo: 'Gelo', eletrico: 'Elétrico', trovao: 'Trovão', acido: 'Ácido', veneno: 'Veneno', necrotico: 'Necrótico', radiante: 'Radiante', arcano: 'Arcano', psiquico: 'Psíquico', natureza: 'Natureza', agua: 'Água' };
  const NOMES_FORMA = Object.assign({}, ...Object.values(NOMES));

  const simples = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const limpo = (t) => t.replace(/[^a-z0-9]+/g, ' ').trim();
  const achar = (lista, t) => lista.find(([, re]) => re.test(t));

  function partes(anim) {
    const [f, el] = String(anim ?? '').split('.');
    return [Object.hasOwn(NOMES_FORMA, f) ? f : '', Object.hasOwn(CORES, el ?? '') ? el : ''];
  }
  const nome = (e) => { const [f, el] = partes(e); return NOMES_FORMA[f] + (el === 'fisico' ? '' : ', ' + NOMES_ELEMENTO[el]); };
  const nomeElemento = (e) => NOMES_ELEMENTO[e];
  function opcoes(qual, valor) {
    const l = (o) => Object.entries(o).map(([k, n]) => '<option value="' + k + '"' + (k === valor ? ' selected' : '') + '>' + n + '</option>').join('');
    return '<option value="">' + (qual === 'forma' ? 'Automática' : 'Automático') + '</option>' + (qual === 'forma' ? Object.entries(NOMES).map(([g, o]) => '<optgroup label="' + g + '">' + l(o) + '</optgroup>').join('') : l(NOMES_ELEMENTO));
  }

  function estilo(ataque, metros = 1.5) {
    const [querForma, querElemento] = partes(ataque?.anim);
    const bruto = simples(ataque?.name), tudo = limpo(bruto), nome = limpo(bruto.split(/[(·]/)[0]);
    const modo = ataque?.animation ?? 'auto', alcance = Number(ataque?.range) || 1.5;
    let elemento = achar(ELEMENTOS, nome)?.[0] ?? achar(ELEMENTOS, tudo)?.[0] ?? 'fisico';
    let forma = (achar(FORMAS, nome) ?? achar(FORMAS, tudo))?.[0];
    // chicote e lança longa batem de longe sem sair da mão
    const longe = modo === 'ranged' || (modo !== 'melee' && metros > 1.6 && alcance > 3.1);
    if (querForma) forma = querForma;
    else if (!forma) {
      forma = /cortante/.test(tudo) ? 'corte' : /concuss/.test(tudo) ? 'impacto' : elemento !== 'fisico' ? 'toque' : /perfurante/.test(tudo) ? 'lanca' : longe ? 'flecha' : 'corte';
    }
    if (querForma) { /* quem escolheu manda, de perto ou de longe */ } else if (longe && DE_PERTO.includes(forma) && forma !== 'chicote') {
      forma = forma === 'lanca' ? 'dardo' : ['corte', 'pesado', 'estocada', 'impacto'].includes(forma) ? 'arremesso' : 'orbe';
    } else if (modo === 'melee' && DE_LONGE.includes(forma)) {
      forma = forma === 'flecha' ? 'estocada' : forma === 'pedra' ? 'impacto' : 'toque';
    }
    if (querElemento) elemento = querElemento;
    else if (elemento === 'fisico' && MAGICAS.includes(forma)) elemento = forma === 'sopro' ? 'fogo' : 'arcano';
    return forma + '.' + elemento;
  }

  function estiloBuff(b) {
    const ruim = b?.kind === 'ca_half' || Number(b?.value) < 0 || (b?.kind === 'condition' && b?.target === 'enemy');
    return ruim ? 'maldicao' : b?.kind === 'ca' ? 'protecao' : ['attack', 'damage'].includes(b?.kind) ? 'forca' : 'bencao';
  }

  /* o estilo chega pela nuvem: o que não for conhecido vira null e vale o padrão */
  function valido(e) {
    const [f, el] = String(e ?? '').split('.');
    if (BUFFS.includes(f)) return f;
    return (DE_PERTO.includes(f) || DE_LONGE.includes(f)) && Object.hasOwn(CORES, el) ? f + '.' + el : null;
  }

  /* ── Desenho ── */
  const sorte = (a, b) => a + Math.random() * (b - a);
  const lado = () => (Math.random() < 0.5 ? -1 : 1);
  const vezes = (n, f) => { for (let i = 0; i < n; i++) f(i, i / n); };
  const pol = (g, r) => [Math.cos(g) * r, Math.sin(g) * r];
  const px = (x, y) => 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';

  function el(pai, tag, attrs) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    pai.append(e);
    return e;
  }
  const grupo = (pai, x = 0, y = 0, graus = 0) => el(pai, 'g', { transform: 'translate(' + x + ' ' + y + ') rotate(' + graus + ')' });
  const linha = (pai, d, cor, w, extra) => el(pai, 'path', { d, fill: 'none', stroke: cor, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...extra });

  function estrela(pontas, fora, dentro) {
    let s = '';
    vezes(pontas * 2, (i, f) => { const [x, y] = pol(f * Math.PI * 2, (i % 2 ? dentro : fora) * sorte(0.85, 1.15)); s += x.toFixed(1) + ',' + y.toFixed(1) + ' '; });
    return s;
  }
  function zigue(x1, y1, x2, y2, passos, desvio) {
    const d = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / d, ny = (x2 - x1) / d;
    let s = 'M' + x1.toFixed(1) + ' ' + y1.toFixed(1);
    for (let i = 1; i < passos; i++) { const k = i / passos, o = sorte(-desvio, desvio); s += ' L' + (x1 + (x2 - x1) * k + nx * o).toFixed(1) + ' ' + (y1 + (y2 - y1) * k + ny * o).toFixed(1); }
    return s + ' L' + x2.toFixed(1) + ' ' + y2.toFixed(1);
  }

  /* Uma cena guarda quando a última animação termina, para tirar tudo do mapa depois. */
  function cena(caixa) {
    const raiz = el(caixa, 'g', {});
    let fim = 0;
    return {
      raiz,
      anima(e, quadros, ms, atraso = 0, easing = 'ease-out') {
        fim = Math.max(fim, atraso + ms);
        if ('opacity' in quadros[0]) e.setAttribute('opacity', 0); // escondido até a vez dele
        return e.animate(quadros, { duration: ms, delay: atraso, easing, fill: 'forwards' });
      },
      fechar() { setTimeout(() => raiz.remove(), fim + 60); }
    };
  }

  /* anel que abre e some; com fecha, vem de fora para dentro */
  function anel(c, g, cor, r, t, { ms = 420, w = 4, de = 0.3, ate = 1, tracejado } = {}) {
    const e = el(g, 'circle', { r, fill: 'none', stroke: cor, 'stroke-width': w, ...(tracejado && { 'stroke-dasharray': tracejado }) });
    c.anima(e, [{ transform: 'scale(' + de + ')', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: 'scale(' + ate + ')', opacity: 0 }], ms, t);
    return e;
  }
  /* pedacinhos que saem do centro; desenha(g, i) faz a forma de cada um */
  function espalha(c, g, n, t, desenha, { r0 = 8, r1 = 34, r2 = 48, ms = 460, sobe = 0, gira = 0, arco = Math.PI * 2, rumo = 0 } = {}) {
    vezes(n, (i, f) => {
      const a = rumo + (f - (arco < 6 ? 0.5 : 0)) * arco + sorte(-0.22, 0.22), [x0, y0] = pol(a, r0), [x1, y1] = pol(a, sorte(r1, r2));
      const p = el(g, 'g', {}), giro = a * 180 / Math.PI;
      desenha(p, i);
      c.anima(p, [
        { transform: px(x0, y0) + ' rotate(' + giro + 'deg) scale(1)', opacity: 1 },
        { opacity: 1, offset: 0.5 },
        { transform: px(x1, y1 + sobe) + ' rotate(' + (giro + gira) + 'deg) scale(.35)', opacity: 0 }
      ], ms * sorte(0.8, 1.15), t);
    });
  }
  function clarao(c, g, cor, r, t, ms = 260) {
    c.anima(el(g, 'circle', { r, fill: cor }), [{ transform: 'scale(.3)', opacity: 0.9 }, { transform: 'scale(1)', opacity: 0 }], ms, t);
  }
  const GOTA = 'M0 9 C-7 4 -5 -2 0 -11 C5 -2 7 4 0 9Z';

  /* O estouro no alvo: cada elemento tem a sua reação. g já está no centro do alvo e não gira. */
  const ESTOURO = {
    fisico(c, g, [a, b], t) {
      clarao(c, g, a, 17, t, 200);
      espalha(c, g, 8, t, (p) => linha(p, 'M0 0H9', a, 2.4), { r0: 12, ms: 320 });
      anel(c, g, b, 30, t, { w: 3 });
    },
    fogo(c, g, [a, b, e], t) {
      clarao(c, g, b, 34, t, 380);
      vezes(11, (i, f) => {
        const x = (f - 0.45) * 50 + sorte(-4, 4), s = sorte(0.9, 1.7), p = el(g, 'g', {});
        el(p, 'path', { d: GOTA, fill: i % 3 ? b : e }); el(p, 'path', { d: GOTA, fill: a, transform: 'translate(0 3) scale(.5)' });
        c.anima(p, [{ transform: px(x * 0.5, 14) + ' scale(.2)', opacity: 0 }, { transform: px(x, 2) + ' scale(' + s + ')', opacity: 1, offset: 0.35 }, { transform: px(x * 1.1, sorte(-46, -28)) + ' scale(.2)', opacity: 0 }], sorte(480, 760), t + sorte(0, 120));
      });
    },
    gelo(c, g, [a, b, e], t) {
      clarao(c, g, a, 24, t, 240);
      espalha(c, g, 9, t, (p, i) => el(p, 'path', { d: 'M-7 0L0 -3.6L13 0L0 3.6Z', fill: i % 2 ? a : b, stroke: e, 'stroke-width': 0.8 }), { r0: 6, r1: 30, r2: 44, ms: 560 });
      const f = el(g, 'g', {});
      vezes(6, (i) => linha(el(f, 'g', { transform: 'rotate(' + i * 60 + ')' }), 'M0 0V-27M0 -17L-6 -23M0 -17L6 -23', a, 2));
      c.anima(f, [{ transform: 'scale(.2) rotate(0deg)', opacity: 0 }, { transform: 'scale(1) rotate(20deg)', opacity: 1, offset: 0.3 }, { transform: 'scale(1.1) rotate(35deg)', opacity: 0 }], 760, t);
    },
    eletrico(c, g, [a, b, e], t) {
      clarao(c, g, b, 26, t, 200);
      vezes(7, (i, f) => {
        const [x, y] = pol(f * 6.28 + sorte(-0.3, 0.3), sorte(30, 46)), d = zigue(x * 0.25, y * 0.25, x, y, 5, 7), p = el(g, 'g', {});
        linha(p, d, e, 5, { opacity: 0.55 }); linha(p, d, a, 1.8);
        c.anima(p, [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 0.15, offset: 0.35 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], 380, t + (i % 3) * 60, 'linear');
      });
    },
    trovao(c, g, [a, b, e], t) {
      clarao(c, g, a, 22, t, 200);
      [a, b, e].forEach((cor, i) => anel(c, g, cor, 34 + i * 10, t + i * 85, { w: 8 - i * 2, ms: 460 }));
    },
    acido(c, g, [a, b, e], t) {
      clarao(c, g, b, 26, t, 300);
      espalha(c, g, 9, t, (p) => { const r = sorte(3, 6.5); el(p, 'circle', { r, fill: b, stroke: e, 'stroke-width': 1 }); el(p, 'circle', { r: r * 0.3, cx: -r * 0.3, cy: -r * 0.3, fill: a }); }, { r0: 4, r1: 24, r2: 38, sobe: 14, ms: 620 });
      vezes(4, (i) => c.anima(el(g, 'rect', { x: -15 + i * 9, y: -6, width: 4, height: 24, rx: 2, fill: b }), [{ transform: 'scale(1,.1)', opacity: 0.95 }, { transform: 'translate(0,8px) scale(1,1)', opacity: 0 }], 680, t + 60 + i * 50));
    },
    veneno(c, g, [a, b, e], t) {
      vezes(12, (i) => {
        const x = sorte(-24, 24), r = sorte(4, 10);
        c.anima(el(g, 'circle', { r, fill: i % 3 ? b : e, 'fill-opacity': 0.55, stroke: a, 'stroke-width': 0.8 }), [{ transform: px(x * 0.4, 14) + ' scale(.2)', opacity: 0 }, { transform: px(x, -4) + ' scale(1)', opacity: 1, offset: 0.45 }, { transform: px(x * 1.2, sorte(-44, -26)) + ' scale(1.35)', opacity: 0 }], sorte(560, 860), t + sorte(0, 130));
      });
    },
    necrotico(c, g, [a, b, e], t) {
      anel(c, g, b, 46, t, { de: 1, ate: 0.35, w: 5, ms: 460 });
      c.anima(el(g, 'circle', { r: 24, fill: e }), [{ transform: 'scale(1.3)', opacity: 0 }, { transform: 'scale(1)', opacity: 0.8, offset: 0.4 }, { transform: 'scale(.4)', opacity: 0 }], 640, t);
      vezes(6, (i, f) => {
        const x = (f - 0.42) * 52, s = lado() * 9, p = el(g, 'g', {});
        linha(p, 'M0 12C' + s + ' 2 ' + -s + ' -10 0 -22', i % 2 ? a : b, 3);
        c.anima(p, [{ transform: px(x, 10) + ' scale(.6)', opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: px(x * 0.7, -30) + ' scale(1.1)', opacity: 0 }], 700, t + 80 + i * 35);
      });
    },
    radiante(c, g, [a, b], t) {
      const s = el(g, 'g', {});
      vezes(10, (i) => el(s, 'path', { d: 'M-3 -14L0 ' + (i % 2 ? -40 : -56) + 'L3 -14Z', fill: i % 2 ? b : a, transform: 'rotate(' + i * 36 + ')' }));
      c.anima(s, [{ transform: 'scale(.2) rotate(-15deg)', opacity: 0 }, { transform: 'scale(1) rotate(5deg)', opacity: 1, offset: 0.35 }, { transform: 'scale(1.1) rotate(20deg)', opacity: 0 }], 640, t);
      clarao(c, g, a, 28, t, 420);
    },
    arcano(c, g, [a, b, e], t) {
      const s = el(g, 'g', {});
      el(s, 'circle', { r: 31, fill: 'none', stroke: b, 'stroke-width': 2 }); el(s, 'circle', { r: 25, fill: 'none', stroke: e, 'stroke-width': 1.5 });
      [0, 180].forEach((r) => el(s, 'path', { d: 'M0 -31L26.8 15.5H-26.8Z', fill: 'none', stroke: a, 'stroke-width': 1.6, transform: 'rotate(' + r + ')' }));
      c.anima(s, [{ transform: 'scale(.3) rotate(-70deg)', opacity: 0 }, { transform: 'scale(1) rotate(0deg)', opacity: 1, offset: 0.4 }, { transform: 'scale(1.2) rotate(45deg)', opacity: 0 }], 740, t);
      espalha(c, g, 8, t, (p) => el(p, 'path', { d: 'M0 -5L1.4 -1.4L5 0L1.4 1.4L0 5L-1.4 1.4L-5 0L-1.4 -1.4Z', fill: a }), { ms: 600 });
    },
    psiquico(c, g, [a, b, e], t) {
      [a, b, e].forEach((cor, i) => {
        let d = '';
        for (let k = 0; k <= 48; k++) { const [x, y] = pol(k / 48 * Math.PI * 2, 24 + i * 9 + Math.sin(k / 48 * Math.PI * 14) * 4); d += (k ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); }
        c.anima(linha(g, d + 'Z', cor, 2.6), [{ transform: 'scale(1.3) rotate(0deg)', opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'scale(.6) rotate(' + (i % 2 ? -50 : 50) + 'deg)', opacity: 0 }], 640, t + i * 70);
      });
    },
    natureza(c, g, [a, b, e], t) {
      espalha(c, g, 10, t, (p, i) => { el(p, 'path', { d: 'M-8 0Q0 -7 9 0Q0 7 -8 0Z', fill: i % 2 ? b : e }); linha(p, 'M-7 0H7', a, 0.8); }, { r1: 30, r2: 46, gira: 190, ms: 740 });
      anel(c, g, b, 28, t, { w: 3 });
    },
    agua(c, g, [a, b, e], t) {
      anel(c, g, a, 36, t, { w: 4, ms: 520 }); anel(c, g, e, 28, t + 90, { w: 3, ms: 520 });
      espalha(c, g, 10, t, (p, i) => el(p, 'path', { d: GOTA, fill: i % 2 ? a : b, transform: 'rotate(90) scale(.7)' }), { sobe: 12, ms: 560 });
    }
  };

  /* Golpes de perto. g fica no alvo e aponta para a direção do ataque; s é -1 ou 1, para dois golpes seguidos não saírem iguais. */
  const GOLPE = {
    corte(c, g, [a, b], t, s) {
      [[b, 0, 0.75], [a, 35, 1]].forEach(([cor, mais, k]) => {
        const p = el(g, 'path', { d: 'M-14 -38Q38 0 -14 38Q17 0 -14 -38Z', fill: cor });
        c.anima(p, [{ transform: 'scale(1,' + s + ') rotate(-75deg) scale(.7)', opacity: 0 }, { opacity: k, offset: 0.3 }, { transform: 'scale(1,' + s + ') rotate(30deg) scale(' + (1.1 - mais / 200) + ')', opacity: 0 }], 330, t + mais - 60);
      });
      const r = linha(g, 'M-18 ' + -30 * s + 'L20 ' + 30 * s, a, 3, { pathLength: 100, 'stroke-dasharray': '100 100' });
      c.anima(r, [{ strokeDashoffset: 100, opacity: 1 }, { strokeDashoffset: 0, opacity: 1, offset: 0.45 }, { strokeDashoffset: -100, opacity: 0.6 }], 260, t);
    },
    pesado(c, g, [a, b, e], t, s) {
      [[e, 0, 1.25], [b, 30, 1.12], [a, 60, 0.95]].forEach(([cor, mais, z]) => {
        const p = el(g, 'path', { d: 'M-20 -44Q48 -4 -8 46Q20 0 -20 -44Z', fill: cor });
        c.anima(p, [{ transform: 'scale(1,' + s + ') rotate(-150deg) scale(' + z * 0.8 + ')', opacity: 0 }, { opacity: 0.95, offset: 0.35 }, { transform: 'scale(1,' + s + ') rotate(25deg) scale(' + z + ')', opacity: 0 }], 430, t + mais - 130, 'cubic-bezier(.5,0,.3,1)');
      });
      vezes(4, (i) => c.anima(linha(g, zigue(6, 0, 44, (i - 1.5) * 24, 4, 5), e, 3), [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 0 }], 560, t + 60));
    },
    estocada(c, g, [a, b], t) {
      [-9, 0, 9].forEach((y, i) => {
        const p = el(g, 'path', { d: 'M-52 ' + y + 'L-6 ' + (y - 3) + 'L26 ' + y + 'L-6 ' + (y + 3) + 'Z', fill: i === 1 ? a : b });
        c.anima(p, [{ transform: 'translate(-34px,0) scale(.4,1)', opacity: 0 }, { transform: 'translate(8px,0) scale(1,1)', opacity: 1, offset: 0.4 }, { transform: 'translate(22px,0) scale(.5,.2)', opacity: 0 }], 260, t - 40 + (i === 1 ? 0 : 60));
      });
      espalha(c, g, 5, t + 40, (p) => linha(p, 'M0 0H10', a, 2), { arco: 1.3, r0: 18, ms: 300 });
    },
    lanca(c, g, cor, t) {
      const p = el(g, 'g', {}); HASTE(p, cor);
      c.anima(p, [{ transform: 'translate(-62px,0)', opacity: 0 }, { transform: 'translate(-54px,0)', opacity: 1, offset: 0.2 }, { transform: 'translate(4px,0)', opacity: 1, offset: 0.5 }, { transform: 'translate(-40px,0)', opacity: 0 }], 420, t - 200, 'ease-in-out');
      espalha(c, g, 5, t, (q) => linha(q, 'M0 0H9', cor[0], 2), { arco: 1.2, r0: 16, ms: 300 });
    },
    impacto(c, g, [a, b, e], t) {
      [[b, 38, 17], [a, 25, 11]].forEach(([cor, r, d], i) => c.anima(el(g, 'polygon', { points: estrela(9, r, d), fill: cor }), [{ transform: 'scale(.2) rotate(0deg)', opacity: 1 }, { transform: 'scale(1) rotate(8deg)', opacity: 1, offset: 0.4 }, { transform: 'scale(1.15) rotate(12deg)', opacity: 0 }], 330, t + i * 25));
      espalha(c, g, 7, t + 40, (p) => el(p, 'circle', { r: sorte(4, 8), fill: e, 'fill-opacity': 0.7 }), { r0: 14, r1: 32, r2: 46, ms: 560 });
    },
    garras(c, g, [a, b], t, s) {
      vezes(4, (i) => {
        const x = -21 + i * 13, p = el(g, 'path', { d: 'M' + (x - 9) + ' ' + -32 * s + 'Q' + (x + 13) + ' 0 ' + (x - 2) + ' ' + 33 * s + 'Q' + (x + 5) + ' 0 ' + (x - 9) + ' ' + -32 * s + 'Z', fill: i % 2 ? a : b });
        c.anima(p, [{ transform: 'translate(0,' + -26 * s + 'px) scale(1,.1)', opacity: 0 }, { transform: 'translate(0,0) scale(1,1)', opacity: 1, offset: 0.4 }, { transform: 'translate(0,' + 8 * s + 'px) scale(.7,1)', opacity: 0 }], 420, t - 50 + i * 38);
      });
    },
    mordida(c, g, [a, b, e], t, s, reto) {
      [-1, 1].forEach((d) => {
        const p = el(reto, 'g', {});
        linha(p, 'M-28 ' + d * 9 + 'Q0 ' + d * 25 + ' 28 ' + d * 9, b, 5);
        vezes(6, (i) => { const x = -25 + i * 10, h = i === 1 || i === 4 ? 21 : 13, y = d * (17 - Math.abs(x) * 0.27); el(p, 'path', { d: 'M' + (x - 5) + ' ' + y + 'L' + x + ' ' + (y - d * h) + 'L' + (x + 5) + ' ' + y + 'Z', fill: a, stroke: e, 'stroke-width': 0.8 }); });
        c.anima(p, [{ transform: 'translate(0,' + d * 30 + 'px)', opacity: 0 }, { transform: 'translate(0,' + d * 24 + 'px)', opacity: 1, offset: 0.25 }, { transform: 'translate(0,' + d * 1 + 'px)', opacity: 1, offset: 0.45 }, { transform: 'translate(0,' + d * 3 + 'px)', opacity: 1, offset: 0.7 }, { transform: 'translate(0,' + d * 16 + 'px)', opacity: 0 }], 560, t - 250, 'ease-in');
      });
    },
    toque(c, g, [a, b, e], t, s, reto) {
      vezes(8, (i, f) => { const [x, y] = pol(f * 6.28, 46); c.anima(el(reto, 'circle', { r: 4, fill: i % 2 ? a : b }), [{ transform: px(x, y) + ' scale(.4)', opacity: 0 }, { opacity: 1, offset: 0.5 }, { transform: px(0, 0) + ' scale(1.3)', opacity: 0 }], 260, t - 180, 'ease-in'); });
      anel(c, reto, e, 40, t - 180, { de: 1, ate: 0.3, ms: 260 });
    }
  };
  /* lança desenhada com a ponta em x = 22 */
  function HASTE(p, [a, b, e]) {
    linha(p, 'M-40 0H8', e, 4); linha(p, 'M-40 -1H8', b, 1.4);
    el(p, 'path', { d: 'M6 -6L24 0L6 6L10 0Z', fill: a, stroke: e, 'stroke-width': 0.8 });
  }
  function FLECHA(p, [a, b, e]) {
    linha(p, 'M-24 0H4', b, 2.2);
    el(p, 'path', { d: 'M2 -4.5L13 0L2 4.5L5 0Z', fill: a }); el(p, 'path', { d: 'M-27 -5L-17 0L-27 5L-23 0Z', fill: a, stroke: e, 'stroke-width': 0.7 });
  }
  function LAMINA(p, [a, b, e]) {
    linha(p, 'M-15 0H-3', e, 4); linha(p, 'M-4 -6V6', b, 3); el(p, 'path', { d: 'M-3 -4L14 -3L20 0L14 3L-3 4Z', fill: a, stroke: b, 'stroke-width': 1 });
  }

  /* círculo mágico: anéis, estrela de seis pontas e marcas em volta */
  function selo(p, [a, b, e], r) {
    el(p, 'circle', { r, fill: e, 'fill-opacity': 0.22, stroke: b, 'stroke-width': 2.4 }); el(p, 'circle', { r: r * 0.78, fill: 'none', stroke: b, 'stroke-width': 1.2 });
    const k = r * 0.78, x = (k * 0.866).toFixed(1), y = (k / 2).toFixed(1);
    [0, 180].forEach((g) => el(p, 'path', { d: 'M0 ' + -k + 'L' + x + ' ' + y + 'H-' + x + 'Z', fill: 'none', stroke: a, 'stroke-width': 1.5, transform: 'rotate(' + g + ')' }));
    vezes(12, (i) => linha(p, i % 3 ? 'M0 ' + -r * 0.84 + 'V' + -r * 0.94 : 'M-3 ' + -r * 0.89 + 'H3M0 ' + -r * 0.82 + 'V' + -r * 0.96, a, 1.3, { transform: 'rotate(' + i * 30 + ')' }));
  }

  const limita = (v, a, b) => Math.max(a, Math.min(b, v));
  /* quanto tempo até o golpe chegar */
  function chegada(forma, d) {
    if (forma === 'flecha' || forma === 'dardo') return limita(d * 0.75, 170, 420);
    if (forma === 'arremesso' || forma === 'pedra') return limita(d * 1.1, 260, 560);
    if (forma === 'orbe' || forma === 'misseis') return limita(d * 1.15, 280, 600);
    if (forma === 'circulo') return limita(300 + d * 0.6, 340, 560);
    return { feixe: 130, relampago: 110, sopro: 260, chicote: 230, pesado: 230, lanca: 210, mordida: 250, toque: 190 }[forma] ?? 130;
  }

  /* Ataques que saem de quem ataca. g fica no atacante e aponta para o alvo, que está em x = d.
     No erro, o tiro passa ao lado e segue adiante. */
  function disparo(c, g, forma, cor, d, t, errou, s) {
    const [a, b, e] = cor, x0 = 20, fuga = errou ? s * 24 : 0, x1 = errou ? d + 34 : d - 12, dur = errou ? t * x1 / d : t;
    const voa = (p, sumir = 0) => c.anima(p, [{ transform: px(x0, 0), opacity: 1 }, { transform: px(x1, fuga), opacity: errou ? 0 : 1 }], dur, 0, 'linear') &&
      sumir && c.anima(p, [{ transform: px(x1, 0), opacity: 1 }, { transform: px(x1 + 2, 0), opacity: 1, offset: 0.6 }, { transform: px(x1 + 2, 0), opacity: 0 }], sumir, dur);
    const rastro = (n, r, cores) => vezes(n, (i, f) => {
      const x = x0 + (x1 - x0) * f;
      c.anima(el(g, 'circle', { r: r * sorte(0.5, 1), fill: cores[i % cores.length] }), [{ transform: px(x, fuga * f), opacity: 0 }, { transform: px(x, fuga * f), opacity: 0.85, offset: 0.05 }, { transform: px(x - 8, fuga * f + sorte(-9, 9)) + ' scale(.2)', opacity: 0 }], 360, dur * f, 'linear');
    });
    if (forma === 'flecha' || forma === 'dardo') {
      const p = el(g, 'g', {});
      if (cor !== CORES.fisico) rastro(8, 4, [a, b, e]);
      linha(p, 'M-58 0H-22', a, 1.4, { opacity: 0.5 });
      (forma === 'flecha' ? FLECHA : HASTE)(p, cor);
      voa(p, errou ? 0 : 320); // no acerto, fica cravada um instante
    } else if (forma === 'arremesso' || forma === 'pedra') {
      const p = el(g, 'g', {}), q = el(p, 'g', {}), giro = el(q, 'g', {}), alto = limita(d * 0.13, 6, 34);
      if (forma === 'pedra') { el(giro, 'polygon', { points: estrela(5, 11, 9), fill: '#8d8072', stroke: '#4f463f', 'stroke-width': 1.6 }); linha(giro, 'M-5 -3L1 -1L4 5', '#c3b5a2', 1.4); } else { LAMINA(giro, cor); rastro(6, 3, [a, b]); }
      voa(p);
      if (!errou) c.anima(p, [{ transform: px(x1, 0), opacity: 1 }, { transform: px(x1, 0), opacity: 0 }], 70, dur);
      c.anima(q, [{ transform: 'translate(0,0)', easing: 'ease-out' }, { transform: 'translate(0,' + -s * alto + 'px)', offset: 0.5, easing: 'ease-in' }, { transform: 'translate(0,0)' }], dur);
      c.anima(giro, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(' + (forma === 'pedra' ? 400 : 900) + 'deg)' }], dur, 0, 'linear');
    } else if (forma === 'circulo') {
      // abre debaixo de quem ataca, manda as faíscas e abre outro debaixo do alvo
      [[0, 0, 34, 0], [errou ? d + 6 : d, fuga, 42, dur * 0.45]].forEach(([x, y, r, quando], i) => {
        const p = el(el(g, 'g', { transform: 'translate(' + x + ' ' + y + ')' }), 'g', {}), gira = i ? -1 : 1;
        selo(p, cor, r);
        c.anima(p, [{ transform: 'scale(.15) rotate(' + -140 * gira + 'deg)', opacity: 0 }, { transform: 'scale(1) rotate(0deg)', opacity: 1, offset: 0.35 }, { transform: 'scale(1) rotate(' + 50 * gira + 'deg)', opacity: 1, offset: 0.72 }, { transform: 'scale(1.18) rotate(' + 80 * gira + 'deg)', opacity: 0 }], 860, quando);
      });
      vezes(9, (i, f) => c.anima(el(g, 'circle', { r: sorte(2, 4.5), fill: i % 2 ? a : b }), [{ transform: px(0, 0) + ' scale(.4)', opacity: 0 }, { transform: px(d * 0.5, lado() * sorte(8, 30)), opacity: 1, offset: 0.5 }, { transform: px(d, fuga) + ' scale(.5)', opacity: 0 }], dur * 0.6, dur * 0.2 + f * dur * 0.25, 'ease-in-out'));
    } else if (forma === 'orbe') {
      const p = el(g, 'g', {}), n = el(p, 'g', {});
      rastro(12, 7, [b, e, a]);
      el(n, 'circle', { r: 15, fill: e, 'fill-opacity': 0.35 }); el(n, 'circle', { r: 10, fill: b }); el(n, 'circle', { r: 5, fill: a });
      c.anima(n, [{ transform: 'scale(.3)' }, { transform: 'scale(1)', offset: 0.3 }, { transform: 'scale(.85)', offset: 0.6 }, { transform: 'scale(1.1)' }], dur, 0, 'linear');
      voa(p); if (!errou) c.anima(p, [{ transform: px(x1, 0), opacity: 1 }, { transform: px(x1, 0), opacity: 0 }], 60, dur);
    } else if (forma === 'misseis') {
      [-1, 0, 1].forEach((k) => {
        const p = el(g, 'g', {}), quadros = [], abre = k * limita(d * 0.3, 18, 60);
        el(p, 'circle', { r: 8, fill: e, 'fill-opacity': 0.4 }); el(p, 'path', { d: 'M-16 0Q0 -7 8 0Q0 7 -16 0Z', fill: b }); el(p, 'circle', { r: 3, cx: 2, fill: a });
        for (let i = 0; i <= 12; i++) { const f = i / 12; quadros.push({ transform: px(x0 + (x1 - x0) * f, Math.sin(f * Math.PI) * abre + fuga * f) + ' rotate(' + (Math.atan2(Math.cos(f * Math.PI) * abre * Math.PI, x1 - x0) * 180 / Math.PI).toFixed(0) + 'deg)', opacity: i === 12 ? 0 : 1 }); }
        c.anima(p, quadros, dur, (k + 1) * 60, 'linear');
      });
    } else if (forma === 'feixe') {
      const fim = errou ? d + 60 : d, D = 'M' + x0 + ' 0L' + fim + ' ' + fuga;
      clarao(c, el(g, 'g', { transform: 'translate(' + x0 + ' 0)' }), b, 15, 0, 420);
      [[e, 13, 0.45], [b, 7, 0.9], [a, 2.6, 1]].forEach(([cr, w, o]) => {
        const p = linha(g, D, cr, w, { pathLength: 100, 'stroke-dasharray': '100 100' });
        c.anima(p, [{ strokeDashoffset: 100, opacity: o, strokeWidth: w }, { strokeDashoffset: 0, opacity: o, strokeWidth: w, offset: 0.28 }, { strokeDashoffset: 0, opacity: o, strokeWidth: w * 1.35, offset: 0.6 }, { strokeDashoffset: 0, opacity: 0, strokeWidth: 0.2 }], t / 0.28, 0, 'linear');
      });
    } else if (forma === 'relampago') {
      const fim = errou ? d + 20 : d, passos = Math.max(4, Math.round(d / 22));
      vezes(3, (i) => {
        const p = el(g, 'g', {}), D = zigue(x0, 0, fim, fuga, passos, 13);
        linha(p, D, e, 8, { opacity: 0.45 }); linha(p, D, b, 4); linha(p, D, a, 1.6);
        vezes(2, () => { const x = sorte(d * 0.3, d * 0.8); linha(p, zigue(x, 0, x + sorte(12, 30), lado() * sorte(16, 30), 3, 5), b, 1.8); });
        c.anima(p, [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 0.7, offset: 0.6 }, { opacity: 0 }], 170, i * 95, 'linear');
      });
    } else if (forma === 'sopro') {
      vezes(26, (i, f) => {
        const ang = sorte(-0.3, 0.3), r = d + sorte(-14, 30), [x, y] = pol(ang, r);
        c.anima(el(g, 'circle', { r: sorte(8, 15), fill: [b, e, a, b][i % 4], 'fill-opacity': 0.7 }), [{ transform: px(x0, 0) + ' scale(.2)', opacity: 0 }, { opacity: 0.95, offset: 0.25 }, { transform: px(x, y) + ' scale(1.35)', opacity: 0 }], t * 1.7, f * 280, 'ease-out');
      });
    } else if (forma === 'chicote') {
      const p = el(g, 'g', {}), D = 'M' + x0 * 0.6 + ' 0C' + d * 0.35 + ' ' + -s * 42 + ' ' + d * 0.7 + ' ' + s * 36 + ' ' + (d + 6) + ' ' + fuga;
      [[e, 7], [b, 3.4], [a, 1.2]].forEach(([cr, w]) => {
        const l = linha(p, D, cr, w, { pathLength: 100, 'stroke-dasharray': '100 110' });
        c.anima(l, [{ strokeDashoffset: 100, opacity: 0 }, { opacity: 1, offset: 0.08 }, { strokeDashoffset: 0, opacity: 1, offset: 0.45 }, { strokeDashoffset: 0, opacity: 1, offset: 0.6 }, { strokeDashoffset: 100, opacity: 0 }], t / 0.45, 0, 'ease-in-out');
      });
    }
  }

  function critico(c, g, t) {
    const s = el(g, 'g', {});
    vezes(12, (i) => el(s, 'path', { d: 'M-2.6 -26L0 ' + (i % 2 ? -52 : -74) + 'L2.6 -26Z', fill: i % 2 ? '#fff2c4' : '#ffce5c', transform: 'rotate(' + i * 30 + ')' }));
    c.anima(s, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1) rotate(6deg)', opacity: 1, offset: 0.25 }, { transform: 'scale(1.2) rotate(14deg)', opacity: 0 }], 520, t);
    anel(c, g, '#ffd98a', 58, t, { w: 6, ms: 480 });
  }
  /* o alvo caiu: a sombra se desfaz e uma luz sobe */
  function queda(c, g, t) {
    espalha(c, g, 10, t, (p) => el(p, 'polygon', { points: estrela(3, sorte(6, 10), 4), fill: '#2a1a30', stroke: '#b793c9', 'stroke-width': 1 }), { r0: 6, r1: 26, r2: 50, sobe: 14, gira: 160, ms: 800 });
    const luz = el(g, 'g', {});
    el(luz, 'circle', { r: 11, fill: '#d9ccff', 'fill-opacity': 0.35 }); el(luz, 'path', { d: GOTA, fill: '#f4eeff' });
    c.anima(luz, [{ transform: 'translate(0,0) scale(.4)', opacity: 0 }, { transform: 'translate(5px,-24px) scale(1)', opacity: 1, offset: 0.4 }, { transform: 'translate(-4px,-66px) scale(.7)', opacity: 0 }], 950, t + 100);
  }

  const APOIO = {
    cura(c, g) {
      vezes(5, (i) => c.anima(linha(g, 'M' + (i - 2) * 10 + ' ' + (16 - Math.abs(i - 2) * 3) + 'V' + (i % 2 ? -34 : -50), '#c9f5bd', i % 2 ? 2 : 4), [{ transform: 'translate(0,22px) scale(1,.2)', opacity: 0 }, { transform: 'translate(0,0) scale(1,1)', opacity: 0.55, offset: 0.4 }, { transform: 'translate(0,-20px) scale(1,.7)', opacity: 0 }], 800, i * 60));
      vezes(8, (i) => { const x = (i * 5 % 8 - 3.5) * 7, k = sorte(0.7, 1.3); c.anima(el(g, 'path', { d: 'M-2.2 -7H2.2V-2.2H7V2.2H2.2V7H-2.2V2.2H-7V-2.2H-2.2Z', fill: i % 2 ? '#e4ffd8' : '#8fdc80' }), [{ transform: px(x, 20) + ' scale(.3)', opacity: 0 }, { transform: px(x + 3, 0) + ' scale(' + k + ')', opacity: 1, offset: 0.4 }, { transform: px(x - 3, sorte(-52, -34)) + ' scale(.5)', opacity: 0 }], 800, i * 55); });
      anel(c, g, '#a9e19d', 32, 0, { w: 3, ms: 700 });
    },
    protecao(c, g) {
      const s = el(g, 'g', {}), d = 'M0 -31C10 -23 20 -22 27 -22C27 6 18 23 0 33C-18 23 -27 6 -27 -22C-20 -22 -10 -23 0 -31Z';
      el(s, 'path', { d, fill: '#8fc4ff', 'fill-opacity': 0.3, stroke: '#e3f2ff', 'stroke-width': 3 }); linha(s, 'M0 -22V24M-19 -6H19', '#e3f2ff', 2);
      c.anima(s, [{ transform: 'translate(0,-34px) scale(1.5)', opacity: 0 }, { transform: 'translate(0,0) scale(1)', opacity: 1, offset: 0.35 }, { transform: 'translate(0,0) scale(1.04)', opacity: 1, offset: 0.7 }, { transform: 'translate(0,0) scale(1.25)', opacity: 0 }], 950);
      anel(c, g, '#bfe0ff', 40, 330, { w: 3 });
    },
    forca(c, g) {
      vezes(4, (i) => c.anima(linha(g, 'M-17 6L0 -9L17 6', i % 2 ? '#fff0c0' : '#ffb347', 5), [{ transform: 'translate(0,28px) scale(.6)', opacity: 0 }, { transform: 'translate(0,4px) scale(1)', opacity: 1, offset: 0.4 }, { transform: 'translate(0,-34px) scale(.8)', opacity: 0 }], 640, i * 110));
      anel(c, g, '#ffb347', 34, 0, { w: 4, ms: 620 });
      espalha(c, g, 8, 260, (p) => linha(p, 'M0 0H7', '#ffe2a0', 2), { r0: 18, sobe: -16, ms: 560 });
    },
    bencao(c, g) {
      vezes(12, (i, f) => {
        const q = [];
        for (let k = 0; k <= 8; k++) { const [x, y] = pol(f * 12.56 + k * 0.55, 27 - k); q.push({ transform: px(x, y * 0.45 + 18 - k * 7) + ' scale(' + (k === 8 ? 0.2 : 1) + ')', opacity: k === 0 || k === 8 ? 0 : 1 }); }
        c.anima(el(g, 'path', { d: 'M0 -6L1.6 -1.6L6 0L1.6 1.6L0 6L-1.6 1.6L-6 0L-1.6 -1.6Z', fill: i % 2 ? '#fff6cf' : '#f0cf72' }), q, 860, f * 260, 'linear');
      });
      anel(c, g, '#f0cf72', 33, 0, { w: 3, ms: 700, tracejado: '6 5' });
    },
    maldicao(c, g) {
      vezes(3, (i) => c.anima(el(g, 'ellipse', { rx: 27 - i * 4, ry: 9, fill: 'none', stroke: i % 2 ? '#e0b8ff' : '#9a55d1', 'stroke-width': 4, 'stroke-dasharray': '9 4' }), [{ transform: 'translate(0,-42px) scale(1.5)', opacity: 0 }, { transform: px(0, 10 - i * 11) + ' scale(1)', opacity: 1, offset: 0.45 }, { transform: px(0, 10 - i * 11) + ' scale(.8)', opacity: 1, offset: 0.7 }, { transform: px(0, 14 - i * 11) + ' scale(.6)', opacity: 0 }], 900, i * 90));
      vezes(6, (i, f) => c.anima(el(g, 'path', { d: GOTA, fill: '#7a3bb0' }), [{ transform: px((f - 0.42) * 50, -30) + ' scale(.5)', opacity: 0 }, { opacity: 0.9, offset: 0.4 }, { transform: px((f - 0.42) * 44, 22) + ' scale(.9)', opacity: 0 }], 640, 120 + i * 50, 'ease-in'));
    },
    preparo(c, g) {
      const s = el(g, 'g', {});
      vezes(4, (i) => linha(el(s, 'g', { transform: 'rotate(' + i * 90 + ')' }), 'M-9 -31A32 32 0 0 1 9 -31M0 -38V-26', '#ffe3a1', 3));
      c.anima(s, [{ transform: 'scale(1.8) rotate(-120deg)', opacity: 0 }, { transform: 'scale(1) rotate(0deg)', opacity: 1, offset: 0.5 }, { transform: 'scale(.9) rotate(0deg)', opacity: 1, offset: 0.75 }, { transform: 'scale(.8) rotate(0deg)', opacity: 0 }], 900);
      anel(c, g, '#e8cc86', 26, 400, { w: 3 });
    }
  };

  /* opções: tipo (hit, critical, miss, counter, heal, buff, prepare), de e para ({x, y}), estilo, rotulo, cor,
     caiu (o alvo foi derrotado), quem() e alvo() (tokens, procurados na hora: o mapa é redesenhado a toda jogada), mapa */
  function tocar(caixa, o) {
    if (!caixa || typeof caixa.animate !== 'function') return;
    const c = cena(caixa), { tipo, de, para } = o, ataque = ['hit', 'critical', 'miss', 'counter'].includes(tipo);
    const cartaz = (t) => {
      const g = grupo(c.raiz, para.x, para.y - 27), e = el(g, 'text', { class: 'fx-text', style: 'fill:' + o.cor + (tipo === 'critical' ? ';font-size:24px' : '') });
      e.textContent = o.rotulo ?? '';
      c.anima(e, [{ transform: 'translate(0,8px) scale(.4)', opacity: 0 }, { transform: 'translate(0,-2px) scale(1.2)', opacity: 1, offset: 0.15 }, { transform: 'translate(0,-4px) scale(1)', opacity: 1, offset: 0.65 }, { transform: 'translate(0,-24px) scale(1)', opacity: 0 }], 950, t);
    };
    if (!ataque) {
      const [f] = String(valido(o.estilo) ?? '').split('.');
      (tipo === 'heal' ? APOIO.cura : tipo === 'prepare' ? APOIO.preparo : APOIO[f] ?? APOIO.bencao)(c, grupo(c.raiz, para.x, para.y));
      cartaz(120);
      return c.fechar();
    }
    const [forma, elemento] = (valido(o.estilo) ?? 'corte.fisico').split('.'), cor = CORES[elemento] ?? CORES.fisico;
    const dx = para.x - de.x, dy = para.y - de.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, graus = Math.atan2(dy, dx) * 180 / Math.PI;
    const errou = tipo === 'miss', t = Math.round(chegada(forma, d)), s = lado(), z = tipo === 'critical' ? 1.35 : 1;
    const token = (acha, quadros, ms, quando, easing) => setTimeout(() => acha?.()?.animate?.(quadros, { duration: ms, easing }), quando);
    if (GOLPE[forma]) {
      const g = grupo(c.raiz, para.x, para.y), reto = el(g, 'g', { transform: 'scale(' + z + ')' }), v = el(g, 'g', { transform: 'rotate(' + graus + ') scale(' + z + ')' });
      if (errou) { g.setAttribute('opacity', 0.45); g.setAttribute('transform', 'translate(' + (para.x - ux * 12 + uy * s * 10) + ' ' + (para.y - uy * 12 - ux * s * 10) + ')'); }
      GOLPE[forma](c, v, cor, t, s, reto);
      // quem ataca avança sobre o alvo e volta
      const passo = Math.min(20, d * 0.4), recuo = forma === 'pesado' ? 9 : 4;
      token(o.quem, [{ transform: 'translate(0px,0px)' }, { transform: px(-ux * recuo, -uy * recuo), offset: 0.25 }, { transform: px(ux * passo, uy * passo), offset: 0.5 }, { transform: 'translate(0px,0px)' }], Math.round(t * 2), 0, 'ease-in-out');
    } else {
      disparo(c, grupo(c.raiz, de.x, de.y, graus), forma, cor, d, t, errou, s);
      token(o.quem, [{ transform: 'translate(0px,0px)' }, { transform: px(-ux * 6, -uy * 6), offset: 0.3 }, { transform: 'translate(0px,0px)' }], 240, 0, 'ease-out');
    }
    if (errou) {
      const f = s * 13; // o alvo sai para o lado contrário do tiro
      token(o.alvo, [{ transform: 'translate(0px,0px)' }, { transform: px(uy * f, -ux * f), offset: 0.4 }, { transform: 'translate(0px,0px)' }], 380, Math.max(0, t - 130), 'ease-in-out');
    } else {
      const g = el(grupo(c.raiz, para.x, para.y), 'g', { transform: 'scale(' + z + ')' });
      if (forma === 'pedra') GOLPE.impacto(c, g, ['#efe2cc', '#b79f83', '#7d6d5c'], t);
      else ESTOURO[elemento](c, g, cor, t);
      if (tipo === 'critical') {
        critico(c, grupo(c.raiz, para.x, para.y), t);
        token(o.mapa, [0, 5, -4, 3, -2, 0].map((v) => ({ transform: px(v, v * -0.6) })), 260, t, 'linear');
      }
      if (o.caiu) queda(c, grupo(c.raiz, para.x, para.y), t + 160);
      const e = ['impacto', 'pesado', 'pedra'].includes(forma) ? 13 : 8, k = tipo === 'critical' ? e + 4 : e;
      token(o.alvo, [{ transform: 'translate(0px,0px)' }, { transform: px(ux * k, uy * k), offset: 0.28 }, { transform: 'translate(0px,0px)' }], 260, t, 'ease-out');
    }
    cartaz(t);
    c.fechar();
  }

  window.MesaAnim = { estilo, partes, opcoes, nome, nomeElemento, estiloBuff, valido, tocar };
})();
