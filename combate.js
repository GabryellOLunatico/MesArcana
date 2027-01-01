/* MesArcana · combate mais rápido (arena.html)
   - Magia em área: o Mestre marca o lugar e a arena acha os alvos, rola os testes e aplica o dano de uma vez.
   - Desfazer: a arena guarda as últimas jogadas neste aparelho e o Mestre volta uma por uma.
   - Régua e sinal: segurar o dedo no mapa chama a atenção de todos; arrastar mede a distância.
   Carrega depois da arena e usa as funções dela. Na mesa online, window.mesa35 é a ligação com os jogadores. */
'use strict';
const nuvem35 = () => window.mesa35 || null;
const porId35 = (id) => units.findIndex((u) => u.id18 === id && !u.removed18);
const casa35 = (u) => cells.get(key(u.q, u.r));
const tela35 = (html, id, classe) => { const d = document.createElement('div'); d.id = id; d.className = classe; d.hidden = true; d.innerHTML = html; document.body.append(d); return d; };
const camada35 = (id, antes) => { const g = document.createElementNS(SVGNS21, 'g'); g.id = id; g.setAttribute('pointer-events', 'none'); antes ? $('tokens').before(g) : $('feedback').after(g); return g; };
const pontos35 = (ks) => ks.map((k) => cells.get(k)).filter(Boolean).map((c) => '<polygon points="' + cellPoints(c) + '"/>').join('');

/* ===== MAGIA EM ÁREA ===== */
const FORMAS35 = { raio: 'Raio (círculo)', quadrado: 'Quadrado', muro: 'Muralha', cone: 'Cone', linha: 'Linha', cubo: 'Cubo' };
const LONGE35 = ['raio', 'quadrado', 'muro']; // formas que se põem num ponto do mapa; as outras saem de quem usa
const numero35 = (t) => parseFloat(String(t).replace(',', '.'));
/* lê "45 m (raio de 6 m)" ou "Você (cone de 9 m)"; muralha e magia sem teste não entram */
function lerArea35(m) {
  const x = /\((raio|cone|linha|área|cubo) de ([\d,]+) m\)/i.exec(m.alcance || '');
  if (m.key === 'fire-storm') return { forma: 'quadrado', tam: 9, alcance: 45, deSi: false }; // 10 cubos de 3 m ocupam quase isso
  if (!x || (!m.teste || m.teste === 'ataque') && !MesaMagias.POUCO[m.key]) return null;
  const deSi = /^(você|toque)/i.test(m.alcance), escrita = x[1].toLowerCase(),
    forma = escrita === 'área' || escrita === 'cubo' ? (deSi ? 'cubo' : 'quadrado') : escrita === 'linha' && !deSi ? 'muro' : escrita;
  if (!deSi && forma === 'cone') return null;
  const longe = /^([\d,]+) (k?)m/.exec(m.alcance);
  return { forma, tam: numero35(x[2]), alcance: deSi || !longe ? 0 : numero35(longe[1]) * (longe[2] ? 1000 : 1), deSi };
}
/* "8d6 fogo" vira { conta: "8d6", tipo: "fogo" } */
function lerDano35(t) {
  const partes = String(t || '').split('+').map((p) => /^\s*(\d+(?:d\d+)?)\s*(.*?)\s*$/.exec(p)).filter(Boolean);
  return { conta: partes.map((p) => p[1]).join('+'), tipo: [...new Set(partes.map((p) => p[2]).filter(Boolean))].join(' e ') };
}
/* espaço maior: "+1d6" por círculo, "+1d8 2" a cada dois */
function subir35(conta, maior, vezes) {
  const x = /^\+(\d+)d(\d+)( 2)?$/.exec(maior || ''), n = x ? Math.floor(vezes / (x[3] ? 2 : 1)) * x[1] : 0;
  return n > 0 && conta ? conta + '+' + n + 'd' + x[2] : conta;
}
const listaArea35 = MesaMagias.prontas.filter((m) => lerArea35(m) && /ação/.test(m.tempo)).sort((a, b) => a.circulo - b.circulo || a.nome.localeCompare(b.nome));
let area35 = null, opcoes35 = [], paineis35 = [];

