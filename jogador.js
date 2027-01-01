/* MesArcana · o que o jogador faz sozinho na mesa online, a volta para a ficha e os Dados de Vida (arena.html)
   Na mesa online a tela do jogador só monta o pedido; quem confere e rola é a tela do Mestre, com a ficha que está na mesa (mesa53).
   Pedidos, sempre com unit:  { type: 'acao', k, alvo?, texto? } · { type: 'preparar', name, t } · { type: 'disparar', target }
                              { type: 'magia', magia, espaco, alvo?, at?, giro?, fora? }
   Carrega depois da arena, de combate.js e de cura.js e usa as funções deles. */
'use strict';
const online53 = () => !!window.HOSTED18 && !master();
const manda53 = (a) => { const u = units[viewing()]; if ($('dialog18').open) $('dialog18').close(); window.mesa45.envia({ type: 'acao', unit: u.id18, ...a }); };

/* ===== magias da ficha =====
   Como a Arena resolve cada uma: 'area' marca no mapa · 'alvo' um inimigo · 'vida' vida temporária em si · 'narra' só gasta e avisa a mesa.
   Cura e ataque com dano ficam de fora: têm o próprio painel. */
const tipo53 = (m) => (lerArea35(m) ? 'area' : m.vida ? 'vida' : m.teste || m.key === CERTA52 ? 'alvo' : 'narra');
const magias53 = (u) => (todos52(u) ? MesaMagias.daFicha(sheetData30(u)).filter((m) => m.nome && (!m.cura || m.vida) && !(m.teste === 'ataque' && m.dano)) : []);
const custo53 = (m) => (/rea[cç][aã]o/i.test(m.tempo) ? 'reaction' : /b[oô]nus/i.test(m.tempo) ? 'bonus' : /a[cç][aã]o/i.test(m.tempo) ? 'action' : 'lenta');
const GASTA53 = { reaction: 'a reação', bonus: 'a ação bônus', action: '1 ação' };
/* em algumas magias de área, quem conjura escolhe quem é atingido */
const ESCOLHE53 = ['slow', 'spirit-guardians'];
/* por que não dá para conjurar agora ('' = dá) */
function motivo53(i, m) {
  const u = units[i], c = custo53(m), luta = phase === 'combat', esp = espacos45(u, m);
  if (!alive(u) || MesaCondicoes.trava(u)) return 'Você não pode agir agora';
  if (u.equipOK18 === false) return 'Sem proficiência na armadura, não dá para usar magia';
  if (MesaCondicoes.tem(u, 'furia')) return 'Em fúria não dá para conjurar';
  if (phase === 'initiative') return 'Espere a iniciativa';
  if (!luta && ['area', 'alvo'].includes(tipo53(m))) return 'Esta magia é para o combate';
  if (luta && c === 'lenta') return 'Leva ' + m.tempo + ': só fora do combate';
  if (luta && c !== 'reaction' && i !== active) return 'Ainda não é a sua vez';
  if (luta && !(c === 'reaction' ? u.react18 : c === 'bonus' ? u.bonusLeft18 : u.attacksLeft)) return 'Você já gastou ' + GASTA53[c];
  return esp && !esp.some((e) => e.tem) ? falta52(m) : '';
}
/* a área de uma magia da ficha, com os números dela no círculo escolhido */
function area53(u, m, e, { at = null, giro = 0, fora = [] } = {}) {
  const f = lerArea35(m), c = MesaMagias.conta(sheetData30(u), m), pouco = MesaMagias.POUCO[m.key], fica = pouco?.fica || MesaMagias.FICA[m.key], d = lerDano35(pouco ? pouco.dados : c.dano), tipos = MesaDanos.tipos(lerDano35(m.dano).tipo);
  return { quem: u.id18, nome: m.nome, forma: f.forma, tam: f.tam, teste: attrKeys30[m.teste] || 'destreza', cd: c.cd, dano: m.circulo ? subir35(d.conta, pouco ? pouco.maior : m.maior, (e?.c || m.circulo) - m.circulo) : d.conta,
    tipo: / ou /.test(m.dano) ? tipos[0] || '' : tipos.join(' e '), daMagia: true, metade: MesaMagias.passou(m) !== 'nada', cond: fica ? fica[0] : d.conta ? '' : safeName(m.nome), dur: fica ? fica[1] : 10, pouco: !!pouco, espaco: e?.v || '',
    giro: [1, 2, 3].includes(giro) ? giro : 0, alcance: f.alcance, deSi: f.deSi && f.forma === 'raio', at: f.deSi && f.forma === 'raio' ? key(u.q, u.r) : at, fora: new Set(fora) };
}
const alcance53 = (m) => { const x = /^([\d,]+) m\b/.exec(m.alcance || ''); return x ? numero35(x[1]) : /^toque/i.test(m.alcance || '') ? 1.5 : Infinity; };

