/* MesArcana · homebrews oficiais: classes criadas pelo MesArcana, fora do livro
   Usado por index.html, fichas.html e arena.html. Carrega antes de ferramentas.js, condicoes.js, ataques.js, regras.js e buffs.js:
   cada um deles lê daqui a parte que lhe cabe. Para pôr outro homebrew na lista, basta uma entrada nova em CLASSES.
   Só entra conteúdo próprio do MesArcana: nada copiado de livro nem de homebrew de outra pessoa.

   nome      fica gravado na ficha (className) e não pode mudar; as chaves de buffs e curas também não
   classe    mesmo formato de "classes" em regras.js        baseAc    CA inicial na ficha do hub
   pericias  [quantas, já marcadas, de onde escolher]        kits      códigos de ferramentas.js
   golpes    níveis em que ganha mais um ataque por ação     treino    armas: [como primeira classe, como outra classe]
   armas     [nome, dado, alcance, tipo, tipo de dano, é simples?], como em ataques.js
   ataques   os que aparecem primeiro para escolher
   buffs     como em buffs.js (sem as classes)               regras    como em condicoes.js, com a mesma chave do buff
   curas(nível, mod) = o que devolve vida na Arena sem gastar espaço de magia: { key, nome, dano, alvos, alcance, bonus, usos por descanso longo }
   tracos(nível, mod) = [[nível em que ganha, nome, frase]] */