function abrirArea35(quem) {
  if (!master() || busy || editorMode || phase === 'initiative') return msg('Espere um pouco para usar uma magia em área.');
  if (nuvem35()?.fechada()) return msg('Volte ao ato da mesa para usar uma magia em área.');
  largarArea35();
  const vivos = units.map((u, i) => i).filter((i) => alive(units[i])), i = quem ?? (phase === 'combat' ? active : viewing());
  dialog18('Magia em área', '<div class="area35">'
    + '<label>Quem usa<select id="a35-quem"><option value="">Ninguém (armadilha ou ambiente)</option>' + vivos.map((j) => opt18(units[j].id18, units[j].name)).join('') + '</select></label>'
    + '<label>Magia<select id="a35-magia"></select></label><label id="a35-circ-linha">Círculo usado<select id="a35-circ"></select></label>'
    + '<p id="a35-resumo" role="status"></p>'
    + '<details id="a35-mais"><summary>Ajustar os números</summary><label>Nome<input id="a35-nome" maxlength="60"></label><div class="par35">'
    + '<label>Forma<select id="a35-forma">' + Object.entries(FORMAS35).map(([k, n]) => opt18(k, n)).join('') + '</select></label><label>Tamanho (m)<input id="a35-tam" type="number" inputmode="decimal" min="1.5" max="60" step="1.5"></label>'
    + '<label>Teste<select id="a35-teste">' + Object.entries(attributeNames).map(([k, n]) => opt18(k, n)).join('') + '</select></label><label>Dificuldade<input id="a35-cd" type="number" inputmode="numeric" min="1" max="40"></label></div>'
    + '<label>Dano (vazio = sem dano)<input id="a35-dano" maxlength="60" autocomplete="off"></label><label>Tipo do dano<select id="a35-tipo"></select></label><label class="marca35"><input type="checkbox" id="a35-metade"> Quem passa sofre metade</label>'
    + '<div class="par35"><label>Quem falha fica (opcional)<input id="a35-cond" maxlength="60" placeholder="Ex.: Amedrontado"></label><label>Por quantos turnos<input id="a35-dur" type="number" inputmode="numeric" min="1" max="20" value="10"></label></div></details>'
    + '<button type="button" class="ir35" id="a35-ir">Marcar no mapa</button></div>');
  $('a35-tipo').innerHTML = opt18('', 'Sem tipo') + MesaDanos.TIPOS.map((t) => opt18(t, t[0].toUpperCase() + t.slice(1))).join('');
  $('a35-quem').value = units[i] && alive(units[i]) ? units[i].id18 : '';
  $('a35-quem').onchange = magiasDe35; $('a35-magia').onchange = () => encher35(true); $('a35-circ').onchange = () => encher35(false);
  $('a35-mais').oninput = resumo35; $('a35-ir').onclick = marcarArea35;
  magiasDe35();
}
/* as magias da ficha de quem usa vêm primeiro */
function magiasDe35() {
  const u = units[porId35($('a35-quem').value)], s = u && sheetData30(u), dela = s?.abilities ? MesaMagias.daFicha(s).filter((m) => lerArea35(m)) : [];
  opcoes35 = [...dela.map((m) => ({ m, s })), ...listaArea35.map((m) => ({ m }))];
  const op = (o, n) => '<option value="' + n + '">' + esc(o.m.nome) + ' (' + (o.m.circulo ? o.m.circulo + 'º' : 'truque') + ')</option>', de = (a, b) => opcoes35.slice(a, b).map((o, n) => op(o, a + n)).join('');
  $('a35-magia').innerHTML = (dela.length ? '<optgroup label="Da ficha">' + de(0, dela.length) + '</optgroup>' : '') + '<optgroup label="Todas">' + de(dela.length) + '</optgroup><option value="outra">Outra (eu preencho)</option>';
  if (!dela.length) $('a35-magia').value = String(opcoes35.findIndex((o) => o.m.key === 'fireball'));
  encher35(true);
}
function encher35(nova) {
  const u = units[porId35($('a35-quem').value)], o = opcoes35[$('a35-magia').value], cd = u ? spellDC18(u) : 13;
  $('a35-teste').disabled = $('a35-cd').disabled = false;
  if (!o) {
    $('a35-circ-linha').hidden = true; $('a35-mais').open = true; $('a35-nome').value = ''; $('a35-forma').value = 'raio'; $('a35-tam').value = 3; $('a35-teste').value = 'destreza';
    $('a35-cd').value = cd; $('a35-dano').value = '2d6'; tiposArea35(''); $('a35-metade').checked = true; $('a35-cond').value = ''; return resumo35();
  }
  const { m, s } = o, a = lerArea35(m), c = s && MesaMagias.conta(s, m), pouco = MesaMagias.POUCO[m.key], maior = pouco ? pouco.maior : m.maior, sobe = m.circulo && /^\+\d+d\d+( 2)?$/.test(maior), esp = s && u && espacos45(u, m);
  $('a35-circ-linha').hidden = !sobe && !esp;
  if (nova && esp) { const l = esp.filter((e) => e.tem); $('a35-circ').innerHTML = (l.length ? '' : opt18('', falta52(m))) + l.map((e) => opt18(e.v, nome52(e))).join('') + opt18('livre', 'Não gastar (item ou já conjurada)'); }
  else if (nova) $('a35-circ').innerHTML = Array.from({ length: 10 - m.circulo }, (_, n) => opt18(m.circulo + n, (m.circulo + n) + 'º círculo')).join('');
  const circ = esp ? esp.find((e) => e.v === $('a35-circ').value)?.c || m.circulo : +$('a35-circ').value, fica = pouco?.fica || MesaMagias.FICA[m.key], d = lerDano35(pouco ? pouco.dados : c ? c.dano : m.dano); tiposArea35(lerDano35(m.dano).tipo);
  $('a35-nome').value = m.nome; $('a35-forma').value = a.forma; $('a35-tam').value = a.tam; $('a35-teste').value = attrKeys30[m.teste]; $('a35-cd').value = c ? c.cd : cd;
  $('a35-dano').value = sobe ? subir35(d.conta, maior, circ - m.circulo) : d.conta; $('a35-metade').checked = MesaMagias.passou(m) !== 'nada'; $('a35-cond').value = fica ? fica[0] : d.conta ? '' : m.nome; $('a35-dur').value = fica ? fica[1] : 10;
  $('a35-teste').disabled = $('a35-cd').disabled = !!pouco;
  resumo35();
}
/* magia com dois danos ("fogo e radiante") ganha uma opção própria; "fogo ou frio" já vem no primeiro */
function tiposArea35(texto) {
  const s = $('a35-tipo'), l = MesaDanos.tipos(texto); s.querySelector('[data-dois]')?.remove();
  if (l.length > 1 && !/ ou /.test(texto)) s.insertAdjacentHTML('afterbegin', '<option data-dois value="' + esc(l.join(' e ')) + '">' + esc(l.join(' e ')) + '</option>');
  s.value = l.length > 1 && !/ ou /.test(texto) ? l.join(' e ') : l[0] || '';
}
function resumo35() {
  const tipo = $('a35-tipo').value, dano = $('a35-dano').value.trim();
  $('a35-resumo').textContent = FORMAS35[$('a35-forma').value].replace(' (círculo)', '') + ' de ' + meter(+$('a35-tam').value || 0) + ' · ' + (pouco35() ? dano + ' de vida afetada, de quem tem menos para quem tem mais' : attributeNames[$('a35-teste').value] + ' ' + $('a35-cd').value + ' · '
    + (dano ? dano + (tipo ? ' de ' + tipo : '') + ($('a35-metade').checked ? ', metade se passar' : ', nada se passar') : 'sem dano')) + ($('a35-cond').value.trim() ? ' · quem ' + (pouco35() ? 'for afetado' : 'falhar') + ' fica ' + $('a35-cond').value.trim() : '');
}
const pouco35 = () => !!MesaMagias.POUCO[opcoes35[$('a35-magia').value]?.m.key];
function marcarArea35() {
  const nome = safeName($('a35-nome').value), tam = +$('a35-tam').value, cd = +$('a35-cd').value, dano = $('a35-dano').value.trim(), cond = safeName($('a35-cond').value), dur = +$('a35-dur').value;
  const erro = (id, t) => { $('a35-mais').open = true; $(id).focus(); msgDialog18(t); };
  if (!nome) return erro('a35-nome', 'Dê um nome para a magia.');
  if (!(tam >= 1.5 && tam <= 60)) return erro('a35-tam', 'O tamanho vai de 1,5 a 60 metros.');
  if (!int18(cd, 1, 40)) return erro('a35-cd', 'A dificuldade vai de 1 a 40.');
  if (dano) try { modifierTerms(dano); } catch (_e) { return erro('a35-dano', 'Escreva o dano assim: 8d6 ou 4d6+3.'); }
  if (!dano && !cond) return erro('a35-dano', 'Escreva um dano ou o que acontece com quem falha.');
  if (cond && !int18(dur, 1, 20)) return erro('a35-dur', 'Use de 1 a 20 turnos.');
  const o = opcoes35[$('a35-magia').value], quem = $('a35-quem').value, forma = $('a35-forma').value, lida = o && lerArea35(o.m);
  const u = units[porId35(quem)], esp = o?.s && u && espacos45(u, o.m), vEsp = $('a35-circ').value, espaco = esp?.find((e) => e.v === vEsp && e.tem);
  if (esp && vEsp !== 'livre' && !espaco) { $('a35-circ').focus(); return msgDialog18(falta52(o.m) + '. Para usar mesmo assim, escolha Não gastar.'); }
  if (!quem && !LONGE35.includes(forma)) return erro('a35-forma', 'Cone, linha e cubo saem de alguém. Escolha quem usa.');
  const deSi = !!quem && forma === 'raio' && !!lida?.deSi;
  area35 = { quem, nome, forma, tam, teste: $('a35-teste').value, cd, dano, tipo: $('a35-tipo').value, daMagia: !!o, metade: $('a35-metade').checked, cond, dur, pouco: pouco35(), espaco: espaco?.v || '', giro: 0, alcance: LONGE35.includes(forma) && quem ? lida?.alcance || 0 : 0,
    deSi, at: deSi ? key(units[porId35(quem)].q, units[porId35(quem)].r) : null, fora: new Set() };
  close18(); resetSelection();
  paineis35 = panels18.filter((id) => !$(id).classList.contains('hidden')); paineis35.forEach((id) => $(id).classList.add('hidden')); syncDock();
  draw(); msg(deSi ? 'Confira quem está na área.' : LONGE35.includes(forma) ? 'Toque no centro da área.' : 'Toque para onde vai.');
}
function largarArea35(aviso) {
  if (!area35) return;
  area35 = null; paineis35.forEach((id) => $(id).classList.remove('hidden')); paineis35 = []; syncDock(); draw(); if (aviso) msg(aviso);
}
/* casas atingidas. Uma barreira segura o efeito, como na visão. */
function casasArea35(a) {
  if (!a?.at || !cells.has(a.at)) return [];
  const mira = cells.get(a.at);
  if (a.forma === 'raio') return [...cells].filter(([, c]) => !c.wall && distance(mira, c) <= a.tam && (c === mira || lineSight(mira, c))).map(([k]) => k);
  const casa = gridSquare ? SQ : S * Math.sqrt(3);
  // quadrado: n casas de lado. Muralha: 1 casa de largura, atravessada na frente de quem usa; "Virar" gira 45 graus.
  if (a.forma === 'quadrado') { const fila = gridSquare ? casa : casa * 0.866, dentro = (d, p) => { const n = Math.round(a.tam / METERS_PER_HEX * casa / p); return d / p > -n / 2 + 0.01 && d / p <= n / 2 + 0.01; }; return [...cells].filter(([, c]) => !c.wall && dentro(c.x - mira.x, casa) && dentro(c.y - mira.y, fila) && (c === mira || lineSight(mira, c))).map(([k]) => k); }
  if (a.forma === 'muro') {
    const v = units[porId35(a.quem)], o = v && casa35(v), g = (o && o !== mira ? Math.round(Math.atan2(mira.y - o.y, mira.x - o.x) / (Math.PI / 4)) * Math.PI / 4 : -Math.PI / 2) + Math.PI / 2 + a.giro * Math.PI / 4, gx = Math.cos(g), gy = Math.sin(g);
    return [...cells].filter(([, c]) => { const x = c.x - mira.x, y = c.y - mira.y; return !c.wall && distance(mira, c) <= a.tam / 2 && Math.abs(y * gx - x * gy) <= casa / 2 + 1 && (c === mira || lineSight(mira, c)); }).map(([k]) => k);
  }
  const u = units[porId35(a.quem)], de = u && casa35(u); if (!de || de === mira) return [];
  const passo = gridSquare ? SQ : S * Math.sqrt(3), n = Math.hypot(mira.x - de.x, mira.y - de.y), ux = (mira.x - de.x) / n, uy = (mira.y - de.y) / n;
  // cone: tão largo quanto a distância. linha: 1,5 m de largura. cubo: tão largo quanto comprido.
  return [...cells].filter(([, c]) => {
    if (c === de || c.wall || distance(de, c) > a.tam) return false;
    const x = c.x - de.x, y = c.y - de.y, reto = x * ux + y * uy, lado = Math.abs(y * ux - x * uy);
    if (reto <= 0) return false;
    const meia = a.forma === 'cone' ? reto / 2 : a.forma === 'cubo' ? a.tam / METERS_PER_HEX * passo / 2 : passo / 2;
    return lado <= meia + 1 && lineSight(de, c);
  }).map(([k]) => k);
}
/* cobertura do mapa contra a área: do centro do raio e do quadrado, ou de quem usa o cone, a linha e o cubo */
function coberto35(a, u) {
  const de = LONGE35.includes(a.forma) ? a.forma !== 'muro' && cells.get(a.at) : units[porId35(a.quem)];
  return de ? cobertura37(de, u) : 0;
}
function naArea35(a, ks = casasArea35(a)) {
  const set = new Set(ks);
  return units.map((_, i) => i).filter((i) => { const u = units[i]; return !u.removed18 && (master() || visibleUnit(i)) && (alive(u) || playerStanding18(u)) && u.cover18 !== 99 && set.has(key(u.q, u.r)) && !(a.deSi && u.id18 === a.quem) && coberto35(a, u) !== 99; });
}
const faixa35 = tela35('', 'faixa35', 'faixa35'), desenho35 = camada35('area35', true);
function pintarArea35() {
  if (area35 && (!master() && !area35.online || editorMode || phase === 'initiative' || area35.quem && porId35(area35.quem) < 0)) { area35 = null; paineis35.forEach((id) => $(id).classList.remove('hidden')); paineis35 = []; syncDock(); }
  const a = area35; faixa35.hidden = !a; document.body.classList.toggle('marcando35', !!a);
  if (!a) { if (!desenho35.dataset.fim) desenho35.innerHTML = ''; return; }
  delete desenho35.dataset.fim;
  const ks = casasArea35(a), alvos = naArea35(a, ks), u = units[porId35(a.quem)], longe = a.at && a.alcance && u && distance(u, cells.get(a.at)) > a.alcance, dentro = alvos.filter((i) => !a.fora.has(units[i].id18));
  desenho35.innerHTML = pontos35(ks);
  const h = '<b>' + esc(a.nome) + '</b><span>' + (a.aviso || (!a.at ? (LONGE35.includes(a.forma) ? 'Toque no centro da área.' : 'Toque para onde vai.')
    : (longe ? 'Fora do alcance de ' + meter(a.alcance) + '. ' : '') + (alvos.length ? (a.online && !a.escolhe ? 'Pega todos que estão na área.' : 'Toque num nome para tirar da área.') : 'Ninguém aqui. Toque em outro lugar.'))) + '</span>'
    + (alvos.length ? '<div class="alvos35">' + alvos.map((i) => { const v = units[i], on = !a.fora.has(v.id18); return '<button type="button" aria-pressed="' + on + '" class="' + (v.team === 'herois' ? 'heroi35' : '') + '" data-alvo35="' + esc(v.id18) + '">' + (on ? '✓ ' : '') + esc(v.name) + (v.hidden16 ? ' (oculto)' : '') + '</button>'; }).join('') + '</div>' : '')
    + '<div class="fim35"><button type="button" data-area35="sair">Cancelar</button>' + (a.forma === 'muro' && a.at ? '<button type="button" data-area35="virar">↻ Virar</button>' : '') + '<button type="button" class="ir35" data-area35="rolar"' + (dentro.length ? '' : ' disabled') + '>' + (dentro.length ? 'Rolar para ' + dentro.length : 'Rolar') + '</button></div>';
  if (faixa35.dataset.h !== h) { faixa35.dataset.h = h; faixa35.innerHTML = h; }
}
faixa35.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || !area35) return;
  if (b.dataset.area35 === 'sair') return largarArea35('Magia cancelada.');
  if (b.dataset.area35 === 'virar') { area35.giro = (area35.giro + 1) % 4; return pintarArea35(); }
  if (b.dataset.area35 === 'rolar') return area35.online ? manda35() : rolarArea35();
  if (area35.online && !area35.escolhe) return msg('Esta magia pega todos que estão na área.');
  const id = b.dataset.alvo35; area35.fora.has(id) ? area35.fora.delete(id) : area35.fora.add(id); pintarArea35();
});
function mirar35(k) {
  const c = cells.get(k); if (!c || area35.deSi) return;
  const parede = LONGE35.includes(area35.forma) && c.wall; area35.aviso = parede ? 'Aqui tem uma barreira. Toque em outra casa.' : '';
  if (!parede) area35.at = k;
  pintarArea35();
}
/* teste de resistência de um alvo; quem está caído falha em Força e Destreza */
function resistir35(u, a) {
  const t = [], corpo = a.teste === 'forca' || a.teste === 'destreza';
  const c = MesaCondicoes.salva(u, a.teste), esquiva = a.teste === 'destreza' && u.dodge18 && !MesaCondicoes.trava(u) && !MesaCondicoes.parado(u);
  if (!alive(u) && corpo || c.falha) return { t, total: null, passou: false, nota: c.falha ? ' · ' + c.falha + ': falha sozinho' : '' };
  const n = rollAdv18(t, esquiva || c.bom.length, u.equipOK18 === false && corpo || c.ruim.length, u.livre36?.r[MesaLivre.RESISTE[a.teste]].d);
  const mais = c.soma + dados51(c.dados, t), motivo = MesaCondicoes.motivo([...(esquiva ? ['esquivando'] : []), ...c.bom], c.ruim); MesaCondicoes.tira(u, 'inspira'); MesaCondicoes.tira(u, 'lampejo');
  const total = n + mais + (u.attributes[a.teste] ?? 0) + (has18(u.saves18, a.teste) ? prof18(u) : 0) + (a.teste === 'destreza' ? u.cover18 || 0 : 0);
  return { t, total, passou: total >= a.cd, nota: motivo && ' · ' + motivo };
}
/* a: a área já marcada; paga: a ação já foi gasta (jogada que veio da mesa online, jogador.js). Devolve o que aconteceu. */
function rolarArea35(a = area35, paga = false) {
  if (!a || !master() || busy) return '';
  const ks = casasArea35(a), alvos = naArea35(a, ks).filter((i) => !a.fora.has(units[i].id18)); if (!alvos.length) return '';
  const i = porId35(a.quem), dt = [], termos = a.dano ? modifierTerms(a.dano) : [], dosTipos = a.tipo.split(' e '),
    // com dois tipos, cada parte do dano tem o seu; a parte do círculo maior é do primeiro
    partes = termos.map((t, k) => ({ tipo: dosTipos[k] || dosTipos[0], n: rollModifier([t], dt) })), cheio = Math.max(0, partes.reduce((n, p) => n + p.n, 0)), quem = i < 0 ? 'Ambiente' : units[i].name;
  if (!paga) { area35 = null; paineis35.forEach((id) => $(id).classList.remove('hidden')); paineis35 = []; syncDock(); }
  const gasto = i >= 0 && a.espaco && (todos52(units[i])?.find((e) => e.v === a.espaco && e.tem) || a.espaco.startsWith('u-') && { v: a.espaco });
  if (gasto) gasta52(units[i], gasto);
  if (i >= 0) { if (!paga && phase === 'combat' && temAcao47(i)) units[i].attacksLeft--; if (units[i].hidden16) reveal18(i); MesaCondicoes.tira(units[i], 'atacou'); }
  const titulo = 'Teste de ' + attributeNames[a.teste] + ' · ' + a.nome, res = [];
  // Sono e Leque cromático não têm teste: os dados valem vida, gasta primeiro com quem tem menos
  let resta = cheio; const pegos = new Set();
  if (a.pouco) for (const j of [...alvos].sort((x, y) => units[x].hp - units[y].hp)) { const u = units[j]; if (u.hp <= 0 || MesaCondicoes.chaves(u).includes('inconsciente')) continue; if (u.hp > resta) break; resta -= u.hp; pegos.add(j); }
  nuvem35()?.juntos(true);
  for (const j of alvos) {
    const u = units[j], r = a.pouco ? { t: [], total: null, passou: !pegos.has(j), nota: '' } : resistir35({ ...u, cover18: Math.max(u.cover18 || 0, coberto35(a, u)) }, a), antes = u.hp,
      sofre = a.pouco ? 0 : r.passou ? (a.metade ? Math.floor(cheio / 2) : 0) : cheio, { total: dano, notas } = MesaDanos.aplicar(MesaDanos.divide(partes, sofre), defesa50(u), a.daMagia ? { magia: true, mat: 'magica' } : {});
    if (dano) applyDamage(u, dano);
    const cond = !r.passou && a.cond && alive(u); if (cond) addEffect(j, a.cond, { kind: 'condition', value: 0, duration: a.dur });
    res.push({ n: u.name, h: u.team === 'herois' ? 1 : 0, s: u.hidden16, t: r.t.filter((d) => d.s === 20).map((d) => d.n), total: r.total, ok: r.passou, d: a.dano && !a.pouco ? dano : null, c: cond ? a.cond : '', k: antes > 0 && u.hp <= 0 });
    const linha = { i: j, title: a.pouco ? a.nome : titulo, trace: r.t, total: r.total, detail: a.pouco ? (r.passou ? 'Não afetado' : a.cond) : 'CD ' + a.cd + ' · ' + (r.passou ? 'Passou' : 'Falhou') + r.nota + (a.dano ? ' · ' + dano + ' de dano' + (notas.length ? ' · ' + notas.join(', ') : '') : ''), round, ...(u.hidden16 && { secret18: true }) };
    rollLog.unshift(linha); rollCount += r.t.length;
    if (dano) feedback('hit', i < 0 ? j : i, j, dano, { name: a.nome + ' ' + a.tipo, animation: 'ranged', range: 30 });
    else if (cond) feedback('buff', i < 0 ? j : i, j, null, { estilo: 'maldicao' });
    else feedback('miss', i < 0 ? j : i, j, null, { name: a.nome + ' ' + a.tipo, animation: 'ranged', range: 30 });
  }
  nuvem35()?.juntos(false); const rotulo = a.pouco ? 'Vida afetada por ' : 'Dano de ';
  if (dt.length) {
    if (i >= 0) addRoll(i, rotulo + a.nome, dt, cheio, a.dano + ' = ' + cheio);
    else { queueDice14(rotulo + a.nome, dt, cheio, a.dano); rollLog.unshift({ i: -1, quem, title: rotulo + a.nome, trace: dt, total: cheio, detail: a.dano, round }); nuvem35()?.rolagem(quem, { title: rotulo + a.nome, trace: dt.slice(0, 60), total: cheio }); }
  }
  rollLog = rollLog.slice(0, 40); renderHistory();
  const carta = { nome: a.nome, teste: a.pouco ? '' : attributeNames[a.teste], dano: a.dano ? cheio : null, alvos: res }, publico = { ...carta, casas: ks, alvos: res.filter((x) => !x.s).map(({ s, ...x }) => x) };
  nuvem35()?.rolagem(quem, { area: publico });
  const conta = (l) => { if (!l.length) return a.nome + '.'; const f = l.filter((x) => !x.ok).length, p = l.length - f; if (a.pouco) return a.nome + ': ' + cheio + ' de vida. ' + (f ? f + (f > 1 ? ' afetados' : ' afetado') : 'Ninguém afetado') + '.'; return a.nome + ': ' + (a.dano ? cheio + ' de dano. ' : '') + [f && f + (f > 1 ? ' falharam' : ' falhou'), p && p + (p > 1 ? ' passaram' : ' passou')].filter(Boolean).join(', ') + '.'; };
  if (publico.alvos.length) nuvem35()?.evento(conta(publico.alvos));
  clarao35(ks); cartaArea35(quem, carta, true); draw(); playSound('hit'); msg(conta(res)); finish16(); return conta(publico.alvos);
}
let claraoT35 = null;
function clarao35(ks) {
  clearTimeout(claraoT35); desenho35.dataset.fim = '1'; desenho35.innerHTML = pontos35(ks);
  claraoT35 = setTimeout(() => { delete desenho35.dataset.fim; if (!area35) desenho35.innerHTML = ''; }, 2600);
}
const resultado35 = tela35('', 'carta35', 'carta35'); resultado35.setAttribute('role', 'status'); let cartaT35 = null;
function cartaArea35(quem, r, mestre) {
  clearTimeout(cartaT35); resultado35.hidden = true;
  const linha = (x) => '<li class="' + (x.ok ? 'ok35' : 'mal35') + '"><b>' + esc(x.n) + (x.s ? ' (oculto)' : '') + '</b><span>' + (!r.teste ? '' : x.total === null ? 'caído' : 'tirou ' + x.total) + '</span><em>' + (!r.teste ? (x.ok ? 'Não pegou' : 'Afetado') : x.ok ? 'Passou' : 'Falhou') + '</em><strong>' + (x.d === null ? '' : '−' + x.d) + '</strong>' + (x.k || x.c ? '<small>' + esc(x.k ? (x.h ? 'Caiu inconsciente' : 'Derrotado') : x.c) + '</small>' : '') + '</li>';
  cartaT35 = setTimeout(() => {
    resultado35.innerHTML = '<p>' + esc(quem) + ' usou <b>' + esc(r.nome) + '</b></p><h4>' + (r.dano === null ? '' : r.dano + (r.teste ? ' de dano · ' : ' de vida afetada')) + (r.teste ? 'teste de ' + esc(r.teste) : '') + '</h4><ul>' + r.alvos.map(linha).join('') + '</ul><div>' + (mestre ? '<button type="button" data-c35="desfazer">↶ Desfazer</button>' : '') + '<button type="button" data-c35="fechar">Fechar</button></div>';
    resultado35.hidden = false; if (!mestre) cartaT35 = setTimeout(() => { resultado35.hidden = true; }, 12000);
  }, reducedMotion() ? 0 : 900);
}
resultado35.addEventListener('click', (e) => { const k = e.target.closest('[data-c35]')?.dataset.c35; if (!k) return; resultado35.hidden = true; if (k === 'desfazer') desfazer35(); });
/* na tela de quem joga: o que chega do Mestre é conferido antes de aparecer */
window.verArea35 = (quem, r) => {
  const alvos = (Array.isArray(r?.alvos) ? r.alvos : []).slice(0, 60).map((x) => ({ n: String(x.n).slice(0, 60), h: x.h ? 1 : 0, t: (Array.isArray(x.t) ? x.t : []).slice(0, 2).map(Number), total: Number.isFinite(x.total) ? x.total : null, ok: !!x.ok, d: Number.isFinite(x.d) ? x.d : null, c: String(x.c || '').slice(0, 60), k: !!x.k }));
  if (!alvos.length) return;
  const nome = String(r.nome).slice(0, 60), teste = String(r.teste).slice(0, 20);
  for (const x of alvos) rollLog.unshift({ i: -1, quem: x.n, title: teste ? 'Teste de ' + teste + ' · ' + nome : nome, trace: x.t.map((n) => ({ s: 20, n })), total: x.total, detail: teste ? (x.ok ? 'Passou' : 'Falhou') : x.ok ? 'Não afetado' : x.c, round });
  clarao35((Array.isArray(r.casas) ? r.casas : []).slice(0, 600).filter((k) => cells.has(k)));
  cartaArea35(String(quem).slice(0, 60), { nome, teste, dano: Number.isFinite(r.dano) ? r.dano : null, alvos }, false);
};

