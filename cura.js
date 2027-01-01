/* MesArcana · espaços de magia, magias de cura e comida de homebrew (homebrew.js) na Arena (arena.html)
   Quem tem magia de cura na ficha escolhe a magia, o espaço e quem recebe; a arena rola os dados e devolve a vida.
   Na mesa online o jogador só manda a escolha: quem confere, rola e cura é a tela do Mestre (window.mesa45 é a ligação).
   Espaços gastos ficam no personagem, em gastos45 = { círculo: quantos, p: pacto do Bruxo, a6 a a9: Arcano Místico, 'u-id': magia de quem
   não tem espaço, 'hb-…': usos do homebrew }, e voltam no descanso. Valem para cura, ataque com magia, magia em área, magia avulsa e buff com nome de magia.
   Carrega depois da arena e de combate.js e usa as funções dos dois. */
'use strict';
const curas45 = (u) => { const s = u?.team === 'herois' && sheetData30(u); return s?.abilities ? [...MesaHomebrew.curas(s), ...MesaSubclasses.curas(s), ...MesaMagias.curas(s)] : []; };
/* a arena só dá ação bônus a quem tem o que fazer com ela */
window.bonus45 = (u) => curas45(u).some((m) => m.bonus) || (u?.team === 'herois' && !u.livre36 && sheetData30(u)?.abilities ? MesaMagias.daFicha(sheetData30(u)).some((m) => /b[oô]nus/i.test(m.tempo)) : false);

/* todos os espaços do personagem: [{ v, c: círculo, n: total, tem, arcano }]; null = sem ficha de D&D, não controla espaço */
function todos52(u) {
  const f = u?.team === 'herois' && !u.livre36 && sheetData30(u); if (!f?.abilities) return null;
  const s = MesaRegras.completar(f), { slots, pact, arcano } = MesaRegras.sys(s).spellSlots(s), g = u.gastos45 || {};
  return [...slots.map((n, k) => ({ v: String(k + 1), c: k + 1, n })), ...(pact ? [{ v: 'p', c: pact.circle, n: pact.n }] : []), ...arcano.map((c) => ({ v: 'a' + c, c, n: 1, arcano: true }))]
    .map((e) => ({ ...e, tem: Math.max(0, e.n - (Number(g[e.v]) || 0)) }));
}
/* espaços que servem para a magia; null = não gasta (truque). O Arcano Místico só faz magia do próprio círculo.
   Quem não tem espaço nenhum (magia que veio da raça ou de um talento) usa cada magia uma vez por descanso longo. */
function espacos45(u, m) {
  if (m.usos) return [{ v: m.id, c: 0, n: m.usos, tem: Math.max(0, m.usos - (Number(u.gastos45?.[m.id]) || 0)) }]; // homebrew: usos por descanso longo
  const todos = m.circulo ? todos52(u) : null; if (!todos) return null;
  if (!todos.length) { const v = 'u-' + m.id; return [{ v, c: m.circulo, n: 1, unico: true, tem: u.gastos45?.[v] ? 0 : 1 }]; }
  return todos.filter((e) => (e.arcano ? e.c === m.circulo : e.c >= m.circulo));
}
const gasta52 = (u, e) => { u.gastos45 = { ...u.gastos45, [e.v]: (Number(u.gastos45?.[e.v]) || 0) + 1 }; };
const nome52 = (e) => (e.unico ? '1 uso até o descanso longo' : e.c + 'º círculo' + (e.v === 'p' ? ' (Bruxo)' : e.arcano ? ' (Arcano Místico)' : '') + ' · ' + (e.tem === 1 ? 'resta 1' : 'restam ' + e.tem));
const falta52 = (m) => 'Sem espaço de ' + m.circulo + 'º círculo' + (m.circulo < 9 ? ' ou maior' : '');

/* ===== ataque com magia =====
   a.esp = { id, c, maior, dura, raios } vem da ficha (magias.js, gasto). Raios: o primeiro gasta a ação e o espaço, os outros saem de graça
   no mesmo turno (raios52). Magia que dura minutos ataca de novo nos outros turnos sem gastar outro espaço (ativa52). */