/* ===== tela do Mestre: confere tudo de novo e resolve. Devolve { erro } ou { texto }. ===== */
function mesa53(i, a) {
  const u = units[i], nao = (erro) => ({ erro }), acha = (id) => units.findIndex((x) => x.id18 === id && !x.removed18);
  if (!alive(u) || MesaCondicoes.trava(u)) return nao(u.name + ' não pode agir agora.');
  if (a.type === 'magia') return magiaNaMesa53(i, a);
  if (a.type === 'preparar') {
    const k = u.attacks.findIndex((x) => x.name === a.name), t = safeName(a.t || ''); if (k < 0 || !t) return nao('Seus ataques mudaram. Escolha de novo.');
    if (phase !== 'combat' || !canAct(i) || !u.attacksLeft) return nao('Preparar exige uma ação na sua vez.');
    if (semEspaco52(u, u.attacks[k])) return nao(semEspaco52(u, u.attacks[k]) + '.');
    confirmReady18(i, { a: k, t }); resetSelection(); return u.prepared18 ? { texto: u.name + ' preparou ' + a.name + ': ' + t + '.' } : nao('Não deu para preparar.');
  }
  if (a.type === 'disparar') {
    const j = acha(a.target), p = u.attacks[u.prepared18?.a]; if (phase !== 'combat' || !p || !u.react18) return nao('Nenhuma reação preparada.');
    if (j >= 0 && validEnemy(i, j) && cover18(i, j) === 99) return nao('Não dá para acertar esse alvo daqui: ele tem cobertura total.');
    if (j < 0 || !validEnemy(i, j) || distance(u, units[j]) > alcance51(p)) return nao('Esse alvo está fora do alcance.');
    resolveReady18(i, j); return { texto: u.name + ' usou a reação preparada em ' + units[j].name + '.' };
  }
  const nome = commandsList18.find(([k]) => k === a.k)?.[1];
  if (['dash', 'dodge', 'disengage'].includes(a.k)) { if (phase !== 'combat' || !take18(i)) return nao('Sem ação sobrando.'); faz53(i, a.k); return { texto: u.name + ' · ' + nome + '.' }; }
  if (a.k === 'help') {
    const j = acha(a.alvo), v = units[j]; if (!v || j === i || v.team !== u.team || !alive(v) || distance(u, v) > 1.5) return nao('Quem recebe a ajuda precisa estar ao lado.');
    if (!take18(i)) return nao('Sem ação sobrando.');
    if (!v.effects.some((e) => e.regra === 'ajudar')) addEffect(j, 'Ajuda', { kind: 'condition', value: 0, duration: 1, regra: 'ajudar' });
    return { texto: u.name + ' ajudou ' + v.name + ', que tem vantagem no próximo ataque ou teste.' };
  }
  if (a.k === 'object' || a.k === 'use') { const o = safeName(a.texto || ''); if (!o) return nao('Diga qual é o objeto.'); return take18(i, a.k === 'object' ? 'object' : 'action') ? { texto: u.name + (a.k === 'use' ? ' usou ' : ' interagiu com ') + o + '.' } : nao('Sem ação sobrando.'); }
  if (a.k === 'extra') { if (!canAct(i) || !u.extraCharges18) return nao('Você não tem ação adicional.'); u.extraCharges18--; u.attacksLeft++; return { texto: u.name + ' ganhou mais uma ação.' }; }
  if (a.k === 'hide') {
    if (u.hidden16) { reveal18(i); return { texto: u.name + ' deixou de se esconder.' }; }
    hideRoll18(i); return u.hidden16 ? { texto: u.name + ' se escondeu. Furtividade ' + u.hideTotal18 + '.' } : nao($('notice').textContent);
  }
  if (a.k === 'search') {
    if (!take18(i)) return nao('Procurar exige uma ação.');
    const t = [], n = testa51(u, 'sabedoria', t) + skillMod18(u, 'Percepção', 'sabedoria'), achou = [];
    units.forEach((v, j) => { if (v.team !== u.team && !v.removed18 && v.hidden16 && lineSight(u, v) && n >= (v.hideTotal18 ?? 10)) { reveal18(j); achou.push(v.name); } });
    addRoll(i, 'Percepção ativa', t, n, achou.length ? 'Percebeu: ' + achou.join(', ') : 'Nada encontrado');
    return { texto: u.name + ' procurou (' + n + ') e ' + (achou.length ? 'achou ' + achou.join(', ') : 'não achou ninguém') + '.' };
  }
  return nao('Essa ação não existe.');
}
function magiaNaMesa53(i, a) {
  const u = units[i], nao = (erro) => ({ erro }), m = magias53(u).find((x) => x.id === a.magia); if (!m) return nao('Suas magias mudaram. Escolha de novo.');
  const por = motivo53(i, m); if (por) return nao(por + '.');
  const esp = espacos45(u, m), e = esp?.find((x) => x.v === String(a.espaco) && x.tem); if (esp && !e) return nao('Esse espaço de magia acabou. Escolha outro.');
  if (busy) return nao('Espere a jogada anterior terminar.');
  const tipo = tipo53(m), paga = () => phase !== 'combat' || take18(i, custo53(m)) || custo53(m) === 'reaction' && u.react18 > 0;
  if (tipo === 'area') {
    const ar = area53(u, m, e, a), c = cells.get(ar.at);
    if (!c || LONGE35.includes(ar.forma) && !ar.deSi && (c.wall || ar.alcance && distance(u, c) > ar.alcance || !lineSight(u, c))) return nao('Esse lugar está fora do alcance.');
    if (!ESCOLHE53.includes(m.key)) ar.fora.clear();
    if (!naArea35(ar).some((j) => !ar.fora.has(units[j].id18))) return nao('Não há ninguém nessa área.');
    if (!paga()) return nao('Você já gastou ' + GASTA53[custo53(m)] + '.');
    return { texto: u.name + ' usou ' + rolarArea35(ar, true) };
  }
  if (tipo === 'alvo') {
    const j = units.findIndex((x) => x.id18 === a.alvo && !x.removed18), c = MesaMagias.conta(sheetData30(u), m), longe = alcance53(m);
    if (j >= 0 && validEnemy(i, j) && cover18(i, j) === 99) return nao('Não dá para acertar esse alvo daqui: ele tem cobertura total.');
    if (j < 0 || !validEnemy(i, j) || distance(u, units[j]) > longe) return nao('Esse alvo está fora do alcance.');
    let terms; try { terms = modifierTerms(dados52(u, m, e ? e.c : m.circulo) || '0'); } catch (_e) { return nao('O dano desta magia está escrito de um jeito que não dá para rolar.'); }
    if (!paga()) return nao('Você já gastou ' + GASTA53[custo53(m)] + '.');
    if (e) gasta52(u, e);
    return { texto: lanca53(i, j, { name: m.nome, range: Number.isFinite(longe) ? longe : 18, type: m.key === CERTA52 ? 'certa' : m.teste === 'ataque' ? 'attack' : attrKeys30[m.teste], terms, tipo: MesaDanos.tipos(lerDano35(m.dano).tipo)[0] || '', cdMagia: c.cd, passou: MesaMagias.passou(m), daFicha: m }) };
  }
  if (!paga()) return nao('Você já gastou ' + GASTA53[custo53(m)] + '.');
  if (e) gasta52(u, e);
  MesaCondicoes.tira(u, 'conjurou'); if (u.hidden16) reveal18(i);
  const com = e && e.c > m.circulo && !e.unico ? ' com espaço de ' + e.c + 'º círculo' : '';
  if (tipo === 'vida') { const t = [], n = Math.max(1, rollModifier(modifierTerms(MesaMagias.subir(MesaMagias.conta(sheetData30(u), m).dano, m.maior, e ? e.c - m.circulo : 0)), t)); addRoll(i, m.nome, t, n, 'Vida temporária'); temp38(u, n); return { texto: u.name + ' conjurou ' + m.nome + com + ' e está com ' + u.temp38 + ' de vida temporária.' }; }
  playSound('buff'); return { texto: u.name + ' conjurou ' + m.nome + com + '.' };
}