/* ===== DESFAZER =====
   Cada mudança no jogo vira uma foto (vida, posição, vez, condições, XP, barreiras). Chat, dados rolados e testes ficam
   como estão, e as jogadas já resolvidas continuam marcadas: desfazer nunca faz uma jogada antiga valer de novo.
   As fotos ficam só na memória da arena aberta. */
const MAX35 = 20;
let agora35 = null, voltar35 = [], refazer35 = [], fotoT35 = null, parado35 = false;
function foto35() {
  return {
    cena: JSON.stringify([board21, map25?.id ?? null, nuvem35()?.ato() ?? '']),
    // a imagem do token é grande e quase nunca muda: guarda só a referência
    us: units.map((u) => ({ id: u.id18, img: u.img21, j: JSON.stringify({ ...u, attack: undefined, img21: undefined }) })),
    jogo: JSON.stringify({ phase, round, active, turnOrder, initiativeResults, ledger18, encounter18 }),
    mapa: JSON.stringify([...cells].filter(([, c]) => c.wall || c.tex || c.mat).map(([k, c]) => [k, c.wall ? 1 : 0, c.tex || '', c.anim || '', c.mat || '']))
  };
}
const mesma35 = (a, b) => a.jogo === b.jogo && a.mapa === b.mapa && a.us.length === b.us.length && a.us.every((u, n) => u.j === b.us[n].j && u.img === b.us[n].img);
/* o que aconteceu, em poucas palavras, para o Mestre saber o que vai voltar */
function rotulo35(a, b) {
  const mudou = b.us.filter((u, n) => u.j !== a.us[n]?.j);
  if (mudou.length === 1 && a.us.length === b.us.length && a.jogo === b.jogo) {
    const n = b.us.indexOf(mudou[0]), x = JSON.parse(a.us[n].j), y = JSON.parse(mudou[0].j);
    if ((x.q !== y.q || x.r !== y.r) && x.hp === y.hp) return y.name + ' andou';
  }
  return $('notice').textContent.trim().split(/(?<=[.!?])\s/)[0].replace(/\.$/, '').slice(0, 60) || 'Última mudança';
}
function fotografar35() {
  clearTimeout(fotoT35); fotoT35 = null;
  if (parado35 || busy || opportunity18 || !master()) return;
  if (nuvem35()?.trocando()) { agendar35(400); return; }
  const f = foto35();
  if (!agora35 || agora35.cena !== f.cena) { agora35 = f; voltar35 = []; refazer35 = []; return botoes35(); }
  if (mesma35(agora35, f)) return;
  // texto que não mudou é o mesmo de antes: não gasta memória duas vezes
  f.us.forEach((u, n) => { if (agora35.us[n]?.j === u.j) u.j = agora35.us[n].j; }); if (f.mapa === agora35.mapa) f.mapa = agora35.mapa;
  voltar35.push({ f: agora35, t: rotulo35(agora35, f) }); if (voltar35.length > MAX35) voltar35.shift();
  refazer35 = []; agora35 = f; botoes35();
}
function agendar35(ms = 0) { if (!fotoT35) fotoT35 = setTimeout(fotografar35, ms); }
/* outra mesa ou outro estado inteiro chegou da nuvem: começa do zero */
window.zerar35 = () => { agora35 = null; voltar35 = []; refazer35 = []; agendar35(); botoes35(); };
function irPara35(f) {
  const quem = (i) => units[i]?.id18, chat = chat18.map((m) => (m.to == null ? null : quem(m.to))), testes = requests18.map((t) => quem(t.i)), eu = quem(player18);
  units.splice(0, units.length, ...f.us.map(({ j, img }) => { const u = JSON.parse(j); if (img !== undefined) u.img21 = img; u.attack = u.attacks[u.defaultAttack] ?? u.attacks[0]; return u; }));
  ({ phase, round, active, turnOrder, initiativeResults, ledger18, encounter18 } = JSON.parse(f.jogo));
  const mapa = new Map(JSON.parse(f.mapa).map(([k, ...v]) => [k, v]));
  for (const [k, c] of cells) { const [w, tex, anim, mat] = mapa.get(k) || []; c.wall = !!w; for (const [n, v] of [['tex', tex], ['anim', anim], ['mat', mat]]) if (v) c[n] = v; else delete c[n]; }
  const onde = (id) => units.findIndex((u) => u.id18 === id);
  chat18.forEach((m, n) => { if (m.to != null) m.to = onde(chat[n]); });
  requests18 = requests18.map((t, n) => ({ ...t, i: onde(testes[n]) })).filter((t) => t.i >= 0);
  player18 = Math.max(0, onde(eu)); effectSeq = Math.max(effectSeq, ...units.flatMap((u) => u.effects.map((e) => +e.id || 0)));
}
function voltarUma35(de, para, feito) {
  if (!master()) return;
  if (busy || opportunity18 || nuvem35()?.trocando()) return msg('Espere a jogada terminar.');
  fotografar35(); // uma mudança de agora mesmo também conta
  const x = de.pop(); if (!x) return msg(feito === 'Desfeito' ? 'Nada para desfazer.' : 'Nada para refazer.');
  largarArea35(); resultado35.hidden = true; clearTimeout(cartaT35); showRoll30(null);
  para.push({ f: agora35, t: x.t }); parado35 = true;
  try { irPara35(x.f); resetSelection(); draw(); savePresets(); saveMap21Local(); } finally { parado35 = false; }
  agora35 = foto35(); clearTimeout(fotoT35); fotoT35 = null;
  nuvem35()?.evento(feito === 'Desfeito' ? 'O Mestre desfez a última jogada.' : 'O Mestre refez a jogada.');
  playSound('step'); msg(feito + ': ' + x.t + '.'); botoes35();
}
function desfazer35() { voltarUma35(voltar35, refazer35, 'Desfeito'); }
function refazerUma35() { voltarUma35(refazer35, voltar35, 'Refeito'); }
$('respawn28').insertAdjacentHTML('beforebegin', '<div id="rapido35" class="gm hidden"><button type="button" id="area-btn35" onclick="abrirArea35()">✺ Magia em área</button><button type="button" id="desfazer35" onclick="desfazer35()"></button><button type="button" id="refazer35" onclick="refazerUma35()" aria-label="Refazer" title="Refazer">↷</button></div>');
function botoes35() {
  const b = $('desfazer35'), t = voltar35.at(-1)?.t, travado = busy || phase === 'initiative' || editorMode;
  $('area-btn35').disabled = travado; b.disabled = !t || busy; $('refazer35').hidden = !refazer35.length;
  const h = '↶ Desfazer' + (t ? '<small>' + esc(t) + '</small>' : ''); if (b.dataset.h !== h) { b.dataset.h = h; b.innerHTML = h; } b.title = t ? 'Desfazer: ' + t : 'Nada para desfazer';
}
document.addEventListener('keydown', (e) => {
  if (!master() || e.target.closest('input,textarea,select,[contenteditable]') || $('dialog18').open) return;
  if (e.key === 'Escape' && area35) return largarArea35('Magia cancelada.');
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
  const k = e.key.toLowerCase(); if (k === 'z' && !e.shiftKey) { e.preventDefault(); desfazer35(); } else if (k === 'y' || k === 'z') { e.preventDefault(); refazerUma35(); }
});

