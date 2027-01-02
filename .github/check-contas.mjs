// Confere as contas da ficha com personagens de exemplo e o resultado do Livro do Jogador de 2014.
// Uso: node .github/check-contas.mjs   (não precisa de navegador)
import { readFileSync, readdirSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import vm from 'node:vm';

const window = {}, ctx = vm.createContext({ window, console, structuredClone });
for (const f of ['calculadora', 'homebrew', 'subclasses', 'racas', 'ferramentas', 'danos', 'condicoes', 'ataques', 'regras', 'magias', 'buffs', 'livre', 'monstros']) {
  Object.assign(ctx, window); // na página, window.X também é X
  vm.runInContext(readFileSync(new URL(`../${f}.js`, import.meta.url), 'utf8'), ctx, { filename: f + '.js' });
}
const { MesaRegras: R, MesaAtaques: A, MesaMagias: M, MesaBuffs: B, MesaDanos: D, MesaMonstros: Mo, MesaCalculadora: K } = window, S = R.sys({});

let falhas = 0;
const confere = (nome, deu, esperado) => {
  const ok = isDeepStrictEqual(JSON.parse(JSON.stringify(deu)), esperado); if (!ok) falhas++;
  console.log((ok ? '✓ ' : '✗ ') + nome + (ok ? '' : ` (deu ${JSON.stringify(deu)}, era ${JSON.stringify(esperado)})`));
};
/* ficha('Monge 1 / Guerreiro 4', { dex: 16 }, 'Tortle'): atributo que não aparece vale 10 */
const ficha = (classes, abilities = {}, race = 'Humano', mais = {}) => {
  const l = classes.split(' / ').map((c) => { const [, name, level] = /^(.+) (\d+)$/.exec(c); return { name, level: Number(level) }; });
  return R.completar({ race, className: l[0].name, level: l.reduce((n, c) => n + c.level, 0), abilities, multi: { list: l.slice(1), arcane: mais.arcane || [], sub: mais.sub }, ...mais });
};
const ca = (...a) => S.startAc(ficha(...a)), pv = (...a) => S.levelHp(ficha(...a));

confere('CA: Monge soma DES e SAB', ca('Monge 1', { dex: 16, wis: 14 }), 15);
confere('CA: Bárbaro soma DES e CON', ca('Bárbaro 1', { dex: 14, con: 16 }), 15);
confere('CA: Ladino de couro soma DES', ca('Ladino 1', { dex: 18 }), 15);
confere('CA: Mago com DES baixa', ca('Mago 1', { dex: 8 }), 9);
confere('CA: Guerreiro de cota de malha não soma nem perde DES', [ca('Guerreiro 1', { dex: 8 }), ca('Guerreiro 1', { dex: 16 })], [16, 16]);
confere('CA: Clérigo de cota de escamas soma até 2 de DES', [ca('Clérigo 1', { dex: 18 }), ca('Clérigo 1', { dex: 8 })], [16, 13]);
confere('CA: de Monge e Bárbaro, vale a defesa da primeira classe', ca('Monge 1 / Bárbaro 1', { dex: 14, con: 18, wis: 12 }), 13);
confere('CA: Mago que pega Bárbaro ganha a defesa dele', ca('Mago 1 / Bárbaro 1', { dex: 14, con: 16 }), 15);
confere('CA: Tortle é 17, com qualquer DES', [ca('Ladino 1', { dex: 20 }, 'Tortle'), ca('Guerreiro 1', { dex: 8 }, 'Tortle')], [17, 17]);
confere('CA: Povo-Lagarto 13 + DES', ca('Mago 1', { dex: 14 }, 'Povo-Lagarto'), 15);
confere('CA: Loxodonte 12 + CON', ca('Mago 1', { con: 16 }, 'Loxodonte'), 15);
confere('CA: Locathah 12 + DES', ca('Mago 1', { dex: 14 }, 'Locathah'), 14);
confere('CA: Forjado Bélico soma 1', ca('Guerreiro 1', {}, 'Forjado Bélico (Warforged)'), 17);
confere('Toda raça das contas existe na lista', ['Tortle', 'Loxodonte', 'Locathah', 'Povo-Lagarto', 'Autognomo', 'Thri-kreen', 'Forjado Bélico (Warforged)', 'Anão da Colina', 'Harengon'].filter((n) => !S.races.some((r) => r.name === n)), []);

confere('PV: Guerreiro 5 com CON 14', pv('Guerreiro 5', { con: 14 }), 44);
confere('PV: Anão da Colina ganha 1 por nível', [pv('Guerreiro 1', { con: 14 }, 'Anão da Colina'), pv('Guerreiro 5', { con: 14 }, 'Anão da Colina')], [13, 49]);
confere('PV: Guerreiro 3 / Mago 2', pv('Guerreiro 3 / Mago 2', { con: 12 }), 11 + 7 * 2 + 5 * 2);

confere('Iniciativa: só o Harengon soma proficiência', [S.initiative(ficha('Ladino 5', { dex: 16 })), S.initiative(ficha('Ladino 5', { dex: 16 }, 'Harengon'))], [3, 6]);
const espacos = (...a) => S.spellSlots(ficha(...a));
confere('Espaços: Mago 5', espacos('Mago 5'), { slots: [4, 3, 2], arcano: [], pact: null });
confere('Espaços: Cavaleiro Arcano 3 só quando marcado', [espacos('Guerreiro 3').slots, espacos('Guerreiro 3', {}, 'Humano', { arcane: ['Guerreiro'] }).slots], [[], [2]]);
confere('Espaços: Bruxo 5', espacos('Bruxo 5'), { slots: [], arcano: [], pact: { n: 2, circle: 3 } });
confere('Arcano Místico: Bruxo 10, 11, 13, 15 e 17', [10, 11, 13, 15, 17].map((n) => espacos('Bruxo ' + n).arcano.join('')), ['', '6', '67', '678', '6789']);
confere('Raios: Rajada mística nos níveis 1, 5, 11 e 17', [1, 5, 11, 17].map((n) => M.gasto(ficha('Bruxo ' + n), 'Rajada mística')?.raios || 1), [1, 2, 3, 4]);
confere('Raios: Raio ardente gasta espaço de 2º e não fica ativo; Arma espiritual fica', [M.gasto(ficha('Mago 3'), 'Raio ardente'), M.gasto(ficha('Clérigo 3'), 'Arma espiritual')].map((g) => [g.c, g.raios, g.dura]), [[2, 3, false], [2, 1, true]]);
const mag = (k) => M.prontas.find((m) => m.key === k);
confere('Magias: quem testa o quê', ['flaming-sphere', 'call-lightning', 'web', 'sleet-storm', 'earthquake', 'glyph-of-warding', 'zone-of-truth', 'antipathy-sympathy', 'true-polymorph', 'ray-of-enfeeblement', 'contagion'].map((k) => mag(k).teste).join(), 'dex,dex,dex,dex,dex,dex,cha,wis,wis,ataque,ataque');
confere('Magias: com espaço maior', ['phantasmal-killer', 'wall-of-fire', 'disintegrate', 'freezing-sphere', 'flame-strike'].map((k) => mag(k).maior).join(), '+1d10,+1d8,+3d6,+1d6,+1d6');
confere('Magias: quem passa', ['fireball', 'disintegrate', 'sacred-flame', 'black-tentacles', 'feeblemind'].map((k) => M.passou(mag(k))).join(), 'metade,nada,nada,nada,tudo');
confere('Magias: de que classe', ['faerie-fire', 'divination', 'meld-into-stone', 'create-food-and-water', 'arcane-eye'].map((k) => mag(k).classes).join(), 'abd,c,cd,acp,am');

const atr = (classes, ab, nome) => A.arma(ficha(classes, ab), nome).ability;
confere('Magia: Guerreiro / Feiticeiro ataca com CAR', atr('Guerreiro 1 / Feiticeiro 4', { int: 8, cha: 18 }, 'Raio de fogo'), 'cha');
confere('Magia: Bárbaro / Druida ataca com SAB', atr('Bárbaro 1 / Druida 4', { wis: 16, cha: 10 }, 'Produzir chama'), 'wis');
confere('Magia: Mago com INT, Clérigo com SAB', [atr('Mago 1', {}, 'Raio de fogo'), atr('Clérigo 1', {}, 'Raio guia')], ['int', 'wis']);
// o ataque da lista e a mesma magia na ficha têm de usar o mesmo atributo
const todas = A.armas['Magias de ataque'].map(([n]) => n), pares = [];
for (const c1 of S.classes) for (const c2 of S.classes) if (c1 !== c2) {
  const f = ficha(`${c1.name} 3 / ${c2.name} 3`, { int: 12, wis: 14, cha: 16 });
  for (const n of todas) { const m = M.prontas.find((x) => x.nome === n); if (m && M.conta(f, m).atributo !== A.arma(f, n).ability) pares.push(`${c1.name}/${c2.name} ${n}`); }
}
confere('Magia: ataque e lista de magias concordam em toda multiclasse', pares, []);

const golpe = (c) => A.arma(ficha(c), 'Golpe de monge').dice;
confere('Golpe de Monge cresce com o nível de Monge', [golpe('Monge 1 / Guerreiro 4'), golpe('Guerreiro 4 / Monge 5'), golpe('Monge 17')], ['1d4', '1d6', '1d10']);
const buff = (c, key) => B.inteiro(ficha(c), { id: 'x', key }).valor;
confere('Fúria cresce com o nível de Bárbaro', [buff('Bárbaro 1 / Guerreiro 9', 'furia'), buff('Bárbaro 9', 'furia'), buff('Bárbaro 16', 'furia')], [2, 3, 4]);
confere('Inspiração cresce com o nível de Bardo', [buff('Bardo 1 / Ladino 9', 'inspiracao'), buff('Bardo 5', 'inspiracao'), buff('Bardo 15', 'inspiracao')], [3, 4, 6]);

const golpes = (...a) => R.ataquesPorAcao(ficha(...a));
confere('Ataque Extra: Guerreiro 4, 5, 11 e 20', ['Guerreiro 4', 'Guerreiro 5', 'Guerreiro 11', 'Guerreiro 20'].map((c) => golpes(c)), [1, 2, 3, 4]);
confere('Ataque Extra: as outras classes de luta têm 2 no nível 5', ['Bárbaro 5', 'Monge 5', 'Paladino 5', 'Guardiao (Ranger) 5', 'Bárbaro 20'].map((c) => golpes(c)), [2, 2, 2, 2, 2]);
confere('Ataque Extra: não soma entre classes e olha o nível da classe', [golpes('Guerreiro 5 / Bárbaro 5'), golpes('Guerreiro 4 / Paladino 4'), golpes('Ladino 20'), golpes('Mago 5 / Guerreiro 11')], [2, 1, 1, 3]);
confere('Ataque Extra: ficha livre ou sem ficha tem 1', [R.ataquesPorAcao(null), R.ataquesPorAcao({ system: 'livre', className: 'Guerreiro', level: 20 })], [1, 1]);
const naArena = A.paraArena({ ...ficha('Mago 5'), attackList: [{ id: 'a', ...A.arma(ficha('Mago 5'), 'Raio de fogo') }, { id: 'b', ...A.arma(ficha('Mago 5'), 'Adaga') }] });
confere('Arena: magia é marcada e arma não', naArena.map((a) => [a.name, !!a.magia]), [['Raio de fogo', true], ['Adaga', false]]);

const f = ficha('Mago 1', { int: 16, str: 16 }), raio = { id: 'a', ...A.arma(f, 'Raio de fogo'), anim: '.fogo' }, meu = { id: 'b', ...A.arma(f, 'Espada longa'), dice: '1d8+3' };
f.attackList = [raio, meu]; const antes = A.prontos(f); f.level = 5; A.acompanhar(f, antes);
confere('Ataque pronto cresce com o nível e guarda a animação; o mudado fica', [f.attackList[0].dice, f.attackList[0].anim, f.attackList[1]], ['2d10', '.fogo', JSON.parse(JSON.stringify(meu))]);
confere('Número igual ao atributo é avisado e não soma duas vezes', [A.conta(f, meu).repetido, A.conta(f, meu).bonus, A.conta(f, { ...meu, dice: '1d8', dmg: 3 }).bonus], [true, 3, 6]);


/* ── perícias, Especialização e armas ── */
const P = (k) => S.skills.find((x) => x.key === k), total = (s, k) => S.skillTotal(s, P(k));
const lad = ficha('Ladino 5', { dex: 18 }, 'Humano', { skillProfs: ['stealth', 'perception'], expertise: ['stealth', 'arcana', 'thieves'], tools: { list: [{ key: 'thieves', prof: true }] } });
confere('Especialização: dobra só o que está marcado, e as Ferramentas de Ladrão', [total(lad, 'stealth'), total(lad, 'perception'), total(lad, 'arcana'), S.toolTotal(lad, R.toolOf('thieves'))], [10, 3, 0, 10]);
const bar = ficha('Bardo 5', { dex: 14, cha: 18 }, 'Humano', { skillProfs: ['persuasion'] });
confere('Pau pra Toda Obra: metade para baixo no que não sabe, na iniciativa e no atributo', [total(bar, 'persuasion'), total(bar, 'stealth'), S.passivePerception(bar), S.initiative(bar), S.abilityTotal(bar, 'cha'), S.saveTotal(bar, 'str')], [7, 3, 11, 3, 5, 0]);
confere('Pau pra Toda Obra: só do nível 2 de Bardo em diante, com a proficiência do nível total', ['Bardo 1', 'Guerreiro 7 / Bardo 1', 'Guerreiro 7 / Bardo 2'].map((c) => total(ficha(c), 'arcana')), [0, 0, 2]);
confere('Especialização: quantas a classe dá', ['Ladino 1', 'Ladino 6', 'Bardo 2', 'Bardo 3', 'Bardo 10', 'Ladino 1 / Bardo 3', 'Mago 20'].map((c) => R.especializacoes(ficha(c))), [2, 4, 0, 2, 4, 4, 0]);
confere('Arena recebe a Especialização e a metade do Bardo', [R.numeros(lad).pericias.filter((p) => p.dobra).map((p) => p.nome), R.numeros(lad).kits.map((k) => [k.nome, k.dobra]), R.numeros(bar).meia, R.numeros(lad).meia, R.resumo(lad).expertise], [['Furtividade'], [['Ferramentas de Ladrão', true]], true, false, ['stealth', 'arcana', 'thieves']]);
confere('Perícias da ficha nova são da classe, mais as da raça', S.classes.map((c) => { const [n, l] = { Ladino: [4], Bardo: [3], 'Guardiao (Ranger)': [3] }[c.name] || [2]; return R.periciasIniciais({ race: 'Humano', className: c.name }).length === n && R.periciasIniciais({ race: 'Elfo', className: c.name }).length === n + 1; }).every(Boolean), true);
const troca = (profs, de, para) => { const s = { ...ficha(para[1] + ' 1', {}, para[0]), skillProfs: profs, expertise: ['arcana'] }; R.trocarPericias(s, { race: de[0], className: de[1] }); return [s.skillProfs, s.expertise]; };
confere('Trocar de classe refaz as perícias de quem não mexeu e guarda as de quem mexeu', [troca(['athletics', 'perception'], ['Humano', 'Guerreiro'], ['Humano', 'Mago']), troca(['history'], ['Humano', 'Guerreiro'], ['Humano', 'Mago']), troca(['perception', 'history'], ['Elfo', 'Mago'], ['Meio-Orc', 'Mago'])], [[['arcana', 'investigation'], ['arcana']], [['history'], []], [['history', 'intimidation'], []]]);
confere('Arma que a classe não treina não soma proficiência', [['Mago 1', 'Machado grande'], ['Mago 1', 'Adaga'], ['Mago 1', 'Raio de fogo'], ['Ladino 1', 'Rapieira'], ['Ladino 1', 'Espada grande'], ['Monge 1', 'Espada curta'], ['Mago 4 / Guerreiro 1', 'Machado grande'], ['Mago 4 / Ladino 1', 'Rapieira'], ['Clérigo 1', 'Espada longa (2 mãos)']].map(([c, a]) => A.arma(ficha(c), a).prof), [false, true, true, true, false, true, true, false, false]);
confere('Arma que a raça ensina soma proficiência', [A.arma(ficha('Mago 1', {}, 'Alto Elfo'), 'Espada longa').prof, A.arma(ficha('Mago 1', {}, 'Anão'), 'Machado de batalha').prof, A.arma(ficha('Mago 1', {}, 'Elfo Negro (Drow)'), 'Besta de mão').prof], [true, true, true]);
confere('Toda arma sugerida para a classe é treinada por ela', Object.entries(A.daClasse).flatMap(([c, l]) => l.filter((n) => !A.arma(ficha(c + ' 1'), n).prof)), []);

/* ── condições e efeitos ── */
const C = window.MesaCondicoes, un = (...e) => ({ hp: 10, ca: 15, speed: 6, id18: 'a', attributes: { destreza: 3 }, effects: e.map((x) => (typeof x === 'string' ? { name: x, kind: 'condition', value: 0 } : x)) });
confere('Condição escrita à mão ou pela magia é reconhecida', ['Caído', 'envenenada', 'Medo', 'Imobilizar pessoa', 'Cegueira/Surdez', 'Constrição', 'Padrão hipnótico', 'Exausto 3', 'Marcado', 'Encantada'].map((n) => C.chaveDe({ name: n, kind: 'condition' })), ['caido', 'envenenado', 'amedrontado', 'paralisado', 'cego', 'impedido', 'hipnose', 'exausto', '', '']);
confere('Exaustão junta os níveis de baixo', [1, 2, 3, 5].map((n) => { const u = un('Exausto ' + n); return [C.velocidade(u), C.ataque(u, un(), { perto: true }).ruim.length, C.teste(u, 'forca').ruim.length]; }), [[6, 0, 1], [3, 0, 1], [3, 1, 1], [0, 1, 1]]);
confere('CA: Armadura arcana só ajuda quem está sem armadura', [[13, 16], [18, 18]].map(([ca, certo]) => C.ca({ ...un({ name: 'x', kind: 'ca', value: 3, regra: 'armadura-arcana' }), ca }) === certo), [true, true]);
confere('Efeito antigo, sem regra, continua somando o número dele', [C.acerto(un({ name: 'Bênção', kind: 'attack', value: 2 })), C.dano(un({ name: 'Fúria', kind: 'damage', value: 2 })), C.ca(un({ name: 'Escudo', kind: 'ca', value: 2 }))], [2, 2, 17]);
confere('Arma mágica e Arma sagrada não ajudam magia', ['arma-magica', 'arma-sagrada'].map((k) => { const u = un({ name: k, kind: 'attack', value: 4, regra: k }); return [C.acerto(u), C.acerto(u, false), C.dano(u)]; }), [[1, 0, 1], [4, 0, 0]]);
confere('Todo buff pronto tem regra ou número, e diz o que gasta', B.escolher(ficha('Mago 1')).daClasse.concat(B.escolher(ficha('Mago 1')).outros).filter((b) => !(C.REGRAS[b.regra] || b.valor) || !B.CUSTOS[b.custo] || b.efeito.length > B.TAM.efeito).map((b) => b.key), []);
confere('Buff criado antes não tinha custo: gasta a ação', B.limpar([{ id: 'x', nome: 'Meu', tipo: 'ca', valor: 1 }, { id: 'y', nome: 'Outro', custo: 'bonus', regra: 'nublar' }, { id: 'z', nome: 'N', tipo: 'ca', valor: 1, regra: 'nublar' }]).map((b) => [b.custo, b.regra || '']), [['action', ''], ['bonus', 'nublar'], ['action', '']]);
confere('Arma de perto, de arremesso e de longe, com o alcance longo', ['Espada longa', 'Adaga', 'Arco longo', 'Mordida', 'Raio de fogo', 'Arma espiritual', 'Golpe estranho'].map((n) => A.jeito(n) + (A.longo({ name: n, range: 6 }) || '')), ['perto', 'arremesso18', 'longe180', 'perto', 'longe', 'perto', '']);

/* ── tipos de dano e bestiário ── */
const sofre = (n, tipo, def, origem) => D.aplicar([{ n, tipo }], def, origem).total;
confere('Dano: metade para baixo, nada, dobro, e metade antes do dobro', [sofre(9, 'fogo', { rs: ['fogo'] }), sofre(9, 'fogo', { im: ['fogo'], vu: ['fogo'] }), sofre(9, 'fogo', { vu: ['fogo'] }), sofre(9, 'fogo', { rs: ['fogo'], vu: ['fogo'] }), sofre(9, 'frio', { rs: ['fogo'] })], [4, 0, 18, 8, 9]);
confere('Dano: lobisomem só sofre com prata, magia ou fogo', [['cortante'], ['cortante', { mat: 'prata' }], ['cortante', { mat: 'magica' }], ['cortante', { mat: 'adamante' }], ['perfurante', { magia: true }], ['fogo']].map(([t, o]) => sofre(8, t, { im: ['comum-prata'] }, o)), [0, 8, 8, 0, 8, 8]);
confere('Dano: cada parte do golpe tem o seu tipo', D.aplicar([{ n: 9, tipo: 'cortante' }, { n: 5, tipo: 'fogo' }], { rs: ['comum'], im: ['fogo'] }), { total: 4, bruto: 14, notas: ['resiste a cortante de arma sem magia (metade)', 'imune a fogo'] });
confere('Dano extra em texto', [D.extras('2d8 veneno, CON 11, metade'), D.extras('1d6 de fogo + 1d4 frio'), D.extras('derruba o alvo')], [[{ dice: 2, sides: 8, tipo: 'veneno', teste: 'constituicao', cd: 11, metade: true }], [{ dice: 1, sides: 6, tipo: 'fogo' }, { dice: 1, sides: 4, tipo: 'frio' }], []]);
confere('Raça: resistência lida dos traços', ['Tiefling', 'Anão', 'Aasimar', 'Humano', 'Draconato', 'Plasmoide'].map((r) => D.daRaca(r)), [['fogo'], ['veneno'], ['necrótico', 'radiante'], [], [], ['veneno', 'ácido']]);
confere('Ataque da ficha: tipo pelo nome, pelos dados ou o escolhido', [A.tipoDe({ name: 'Espada longa +1' }), A.tipoDe({ name: 'Lâmina rara', dice: '1d8+3 frio' }), A.tipoDe({ name: 'Adaga', tipo: 'veneno' }), A.tipoDe({ name: 'Coisa' })], ['cortante', 'frio', 'veneno', '']);
confere('Ataque da ficha: material', [{ name: 'Adaga' }, { name: 'Adaga +1' }, { name: 'Adaga de prata' }, { name: 'Adaga', hit: 2, dmg: 2 }, { name: 'Arco longo', hit: 2, dmg: 0 }, { name: 'Adaga +1', mat: 'comum' }].map((a) => A.materialDe(ficha('Monge 6'), a)), ['comum', 'magica', 'prata', 'magica', 'comum', 'comum']);
confere('Toda arma e magia da lista tem tipo, menos a Rede, que não dá dano, e Orbe cromático', Object.values(A.armas).flat().map(([n]) => n).filter((n) => !A.tipoDe({ name: n })), ['Rede', 'Orbe cromático']);
{
  const g = ficha('Guerreiro 1', { str: 14, dex: 16 }), nova = (n) => A.arma(g, n), lista = ['Martelo de guerra (2 mãos)', 'Lança (2 mãos)', 'Tridente (2 mãos)', 'Zarabatana', 'Rede'].map((n, i) => ({ id: 'n' + i, ...nova(n) }));
  confere('Armas novas: conta da ficha', lista.map((a) => { const c = A.conta(g, a); return [c.acerto, c.dano]; }), [[4, '1d10 + 2'], [4, '1d8 + 2'], [4, '1d8 + 2'], [5, '4'], [5, '0']]);
  confere('Armas novas: conta da Arena', A.paraArena({ ...g, attackList: lista }).map((a) => [a.dice, a.sides, a.bonus, a.damageAttribute, a.tipo || '', a.onHit?.name || '', A.longo(a)]), [[1, 10, 0, 'forca', 'concussão', '', 0], [1, 8, 0, 'forca', 'perfurante', '', 0], [1, 8, 0, 'forca', 'perfurante', '', 0], [1, 1, 0, 'destreza', 'perfurante', '', 30], [1, 1, -1, '', '', 'Impedido pela rede', 4.5]]);
  confere('Rede prende: a condição é reconhecida', window.MesaCondicoes.regraDe({ kind: 'condition', name: 'Impedido pela rede' })?.parado, true);
  confere('Mago não sabe usar Rede nem Zarabatana', ['Rede', 'Zarabatana', 'Dardo'].map((n) => A.sabeUsar(ficha('Mago 1'), n)), [false, false, true]);
  confere('Rede de dormir no inventário não vira ataque', A.sugestoes({ ...g, attackList: [], inventory: 'rede de dormir\ncorda' }, 'inventory'), []);
  confere('Guardião aparece com acento e a chave antiga continua', [R.nomeClasse('Guardiao (Ranger)'), R.classLabel(ficha('Guardiao (Ranger) 3')), R.nomeClasse('Mago')], ['Guardião (Ranger)', 'Guardião (Ranger)', 'Mago']);
}
confere('Arena: tipo e dados extras da ficha', A.paraArena({ ...ficha('Guerreiro 1', { str: 16 }), attackList: [{ id: 'a', name: 'Espada longa +1', ability: 'str', dice: '1d8 + 1d6 fogo', addMod: true, range: 1.5 }] }).map(({ tipo, mat, extraDice }) => ({ tipo, mat, extraDice })), [{ tipo: 'cortante', mat: 'magica', extraDice: [{ dice: 1, sides: 6, tipo: 'fogo' }] }]);
const bicho = (n) => Mo.SRD.find((m) => m.n === n);
confere('Bestiário: números corrigidos pelo livro', [bicho('Azer').ca, bicho('Basilisk').ca, bicho('Lizardfolk').ca, bicho('Cult Fanatic').pv, bicho('Kraken').a[0][1], bicho('Gynosphinx').a[0][1], bicho('Dretch').xp], [17, 15, 15, 33, 17, 8, 50]);
confere('Bestiário: toda defesa é conhecida, todo dano extra é lido e toda perícia existe', Mo.SRD.filter((m) => ['rs', 'im', 'vu'].some((k) => m[k] && D.limpar(m[k]).length !== m[k].length) || m.a.some((a) => a[8] && !D.extras(a[8])[0]?.tipo) || (m.pe || []).some(([n]) => !(n in Mo.PERICIAS))).map((m) => m.n), []);
confere('Bestiário: monstro copiado guarda tudo', (({ sv, pe, rs, im, vu, mg, a }) => ({ sv, pe, rs, im, vu, mg, a }))(Mo.conferir(JSON.parse(JSON.stringify({ ...bicho('Balor'), id: 'x' })))), (({ sv, pe, rs, im, vu, mg, a }) => JSON.parse(JSON.stringify({ sv, pe, rs, im, vu, mg, a })))(bicho('Balor')));
confere('Bestiário: perícias escritas à mão', [Mo.lerPericias('furtividade +6; Percepcao 4'), Mo.lerPericias('voar +3'), Mo.lerPericias('')], [[['Furtividade', 6], ['Percepção', 4]], null, []]);

/* ── homebrews oficiais ── */
const H = window.MesaHomebrew, coz = (n, sab = 16) => ficha('Cozinheiro ' + n, { wis: sab, dex: 14, con: 14 });
confere('Homebrew: PV, CA e Ataque Extra do Cozinheiro', [S.levelHp(coz(5)), S.startAc(coz(1)), golpes('Cozinheiro 4'), golpes('Cozinheiro 5')], [38, 13, 1, 2]);
confere('Homebrew: as curas crescem com o nível', [1, 5, 6, 14, 20].map((n) => H.curas(coz(n)).map((c) => `${c.dano} x${c.usos}`).join(', ')), ['1d4 + 3 x2', '2d4 + 3 x3', '2d4 + 3 x3, 2d6 + 3 x1', '3d4 + 3 x5, 4d6 + 3 x2', '4d4 + 3 x6, 6d6 + 3 x2']);
confere('Homebrew: em multiclasse vale o nível de Cozinheiro', [H.curas(ficha('Guerreiro 10 / Cozinheiro 1', { wis: 10 })).map((c) => c.dano), H.curas(ficha('Mago 5')), R.numeros(coz(1)).conjura, R.numeros(ficha('Guerreiro 1')).conjura], [['1d4'], [], 'wis', '']);
confere('Homebrew: Prato forte cresce e não ajuda magia', [1, 9, 17].map((n) => { const [b] = B.paraArena({ ...coz(n), buffList: [{ key: 'prato-forte' }] }), u = un({ ...b }); return [C.dano(u), C.dano(u, { arma: false })]; }), [[2, 0], [3, 0], [4, 0]]);
confere('Homebrew: armas da cozinha', [['Cozinheiro 1', 'Cutelo'], ['Mago 1', 'Cutelo'], ['Guerreiro 1', 'Cutelo'], ['Clérigo 1', 'Frigideira'], ['Cozinheiro 1', 'Espada grande']].map(([c, n]) => A.sabeUsar(ficha(c), n)), [true, false, true, true, false]);
confere('Homebrew: o sorteio só usa as classes do livro', Array.from({ length: 200 }, () => { const s = { abilities: {}, multi: { list: [], arcane: [] } }; S.randomize(s); return s.className; }).filter((n) => H.achar(n) && !H.achar(n).livro), []);
confere('Homebrew: buffs, regras, kits e ataques da lista existem', H.classes.flatMap((c) => [...c.buffs.filter(([k]) => !C.REGRAS[k]).map(([k]) => k), ...c.ataques.filter((n) => !A.arma(ficha(c.nome + ' 1'), n)), ...c.kits.filter((k) => !R.toolOf(k))]), []);

/* ── Artífice ── */
const art = (n, int = 16) => ficha('Artífice ' + n, { int, dex: 14, con: 14 });
confere('Artífice: PV, CA, atributo de magia e um ataque só', [S.levelHp(art(5)), S.startAc(art(1)), R.numeros(art(1)).conjura, golpes('Artífice 5')], [38, 16, 'int', 1]);
confere('Artífice: espaços de magia desde o nível 1', [1, 2, 3, 5, 9, 13, 17, 20].map((n) => S.spellSlots(art(n)).slots.join('')), ['2', '2', '3', '42', '432', '4331', '43331', '43332']);
confere('Artífice: em multiclasse a metade arredonda para cima', ['Mago 3 / Artífice 1', 'Mago 3 / Artífice 3', 'Mago 3 / Paladino 3', 'Guerreiro 3 / Artífice 1'].map((c) => S.spellSlots(ficha(c)).slots.join('')), ['43', '432', '43', '2']);
confere('Artífice: precisa de Inteligência 13 e não ensina armas em multiclasse', [S.missingFor(ficha('Guerreiro 1', { int: 10 }), 'Artífice'), A.sabeUsar(ficha('Artífice 1'), 'Besta leve'), A.sabeUsar(ficha('Artífice 1'), 'Espada longa'), A.sabeUsar(ficha('Mago 1 / Artífice 1'), 'Maça')], ['INT 13', true, false, false]);
{ const t = R.toolOf('tinker'), com = (n) => ({ ...art(n), tools: { list: [{ key: 'tinker', prof: true }] } }); confere('Artífice: ferramentas com proficiência em dobro no nível 6', [5, 6].map((n) => S.toolTotal(R.completar(com(n)), t)), [5, 8]); }
confere('Artífice: infusões e Lampejo crescem com nível e Inteligência', [[1, 16], [10, 20]].map(([n, int]) => { const [a, f, d, l] = B.paraArena({ ...art(n, int), buffList: ['arma-aprimorada', 'foco-aprimorado', 'defesa-aprimorada', 'lampejo-genialidade'].map((key) => ({ key })) }), u = un({ ...a }, { ...f }, { ...d }, { ...l }); return [C.acerto(u), C.dano(u), C.acerto(u, false), C.dano(u, { arma: false }), C.ca(u) - u.ca, C.salva(u, 'destreza').soma, C.teste(u, 'forca').soma]; }), [[1, 1, 1, 0, 1, 3, 3], [2, 2, 2, 0, 2, 5, 5]]);
confere('Artífice: a magia usa Inteligência e está na lista da classe', [M.atributoDe(ficha('Clérigo 1 / Artífice 1', { int: 16, wis: 10 }), 'Raio de fogo'), M.prontas.filter((m) => m.classes.includes('a')).length], ['int', 72]);

/* ── subclasses ── */
const U = window.MesaSubclasses, comSub = (c, sub, ab = {}) => ficha(c, ab, 'Humano', { sub });
confere('Subclasse: Linhagem Dracônica muda PV e CA, e só nos níveis de Feiticeiro', [[S.levelHp(comSub('Feiticeiro 5', { Feiticeiro: 'draconic' })), S.levelHp(comSub('Feiticeiro 5'))], S.startAc(comSub('Feiticeiro 1', { Feiticeiro: 'draconic' }, { dex: 14 })), S.levelHp(comSub('Mago 2 / Feiticeiro 3', { Feiticeiro: 'draconic' })) - S.levelHp(comSub('Mago 2 / Feiticeiro 3'))], [[27, 22], 15, 3]);
confere('Subclasse: crítico do Campeão por nível de Guerreiro', ['Guerreiro 2', 'Guerreiro 3', 'Guerreiro 15', 'Mago 15 / Guerreiro 3', 'Mago 18 / Guerreiro 2'].map((c) => U.critico(comSub(c, { Guerreiro: 'champion' }))), [20, 19, 18, 19, 20]);
confere('Subclasse: cura da Vida e da Mão Aberta', [U.curaMais(comSub('Clérigo 1', { 'Clérigo': 'life' }), 1), U.curaMais(comSub('Clérigo 5', { 'Clérigo': 'life' }), 3), U.curaMais(comSub('Clérigo 5'), 3), U.curas(comSub('Monge 8', { Monge: 'open-hand' })).map((c) => c.dano), U.curas(comSub('Monge 5', { Monge: 'open-hand' }))], [3, 5, 0, ['24'], []]);
confere('Subclasse: código errado ou de outra classe não entra', R.cleanMulti({ list: [], sub: { Guerreiro: 'life', Mago: 'evocation', Ladino: 'x' } }, S, 'Mago', 3).sub, { Mago: 'evocation' });
confere('Subclasse: Cavaleiro e Trapaceiro Arcano dão os espaços, e outra subclasse não', [espacos('Guerreiro 3', {}, 'Humano', { sub: { Guerreiro: 'eldritch-knight' } }).slots, espacos('Ladino 7', {}, 'Humano', { sub: { Ladino: 'arcane-trickster' } }).slots, espacos('Guerreiro 2', {}, 'Humano', { sub: { Guerreiro: 'eldritch-knight' } }).slots, espacos('Guerreiro 3', {}, 'Humano', { arcane: ['Guerreiro'], sub: { Guerreiro: 'champion' } }).slots], [[2], [4, 2], [], []]);
confere('Subclasse: a ficha antiga marcada como arcana ganha a subclasse', R.cleanMulti({ list: [], arcane: ['Ladino'] }, S, 'Ladino', 3), { sub: { Ladino: 'arcane-trickster' }, list: [], arcane: ['Ladino'] });
confere('Subclasse: Ataque Extra da Bravura no nível 6', ['Bardo 5', 'Bardo 6'].map((c) => R.ataquesPorAcao(comSub(c, { Bardo: 'valor' }))).concat(R.ataquesPorAcao(comSub('Bardo 6', { Bardo: 'lore' }))), [1, 2, 1]);
confere('Subclasse: armas marciais da Guerra, da Tempestade e da Bravura, só no nível certo', [['Clérigo 1', { 'Clérigo': 'war' }], ['Clérigo 1', { 'Clérigo': 'tempest' }], ['Clérigo 1', { 'Clérigo': 'life' }], ['Bardo 3', { Bardo: 'valor' }], ['Bardo 2', { Bardo: 'valor' }]].map(([c, s]) => A.sabeUsar(comSub(c, s), 'Machado de batalha')), [true, true, false, true, false]);
confere('Subclasse: quantas em cada classe, sem código repetido', [S.classes.filter((c) => !c.homebrew).map((c) => U.da(c.name).length).sort((a, b) => a - b).join(), U.porKey.size], ['4,7,8,8,8,9,9,9,9,10,10,13,14', 118]);
confere('Subclasse: quem soma na iniciativa', [['Mago 2', { Mago: 'war-magic' }], ['Ladino 3', { Ladino: 'swashbuckler' }], ['Guardiao (Ranger) 3', { 'Guardiao (Ranger)': 'gloom-stalker' }], ['Paladino 6', { Paladino: 'watchers' }], ['Paladino 7', { Paladino: 'watchers' }], ['Mago 1', { Mago: 'war-magic' }]].map(([c, s]) => S.initiative(comSub(c, s, { int: 16, cha: 14, wis: 18 }))), [3, 2, 4, 0, 3, 0]);
confere('Subclasse: a Luz curativa do Celestial gasta todos os dados', U.curas(comSub('Bruxo 5', { Bruxo: 'celestial' }, { cha: 16 })).map((c) => [c.dano, c.usos]), [['3d6', 2]]);
confere('Subclasse: suplementos na conta (Bálsamo dos Sonhos, Espadas e Crepúsculo)', [U.curas(comSub('Druida 7', { Druida: 'dreams' })).map((c) => [c.dano, c.usos, c.bonus]), R.ataquesPorAcao(comSub('Bardo 6', { Bardo: 'swords' })), A.sabeUsar(comSub('Clérigo 1', { 'Clérigo': 'twilight' }), 'Machado de batalha')], [[['3d6', 2, true]], 2, true]);
confere('Subclasse: Artífice com Ataque Extra, armas marciais e Cura completa no nível certo', [[['Artífice 4', 'armorer'], ['Artífice 5', 'armorer'], ['Artífice 5', 'battle-smith'], ['Artífice 5', 'alchemist']].map(([c, k]) => R.ataquesPorAcao(comSub(c, { 'Artífice': k }))), ['battle-smith', 'armorer'].map((k) => A.sabeUsar(comSub('Artífice 3', { 'Artífice': k }), 'Machado de batalha')), [14, 15].map((n) => U.curas(comSub('Artífice ' + n, { 'Artífice': 'alchemist' })).map((c) => c.dano).join())], [[1, 2, 2, 1], [true, false], ['', '70']]);
confere('Subclasse: ficha sem subclasse continua igual', 'sub' in R.cleanMulti({ list: [] }, S, 'Mago', 3), false);
confere('Subclasse: textos, níveis e magias conferem', U.lista.flatMap((s) => { const x = { n: 20, p: 6, m: () => 3, cd: () => 17 }, t = s.tracos(x), ks = Object.values(s.terrenos || { a: s.magias || {} }).flatMap((o) => Object.values(o).flat()); return [!S.classes.some((c) => c.name === s.classe) && 'classe', t[0][0] !== U.nivelDe(s.classe) && 'nível', t.some(([n, a, b], i) => !a || b.length > 330 || i && n < t[i - 1][0]) && 'texto', ...ks.filter((k) => !M.prontas.some((m) => m.key === k))].filter(Boolean).map((e) => s.key + ': ' + e); }), []);

/* ── bônus de raça ── */
{
  const b = (race, picks, spread, str = 15) => { const s = { abilities: { str, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, race, raceBonus: null }; R.applyRaceBonus(s, picks, spread); return s; };
  const v = (s) => Object.values(s.abilities).join();
  confere('Bônus de raça: fixo, à escolha e espalhado', [b('Anão da Montanha'), b('Hadozee', ['dex', 'wis']), b('Hadozee', ['dex', 'wis', 'con'], true)].map(v), ['17,10,12,10,10,10', '15,12,10,10,11,10', '15,11,11,10,11,10']);
  const s = b('Anão da Montanha'); s.race = 'Elfo'; R.applyRaceBonus(s); const troca = v(s); R.removeRaceBonus(s);
  confere('Bônus de raça: trocar não soma duas vezes, e tirar volta ao começo', [troca, v(s)], ['15,12,10,10,10,10', '15,10,10,10,10,10']);
  const teto = b('Anão da Montanha', [], false, 29); confere('Bônus de raça: para no limite e devolve só o que somou', [teto.abilities.str, (R.removeRaceBonus(teto), teto.abilities.str)], [30, 29]);
}

/* ── contas da Arena e do roteiro (calculadora.js) ── */
{
  const heroi = { team: 'herois', level18: 5, half18: false, attributes: { forca: 3, destreza: 2, constituicao: 1, inteligencia: 0, sabedoria: 1, carisma: 0 }, trained18: ['Percepção'], expertise18: ['Furtividade'], saves18: ['forca'], effects: [], ca: 15, speed: 6, left: 6, hp: 30, max: 30, race: 'Humano' };
  const espada = { name: 'Espada longa', attribute: 'forca', range: 1.5, dice: 1, sides: 8, bonus: 0, damageAttribute: 'forca', proficient: true };
  confere('Arena: proficiência por nível', [1, 4, 5, 9, 13, 17, 20].map((n) => K.prof18({ team: 'herois', level18: n })), [2, 2, 3, 4, 5, 6, 6]);
  confere('Arena: acerto com e sem proficiência, e com número pronto', [espada, { ...espada, proficient: false }, { ...espada, fixedAttack: 9 }].map((a) => K.attackBonus(heroi, a)), [6, 3, 9]);
  confere('Arena: dano soma o atributo e o dano máximo conta os extras', [K.damageAttack(heroi, espada).bonus, K.maxDamage({ ...K.damageAttack(heroi, espada), extraDice: [{ dice: 2, sides: 6 }] })], [3, 23]);
  confere('Arena: perícia, Especialização e Percepção passiva', [K.skillMod18(heroi, 'Furtividade', 'destreza'), K.skillMod18(heroi, 'Atletismo', 'forca'), K.passive18(heroi)], [8, 3, 14]);
  confere('Arena: iniciativa de Humano, Harengon e Bardo', [heroi, { ...heroi, race: 'Harengon' }, { ...heroi, half18: true }].map((u) => K.iniMod36(u)).concat(K.iniMod36(heroi, 4)), [2, 5, 3, 6]);
  confere('Arena: distância em metros no hexágono e no quadrado', [K.distance({ q: 0, r: 0 }, { q: 2, r: 2 }, false), K.distance({ q: 0, r: 0 }, { q: 2, r: 2 }, true)], [6, 3]);
  confere('Arena: caído gasta metade do movimento para levantar', K.passos51({ ...heroi, effects: [{ name: 'Caído', kind: 'condition' }] }), { casas: 3, levanta: true, gasto: 1, custo: 3 });
  confere('Arena: texto de dados e de modificador', [K.parseDice('1d8 + 2d4'), K.parseDice('abc'), K.modifierTerms('1d4-2').length], [[{ dice: 1, sides: 8 }, { dice: 2, sides: 4 }], null, 2]);
  confere('Vida: a temporária vai primeiro, e o descanso arredonda para cima', [K.ferir({ hpCurr: 10, hpTemp: 4 }, 6), K.ferir({ hpCurr: 3 }, 9), K.descanso(31, 10, 50)], [{ hpTemp: 0, hpCurr: 8 }, { hpTemp: 0, hpCurr: 0 }, 11]);
  confere('Roteiro: dificuldade do encontro', [[1, 4], [4, 4], [4, 2], [4, 6]].map(([qtd, grupo]) => { const r = K.encounterDifficulty({ monstros: [{ nd: '1/4', qtd }] }, { qtd: grupo, nivel: 1 }); return [r.xp, r.adjusted, r.label]; }), [[50, 50, 'Trivial'], [200, 400, 'Mortal'], [200, 500, 'Mortal'], [200, 300, 'Médio']]);
  confere('Roteiro: XP por desafio é a mesma no bestiário', K.DMG_CR_TABLE.filter((r) => Mo.ND[r.cr]?.[6] !== r.xp).map((r) => r.cr), []);
}

/* ── calculadora ── */
{
  confere('Calculadora: modificador, proficiência, CD e metade', [[1, 9, 10, 11, 20].map(K.mod), K.modDe(undefined), [0, 1, 4, 5, 20, 99].map(K.proficiencia), K.dificuldade(3, 4), K.metade(7), K.metadeCima(7)], [[-5, -1, 0, 0, 5], 0, [2, 2, 2, 3, 6, 6], 15, 3, 4]);
  confere('Calculadora: vida temporária não soma, e a cura para no máximo', [K.novaTemp(5, 3), K.novaTemp(5, 8), K.curar(20, 15, 9), K.mudaVidaMax(7, 10, 15)], [5, 8, 20, 12]);
  confere('Calculadora: XP repartido sem perder ponto', [K.divideXp(100, 3), K.somaXp(50, -80)], [[34, 33, 33], 0]);
  confere('Calculadora: teste contra a morte', [1, 9, 10, 20].map((n) => K.contraMorte(n)), [{ volta: false, ok: 0, falha: 2 }, { volta: false, ok: 0, falha: 1 }, { volta: false, ok: 1, falha: 0 }, { volta: true, ok: 1, falha: 0 }]);
  confere('Calculadora: pés, metros e casas', [K.pesEmMetros(25), K.metrosEmPes(9), ['9m (30 pés)', '12 m', '25 pés', ''].map(K.casasDoTexto)], [7.5, 30, [6, 8, 5, 6]]);
  confere('Calculadora: magia com espaço maior', [K.subirDados('8d6', '+1d6', 2), K.subirDados('3d8', '+1d8 2', 3), K.subirCura('1d8 + 3', '+1d8', 2), K.misseis(3)], ['8d6+2d6', '3d8+1d8', '3d8 + 3', '5d4+5']);
  const casa = (q, r) => ({ q, r, x: q * 50, y: r * 50 }), pega = (a, mira, de) => [0, 1, 2, 3, 4, 5, 6].flatMap((r) => [0, 1, 2, 3, 4, 5, 6].map((q) => casa(q, r))).filter((c) => K.areaPega({ giro: 0, ...a }, casa(...mira), de && casa(...de), c.q === de?.[0] && c.r === de?.[1] ? casa(...de) : c, 50, true)).length;
  confere('Calculadora: casas que a área pega (raio, quadrado, linha e cone)', [pega({ forma: 'raio', tam: 3 }, [3, 3]), pega({ forma: 'quadrado', tam: 4.5 }, [3, 3]), pega({ forma: 'linha', tam: 4.5 }, [3, 0], [0, 0]), pega({ forma: 'cone', tam: 4.5 }, [3, 3], [0, 3])], [25, 9, 3, 7]);
  const parede = (q, r) => q === 2 && r < 3;
  confere('Calculadora: barreira segura a visão', [[false, [4, 0]], [true, [4, 0]], [false, [1, 0]], [true, [0, 4]]].map(([quad, [q, r]]) => K.linhaLivre({ q: 0, r: 0 }, { q, r }, parede, quad)), [false, false, true, true]);

  /* toda conta do jogo passa pela calculadora: estas são as que já apareceram repetidas pelo site */
  const PROIBIDAS = [[/- ?10\)? ?\) ?\/ ?2/, 'modificador de atributo', 'modDe'], [/\/ ?4\) ?\+ ?1/, 'proficiência', 'proficiencia'], [/Math\.floor\(Math\.random\(\) ?\* ?\w+\) ?\+ ?1|1 ?\+ ?Math\.floor\(Math\.random/, 'rolagem de dado', 'die'],
    [/Math\.(floor|ceil|trunc)\((?![^;]*?(\.length|row|\bc) ?\/ ?2\))[^;]{1,50}? ?\/ ?2\)/, 'metade', 'metade ou metadeCima'], [/\b8 ?\+ ?(prof(18)?\b(?! ?\+ ?atributo)|p\b|\w+\.pb|mod\b)/, 'dificuldade da magia', 'dificuldade'],
    [/\bpes\b ?\* ?0?\.3|\/ ?0?\.3\b/, 'pés e metros', 'pesEmMetros'], [/\.(hp|hpCurr|xp|xp18) ?= ?Math\.max\(0,/, 'vida ou XP', 'restante, ferir ou somaXp']];
  const DESENHO = ['calculadora.js', 'animacoes.js', 'ornamentos.js', 'pistas.js', 'painel-launcher.js', 'entrar-launcher.html'], raiz = new URL('../', import.meta.url);
  confere('Calculadora: nenhuma conta do jogo escrita em outro arquivo', readdirSync(raiz).filter((a) => /\.(js|html)$/.test(a) && !DESENHO.includes(a)).flatMap((a) => readFileSync(new URL(a, raiz), 'utf8').split('\n')
    .flatMap((l, i) => PROIBIDAS.filter(([re]) => re.test(l)).map(([, nome, usa]) => `${a}:${i + 1} ${nome}: use MesaCalculadora.${usa}`))), []);
  const ordem = ['index', 'fichas', 'arena', 'bestiario'].filter((p) => { const t = readFileSync(new URL(p + '.html', raiz), 'utf8'), l = [...t.matchAll(/<script src="([\w-]+)\.js/g)].map((m) => m[1]); return l[0] !== 'calculadora'; });
  confere('Calculadora: é o primeiro arquivo em todas as páginas', ordem, []);
}

if (falhas) { console.log(`${falhas} conta(s) errada(s).`); process.exit(1); }