/* ===== tela do jogador ===== */
const PEDE53 = { dash: 'Você anda de novo o seu deslocamento nesta vez.', dodge: 'Até a sua próxima vez, quem ataca você tem desvantagem.', disengage: 'Nesta vez, sair de perto de um inimigo não abre ataque de oportunidade.', search: 'Rola Percepção para achar quem está escondido.', extra: 'Usa uma ação adicional que o Mestre deu a você.' };
function joga53(k, pergunta) {
  const i = viewing(), u = units[i];
  if (!u || !canControl(i) || !alive(u)) return msg(pending21 ? 'Espere a mesa responder.' : 'Escolha o seu personagem.');
  if (k === 'spell') return abre53(i);
  if (k === 'ambush') return msg('Para emboscar, esconda-se e ataque na sua vez: o ataque já sai com vantagem.');
  if (phase === 'combat' ? i !== active : !['hide', 'search'].includes(k)) return msg(phase === 'combat' ? 'Ainda não é a sua vez.' : 'Essa ação é para o combate.');
  if (k === 'extra' ? !u.extraCharges18 : phase === 'combat' && !u.attacksLeft && !u.hidden16) return msg(k === 'extra' ? 'Você não tem ação adicional.' : 'Você já gastou a sua ação.');
  const nome = commandsList18.find((x) => x[0] === k)[1];
  const texto = k === 'hide' ? (u.hidden16 ? 'Você volta a ser visto. Não gasta ação.' : 'Rola Furtividade. Não dá para se esconder à vista de um inimigo.') : PEDE53[k];
  pergunta(k === 'hide' ? (u.hidden16 ? 'Deixar de se esconder' : 'Esconder-se') : nome, texto + (phase === 'combat' && k !== 'extra' && !u.hidden16 ? ' Gasta 1 ação.' : ''), () => manda53({ k }));
}
function abre53(i, id = '') {
  const u = units[i], l = magias53(u); if (!l.length) return msg('Sua ficha não tem outras magias. Cura e ataque com magia ficam no painel de ações.');
  const pode = l.filter((m) => !motivo53(i, m));
  dialog18('Conjurar magia', '<div class="cura45 magia53"><label>Magia<select id="m53-qual">' + [...pode, ...l.filter((m) => !pode.includes(m))].map((m) => opt18(m.id, m.nome + ' (' + (m.circulo ? m.circulo + 'º' : 'truque') + ')')).join('') + '</select></label><p id="m53-diz" role="status"></p>'
    + '<label id="m53-esp-l">Espaço de magia<select id="m53-esp"></select></label><label id="m53-alvo-l">Alvo<select id="m53-alvo"></select></label><button type="button" class="ir45" id="m53-ir">Conjurar</button></div>');
  const qual = $('m53-qual'), atual = () => l.find((m) => m.id === qual.value), espaco = () => espacos45(u, atual())?.find((e) => e.v === $('m53-esp').value && e.tem);
  const diz = () => {
    const m = atual(), e = espaco(), tipo = tipo53(m), por = motivo53(i, m), c = e ? e.c : m.circulo, a = tipo === 'area' && area53(u, m, e), dano = a ? a.dano : tipo === 'alvo' ? dados52(u, m, c) : '', cd = MesaMagias.conta(sheetData30(u), m).cd;
    const naLista = tipo === 'narra' && u.buffs.some((b) => chave52(b.name) === chave52(m.nome));
    $('m53-diz').textContent = (por ? por + '. ' : '') + m.efeito + (m.teste && m.teste !== 'ataque' && !a?.pouco ? ' Teste de ' + attributeNames[attrKeys30[m.teste]] + ', dificuldade ' + cd + '.' : '') + (dano ? (a?.pouco ? ' Vida afetada: ' : ' Dano: ') + dano + '.' : '') + (naLista ? ' Para mudar os números do combate, use pela aba Buffs.' : tipo === 'narra' ? ' A Arena gasta o espaço e avisa a mesa; o efeito é com o Mestre.' : '') + (phase === 'combat' && !por ? ' Gasta ' + GASTA53[custo53(m)] + '.' : '');
    $('m53-ir').textContent = tipo === 'area' && !a.deSi ? 'Marcar no mapa' : tipo === 'area' ? 'Ver quem está na área' : 'Conjurar';
    $('m53-ir').disabled = !!por || tipo === 'alvo' && !$('m53-alvo').value;
  };
  const troca = () => {
    const m = atual(), esp = espacos45(u, m)?.filter((e) => e.tem) || [], longe = alcance53(m), alvos = tipo53(m) !== 'alvo' ? [] : units.map((_, j) => j).filter((j) => validEnemy(i, j) && cover18(i, j) !== 99 && distance(u, units[j]) <= longe);
    $('m53-esp').innerHTML = esp.map((e) => opt18(e.v, nome52(e))).join(''); $('m53-esp-l').hidden = !esp.length;
    $('m53-alvo').innerHTML = alvos.map((j) => opt18(units[j].id18, units[j].name + ' · ' + meter(distance(u, units[j])))).join('') || opt18('', 'Nenhum inimigo ao alcance'); $('m53-alvo-l').hidden = tipo53(m) !== 'alvo'; diz();
  };
  if (l.some((m) => m.id === id)) qual.value = id;
  qual.onchange = troca; $('m53-esp').onchange = $('m53-alvo').onchange = diz; troca();
  $('m53-ir').onclick = () => {
    const m = atual(), e = espaco(), por = motivo53(i, m); if (por) return msgDialog18(por + '.');
    if (tipo53(m) !== 'area') { const alvo = $('m53-alvo').value; $('dialog18').close(); return window.mesa45.envia({ type: 'magia', unit: u.id18, magia: m.id, espaco: e?.v || '', ...(tipo53(m) === 'alvo' && { alvo }) }); }
    $('dialog18').close(); resetSelection();
    area35 = { ...area53(u, m, e), online: m.id, escolhe: ESCOLHE53.includes(m.key) };
    paineis35 = panels18.filter((p) => !$(p).classList.contains('hidden')); paineis35.forEach((p) => $(p).classList.add('hidden')); syncDock(); draw();
    msg(area35.deSi ? 'Confira quem está na área.' : LONGE35.includes(area35.forma) ? 'Toque no centro da área.' : 'Toque para onde vai.');
  };
}
function manda35() {
  const a = area35, u = units[porId35(a.quem)]; if (!u || !a.at) return;
  const pede = { type: 'magia', unit: u.id18, magia: a.online, espaco: a.espaco, at: a.at, giro: a.giro, ...(a.fora.size && { fora: [...a.fora] }) };
  largarArea35(); window.mesa45.envia(pede);
}