/* ===== RÉGUA E SINAL ===== */
const gRegua35 = camada35('regua35'), gSinal35 = camada35('sinal35');
/* a casa debaixo do dedo */
function casaEm35(x, y) {
  const m = $('map').getScreenCTM?.(); if (!m) return null;
  const p = new DOMPoint(x, y).matrixTransform(m.inverse()); let melhor = null, d = (gridSquare ? SQ * .75 : S * 1.05) ** 2;
  for (const [k, c] of cells) { const n = (c.x - p.x) ** 2 + (c.y - p.y) ** 2; if (n < d) { d = n; melhor = k; } }
  return melhor;
}
/* quanto do mapa vale um ponto da tela: letra e traço ficam do mesmo tamanho em qualquer zoom */
const escala35 = () => { const r = $('map').getBoundingClientRect(); return 1 / (Math.min(r.width / camera.w, r.height / camera.h) || 1); };
const rotuloSvg35 = (x, y, texto, e) => { const w = (texto.length * 8.4 + 20) * e; return '<rect class="fundo35" x="' + (x - w / 2) + '" y="' + (y - 15 * e) + '" width="' + w + '" height="' + 30 * e + '" rx="' + 8 * e + '"/><text x="' + x + '" y="' + (y + 5.5 * e) + '" font-size="' + 16 * e + '">' + esc(texto) + '</text>'; };
const regua35 = {
  de: null, ate: null, mediu: false, t: null,
  comeca(x, y) {
    const k = editorMode ? null : casaEm35(x, y); if (!k) return false;
    clearTimeout(this.t); this.de = this.ate = k; this.mediu = false; this.pinta(); navigator.vibrate?.(25); msg('Solte para chamar a atenção de todos, ou arraste para medir.'); return true;
  },
  anda(x, y) { const k = casaEm35(x, y); if (!k || k === this.ate) return; this.ate = k; if (k !== this.de) this.mediu = true; this.pinta(); },
  pinta() {
    const a = cells.get(this.de), b = cells.get(this.ate), e = escala35(); if (!a || !b) return this.limpa();
    const m = distance(a, b), casas = Math.round(m / METERS_PER_HEX), texto = meter(m) + ' · ' + casas + (casas === 1 ? ' casa' : ' casas');
    gRegua35.innerHTML = '<g class="casa35"><polygon points="' + cellPoints(a) + '"/>' + (a === b ? '' : '<polygon points="' + cellPoints(b) + '"/>') + '</g>'
      + (a === b && !this.mediu ? '' : '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke-width="' + 3 * e + '"/>' + rotuloSvg35(b.x, Math.max(18 * e, b.y - 52 * e), texto, e));
    if (this.mediu) msg('Distância: ' + texto.replace(' · ', ', ') + '.');
  },
  solta(vale) { const k = this.de; if (!vale || !this.mediu) this.limpa(); else this.t = setTimeout(() => this.limpa(), 3500); if (vale && !this.mediu) sinalizar35(k); },
  limpa() { gRegua35.innerHTML = ''; }
};
window.regua35 = regua35;
let sinalDe35 = 0;
function mostrarSinal35(s) {
  const c = cells.get(s?.k); if (!c) return;
  const v = camera, longe = c.x < v.x || c.x > v.x + v.w || c.y < v.y || c.y > v.y + v.h; if (longe) focusCamera(c.x, c.y);
  const g = document.createElementNS(SVGNS21, 'g'), e = escala35(), cor = /^#[0-9a-f]{3,8}$/i.test(s.cor) ? s.cor : '#ffd47d', r = S * 1.7;
  g.setAttribute('style', 'color:' + cor); g.setAttribute('class', 'onda35');
  g.innerHTML = [0, .45, .9].map((t) => '<circle cx="' + c.x + '" cy="' + c.y + '" r="' + r + '" style="animation-delay:' + t + 's;transform-origin:' + c.x + 'px ' + c.y + 'px"/>').join('') + '<path d="M' + c.x + ' ' + (c.y - 6) + 'l-9 -20h18z"/>' + rotuloSvg35(c.x, Math.max(18 * e, c.y - 30 - 18 * e), String(s.quem).slice(0, 24), e);
  gSinal35.replaceChildren(g); playSound('turn'); setTimeout(() => g.remove(), 4000);
}
window.mostrarSinal35 = mostrarSinal35;
/* os sinais passam pela nuvem, que tem limite por dia: um a cada 3 segundos basta */
function sinalizar35(k) {
  if (Date.now() - sinalDe35 < 3000) return msg('Espere um instante para sinalizar de novo.');
  const u = units[player18], s = master() ? { k, quem: 'Mestre', cor: '#ffd47d' } : { k, quem: u?.name || 'Jogador', cor: '#8fe3ff' };
  if (nuvem35() && !nuvem35().sinal(s)) return msg('A mesa está ocupada. Tente de novo em instantes.');
  sinalDe35 = Date.now(); mostrarSinal35(s); msg(nuvem35() ? 'Todos na mesa viram o seu sinal.' : 'Sinal no mapa.');
}