(() => {
  'use strict';
  const proficiencia = (n) => Math.ceil(n / 4) + 1;
  const comMod = (dados, mod) => dados + (mod ? (mod < 0 ? ' - ' : ' + ') + Math.abs(mod) : '');
  const dadosPetisco = (n) => 1 + (n >= 5) + (n >= 11) + (n >= 17);
  const pratoForte = (n) => 2 + (n >= 9) + (n >= 17);
  const dadosPanelada = (n) => (n >= 20 ? 6 : n >= 14 ? 4 : 2);

  const CLASSES = [
    {
      nome: 'Cozinheiro', atributo: 'wis', baseAc: 13,
      sobre: 'Cura, fortalece o grupo e briga com o que tem na cozinha. O atributo principal é Sabedoria.',
      classe: { hitDie: 8, saves: ['con', 'wis'], armadura: ['couro', 11], req: ['wis'], ganha: 'armadura leve, armas simples, frigideira e cutelo' },
      pericias: [2, ['survival', 'medicine'], ['insight', 'medicine', 'nature', 'perception', 'performance', 'persuasion', 'sleight_of_hand', 'survival']],
      kits: ['cook'],
      golpes: [5],
      treino: [['s', 'Cutelo'], ['s', 'Cutelo']],
      armas: [['Frigideira', '1d6', 1.5, 'f', 'concussão', true], ['Cutelo', '1d6', 1.5, 'a', 'cortante', false]],
      ataques: ['Frigideira', 'Cutelo', 'Adaga', 'Machadinha', 'Besta leve'],
      buffs: [
        ['prato-forte', 'Prato forte', 'damage', pratoForte, 10, 'ally', 1.5, 'Mais dano com armas. Cada pessoa aproveita um prato por vez.', 'action'],
        ['prato-leve', 'Prato leve', 'ca', 1, 10, 'ally', 1.5, 'O corpo fica leve e é mais difícil acertar. Cada pessoa aproveita um prato por vez.', 'action'],
        ['tempero-ardido', 'Tempero ardido', 'attack', -2, 1, 'enemy', 6, 'Pimenta nos olhos: se falhar em um teste de Constituição, o inimigo tem -2 para acertar na próxima vez dele.', 'bonus']
      ],
      regras: {
        'prato-forte': { nome: 'Prato forte', valor: true, arma: true, prato: true },
        'prato-leve': { nome: 'Prato leve', ca: 1, prato: true },
        'tempero-ardido': { nome: 'Tempero ardido', acerto: -2, teste: 'constituicao', texto: '-2 no acerto' }
      },
      curas: (n, mod) => [
        { key: 'petisco', nome: 'Petisco', dano: comMod(dadosPetisco(n) + 'd4', mod), alvos: 1, alcance: 1.5, bonus: true, usos: proficiencia(n) },
        ...(n >= 6 ? [{ key: 'panelada', nome: 'Panelada', dano: comMod(dadosPanelada(n) + 'd6', mod), alvos: 6, alcance: 9, bonus: false, usos: n >= 14 ? 2 : 1 }] : [])
      ],
      tracos: (n, mod) => [
        [1, 'Mão na massa', 'Você sabe usar armas simples, cutelo e Utensílios de Cozinheiro. Marque “Sei usar” no kit.'],
        [1, 'Petisco', `Com a ação bônus, cure ${comMod(dadosPetisco(n) + 'd4', mod)} de vida de alguém a até 1,5 m. Você faz isso ${proficiencia(n)} vezes por descanso longo. Mais dados nos níveis 5, 11 e 17.`],
        [2, 'Prato do dia', `Escolha os buffs Prato forte (+${pratoForte(n)} no dano com armas) e Prato leve (+1 na CA). Duram 10 turnos.`],
        [3, 'Tempero ardido', 'Escolha o buff Tempero ardido. Com a ação bônus, atrapalhe o próximo ataque de um inimigo.'],
        [4, 'Melhoria de atributo', 'Some 2 em um atributo ou 1 em dois. De novo nos níveis 8, 12, 16 e 19.'],
        [5, 'Ataque Extra', 'Ataque 2 vezes quando usar a ação de Atacar.'],
        [6, 'Panelada', `Com uma ação, cure ${comMod(dadosPanelada(Math.max(6, n)) + 'd6', mod)} de vida de até 6 pessoas a até 9 m. ${n >= 14 ? 'Você faz isso 2 vezes' : 'Você faz isso 1 vez'} por descanso longo.`],
        [7, 'Estômago de ferro', 'Você sofre metade do dano de veneno e tem vantagem para resistir a ele. Avise o Mestre.'],
        [9, 'Prato caprichado', 'O Prato forte passa a dar +3 no dano.'],
        [10, 'Café da manhã', `Depois do descanso longo, até 6 pessoas ganham ${Math.max(10, n) + Math.max(0, mod)} de PV temporário. Anote na ficha.`],
        [13, 'Faro apurado', 'Você tem vantagem em Percepção e Sobrevivência quando o cheiro ajuda. Avise o Mestre.'],
        [14, 'Panela cheia', 'A Panelada cura 4d6 e pode ser feita 2 vezes por descanso longo.'],
        [15, 'Prova de tudo', 'Veneno não causa mais dano em você nem deixa você envenenado. Avise o Mestre.'],
        [17, 'Prato de chef', 'O Prato forte passa a dar +4 no dano.'],
        [18, 'Comida que limpa', 'Quem come o seu Petisco deixa de estar envenenado. Avise o Mestre.'],
        [20, 'Banquete lendário', 'A Panelada cura 6d6.']
      ]
    }
  ];

  const achar = (nome) => CLASSES.find((c) => c.nome === nome);
  /* os homebrews desta ficha, com o nível em cada um e o modificador do atributo principal */
  const daFicha = (raw) => {
    const R = window.MesaRegras; if (!raw?.abilities || raw.system === 'livre' || raw.livre) return [];
    const s = R.completar(raw);
    return R.classesOf(s).flatMap(({ name, level }) => { const c = achar(name); return c ? [{ c, nivel: level, mod: R.sys(s).mod(s.abilities[c.atributo]) }] : []; });
  };
  /* [{ nome, sobre, nivel, tem: [[nível, nome, frase]], depois: [...] }] */
  const tracos = (raw) => daFicha(raw).map(({ c, nivel, mod }) => {
    const l = c.tracos(nivel, mod);
    return { nome: c.nome, sobre: c.sobre, nivel, tem: l.filter(([n]) => n <= nivel), depois: l.filter(([n]) => n > nivel) };
  });
  /* no formato de MesaMagias.curas; "usos" diz quantas vezes dá para fazer até o descanso longo */
  const curas = (raw) => daFicha(raw).flatMap(({ c, nivel, mod }) => c.curas(nivel, mod).map((x) => ({ id: 'hb-' + x.key, circulo: 0, tempo: '', maior: '', divide: false, lenta: false, ...x })));
  /* { nome da classe: campo }, para os outros arquivos juntarem às listas deles */
  const campo = (k) => Object.fromEntries(CLASSES.map((c) => [c.nome, c[k]]));
  window.MesaHomebrew = { classes: CLASSES, achar, tracos, curas, campo };
})();
