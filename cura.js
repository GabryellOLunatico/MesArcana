/* MesArcana · magias de cura e comida de homebrew (homebrew.js) na Arena (arena.html)
   Quem tem magia de cura na ficha escolhe a magia, o espaço e quem recebe; a arena rola os dados e devolve a vida.
   Na mesa online o jogador só manda a escolha: quem confere, rola e cura é a tela do Mestre (window.mesa45 é a ligação).
   Espaços gastos em cura ficam no personagem, em gastos45 = { círculo: quantos, p: pacto do Bruxo, 'hb-…': usos do homebrew }, e voltam no descanso.
   Carrega depois da arena e de combate.js e usa as funções dos dois. */
'use strict';
const curas45 = (u) => { const s = u?.team === 'herois' && sheetData30(u); return s?.abilities ? [...MesaHomebrew.curas(s), ...MesaSubclasses.curas(s), ...MesaMagias.curas(s)] : []; };
/* a arena só dá ação bônus a quem tem o que fazer com ela */
window.bonus45 = (u) => curas45(u).some((m) => m.bonus);

/* espaços que servem para a magia: [{ v, c: círculo, n: total, tem }]; null = não gasta (truque, ou personagem sem espaço nenhum) */
function espacos45(u, m) {
  if (m.usos) return [{ v: m.id, c: 0, n: m.usos, tem: Math.max(0, m.usos - (Number(u.gastos45?.[m.id]) || 0)) }]; // homebrew: usos por descanso longo
  const s = MesaRegras.completar(sheetData30(u)), { slots, pact } = MesaRegras.sys(s).spellSlots(s), g = u.gastos45 || {};
  const todos = [...slots.map((n, k) => ({ v: String(k + 1), c: k + 1, n })), ...(pact ? [{ v: 'p', c: pact.circle, n: pact.n }] : [])];
  if (!m.circulo || !todos.length) return null;
  return todos.filter((e) => e.c >= m.circulo).map((e) => ({ ...e, tem: Math.max(0, e.n - (Number(g[e.v]) || 0)) }));
}
/* o Descanso chama antes de curar o grupo: o longo devolve tudo, o curto só o pacto do Bruxo */
function descansa45(us, tipo) { for (const u of us) if (tipo === 'long') delete u.gastos45; else if (u.gastos45) delete u.gastos45.p; }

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
  if (esp && !esp.some((e) => e.tem)) return m.usos ? 'Acabou. Volta no descanso longo' : 'Sem espaço de ' + m.circulo + 'º círculo ou maior';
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
  if (e) u.gastos45 = { ...u.gastos45, [e.v]: (Number(u.gastos45?.[e.v]) || 0) + 1 };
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
    + (m.usos ? '<input type="hidden" id="c45-esp" value="' + esc(m.id) + '">' : esp ? '<label>Espaço de magia<select id="c45-esp">' + esp.map((e) => opt18(e.v, e.c + 'º círculo' + (e.v === 'p' ? ' (Bruxo)' : '') + ' · ' + (e.tem === 1 ? 'resta 1' : 'restam ' + e.tem))).join('') + '</select></label>' : '')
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