let esp52 = null;
const raio52 = (u, a) => !!a?.esp && u.raios52?.n > 0 && u.raios52.a === a.name;
function opcoes52(u, a) {
  if (!a?.esp?.c || raio52(u, a)) return null;
  const l = espacos45(u, { id: a.esp.id, circulo: a.esp.c }); if (!l) return null;
  const on = a.esp.dura && u.ativa52?.a === a.name;
  return [...(on ? [{ v: 'segue', c: u.ativa52.c, tem: 1, segue: true }] : []), ...l.filter((e) => e.tem), ...(master() && remote21 === null ? [{ v: 'livre', c: a.esp.c, livre: true }] : [])];
}
const escolhido52 = (u, a) => { const l = opcoes52(u, a); return l && (l.find((e) => e.v === esp52) || l.find((e) => !e.livre)); };
/* por que a magia não sai agora ('' = sai). O Mestre pode soltar sem gastar. */
const semEspaco52 = (u, a) => { const l = opcoes52(u, a); return l && !l.length ? falta52({ circulo: a.esp.c }) : ''; };
/* o ataque com os dados do círculo escolhido */
function noCirculo52(u, a) {
  if (!a?.esp?.c) return a;
  const c = raio52(u, a) ? u.raios52.c : escolhido52(u, a)?.c || a.esp.c, x = /^\+(\d+)d(\d+)( 2)?$/.exec(a.esp.maior || ''), n = x ? Math.floor((c - a.esp.c) / (x[3] ? 2 : 1)) * x[1] : 0;
  return n > 0 ? (+x[2] === a.sides ? { ...a, dice: a.dice + n } : { ...a, extraDice: [...(a.extraDice || []), { dice: n, sides: +x[2] }] }) : a;
}
/* gasta o espaço e abre os raios; devolve o que aconteceu em texto */
function conjura52(u, a) {
  if (!a?.esp || raio52(u, a)) return '';
  const e = escolhido52(u, a), c = e?.c || a.esp.c, n = a.esp.raios > 1 ? a.esp.raios + (a.esp.c ? c - a.esp.c : 0) : 1;
  if (e && !e.segue && !e.livre) gasta52(u, e);
  if (a.esp.dura && a.esp.c) u.ativa52 = { a: a.name, c };
  if (n > 1) u.raios52 = { a: a.name, n: n - 1, c }; else delete u.raios52;
  return e?.livre || e?.segue || !e ? '' : e.unico ? 'Gastou o uso desta magia' : 'Gastou 1 espaço de ' + e.c + 'º círculo';
}
function escolhe52(v) { esp52 = v; draw(); }
/* botões do espaço, em cima da lista de ataques, para a magia escolhida */
function botoes52(u, a) {
  const l = opcoes52(u, a); if (!l || l.length < 2 && !l[0]?.livre) return '';
  const on = escolhido52(u, a);
  return '<div class="sangue41 espaco52" role="group" aria-label="Espaço de magia"><span>' + esc(a.name) + ' · ' + (on ? 'com qual espaço?' : falta52({ circulo: a.esp.c }).toLowerCase()) + '</span>' + l.map((e) => '<button type="button" aria-pressed="' + (e === on || e.v === on?.v) + '" data-v="' + esc(e.v) + '" onclick="escolhe52(this.dataset.v)">' + (e.segue ? 'Já está ativa' : e.livre ? 'Não gastar' : esc(nome52(e))) + '</button>').join('') + '</div>';
}
function estado52(u, a) {
  if (!a.esp) return '';
  if (raio52(u, a)) return (u.raios52.n === 1 ? 'Falta 1 raio' : 'Faltam ' + u.raios52.n + ' raios') + ' · ';
  const e = escolhido52(u, a), l = opcoes52(u, a);
  return (a.esp.raios > 1 ? a.esp.raios + (a.esp.c && e ? e.c - a.esp.c : 0) + ' raios · ' : '') + (!l ? '' : !e ? falta52({ circulo: a.esp.c }) + ' · ' : e.segue ? 'Já está ativa · ' : e.livre ? 'Não gasta espaço · ' : 'Gasta 1 espaço · ');
}
/* fim do combate ou descanso: nada fica no ar */
const solta52 = (us) => { for (const u of us) { delete u.raios52; delete u.ativa52; } };