/* ===== a vida e o XP da Arena voltam para a ficha =====
   Quem grava é o aparelho do dono da ficha. O último valor visto fica guardado: só o que mudou na Arena vai para a ficha, e o que a
   pessoa escreveu na ficha antes de abrir a mesa não é apagado. */
const CHAVE38 = 'mesarcana.volta38'; let volta38 = {}, voltaT38 = null;
try { volta38 = JSON.parse(localStorage.getItem(CHAVE38) || '{}') || {}; } catch (_e) { volta38 = {}; }
function voltar38() {
  voltaT38 = null; if (!window.HOSTED18 || !window.mesa45?.emSessao()) return;
  let mudou = false;
  for (const u of units) {
    const s = u.team === 'herois' && !u.removed18 && ownSheet30(u); if (!s?.id) continue;
    const k = s.id + '@' + u.id18, agora = [Math.max(0, Math.trunc(u.hp) || 0), Math.trunc(u.temp38) || 0, Math.trunc(u.xp18) || 0], antes = volta38[k];
    if (Array.isArray(antes) && antes.join() === agora.join()) continue;
    if (Array.isArray(antes)) window.mesa45.posta({ t: 'v38:volta', sheetId: s.id, hp: agora[0], temp: agora[1], xp: agora[2] - antes[2] });
    delete volta38[k]; volta38[k] = agora; mudou = true;
  }
  if (!mudou) return;
  for (const k of Object.keys(volta38).slice(0, -60)) delete volta38[k];
  try { localStorage.setItem(CHAVE38, JSON.stringify(volta38)); } catch (_e) { /* sem espaço: vale só nesta aba */ }
}
{ const d = draw; draw = function () { const r = d.apply(this, arguments); voltaT38 ||= setTimeout(voltar38, 1200); return r; }; }