/* ===== ligação com a arena ===== */
{
  const draw0 = draw, choose0 = choose, pick0 = pick, salvar0 = savePresets, magia0 = spell18;
  draw = function () { const r = draw0.apply(this, arguments); pintarArea35(); botoes35(); agendar35(); return r; };
  savePresets = function () { agendar35(); return salvar0.apply(this, arguments); };
  choose = function (k) { return area35 ? mirar35(k) : choose0.apply(this, arguments); };
  pick = function (i, daLista = false) { return area35 && !daLista ? units[i] && mirar35(key(units[i].q, units[i].r)) : pick0.apply(this, arguments); };
  spell18 = function (i) {
    const r = magia0.apply(this, arguments);
    if (master() && $('dialog18').open && $('spell-name18')) { $('form18').insertAdjacentHTML('afterbegin', '<button type="button" id="area-magia35">✺ Pega várias criaturas? Usar magia em área</button>'); $('area-magia35').onclick = () => abrirArea35(i); }
    return r;
  };
  draw();
  // uma vez por aparelho, conta que dá para segurar o dedo no mapa
  setTimeout(() => { try { if (localStorage.getItem('mesarcana.dica35') || $('dialog18').open || phase !== 'idle' || area35) return; localStorage.setItem('mesarcana.dica35', '1'); msg('Dica: segure o dedo no mapa para mostrar um lugar a todos. Arraste para medir.'); } catch (_e) { /* sem armazenamento */ } }, 9000);
}