/* ===== buff com nome de magia da ficha ===== */
const chave52 = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
function buff52(u, p) {
  if (!todos52(u)) return null;
  const n = chave52(p?.name), m = MesaMagias.daFicha(sheetData30(u)).find((x) => x.circulo && chave52(x.nome) === n);
  const marca = m && MesaCondicoes.regraDe(p)?.marca && units.some((x) => x.effects.some((e) => e.regra === p.regra && e.de === u.id18)); // passar a marca para outro não gasta de novo
  return m && !marca ? { m, e: espacos45(u, m).find((x) => x.tem) } : null;
}

/* ===== espaços na aba de magias: gastar com uma magia que a arena não resolve, e devolver ===== */
function mexe52(i, v, d) {
  const u = units[i], e = todos52(u)?.find((x) => x.v === v); if (!e || !canControl(i) && remote21 !== i) return 'Espaço não encontrado.';
  if (d > 0 ? !e.tem : e.tem >= e.n) return d > 0 ? 'Esse espaço já acabou.' : 'Esse espaço já está cheio.';
  if (d < 0 && (!master() || remote21 !== null)) return 'Só o Mestre devolve espaço.';
  if (d > 0) gasta52(u, e); else u.gastos45 = { ...u.gastos45, [v]: u.gastos45[v] - 1 };
  return '';
}
function toca52(i, v, d) {
  const u = units[i], e = todos52(u)?.find((x) => x.v === v); if (!e) return;
  if (!master()) return window.mesa45.envia({ type: 'espaco', unit: u.id18, v });
  const erro = mexe52(i, v, d); if (erro) return msg(erro);
  savePresets(); draw(); msg(u.name + (d > 0 ? ' gastou' : ' recebeu de volta') + ' 1 espaço de ' + e.c + 'º círculo.');
}
function tabela52(u) {
  const i = units.indexOf(u), l = todos52(u); if (!l?.length) return '';
  const meu = canControl(i);
  return '<div class="espacos52">' + l.map((e) => '<div><span><b>' + e.c + 'º círculo</b>' + (e.v === 'p' ? ' de Bruxo' : e.arcano ? ' · Arcano Místico' : '') + '</span><em aria-label="' + e.tem + ' de ' + e.n + ' livres">' + '●'.repeat(e.tem) + '○'.repeat(e.n - e.tem) + '</em>'
    + (meu ? '<button type="button"' + (e.tem ? '' : ' disabled') + ' onclick="toca52(' + i + ',\'' + e.v + '\',1)">Gastar</button>' + (master() ? '<button type="button"' + (e.tem < e.n ? '' : ' disabled') + ' onclick="toca52(' + i + ',\'' + e.v + '\',-1)">Devolver</button>' : '') : '') + '</div>').join('')
    + '</div><p class="subtle">Ataque, cura, área e buff com magia já gastam sozinhos. Use Gastar para as outras magias.</p>';
}