/* ===== Dados de Vida: descanso curto do livro =====
   u.dv60 = { d8: quantos já gastou }. O descanso longo devolve metade do total, no mínimo 1. */
function dados60(u) {
  const f = !u.livre36 && sheetData30(u); if (!f?.abilities || !f.className) return [];
  const s = MesaRegras.completar(f), S = MesaRegras.sys(s), por = new Map();
  for (const c of MesaRegras.classesOf(s)) { const d = S.hitDieOf({ className: c.name }); por.set(d, (por.get(d) || 0) + c.level); }
  return [...por].sort((a, b) => b[0] - a[0]).map(([d, n]) => ({ d, n, tem: Math.max(0, n - (u.dv60?.['d' + d] || 0)) }));
}
function descansa60(us, tipo) {
  if (tipo !== 'long') return;
  for (const u of us) {
    delete u.temp38; if (!u.dv60) continue;
    let volta = Math.max(1, Math.floor(dados60(u).reduce((n, x) => n + x.n, 0) / 2));
    for (const x of dados60(u)) { const k = 'd' + x.d, n = Math.min(volta, u.dv60[k] || 0); u.dv60[k] = (u.dv60[k] || 0) - n; volta -= n; }
    if (!Object.values(u.dv60).some((n) => n > 0)) delete u.dv60;
  }
}
const con60 = (u) => u.attributes?.constituicao ?? 0;
/* quantos dados, em média, enchem a vida */
function sugere60(u) { let falta = u.max - u.hp, n = 0; for (const x of dados60(u)) for (let k = 0; k < x.tem && falta > 0; k++) { falta -= Math.max(1, x.d / 2 + 0.5 + con60(u)); n++; } return n; }
function abre60() {
  if (phase !== 'idle') return msg('Termine o combate primeiro.'); if (!window.mesa45.pode()) return;
  const l = window.mesa45.herois();
  dialog18('Descanso curto', '<div class="acts26 cura45 dv60"><p>Diga quantos Dados de Vida cada um gasta. Cada dado soma a Constituição.</p>' + l.map((i) => {
    const u = units[i], d = dados60(u), tem = d.reduce((n, x) => n + x.tem, 0);
    return '<label>' + esc(u.name) + ' · ' + u.hp + '/' + u.max + ' PV · ' + (d.length ? 'tem ' + (d.filter((x) => x.tem).map((x) => x.tem + 'd' + x.d).join(' + ') || 'nenhum dado') : 'sem Dados de Vida: volta ' + window.mesa45.descanso().short + '% da vida que falta')
      + (d.length ? '<input type="number" inputmode="numeric" min="0" max="' + tem + '" value="' + sugere60(u) + '" data-dv60="' + esc(u.id18) + '"' + (tem && u.hp < u.max ? '' : ' disabled') + '>' : '') + '</label>'; }).join('')
    + '<button type="button" class="main26" id="ir60">Descansar</button></div>');
  $('ir60').onclick = () => {
    if (phase !== 'idle' || !window.mesa45.pode()) return;
    const pede = new Map([...document.querySelectorAll('[data-dv60]')].map((e) => [e.dataset.dv60, e.disabled ? 0 : Math.trunc(+e.value) || 0]));
    for (const [id, n] of pede) { const u = units.find((x) => x.id18 === id), tem = u ? dados60(u).reduce((s, x) => s + x.tem, 0) : 0; if (n < 0 || n > tem) return msgDialog18((u?.name || 'Alguém') + ' pode gastar de 0 a ' + tem + '.'); }
    curto60(pede);
  };
}
function curto60(pede) {
  const disse = [];
  descansa45(units.filter((u) => u.team === 'herois'), 'short');
  for (const i of window.mesa45.herois()) {
    const u = units[i], d = dados60(u); let n = pede.get(u.id18) || 0, volta = 0; u.effects = [];
    if (!d.length) volta = Math.ceil((u.max - u.hp) * window.mesa45.descanso().short / 100);
    else if (n) {
      const t = [];
      for (const x of d) for (let k = 0; k < x.tem && n > 0; k++, n--) { volta += Math.max(0, die(x.d, t) + con60(u)); u.dv60 = { ...u.dv60, ['d' + x.d]: (u.dv60?.['d' + x.d] || 0) + 1 }; }
      addRoll(i, 'Dados de Vida', t, volta, 'Cada dado soma ' + signed(con60(u)) + ' de Constituição');
    }
    if (volta > 0) { const v = window.mesa45.cura(u, volta); if (v) disse.push(u.name + ' +' + v + ' PV'); }
  }
  window.mesa45.avisa('O grupo fez um descanso curto.' + (disse.length ? ' ' + disse.join(', ') + '.' : ''));
}
