/* MesArcana · regras da ficha (D&D 5e 2014)
   Usado por fichas.html (fazer a ficha) e por arena.html (mostrar a ficha do personagem), para os dois
   chegarem sempre aos mesmos números. Precisa de racas.js, ferramentas.js e ataques.js antes. */
(() => {
'use strict';
const C = window.MesaCalculadora;
const DEFAULT_SYSTEM = 'dnd5e-2014';

/* ============================================================
   SISTEMAS: cada sistema define atributos, perícias, listas e
   fórmulas. Outro sistema = nova entrada em SYSTEMS, mesmo formato.
   ============================================================ */
const SYSTEMS = {};
/* o que a raça muda nas contas. CA: base + atributo (mod), um número fixo que não deixa usar armadura, ou um bônus (mais) */
const CA_RACA = {
  'Tortle': { fixa: 17 }, 'Loxodonte': { base: 12, mod: 'con' }, 'Locathah': { base: 12, mod: 'dex' },
  'Povo-Lagarto': { base: 13, mod: 'dex' }, 'Autognomo': { base: 13, mod: 'dex' }, 'Thri-kreen': { base: 13, mod: 'dex' },
  'Forjado Bélico (Warforged)': { mais: 1 }
};
const PV_RACA = { 'Anão da Colina': 1 }; // PV a mais por nível
/* perícias que cada classe escolhe no 1º nível: quantas, as que a ficha nova já traz marcadas (as mais usadas) e de onde escolher (null = qualquer uma) */
const PERICIAS = {
  'Bárbaro': [2, ['athletics', 'perception'], ['animal_handling', 'athletics', 'intimidation', 'nature', 'perception', 'survival']],
  'Bardo': [3, ['persuasion', 'performance', 'perception', 'deception'], null],
  'Bruxo': [2, ['arcana', 'deception'], ['arcana', 'deception', 'history', 'intimidation', 'investigation', 'nature', 'religion']],
  'Clérigo': [2, ['insight', 'religion'], ['history', 'insight', 'medicine', 'persuasion', 'religion']],
  'Druida': [2, ['nature', 'perception'], ['arcana', 'animal_handling', 'insight', 'medicine', 'nature', 'perception', 'religion', 'survival']],
  'Guerreiro': [2, ['athletics', 'perception'], ['acrobatics', 'animal_handling', 'athletics', 'history', 'insight', 'intimidation', 'perception', 'survival']],
  'Ladino': [4, ['stealth', 'perception', 'acrobatics', 'investigation'], ['acrobatics', 'athletics', 'deception', 'insight', 'intimidation', 'investigation', 'perception', 'performance', 'persuasion', 'sleight_of_hand', 'stealth']],
  'Mago': [2, ['arcana', 'investigation'], ['arcana', 'history', 'insight', 'investigation', 'medicine', 'religion']],
  'Monge': [2, ['acrobatics', 'stealth'], ['acrobatics', 'athletics', 'history', 'insight', 'religion', 'stealth']],
  'Paladino': [2, ['athletics', 'persuasion'], ['athletics', 'insight', 'intimidation', 'medicine', 'persuasion', 'religion']],
  'Guardiao (Ranger)': [3, ['perception', 'stealth', 'survival'], ['animal_handling', 'athletics', 'insight', 'investigation', 'nature', 'perception', 'stealth', 'survival']],
  'Feiticeiro': [2, ['arcana', 'persuasion'], ['arcana', 'deception', 'insight', 'intimidation', 'persuasion', 'religion']],
  ...window.MesaHomebrew?.campo('pericias')
};
const PERICIAS_ANTIGAS = ['perception', 'stealth', 'persuasion', 'investigation']; // o que toda ficha nova trazia
const INICIATIVA_RACA = ['Harengon']; // somam a proficiência na iniciativa
SYSTEMS['dnd5e-2014'] = {
  id: 'dnd5e-2014',
  label: 'D&D 5e (2014)',
  levelMin: 1, levelMax: 20,
  abilities: [
    { key: 'str', label: 'FOR', full: 'Força' },
    { key: 'dex', label: 'DES', full: 'Destreza' },
    { key: 'con', label: 'CON', full: 'Constituição' },
    { key: 'int', label: 'INT', full: 'Inteligência' },
    { key: 'wis', label: 'SAB', full: 'Sabedoria' },
    { key: 'cha', label: 'CAR', full: 'Carisma' }
  ],
  abilityMin: 1, abilityMax: 30,
  skills: [
    { key: 'acrobatics', label: 'Acrobacia', ability: 'dex' },
    { key: 'animal_handling', label: 'Adestramento', ability: 'wis' },
    { key: 'arcana', label: 'Arcanismo', ability: 'int' },
    { key: 'athletics', label: 'Atletismo', ability: 'str' },
    { key: 'performance', label: 'Atuação', ability: 'cha' },
    { key: 'deception', label: 'Enganação', ability: 'cha' },
    { key: 'stealth', label: 'Furtividade', ability: 'dex' },
    { key: 'history', label: 'História', ability: 'int' },
    { key: 'intimidation', label: 'Intimidação', ability: 'cha' },
    { key: 'insight', label: 'Intuição', ability: 'wis' },
    { key: 'investigation', label: 'Investigação', ability: 'int' },
    { key: 'medicine', label: 'Medicina', ability: 'wis' },
    { key: 'nature', label: 'Natureza', ability: 'int' },
    { key: 'perception', label: 'Percepção', ability: 'wis' },
    { key: 'persuasion', label: 'Persuasão', ability: 'cha' },
    { key: 'sleight_of_hand', label: 'Prestidigitação', ability: 'dex' },
    { key: 'religion', label: 'Religião', ability: 'int' },
    { key: 'survival', label: 'Sobrevivência', ability: 'wis' }
  ],
  /* armadura    = a que a classe ganha no começo: [nome, CA, quanto da DES soma no máximo]; sem o 3º número, soma toda
     semArmadura = atributo que soma na CA, além da DES, para quem luta sem armadura
     req, ganha, magia e pacto só servem para multiclasse (Livro do Jogador 2014):
     req   = atributos que precisam de 13 (lista dentro da lista = basta um deles)
     ganha = o que a classe dá quando não é a primeira
     magia = quanto do nível conta para os espaços de magia; com "sub", só vale para essa subclasse; cima = a metade arredonda para cima, também em multiclasse */
  classes: [
    { name: 'Guerreiro', hitDie: 10, saves: ['str', 'con'], armadura: ['cota de malha', 16, 0],
      req: [['str', 'dex']], ganha: 'armadura leve e média, escudo, armas simples e marciais', magia: 1 / 3, sub: 'Cavaleiro Arcano' },
    { name: 'Ladino', hitDie: 8, saves: ['dex', 'int'], armadura: ['couro', 11],
      req: ['dex'], ganha: 'armadura leve, 1 perícia de Ladino e Ferramentas de Ladrão', magia: 1 / 3, sub: 'Trapaceiro Arcano' },
    { name: 'Mago', hitDie: 6, saves: ['int', 'wis'],
      req: ['int'], ganha: '', magia: 1 },
    { name: 'Clérigo', hitDie: 8, saves: ['wis', 'cha'], armadura: ['cota de escamas', 14, 2],
      req: ['wis'], ganha: 'armadura leve e média, escudo', magia: 1 },
    { name: 'Paladino', hitDie: 10, saves: ['wis', 'cha'], armadura: ['cota de malha', 16, 0],
      req: ['str', 'cha'], ganha: 'armadura leve e média, escudo, armas simples e marciais', magia: 1 / 2 },
    { name: 'Bárbaro', hitDie: 12, saves: ['str', 'con'], semArmadura: 'con',
      req: ['str'], ganha: 'escudo, armas simples e marciais' },
    { name: 'Bardo', hitDie: 8, saves: ['dex', 'cha'], armadura: ['couro', 11],
      req: ['cha'], ganha: 'armadura leve, 1 perícia e 1 instrumento musical', magia: 1 },
    { name: 'Bruxo', hitDie: 8, saves: ['wis', 'cha'], armadura: ['couro', 11],
      req: ['cha'], ganha: 'armadura leve, armas simples', pacto: true },
    { name: 'Druida', hitDie: 8, saves: ['int', 'wis'], armadura: ['couro', 11],
      req: ['wis'], ganha: 'armadura leve e média, escudo (nada de metal)', magia: 1 },
    { name: 'Feiticeiro', hitDie: 6, saves: ['con', 'cha'],
      req: ['cha'], ganha: '', magia: 1 },
    { name: 'Guardiao (Ranger)', hitDie: 10, saves: ['str', 'dex'], armadura: ['cota de escamas', 14, 2],
      req: ['dex', 'wis'], ganha: 'armadura leve e média, escudo, armas simples e marciais, 1 perícia de Ranger', magia: 1 / 2 },
    { name: 'Monge', hitDie: 8, saves: ['str', 'dex'], semArmadura: 'wis',
      req: ['dex', 'wis'], ganha: 'armas simples e espada curta' },
    // homebrews oficiais (homebrew.js); homebrew: true separa das do livro na tela
    ...(window.MesaHomebrew?.classes || []).map(c => ({ name: c.nome, homebrew: !c.livro, ...c.classe }))
  ],
  // bonuses = bônus fixos; flex = bônus que a regra deixa o jogador escolher onde pôr.
  // Valores da versão mais recente de cada raça para as regras de 2014.
  races: [
    // Livro do Jogador
    { name: 'Humano', group: 'Livro do Jogador', speed: '9m (30 pés)', bonuses: { str: 1, dex: 1, con: 1, int: 1, wis: 1, cha: 1 } },
    { name: 'Humano Variante', group: 'Livro do Jogador', speed: '9m (30 pés)', bonuses: {}, flex: [1, 1] },
    { name: 'Elfo', group: 'Livro do Jogador', speed: '9m (30 pés)', bonuses: { dex: 2 } },
    { name: 'Alto Elfo', group: 'Livro do Jogador', speed: '9m (30 pés)', bonuses: { dex: 2, int: 1 } },
    { name: 'Elfo da Floresta', group: 'Livro do Jogador', speed: '10,5m (35 pés)', bonuses: { dex: 2, wis: 1 } },
    { name: 'Elfo Negro (Drow)', group: 'Livro do Jogador', speed: '9m (30 pés)', bonuses: { dex: 2, cha: 1 } },
    { name: 'Anão', group: 'Livro do Jogador', speed: '7,5m (25 pés)', bonuses: { con: 2 } },
    { name: 'Anão da Colina', group: 'Livro do Jogador', speed: '7,5m (25 pés)', bonuses: { con: 2, wis: 1 } },
    { name: 'Anão da Montanha', group: 'Livro do Jogador', speed: '7,5m (25 pés)', bonuses: { str: 2, con: 2 } },
    { name: 'Halfling', group: 'Livro do Jogador', speed: '7,5m (25 pés)', bonuses: { dex: 2 } },
    { name: 'Halfling Pés-Leves', group: 'Livro do Jogador', speed: '7,5m (25 pés)', bonuses: { dex: 2, cha: 1 } },
    { name: 'Halfling Robusto', group: 'Livro do Jogador', speed: '7,5m (25 pés)', bonuses: { dex: 2, con: 1 } },
    { name: 'Draconato', group: 'Livro do Jogador', speed: '9m (30 pés)', bonuses: { str: 2, cha: 1 } },
    { name: 'Gnomo', group: 'Livro do Jogador', speed: '7,5m (25 pés)', bonuses: { int: 2 } },
    { name: 'Gnomo da Floresta', group: 'Livro do Jogador', speed: '7,5m (25 pés)', bonuses: { int: 2, dex: 1 } },
    { name: 'Gnomo das Rochas', group: 'Livro do Jogador', speed: '7,5m (25 pés)', bonuses: { int: 2, con: 1 } },
    { name: 'Meio-Elfo', group: 'Livro do Jogador', speed: '9m (30 pés)', bonuses: { cha: 2 }, flex: [1, 1] },
    { name: 'Meio-Orc', group: 'Livro do Jogador', speed: '9m (30 pés)', bonuses: { str: 2, con: 1 } },
    { name: 'Tiefling', group: 'Livro do Jogador', speed: '9m (30 pés)', bonuses: { cha: 2, int: 1 } },
    // Monstros do Multiverso
    { name: 'Aarakocra', group: 'Monstros do Multiverso', speed: '9m (30 pés), voo 9m', bonuses: {}, flex: [2, 1] },
    { name: 'Aasimar', group: 'Monstros do Multiverso', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Bugbear', group: 'Monstros do Multiverso', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Centauro', group: 'Monstros do Multiverso', speed: '12m (40 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Changeling', group: 'Monstros do Multiverso', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Duergar (Anão Cinzento)', group: 'Monstros do Multiverso', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Eladrin', group: 'Monstros do Multiverso', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Elfo do Mar', group: 'Monstros do Multiverso', speed: '9m (30 pés), natação 9m', bonuses: {}, flex: [2, 1] },
    { name: 'Fada', group: 'Monstros do Multiverso', speed: '9m (30 pés), voo 9m', bonuses: {}, flex: [2, 1] },
    { name: 'Firbolg', group: 'Monstros do Multiverso', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Genasi da Água', group: 'Monstros do Multiverso', speed: '9m (30 pés), natação 9m', bonuses: {}, flex: [2, 1] },
    { name: 'Genasi do Ar', group: 'Monstros do Multiverso', speed: '10,5m (35 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Genasi do Fogo', group: 'Monstros do Multiverso', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Genasi da Terra', group: 'Monstros do Multiverso', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Githyanki', group: 'Monstros do Multiverso', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Githzerai', group: 'Monstros do Multiverso', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Gnomo das Profundezas (Svirfneblin)', group: 'Monstros do Multiverso', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Goblin', group: 'Monstros do Multiverso', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Golias', group: 'Monstros do Multiverso', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Harengon', group: 'Monstros do Multiverso', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Hobgoblin', group: 'Monstros do Multiverso', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Kenku', group: 'Monstros do Multiverso', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Kobold', group: 'Monstros do Multiverso', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Minotauro', group: 'Monstros do Multiverso', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Orc', group: 'Monstros do Multiverso', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Povo-Lagarto', group: 'Monstros do Multiverso', speed: '9m (30 pés), natação 9m', bonuses: {}, flex: [2, 1] },
    { name: 'Sátiro', group: 'Monstros do Multiverso', speed: '10,5m (35 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Shadar-kai', group: 'Monstros do Multiverso', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Tabaxi', group: 'Monstros do Multiverso', speed: '9m (30 pés), escalada 9m', bonuses: {}, flex: [2, 1] },
    { name: 'Tortle', group: 'Monstros do Multiverso', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Transmorfo (Shifter)', group: 'Monstros do Multiverso', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Tritão', group: 'Monstros do Multiverso', speed: '9m (30 pés), natação 9m', bonuses: {}, flex: [2, 1] },
    { name: 'Yuan-ti', group: 'Monstros do Multiverso', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    // Ravenloft
    { name: 'Dhampir', group: 'Ravenloft', speed: '10,5m (35 pés), escalada 10,5m', bonuses: {}, flex: [2, 1] },
    { name: 'Renascido (Reborn)', group: 'Ravenloft', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Sangue Maldito (Hexblood)', group: 'Ravenloft', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    // Eberron
    { name: 'Forjado Bélico (Warforged)', group: 'Eberron', speed: '9m (30 pés)', bonuses: { con: 2 }, flex: [1] },
    { name: 'Kalashtar', group: 'Eberron', speed: '9m (30 pés)', bonuses: { wis: 2, cha: 1 } },
    // Ravnica e Theros
    { name: 'Híbrido Simic', group: 'Ravnica e Theros', speed: '9m (30 pés)', bonuses: { con: 2 }, flex: [1] },
    { name: 'Leonino', group: 'Ravnica e Theros', speed: '10,5m (35 pés)', bonuses: { con: 2, str: 1 } },
    { name: 'Loxodonte', group: 'Ravnica e Theros', speed: '9m (30 pés)', bonuses: { con: 2, wis: 1 } },
    { name: 'Vedalkeano', group: 'Ravnica e Theros', speed: '9m (30 pés)', bonuses: { int: 2, wis: 1 } },
    // Spelljammer
    { name: 'Autognomo', group: 'Spelljammer', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Elfo Astral', group: 'Spelljammer', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Giff', group: 'Spelljammer', speed: '9m (30 pés), natação 9m', bonuses: {}, flex: [2, 1] },
    { name: 'Hadozee', group: 'Spelljammer', speed: '9m (30 pés), escalada 9m', bonuses: {}, flex: [2, 1] },
    { name: 'Plasmoide', group: 'Spelljammer', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Thri-kreen', group: 'Spelljammer', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    // Outros livros
    { name: 'Draconato Cromático', group: 'Outros livros', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Draconato de Gemas', group: 'Outros livros', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Draconato Metálico', group: 'Outros livros', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Grung', group: 'Outros livros', speed: '7,5m (25 pés), escalada 7,5m', bonuses: { dex: 2, con: 1 } },
    { name: 'Kender', group: 'Outros livros', speed: '9m (30 pés)', bonuses: {}, flex: [2, 1] },
    { name: 'Linhagem Personalizada', group: 'Outros livros', speed: '9m (30 pés)', bonuses: {}, flex: [2] },
    { name: 'Locathah', group: 'Outros livros', speed: '9m (30 pés), natação 9m', bonuses: { str: 2, dex: 1 } },
    { name: 'Owlin (Povo-Coruja)', group: 'Outros livros', speed: '9m (30 pés), voo 9m', bonuses: {}, flex: [2, 1] },
    { name: 'Verdan', group: 'Outros livros', speed: '9m (30 pés)', bonuses: { cha: 2, con: 1 } }
  ],
  // XP total necessário para cada nível (1 a 20), Livro do Jogador 2014
  xpTable: [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000],
  baseAbilities: { str: 10, dex: 16, con: 14, int: 12, wis: 12, cha: 14 },

  /* --- ficha aleatória: raça e classe sorteadas, nível 1,
         atributos 4d6 tirando o menor, na ordem, + bônus da raça --- */
  randomize(sheet) {
    const pick = C.sorteia;
    const race = pick(this.races), cls = pick(this.classes.filter(c => !c.homebrew)); // o sorteio fica nas classes do livro
    const log = [`Sorteio: ${race.name} · ${cls.name} · nível 1`];
    sheet.race = race.name; sheet.className = cls.name; sheet.level = 1; sheet.speed = race.speed;
    const rolls = this.abilities.map(a => ({ key: a.key, ...C.atributo4d6() }));
    // bônus livres da raça vão para os maiores resultados que ainda não têm bônus
    const bonuses = { ...race.bonuses };
    const free = rolls.filter(r => !bonuses[r.key]).sort((x, y) => y.soma - x.soma);
    const picks = (race.flex || []).map((n, i) => { bonuses[free[i].key] = n; return free[i].key; });
    sheet.raceBonus = { spread: false, picks, applied: {} };
    this.abilities.forEach((a, i) => {
      const { dice, soma } = rolls[i];
      const bonus = bonuses[a.key] || 0;
      const total = Math.min(this.abilityMax, soma + bonus);
      sheet.abilities[a.key] = total;
      if (bonus) sheet.raceBonus.applied[a.key] = total - soma;
      log.push(`${a.label}: ${dice.slice(0, 3).join('+')} (descarta ${dice[3]})${bonus ? ` +${bonus} raça` : ''} = ${total}`);
    });
    sheet.saveProfs = [...cls.saves]; sheet.skillProfs = periciasIniciais(sheet); sheet.expertise = [];
    sheet.ac = this.startAc(sheet);
    sheet.hpMax = sheet.hpCurr = Math.max(1, this.startHp(sheet));
    sheet.hpTemp = 0;
    return log;
  },

  /* --- fórmulas: aqui se sabe o que entra em cada uma; quem faz a conta é a calculadora --- */
  mod(score) { return C.mod(score); },
  profBonus(level) { return C.proficiencia(level); },
  initiative(sheet) { return this.mod(sheet.abilities.dex) + (INICIATIVA_RACA.includes(sheet.race) ? this.profBonus(sheet.level) : meiaProf(sheet)) + window.MesaSubclasses.iniciativa(sheet); },
  // teste de atributo sem perícia: o Bardo soma metade da proficiência (Pau pra Toda Obra)
  abilityTotal(sheet, key) { return this.mod(sheet.abilities[key]) + meiaProf(sheet); },
  hitDieOf(sheet) { return (this.classes.find(c => c.name === sheet.className) || this.classes[0]).hitDie; },
  startHp(sheet) { return C.vidaInicial(this.hitDieOf(sheet), this.mod(sheet.abilities.con), (PV_RACA[sheet.race] || 0) + (subDe(sheet, sheet.className)?.pvNivel || 0)); },
  // 1º nível: dado cheio da primeira classe; os outros: média do dado da classe em que o nível foi ganho
  levelHp(sheet) {
    const con = this.mod(sheet.abilities.con);
    return Math.max(1, classesOf(sheet).reduce((hp, c, i) => hp + C.vidaDosNiveis(c.level - (i ? 0 : 1), this.hitDieOf({ className: c.name }), con,
      (PV_RACA[sheet.race] || 0) + (subDe(sheet, c.name)?.pvNivel || 0)), this.startHp(sheet)));
  },
  // "3d10 + 2d6"; classes com o mesmo dado somam juntas
  hitDiceText(sheet) {
    const dice = new Map();
    classesOf(sheet).forEach(c => { const d = this.hitDieOf({ className: c.name }); dice.set(d, (dice.get(d) || 0) + c.level); });
    return [...dice].map(([d, n]) => n + 'd' + d).join(' + ');
  },
  /* atributos que faltam para a classe entrar numa multiclasse, em texto ('' = pode) */
  missingFor(sheet, className) {
    const low = (k) => sheet.abilities[k] < 13, label = (k) => this.abilities.find(a => a.key === k).label;
    return (this.classes.find(c => c.name === className)?.req || [])
      .map(k => [].concat(k)).filter(any => any.every(low)).map(any => any.map(label).join(' ou ') + ' 13').join(' e ');
  },
  // espaços de magia de um conjurador completo, por nível: [1º círculo, 2º círculo, …]
  slotTable: ['2', '3', '42', '43', '432', '433', '4331', '4332', '43331', '43332', '433321', '433321', '4333211', '4333211',
    '43332111', '43332111', '433321111', '433331111', '433332111', '433332211'].map(t => [...t].map(Number)),
  /* { slots: [por círculo], pact: { n, circle } | null }. Só uma classe com magia usa a tabela dela (arredonda para cima);
     duas ou mais somam os níveis (arredonda para baixo). O pacto do Bruxo é sempre à parte. */
  spellSlots(sheet) {
    const all = classesOf(sheet).map(c => ({ ...c, def: this.classes.find(x => x.name === c.name) || {} }));
    const casters = all.filter(({ def, name, level }) => def.magia && (!def.sub || sheet.multi.arcane.includes(name)) && (def.cima || level >= Math.round(1 / def.magia)));
    const lv = C.nivelConjurador(casters.map(({ level, def }) => ({ nivel: level, parte: def.magia, cima: def.cima })));
    const w = all.find(c => c.def.pacto)?.level || 0;
    return {
      slots: this.slotTable[lv - 1] || [],
      arcano: C.arcanos(w), // Arcano Místico do Bruxo: uma magia de cada círculo, uma vez por descanso longo
      pact: C.pacto(w)
    };
  },
  /* CA sem escudo nem item mágico: { total, de }. Vale a melhor conta entre não usar nada, a armadura que a primeira
     classe ganha no começo, a defesa sem armadura de Bárbaro ou Monge (só a que veio primeiro) e a pele da raça. */
  caInicial(sheet) {
    const m = (k) => this.mod(sheet.abilities[k]), nome = (k) => this.abilities.find(a => a.key === k).label, raca = CA_RACA[sheet.race] || {};
    const def = (n) => this.classes.find(c => c.name === n) || {}, arm = def(sheet.className).armadura;
    const sem = classesOf(sheet).map(c => def(c.name).semArmadura).find(Boolean);
    const contas = [[10 + m('dex'), '10 + DES']];
    if (arm && !raca.fixa) contas.push([C.caArmadura(arm[1], m('dex'), arm[2]), arm[0] + (arm[2] === 0 ? '' : ' + DES')]);
    if (sem) contas.push([10 + m('dex') + m(sem), '10 + DES + ' + nome(sem)]);
    for (const c of classesOf(sheet)) { const b = subDe(sheet, c.name); if (b?.caBase) contas.push([b.caBase + m('dex'), `${b.caBase} + DES, de ${b.nome}`]); }
    if (raca.base) contas.push([raca.base + m(raca.mod), `${raca.base} + ${nome(raca.mod)}, da raça`]);
    if (raca.fixa) contas.push([raca.fixa, 'casco da raça']);
    const [total, de] = contas.reduce((a, b) => (b[0] > a[0] ? b : a));
    return { total: Math.max(1, total + (raca.mais || 0)), de: de + (raca.mais ? ` + ${raca.mais} da raça` : '') };
  },
  startAc(sheet) { return this.caInicial(sheet).total; },
  saveTotal(sheet, key) {
    return C.teste(this.mod(sheet.abilities[key]), this.profBonus(sheet.level), (sheet.saveProfs || []).includes(key) ? 1 : 0);
  },
  skillTotal(sheet, sk) {
    return C.teste(this.mod(sheet.abilities[sk.ability]), this.profBonus(sheet.level), (sheet.skillProfs || []).includes(sk.key) ? (dobra(sheet, sk.key) ? 2 : 1) : pesoMeia(sheet));
  },
  levelForXp(xp) { return C.nivelPorXp(this.xpTable, xp); },
  toolTotal(sheet, tool) {
    return C.teste(this.mod(sheet.abilities[toolAbility(sheet, tool)]), this.profBonus(sheet.level), knowsTool(sheet, tool.key) ? (dobraKit(sheet, tool.key) ? 2 : 1) : pesoMeia(sheet));
  },
  passivePerception(sheet) { return C.passiva(this.skillTotal(sheet, this.skills.find(s => s.key === 'perception'))); }
};

/* ficha livre: os blocos ficam em livre.js. Aqui só entra na lista de sistemas; as contas de D&D não são usadas nela */
SYSTEMS.livre = { ...SYSTEMS[DEFAULT_SYSTEM], id: 'livre', label: 'Outro sistema (ficha livre)' };

const sys = (sheet) => SYSTEMS[sheet?.system] || SYSTEMS[DEFAULT_SYSTEM];
const fmt = C.comSinal;

/* ---------- multiclasse ----------
   sheet.className é a primeira classe e sheet.level é o nível TOTAL (é o que a Arena e o hub leem).
   sheet.multi = { list, arcane, sub }
     list:   as outras classes: [{ name, level }]; o nível da primeira é o que sobra do total
     arcane: classes cuja subclasse faz magia (Cavaleiro Arcano, Trapaceiro Arcano); sai de sub, e a ficha antiga, que só tem arcane, ganha o sub
     sub:    a subclasse de cada classe, { Guerreiro: 'champion' } (subclasses.js); falta em ficha antiga */
function cleanMulti(raw, S, className, total) {
  const list = [];
  let left = total - 1; // a primeira classe fica com pelo menos 1 nível
  (Array.isArray(raw?.list) ? raw.list : []).forEach(c => {
    const level = Math.min(left, Math.floor(Number(c?.level) || 0));
    if (level < 1 || c.name === className || list.some(x => x.name === c.name) || !S.classes.some(x => x.name === c.name)) return;
    list.push({ name: c.name, level }); left -= level;
  });
  const B = window.MesaSubclasses, sub = B.limpar(raw?.sub);
  for (const c of S.classes) if (c.sub && !sub[c.name] && Array.isArray(raw?.arcane) && raw.arcane.includes(c.name)) sub[c.name] = B.arcana(c.name);
  return { ...(Object.keys(sub).length && { sub }), list, arcane: S.classes.filter(c => B.porKey.get(sub[c.name])?.arcano).map(c => c.name) };
}
/* a subclasse que já vale em uma classe da ficha, ou undefined */
const subDe = (sheet, name) => (sheet.multi?.sub && window.MesaSubclasses?.em(sheet, name, classesOf(sheet).find(c => c.name === name)?.level || 0)) || undefined;
const extraLevels = (sheet) => sheet.multi.list.reduce((n, c) => n + c.level, 0);
const classesOf = (sheet) => [{ name: sheet.className, level: sheet.level - extraLevels(sheet) }, ...sheet.multi.list];
/* nível em uma classe, que pode ser menor que o total; quem não tem a classe usa o total */
const nivelDe = (raw, name) => { const s = completar(raw || {}); return classesOf(s).find(c => c.name === name)?.level || s.level; };
/* ---------- perícias ---------- 
   sheet.expertise = perícias (e 'thieves', as Ferramentas de Ladrão) com a proficiência em dobro. Só vale no que a pessoa sabe usar. */
const classeNivel = (sheet, name) => classesOf(sheet.multi ? sheet : completar(sheet)).find(c => c.name === name)?.level || 0;
const dobra = (sheet, key) => Array.isArray(sheet.expertise) && sheet.expertise.includes(key);
const dobraKit = (sheet, key) => dobra(sheet, key) || sheet.system !== 'livre' && classeNivel(sheet, 'Artífice') >= 6; // Perito em ferramentas
const pesoMeia = (sheet) => (sheet.system !== 'livre' && classeNivel(sheet, 'Bardo') >= 2 ? 0.5 : 0); // Pau pra Toda Obra
const meiaProf = (sheet) => C.teste(0, sys(sheet).profBonus(sheet.level), pesoMeia(sheet));
/* quantas a classe deixa escolher */
const especializacoes = (sheet) => { const l = classeNivel(sheet, 'Ladino'), b = classeNivel(sheet, 'Bardo'); return (l >= 6 ? 4 : l ? 2 : 0) + (b >= 10 ? 4 : b >= 3 ? 2 : 0); };
/* perícias que a raça dá sem escolha, lidas dos traços: "Marque a perícia Percepção." */
const periciasDaRaca = (race) => (window.MesaRacas?.[race] || []).flatMap(([, t]) => [...String(t).matchAll(/Marque a perícia ([^.,]+)/g)].map(([, n]) => SYSTEMS[DEFAULT_SYSTEM].skills.find(k => k.label === n)?.key)).filter(Boolean);
/* as da raça mais as sugeridas da classe, sem repetir */
function periciasIniciais({ race, className }) {
  const daRaca = periciasDaRaca(race), [n, sugeridas, lista] = PERICIAS[className] || [0, [], []], tem = new Set(daRaca);
  for (const k of [...sugeridas, ...(lista || [])]) if (tem.size < daRaca.length + n) tem.add(k);
  return [...tem];
}
/* Trocar classe ou raça refaz as perícias só enquanto a pessoa não mexeu nelas; depois disso, a raça troca apenas a que ela dá */
function trocarPericias(sheet, antes) {
  const igual = (l) => l.length === sheet.skillProfs.length && l.every(k => sheet.skillProfs.includes(k));
  if (igual(periciasIniciais(antes)) || igual(PERICIAS_ANTIGAS)) sheet.skillProfs = periciasIniciais(sheet);
  else if (antes.race !== sheet.race) {
    const sai = periciasDaRaca(antes.race), entra = periciasDaRaca(sheet.race);
    sheet.skillProfs = [...new Set([...sheet.skillProfs.filter(k => !sai.includes(k)), ...entra])];
  }
  sheet.expertise = (sheet.expertise || []).filter(k => sheet.skillProfs.includes(k) || toolOf(k));
}
/* o que a pessoa pode marcar, em frases */
function ajudaPericias(sheet) {
  const S = sys(sheet), nome = (k) => S.skills.find(x => x.key === k).label, [n, , lista] = PERICIAS[sheet.className] || [0, [], []], raca = periciasDaRaca(sheet.race);
  const escolhe = (window.MesaRacas?.[sheet.race] || []).flatMap(([, t]) => String(t).match(/Marque \d perícias?[^.]*\./g) || []).map(t => t.replace(/^Marque/, 'marque').replace(/\.$/, ''));
  const outras = sheet.multi.list.flatMap(c => ({ Bardo: ['Bardo como segunda classe: mais 1, qualquer uma.'], Ladino: ['Ladino como segunda classe: mais 1 da lista dele.'], 'Guardiao (Ranger)': ['Ranger como segunda classe: mais 1 da lista dele.'] })[c.name] || []);
  return [...(n ? [`${nomeClasse(sheet.className)}: escolha ${n}${lista ? ' entre ' + lista.map(nome).join(', ') : ', qualquer uma'}.`] : []), ...outras,
    ...(raca.length ? [`${sheet.race}: já dá ${raca.map(nome).join(' e ')}.`] : []), ...escolhe.map(t => `${sheet.race}: ${t}.`), 'O antecedente costuma dar mais 2.'];
}
/* quantos ataques cabem em uma ação de Atacar. O Ataque Extra não soma entre classes: vale o maior */
const ATAQUE_EXTRA = { Guerreiro: [5, 11, 20], 'Bárbaro': [5], Monge: [5], Paladino: [5], 'Guardiao (Ranger)': [5], ...window.MesaHomebrew?.campo('golpes') };
const ataquesPorAcao = (raw) => {
  if (!raw || raw.system === 'livre' || raw.livre) return 1;
  const s = completar(raw);
  return 1 + Math.max(0, ...classesOf(s).map(c => C.marcos([...ATAQUE_EXTRA[c.name] || [], ...subDe(s, c.name)?.golpes || []], c.level)));
};
/* o nome que aparece na tela. 'Guardiao (Ranger)' sem acento é a chave gravada nas fichas desde o começo; trocar a chave quebraria as antigas */
const nomeClasse = (n) => String(n ?? '').replace('Guardiao (Ranger)', 'Guardião (Ranger)');
const classLabel = (sheet) => (sheet.multi.list.length ? classesOf(sheet).map(c => `${nomeClasse(c.name)} ${c.level}`).join(' / ') : nomeClasse(sheet.className));

const raceOf = (sheet) => sys(sheet).races.find(r => r.name === sheet.race) || null;

/* ---------- kits e ferramentas (lista e raças em ferramentas.js) ----------
   sheet.tools = { list, race, ability }
     list:    o que o jogador adicionou: [{ key, prof, mestre? }]; mestre = o Mestre liberou fora da regra
     race:    escolhas que a raça deixa fazer; só valem as que a raça atual permite
     ability: atributo do teste, quando o jogador trocou o sugerido
   O que a raça dá pronto não é gravado: sai da raça atual. */
const TOOLS = window.MesaFerramentas?.lista || [];
const toolOf = (key) => TOOLS.find(t => t.key === key);
function cleanTools(raw, S) {
  const list = [], ability = {};
  (Array.isArray(raw?.list) ? raw.list : []).forEach(t => {
    const tool = toolOf(t?.key);
    if (tool && !list.some(x => x.key === tool.key)) list.push({ key: tool.key, prof: !tool.livre && t.prof === true, ...(t.mestre === true && { mestre: true }) });
  });
  for (const [k, a] of Object.entries(raw?.ability || {})) if (toolOf(k) && S.abilities.some(x => x.key === a)) ability[k] = a;
  const race = Array.from((Array.isArray(raw?.race) ? raw.race : []).slice(0, 2), k => (toolOf(k) ? k : ''));
  return { list, race, ability };
}
/* o que a raça atual dá: fixas, quantas escolher e as escolhas que valem */
function raceTools(sheet) {
  const g = window.MesaFerramentas?.racas[sheet.race] || {}, picks = [];
  for (let i = 0; i < (g.escolher || 0); i++) {
    const k = sheet.tools.race[i];
    picks.push(g.opcoes.includes(k) && !picks.includes(k) ? k : '');
  }
  const fixed = g.fixas || [];
  return { fixed, picks, options: g.opcoes || [], swap: g.troca === true, keys: [...fixed, ...picks.filter(Boolean)] };
}
/* de onde vem o direito de ter o kit: 'regra' (classe, raça ou antecedente), 'pericia', 'mestre' ou '' (bloqueado).
   Kit bloqueado que já estava na ficha continua nela, só para de somar; volta se o personagem puder de novo. */
const plain = (t) => ' ' + String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
const backgroundsOf = (sheet) => (window.MesaFerramentas?.antecedentes || []).filter(b => b.nomes.some(n => plain(sheet.background).includes(plain(n))));
function toolAccess(sheet, tool) {
  const F = window.MesaFerramentas, key = tool.key;
  if (tool.livre || raceTools(sheet).keys.includes(key) || F.classes[sheet.className]?.includes(key)
    || sheet.multi.list.some(c => F.multiclasse?.[c.name]?.includes(key))
    || backgroundsOf(sheet).some(b => b.itens.includes(key))) return 'regra';
  if (sheet.tools.list.some(t => t.key === key && t.mestre)) return 'mestre';
  return F.pericias[key]?.some(k => (sheet.skillProfs || []).includes(k)) ? 'pericia' : '';
}
/* quem pode ter o kit, em texto */
function toolNeeds(sheet, tool) {
  const F = window.MesaFerramentas, has = (o) => Object.keys(o).filter(n => o[n].includes(tool.key));
  const parts = [['Classe', has(F.classes)], ['Antecedente', F.antecedentes.filter(b => b.itens.includes(tool.key)).map(b => b.nome)],
    ['Perícia', (F.pericias[tool.key] || []).map(k => sys(sheet).skills.find(s => s.key === k)?.label).filter(Boolean)]];
  const late = sheet.multi.list.find(c => F.classes[c.name]?.includes(tool.key));
  return parts.filter(([, l]) => l.length).map(([n, l]) => `${n}: ${l.join(' ou ')}.`).join(' ')
    + (late ? ` ${late.name} só dá este kit como primeira classe.` : '');
}
const knowsTool = (sheet, key) => raceTools(sheet).keys.includes(key)
  || (sheet.tools.list.some(t => t.key === key && t.prof) && toolAccess(sheet, toolOf(key)) !== '');
const toolAbility = (sheet, tool) => sheet.tools.ability[tool.key] || tool.ability;
/* tudo o que aparece na ficha: primeiro o que vem da raça, depois o que o jogador adicionou */
const toolsOf = (sheet) => [...new Set([...raceTools(sheet).keys, ...sheet.tools.list.map(t => t.key)])].map(toolOf).filter(Boolean);

/* troca os códigos de racas.js pelos números do personagem */
function traitText(sheet, txt) {
  const S = sys(sheet), P = S.profBonus(sheet.level);
  const m = (label) => S.mod(sheet.abilities[S.abilities.find(a => a.label === label)?.key]);
  const plus = (n) => (n ? fmt(n) : '');
  const metros = (n) => n.toLocaleString('pt-BR');
  return txt.replace(/\{([^}]+)\}/g, (all, c) => {
    if (c === 'P') return P;
    if (c === '2P') return 2 * P;
    if (c === 'PULO') return metros(1.5 * P);
    if (c === 'TELE') return metros(3 * sheet.level);
    if (c === 'CA12') return 12 + m('DES');
    if (c === 'CA13') return 13 + m('DES');
    if (c === 'CA12CON') return 12 + m('CON');
    if (c.startsWith('CD ')) return 8 + P + m(c.slice(3));
    return S.abilities.some(a => a.label === c) ? plus(m(c)) : all;
  });
}
const traitsOf = (sheet) => (window.MesaRacas?.[sheet.race] || []).map(([n, t]) => [n, traitText(sheet, t)]);

/* ===== Arena =====
   A Arena recebe a ficha como resumo(): tudo o que o jogador escreveu, menos a imagem (que vai à parte).
   É o mesmo objeto se for feito de novo a partir dele mesmo, e a assinatura muda quando algo na ficha muda. */
const TEXTOS = { features: 2000, feats: 2000, spells: 2000, traits: 500, inventory: 3000, buffs: 1000, coins: 200, attacks: 1000 };
const LIMITE = 18000; // cada pedido do jogador à Arena leva no máximo 20 mil letras
function resumo(s) {
  const livre = window.MesaLivre?.daFicha(s);
  const txt = (v, n) => String(v ?? '').slice(0, n), num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const keys = (l) => (Array.isArray(l) ? l : []).filter(k => typeof k === 'string').slice(0, 30);
  const obj = (o) => (o && typeof o === 'object' ? o : undefined);
  const r = {
    id: txt(s.id, 80), name: txt(s.name, 80), race: txt(s.race, 50), className: txt(s.className, 50), level: num(s.level) || 1,
    multi: obj(s.multi), background: txt(s.background, 80), alignment: txt(s.alignment, 60), playerName: txt(s.playerName, 80),
    abilities: obj(s.abilities), ac: num(s.ac), speed: txt(s.speed, 40), hpMax: num(s.hpMax), hpTemp: num(s.hpTemp),
    saveProfs: keys(s.saveProfs), skillProfs: keys(s.skillProfs), ...(keys(s.expertise).length && { expertise: keys(s.expertise) }), tools: obj(s.tools), attackList: Array.isArray(s.attackList) ? s.attackList : undefined
  };
  if (livre) { r.system = 'livre'; r.livre = window.MesaLivre.resumo(s.livre, LIMITE - 2500); }
  for (const k of ['spellList', 'buffList']) if (Array.isArray(s[k]) && s[k].length) r[k] = s[k];
  for (const [k, n] of Object.entries(TEXTOS)) r[k] = txt(s[k], n);
  // texto demais: corta do fim do que faz menos falta no combate
  for (const k of ['inventory', 'traits', 'buffs', 'attacks', 'spells', 'features', 'feats']) {
    const over = JSON.stringify(r).length - LIMITE;
    if (over <= 0) break;
    // antes das habilidades, encurta as frases das magias que o jogador criou
    if (k === 'features' && r.spellList) { r.spellList = r.spellList.map(m => (m?.efeito ? { ...m, efeito: String(m.efeito).slice(0, 80) } : m)); if (JSON.stringify(r).length <= LIMITE) break; }
    r[k] = r[k].slice(0, Math.max(0, r[k].length - over));
  }
  while (r.spellList?.length && JSON.stringify(r).length > LIMITE) r.spellList = r.spellList.slice(0, -1);
  return r;
}
/* aumente quando a Arena passar a ler a mesma ficha de outro jeito: os personagens que já estão nela se atualizam */
const LEITURA = 10;
function assinatura(sheet) {
  const t = LEITURA + JSON.stringify({ ...resumo(sheet), hpTemp: undefined }); // a vida temporária de agora é a da Arena
  let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return h.toString(36) + '.' + t.length;
}

/* ---------- bônus de raça ----------
   sheet.raceBonus = { spread, picks, applied }
     applied: o que já está somado nos atributos, para trocar de raça sem somar duas vezes
     picks:   atributos escolhidos nas raças de bônus livre (flex)
     spread:  true = +1/+1/+1 no lugar de +2/+1
     manual:  o jogador somou à mão, então não oferecemos somar de novo
   null = ficha antiga: não dá para saber se o jogador já somou, então nada muda sozinho. */
function cleanRaceBonus(raw, S) {
  if (!raw || typeof raw !== 'object') return null;
  const keys = S.abilities.map(a => a.key), applied = {};
  keys.forEach(k => { const n = Math.round(Number(raw.applied?.[k])); if (n >= 1 && n <= 2) applied[k] = n; });
  const picks = (Array.isArray(raw.picks) ? raw.picks : []).slice(0, 3).map(k => (keys.includes(k) ? k : ''));
  return { spread: raw.spread === true, picks, applied, ...(raw.manual === true && { manual: true }) };
}
const canSpread = (race) => race?.flex?.length === 2 && race.flex[0] === 2;
const flexOf = (race, spread) => (spread && canSpread(race) ? [1, 1, 1] : race?.flex || []);
function removeRaceBonus(sheet) {
  const S = sys(sheet);
  for (const [k, n] of Object.entries(sheet.raceBonus?.applied || {})) sheet.abilities[k] = Math.max(S.abilityMin, sheet.abilities[k] - n);
  sheet.raceBonus = { spread: sheet.raceBonus?.spread === true, picks: sheet.raceBonus?.picks || [], applied: {} };
}
/* tira o bônus anterior e soma o da raça atual; o "applied" guarda só o que coube no limite do atributo */
function applyRaceBonus(sheet, picks = [], spread = false) {
  removeRaceBonus(sheet);
  const S = sys(sheet), race = raceOf(sheet), bonuses = { ...race?.bonuses };
  flexOf(race, spread).forEach((n, i) => { if (picks[i] && !bonuses[picks[i]]) bonuses[picks[i]] = n; });
  const applied = {};
  for (const [k, n] of Object.entries(bonuses)) {
    const total = Math.min(S.abilityMax, sheet.abilities[k] + n);
    if (total > sheet.abilities[k]) applied[k] = total - sheet.abilities[k];
    sheet.abilities[k] = total;
  }
  sheet.raceBonus = { spread, picks, applied };
}

/* completa o que falta, para as contas daqui valerem com ficha antiga ou vinda pela rede */
function completar(raw) {
  const S = sys(raw), level = C.inteiro(raw.level, S.levelMin, S.levelMax, 1);
  const abilities = Object.fromEntries(S.abilities.map(a => [a.key, Number(raw.abilities?.[a.key]) || 10]));
  return { ...raw, level, abilities, multi: cleanMulti(raw.multi, S, raw.className, level), tools: cleanTools(raw.tools, S),
    saveProfs: raw.saveProfs || [], skillProfs: raw.skillProfs || [] };
}
const CONJURA = { Mago: 'int', Clérigo: 'wis', Druida: 'wis', 'Guardiao (Ranger)': 'wis', Guerreiro: 'int', Ladino: 'int', Bardo: 'cha', Bruxo: 'cha', Feiticeiro: 'cha', Paladino: 'cha', 'Artífice': 'int' }; // atributo das magias de cada classe
/* os números da ficha, prontos para a Arena mostrar e usar nos testes */
function numeros(raw) {
  const s = completar(raw), S = sys(s), { slots, pact, arcano } = S.spellSlots(s);
  return {
    classe: classesOf(s).map(c => `${c.name} ${c.level}`).join(' / '),
    vida: S.hitDiceText(s),
    magia: [...slots.map((n, i) => `${n} de ${i + 1}º círculo`), ...(pact ? [`${pact.n} de Bruxo, de ${pact.circle}º círculo`] : []), ...(arcano.length ? [`Arcano Místico de ${arcano.map(c => c + 'º').join(', ')} círculo`] : [])].join(', '),
    conjura: slots.length || pact ? CONJURA[classesOf(s).find(c => S.classes.some(x => x.name === c.name && (x.pacto || x.magia && (!x.sub || s.multi.arcane.includes(c.name)))))?.name] || ''
      : window.MesaHomebrew?.achar(classesOf(s).find(c => window.MesaHomebrew.achar(c.name))?.name)?.atributo || '', // homebrew sem magia: a dificuldade dos efeitos dele
    salvaguardas: S.abilities.map(a => ({ key: a.key, nome: a.full, total: S.saveTotal(s, a.key), sabe: s.saveProfs.includes(a.key) })),
    meia: meiaProf(s) > 0,
    pericias: S.skills.map(k => ({ nome: k.label, total: S.skillTotal(s, k), sabe: s.skillProfs.includes(k.key), dobra: s.skillProfs.includes(k.key) && dobra(s, k.key) })),
    kits: toolsOf(s).map(t => ({ nome: t.nome + (toolAccess(s, t) ? '' : ' (bloqueado)'), livre: !!t.livre || !toolAccess(s, t), total: S.toolTotal(s, t), sabe: knowsTool(s, t.key), dobra: knowsTool(s, t.key) && dobraKit(s, t.key), atributo: toolAbility(s, t) }))
  };
}
/* a raça e o que ela faz; serve também para quem só sabe raça, nível e atributos */
const raca = (raw) => ({ sobre: window.MesaRacasSobre?.[raw.race] || '', tracos: traitsOf(completar(raw)) });

window.MesaRegras = { SYSTEMS, DEFAULT_SYSTEM, TEXTOS, sys, fmt, cleanMulti, extraLevels, classesOf, nivelDe, ataquesPorAcao, nomeClasse, classLabel, raceOf, INICIATIVA_RACA,
  classeNivel, dobra, especializacoes, periciasDaRaca, periciasIniciais, trocarPericias, ajudaPericias,
  TOOLS, toolOf, cleanTools, raceTools, toolAccess, toolNeeds, knowsTool, toolAbility, toolsOf, traitsOf, resumo, assinatura, completar, CONJURA, numeros, raca,
  cleanRaceBonus, canSpread, flexOf, removeRaceBonus, applyRaceBonus };
})();