/* ===== magia avulsa (Conjurar magia): preenche com a da ficha ===== */
const fichas52 = (u) => (todos52(u) ? MesaMagias.daFicha(sheetData30(u)).filter((m) => (m.teste || m.key === CERTA52) && !m.cura) : []);
/* Mísseis mágicos acertam sempre: 3 dardos de 1d4 + 1, e mais 1 por círculo */
const CERTA52 = 'magic-missile';
const dados52 = (u, m, c) => { const n = 3 + Math.max(0, c - 1); return m.key === CERTA52 ? n + 'd4+' + n : subir35(lerDano35(MesaMagias.conta(sheetData30(u), m).dano).conta, m.maior, c - m.circulo); };
function campos52(u) {
  const l = fichas52(u);
  return (l.length ? '<label>Magia da ficha<select id="spell-ficha52" onchange="enche52()">' + opt18('', 'Outra (eu preencho)') + l.map((m) => opt18(m.id, m.nome + ' (' + (m.circulo ? m.circulo + 'º' : 'truque') + ')')).join('') + '</select></label>' : '');
}
const campoEsp52 = (u) => (todos52(u)?.length || fichas52(u).length ? '<label>Espaço de magia<select id="spell-esp52" onchange="dano52()"></select></label>' : '');
let quem52 = null;
const magia52 = () => quem52 && fichas52(quem52).find((m) => m.id === $('spell-ficha52')?.value);
function enche52() {
  const u = quem52, m = magia52(), s = $('spell-esp52');
  if (s) { const l = (m ? espacos45(u, m) : todos52(u)) || []; s.innerHTML = (m?.circulo && !l.some((e) => e.tem) ? opt18('', falta52(m)) : '') + (m?.circulo ? '' : opt18('livre', 'Não gasta')) + l.filter((e) => e.tem).map((e) => opt18(e.v, nome52(e))).join('') + (m?.circulo ? opt18('livre', 'Não gastar (item ou já conjurada)') : ''); }
  if (!m) return;
  const c = MesaMagias.conta(sheetData30(u), m), longe = /(\d+(?:,\d+)?) m\b/.exec(m.alcance);
  $('spell-name18').value = m.nome; $('spell-type18').value = m.key === CERTA52 ? 'certa' : m.teste === 'ataque' ? 'attack' : attrKeys30[m.teste]; $('spell-range18').value = longe ? Math.max(1, Math.ceil(numero35(longe[1]))) : 2;
  $('spell-tipo50').value = MesaDanos.tipos(lerDano35(m.dano).tipo)[0] || ''; $('spell-cost18').value = /b[oô]nus/i.test(m.tempo) ? 'bonus' : 'action'; $('spell-half47').value = MesaMagias.passou(m);
  if ($('spell-attr47')) $('spell-attr47').value = attrKeys30[c.atributo];
  $('spell-cd47').value = c.cd; dano52(); resolucao47();
}
function dano52() {
  const m = magia52(); if (!m) return;
  const e = espacos45(quem52, m)?.find((x) => x.v === $('spell-esp52')?.value);
  $('spell-dmg18').value = dados52(quem52, m, e ? e.c : m.circulo) || '0';
}
/* o Descanso chama antes de curar o grupo: o longo devolve tudo, o curto só o pacto do Bruxo */
function descansa45(us, tipo) { for (const u of us) { solta52([u]); if (tipo === 'long') delete u.gastos45; else if (u.gastos45) delete u.gastos45.p; } }

/* por que não dá para curar esse alvo ('' = dá) */
function recusa45(i, j, m) {
  const a = units[i], b = units[j];
  if (!b || b.removed18 || b.dead18 || b.team !== a.team || !alive(b) && !playerStanding18(b)) return 'não pode ser curado';
  if (m.key !== 'regenerate' && semSangue41(b)) return m.usos ? 'não come' : 'esta magia não funciona nele';
  if (b.hp >= b.max) return 'vida cheia';
  return distance(a, b) > m.alcance ? 'longe demais' : lineSight(a, b) ? '' : 'atrás de uma barreira';
}
const aliados45 = (i) => units.map((u, j) => j).filter((j) => units[j].team === units[i].team && !units[j].removed18 && !units[j].dead18);
/* por que não dá para usar a magia agora ('' = dá) */
function motivo45(i, m) {
  const u = units[i], esp = espacos45(u, m);
  if (phase === 'combat' && i !== active) return 'Aguarde o turno de ' + u.name;
  if (!canAct(i)) return 'Espere um pouco';
  if (u.equipOK18 === false && !m.usos) return 'Sem proficiência na armadura, não dá para usar magia';
  if (phase === 'combat' && m.lenta) return 'Leva ' + m.tempo + ': só fora do combate';
  if (phase === 'combat' && !(m.bonus ? u.bonusLeft18 : u.attacksLeft)) return m.bonus ? 'Sem ação bônus neste turno' : 'Sem ação neste turno';
  if (esp && !esp.some((e) => e.tem)) return m.usos ? 'Acabou. Volta no descanso longo' : falta52(m);
  return aliados45(i).some((j) => !recusa45(i, j, m)) ? '' : 'Ninguém ferido ao alcance';
}
const limite45 = (m) => (m.alvos === Infinity ? 'quantos quiser' : m.alvos === 1 ? '1 pessoa' : 'até ' + m.alvos + ' pessoas');

/* Só na tela do Mestre: confere tudo de novo, rola e cura. Devolve { erro } ou { texto }. */
function curar45(i, { magia, espaco, alvos }) {
  const u = units[i], m = curas45(u).find((x) => x.id === magia);
  if (!m) return { erro: 'Suas magias mudaram. Escolha de novo.' };
  const nao = motivo45(i, m); if (nao) return { erro: nao + '.' };
  const js = [...new Set(Array.isArray(alvos) ? alvos : [])].map((id) => units.findIndex((x) => x.id18 === id && !x.removed18));
  if (!js.length || js.length > m.alvos) return { erro: 'Escolha ' + limite45(m) + ' para curar.' };
  for (const j of js) { const r = recusa45(i, j, m); if (r) return { erro: (units[j]?.name || 'Alvo') + ': ' + r + '.' }; }
  const esp = espacos45(u, m), e = esp?.find((x) => x.v === String(espaco));
  if (esp && !e?.tem) return { erro: m.usos ? m.nome + ' acabou. Volta no descanso longo.' : 'Esse espaço de magia acabou. Escolha outro.' };
  let termos; try { termos = modifierTerms(MesaMagias.subir(m.dano, m.maior, e ? e.c - m.circulo : 0)); } catch (_e) { return { erro: 'A cura desta magia está escrita de um jeito que não dá para rolar.' }; }
  if (!take18(i, m.bonus ? 'bonus' : 'action')) return { erro: 'Sem ação para isso neste turno.' };
  if (e) gasta52(u, e);
  if (u.hidden16) reveal18(i);
  if (!m.usos) MesaCondicoes.tira(u, 'conjurou');
  const dados = [], total = Math.max(1, rollModifier(termos, dados) + (m.usos ? 0 : MesaSubclasses.curaMais(sheetData30(u), e ? e.c : m.circulo))), nomes = js.map((j) => units[j].name).join(', ');
  addRoll(i, 'Cura: ' + m.nome, dados, total, 'Para ' + nomes);
  let resta = total; const voltou = [];
  nuvem35()?.juntos(true);
  // a Cura completa em massa divide um total só; as outras devolvem o mesmo tanto a cada um
  try { for (const j of js) { const n = window.mesa45.cura(units[j], m.divide ? resta : total); if (m.divide) resta -= n; if (n) voltou.push(units[j].name + ' +' + n + ' PV'); } } finally { nuvem35()?.juntos(false); }
  playSound('buff');
  return { texto: u.name + ' usou ' + m.nome + (e && e.c > m.circulo ? ' (' + e.c + 'º círculo)' : '') + ': ' + voltou.join(', ') + '.' };
}

/* ===== escolher a cura ===== */
function abrirCura45(i, id) {
  const u = units[i], m = u && canControl(i) && curas45(u).find((x) => x.id === id); if (!m) return;
  const nao = motivo45(i, m); if (nao) return msg(nao + '.');
  const esp = espacos45(u, m)?.filter((e) => e.tem), js = aliados45(i), pode = js.filter((j) => !recusa45(i, j, m)), marcados = new Set(pode.length === 1 ? [units[pode[0]].id18] : []);
  dialog18(m.nome, '<div class="cura45"><p id="c45-resumo" role="status"></p>'
    + (m.usos ? '<input type="hidden" id="c45-esp" value="' + esc(m.id) + '">' : esp ? '<label>Espaço de magia<select id="c45-esp">' + esp.map((e) => opt18(e.v, nome52(e))).join('') + '</select></label>' : '')
    + '<p>Quem recebe: ' + limite45(m) + '</p><div class="quem45">' + js.map((j) => { const x = units[j], r = recusa45(i, j, m);
      return '<button type="button" aria-pressed="false" data-a45="' + esc(x.id18) + '"' + (r ? ' disabled' : '') + '><span>' + esc(x.name) + (j === i ? ' (você)' : '') + '</span><small>' + (x.hp > 0 ? x.hp + '/' + x.max + ' PV' : 'Caído') + (r ? ' · ' + r : '') + '</small></button>'; }).join('')
    + '</div><button type="button" class="ir45" id="c45-ir">Curar</button></div>');
  const mostra = () => {
    const e = esp?.find((x) => x.v === $('c45-esp').value);
    const mais = m.usos ? 0 : MesaSubclasses.curaMais(sheetData30(u), e ? e.c : m.circulo);
    $('c45-resumo').textContent = (m.divide ? 'Divide ' : 'Devolve ') + MesaMagias.subir(m.dano, m.maior, e ? e.c - m.circulo : 0) + (mais ? ' + ' + mais : '') + ' de vida' + (m.alvos > 1 && !m.divide ? ' a cada um' : '') + (phase === 'combat' ? ' · gasta 1 ' + (m.bonus ? 'ação bônus' : 'ação') : '');
    document.querySelectorAll('[data-a45]').forEach((b) => b.setAttribute('aria-pressed', marcados.has(b.dataset.a45)));
    $('c45-ir').disabled = !marcados.size;
  };
  document.querySelectorAll('[data-a45]').forEach((b) => { b.onclick = () => {
    const a = b.dataset.a45;
    if (marcados.has(a)) marcados.delete(a);
    else { if (m.alvos === 1) marcados.clear(); if (marcados.size >= m.alvos) return msgDialog18(m.nome + ' cura ' + limite45(m) + '.'); marcados.add(a); }
    mostra();
  }; });
  if (esp) $('c45-esp').onchange = mostra;
  $('c45-ir').onclick = () => {
    const a = { magia: m.id, espaco: $('c45-esp')?.value ?? '', alvos: [...marcados] };
    if (!master()) { $('dialog18').close(); return window.mesa45.envia({ type: 'cura', unit: u.id18, ...a }); }
    if (nuvem35()?.fechada()) return msgDialog18('Espere o mapa trocar.');
    const r = curar45(units.indexOf(u), a); if (r.erro) return msgDialog18(r.erro);
    $('dialog18').close(); nuvem35()?.evento(r.texto); draw(); msg(r.texto);
  };
  mostra();
}

/* ===== no painel de ações, embaixo dos ataques ===== */
$('attacks23').insertAdjacentHTML('afterend', '<section id="curas45" aria-label="Magias de cura" hidden></section>');
function painel45() {
  const box = $('curas45'), i = viewing(), u = units[i], l = !u || editorMode || phase === 'initiative' || !alive(u) || !canControl(i) ? [] : curas45(u);
  box.hidden = !l.length;
  const h = !l.length ? '' : '<h4>' + (l.some((m) => m.usos) ? 'Curas' : 'Magias de cura') + '</h4><div class="list45">' + l.map((m) => {
    const nao = motivo45(i, m), esp = espacos45(u, m), tem = esp?.reduce((n, e) => n + e.tem, 0);
    return '<button type="button" ' + (nao ? 'disabled ' : '') + 'onclick="abrirCura45(' + i + ',\'' + m.id + '\')"><b>✚ ' + esc(m.nome) + '</b><span>' + (m.alcance ? meter(m.alcance) : 'Você') + '</span><small>' + esc(m.dano) + (m.bonus ? ' · ação bônus' : '') + (esp ? ' · ' + tem + (m.usos ? (tem === 1 ? ' uso' : ' usos') : tem === 1 ? ' espaço' : ' espaços') : '') + '<br>' + esc(nao || 'Toque para escolher quem curar') + '</small></button>';
  }).join('') + '</div>';
  if (box.dataset.h !== h) { box.dataset.h = h; box.innerHTML = h; }
}
{ const d = draw; draw = function () { const r = d.apply(this, arguments); painel45(); return r; };
  const u = update13; update13 = function () { const r = u.apply(this, arguments); painel45(); return r; };
  setTimeout(painel45, 0); }
