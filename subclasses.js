/* MesArcana · subclasses da ficha D&D 5e (2014)
   Usado por fichas.html (escolher e ler) e por arena.html (contas, curas e leitura). Carrega antes de regras.js.

   Os textos são resumos escritos pelo MesArcana, nunca cópia de livro. As do grupo SRD vêm do System Reference Document 5.1
   (SRD 5.1), de Wizards of the Coast LLC, com a licença Creative Commons Attribution 4.0
   (https://creativecommons.org/licenses/by/4.0/legalcode).

   Na ficha: sheet.multi.sub = { Guerreiro: 'champion' }, uma por classe. O código (key) não pode mudar; nome e frase podem.
   Cada entrada: { key, classe, nome, livro, sobre, tracos(x) = [[nível, nome, frase]] } e, quando existe:
     magias    { nível da classe: [códigos de magias.js] }; com "terrenos", { terreno: { nível: [...] } }
     aprende   true = as magias só entram na lista para aprender; sem ele, estão sempre preparadas
     critico   nível => menor número do d20 que é crítico com arma
     pvNivel   vida a mais por nível nesta classe      caBase   CA sem armadura, antes da Destreza
     curaMais  círculo => vida a mais em magia de cura   curas(x)  como em homebrew.js, com usos por descanso longo
   x = { n: nível na classe, p: proficiência, m(atributo): modificador, cd(atributo): dificuldade } */
(() => {
  'use strict';
  /* nível em que cada classe escolhe a subclasse */
  const ESCOLHE = { 'Bárbaro': 3, Bardo: 3, Bruxo: 1, 'Clérigo': 1, Druida: 2, Feiticeiro: 1, Guerreiro: 3, Ladino: 3, Mago: 2, Monge: 3, Paladino: 3, 'Guardiao (Ranger)': 3 };
  const SRD = 'Livres (SRD 5.1)';
  const sinal = (n) => (n < 0 ? '-' : '+') + Math.abs(n);
  const LISTA = [
    { key: 'berserker', classe: 'Bárbaro', nome: 'Caminho do Furioso', livro: SRD, sobre: 'Luta sem freio: bate mais vezes e não recua.',
      tracos: (x) => [
        [3, 'Frenesi', 'Ao entrar em Fúria, você pode entrar em frenesi. Nos próximos turnos, ataque de perto também com a ação bônus. Quando a Fúria acaba, você ganha 1 nível de exaustão.'],
        [6, 'Fúria cega', 'Em Fúria, você não pode ficar com medo nem enfeitiçado.'],
        [10, 'Presença que assusta', `Com uma ação, assuste alguém a até 9 m. A pessoa testa Sabedoria, CD ${x.cd('cha')}, ou fica com medo até o fim do seu próximo turno.`],
        [14, 'Troco', 'Quando alguém a até 1,5 m causa dano em você, use a reação para atacar essa criatura de perto.']] },
    { key: 'lore', classe: 'Bardo', nome: 'Colégio do Conhecimento', livro: SRD, sobre: 'Sabe de tudo um pouco e usa palavras como arma.',
      tracos: () => [
        [3, 'Mais perícias', 'Marque 3 perícias à sua escolha.'],
        [3, 'Palavras que ferem', 'Quando alguém a até 18 m rola ataque, teste ou dano, use a reação e um dado de Inspiração. Tire o resultado da rolagem da criatura.'],
        [6, 'Segredos de outros', 'Aprenda 2 magias de qualquer classe.'],
        [14, 'Talento sem igual', 'Em um teste seu, gaste um dado de Inspiração e some o resultado.']] },
    { key: 'life', classe: 'Clérigo', nome: 'Domínio da Vida', livro: SRD, sobre: 'O melhor curador do grupo, com armadura pesada.',
      curaMais: (c) => 2 + c,
      magias: { 1: ['bless', 'cure-wounds'], 3: ['lesser-restoration', 'spiritual-weapon'], 5: ['beacon-of-hope', 'revivify'], 7: ['death-ward', 'guardian-of-faith'], 9: ['mass-cure-wounds', 'raise-dead'] },
      tracos: (x) => [
        [1, 'Armadura pesada', 'Você sabe usar armadura pesada.'],
        [1, 'Discípulo da vida', 'Suas magias de cura de 1º círculo ou maior curam 2 + o círculo a mais. A Arena já soma.'],
        [2, 'Preservar a vida', `Com uma ação e um uso de Canalizar Divindade, divida ${5 * Math.max(2, x.n)} de cura entre quem está a até 9 m. Ninguém passa da metade da vida.`],
        [6, 'Curador abençoado', 'Quando sua magia cura outra pessoa, você recupera 2 + o círculo da magia.'],
        [8, 'Golpe divino', `Uma vez por turno, sua arma causa mais ${x.n >= 14 ? 2 : 1}d8 radiante. No nível 14 são 2d8.`],
        [17, 'Cura suprema', 'Suas curas valem o máximo dos dados, sem rolar.']] },
    { key: 'land', classe: 'Druida', nome: 'Círculo da Terra', livro: SRD, sobre: 'Guarda a magia antiga de um terreno.',
      terrenos: {
        'Ártico': { 3: ['hold-person', 'spike-growth'], 5: ['sleet-storm', 'slow'], 7: ['freedom-of-movement', 'ice-storm'], 9: ['commune-with-nature', 'cone-of-cold'] },
        Costa: { 3: ['mirror-image', 'misty-step'], 5: ['water-breathing', 'water-walk'], 7: ['control-water', 'freedom-of-movement'], 9: ['conjure-elemental', 'scrying'] },
        Deserto: { 3: ['blur', 'silence'], 5: ['create-food-and-water', 'protection-from-energy'], 7: ['blight', 'hallucinatory-terrain'], 9: ['insect-plague', 'wall-of-stone'] },
        Floresta: { 3: ['barkskin', 'spider-climb'], 5: ['call-lightning', 'plant-growth'], 7: ['divination', 'freedom-of-movement'], 9: ['commune-with-nature', 'tree-stride'] },
        Montanha: { 3: ['spider-climb', 'spike-growth'], 5: ['lightning-bolt', 'meld-into-stone'], 7: ['stone-shape', 'stoneskin'], 9: ['passwall', 'wall-of-stone'] },
        Planície: { 3: ['invisibility', 'pass-without-trace'], 5: ['daylight', 'haste'], 7: ['divination', 'freedom-of-movement'], 9: ['dream', 'insect-plague'] },
        'Pântano': { 3: ['darkness', 'acid-arrow'], 5: ['water-walk', 'stinking-cloud'], 7: ['freedom-of-movement', 'locate-creature'], 9: ['insect-plague', 'scrying'] },
        Subterrâneo: { 3: ['spider-climb', 'web'], 5: ['gaseous-form', 'stinking-cloud'], 7: ['greater-invisibility', 'stone-shape'], 9: ['cloudkill', 'insect-plague'] }
      },
      tracos: (x) => [
        [2, 'Mais um truque', 'Aprenda mais 1 truque de Druida.'],
        [2, 'Recuperação natural', `Uma vez por dia, em um descanso curto, recupere espaços de magia que somem até ${Math.ceil(Math.max(2, x.n) / 2)} círculos. Nenhum pode ser de 6º ou maior.`],
        [3, 'Magias do círculo', 'Escolha um terreno. As magias dele ficam sempre preparadas.'],
        [6, 'Passo da terra', 'Terreno difícil sem magia não gasta movimento a mais, e plantas comuns não atrapalham você. Vantagem contra plantas mágicas que prendem.'],
        [10, 'Proteção da natureza', 'Veneno e doença não afetam você. Elementais e fadas não conseguem enfeitiçar nem assustar você.'],
        [14, 'Santuário da natureza', `Animais e plantas que querem atacar você testam Sabedoria, CD ${x.cd('wis')}. Se falharem, escolhem outro alvo.`]] },
    { key: 'champion', classe: 'Guerreiro', nome: 'Campeão', livro: SRD, sobre: 'Simples e forte: acerta mais críticos.',
      critico: (n) => (n >= 15 ? 18 : n >= 3 ? 19 : 20),
      tracos: (x) => [
        [3, 'Crítico melhor', 'Seus ataques com arma são críticos com 19 ou 20. A Arena já usa.'],
        [7, 'Atleta notável', `Some ${Math.ceil(x.p / 2)} nos testes de Força, Destreza e Constituição em que você não tem proficiência. Seu salto com corrida também aumenta.`],
        [10, 'Mais um estilo', 'Escolha outro Estilo de Luta.'],
        [15, 'Crítico superior', 'Seus ataques com arma são críticos com 18, 19 ou 20.'],
        [18, 'Sobrevivente', `No começo do turno, com metade da vida ou menos e pelo menos 1, recupere ${Math.max(0, 5 + x.m('con'))} de vida.`]] },
    { key: 'open-hand', classe: 'Monge', nome: 'Caminho da Mão Aberta', livro: SRD, sobre: 'Mestre da luta sem armas: derruba, empurra e se cura.',
      curas: (x) => (x.n >= 6 ? [{ key: 'inteireza', nome: 'Corpo inteiro', dano: String(3 * x.n), alvos: 1, alcance: 0, bonus: false, usos: 1 }] : []),
      tracos: (x) => [
        [3, 'Técnica da mão aberta', `Quando acerta com a Rajada de Golpes, escolha: derrubar (Destreza, CD ${x.cd('wis')}), empurrar até 4,5 m (Força, CD ${x.cd('wis')}) ou tirar a reação até o fim do seu próximo turno.`],
        [6, 'Corpo inteiro', `Com uma ação, recupere ${3 * Math.max(6, x.n)} de vida, 1 vez por descanso longo. Aparece nas curas da Arena.`],
        [11, 'Tranquilidade', `Depois do descanso longo, você fica sob o efeito de Santuário até atacar. CD ${x.cd('wis')}.`],
        [17, 'Palma vibrante', `Ao acertar sem arma, gaste 3 de ki. Dias depois, com uma ação, o alvo testa Constituição, CD ${x.cd('wis')}: cai a 0 de vida se falhar, ou sofre 10d10 necrótico se passar.`]] },
    { key: 'devotion', classe: 'Paladino', nome: 'Juramento de Devoção', livro: SRD, sobre: 'O cavaleiro honrado, contra mortos-vivos e demônios.',
      magias: { 3: ['protection-from-evil-and-good', 'sanctuary'], 5: ['lesser-restoration', 'zone-of-truth'], 9: ['beacon-of-hope', 'dispel-magic'], 13: ['freedom-of-movement', 'guardian-of-faith'], 17: ['commune', 'flame-strike'] },
      tracos: (x) => [
        [3, 'Arma sagrada', `Canalizar Divindade: por 1 minuto, some ${sinal(Math.max(1, x.m('cha')))} para acertar com a arma. Escolha o buff Arma sagrada.`],
        [3, 'Expulsar o profano', `Canalizar Divindade: mortos-vivos e demônios a até 9 m testam Sabedoria, CD ${x.cd('cha')}, ou fogem por 1 minuto.`],
        [7, 'Aura de devoção', `Você e aliados a até ${x.n >= 18 ? 9 : 3} m não podem ser enfeitiçados. No nível 18 a aura chega a 9 m.`],
        [15, 'Espírito puro', 'Você fica sempre sob o efeito de Proteção contra o bem e o mal.'],
        [20, 'Luz sagrada', 'Uma vez por descanso longo, brilhe por 1 minuto. Inimigos que começam o turno a até 9 m sofrem 10 radiante, e você tem vantagem contra magias de demônios e mortos-vivos.']] },
    { key: 'hunter', classe: 'Guardiao (Ranger)', nome: 'Caçador', livro: SRD, sobre: 'Escolhe técnicas para cada tipo de presa.',
      tracos: () => [
        [3, 'Presa do caçador', 'Escolha 1: mais 1d8 de dano por turno em quem já está ferido; reação para atacar criatura Grande ou maior que atacou você de perto; ou mais um ataque por turno em outro alvo ao lado do primeiro.'],
        [7, 'Tática de defesa', 'Escolha 1: ataques de oportunidade têm desvantagem contra você; +4 na CA contra os outros ataques de quem já acertou você no turno; ou vantagem contra medo.'],
        [11, 'Ataque múltiplo', 'Escolha 1: com uma ação, atire em todos a até 3 m de um ponto, ou ataque de perto todos a até 1,5 m.'],
        [15, 'Defesa superior', 'Escolha 1: não sofrer nada quando passa em Destreza contra dano de área, e metade se falhar; fazer quem errou você atacar outra criatura; ou reação para sofrer metade do dano.']] },
    { key: 'thief', classe: 'Ladino', nome: 'Ladrão', livro: SRD, sobre: 'Mãos rápidas, pés leves e itens de todo tipo.',
      tracos: (x) => [
        [3, 'Mãos rápidas', 'Com a ação bônus da Ação Ardilosa, você também pode bater carteira, usar Ferramentas de Ladrão ou usar um objeto.'],
        [3, 'Andar de telhado', `Escalar não gasta movimento a mais, e seu salto com corrida aumenta ${(0.3 * Math.max(0, x.m('dex'))).toLocaleString('pt-BR')} m.`],
        [9, 'Furtividade suprema', 'Vantagem em Furtividade se você andar até metade do deslocamento no turno.'],
        [13, 'Usar item mágico', 'Você usa itens mágicos mesmo que eles peçam outra classe, raça ou nível.'],
        [17, 'Reflexos de ladrão', 'Na primeira rodada do combate, você joga 2 vezes: na sua iniciativa e na sua iniciativa menos 10.']] },
    { key: 'draconic', classe: 'Feiticeiro', nome: 'Linhagem Dracônica', livro: SRD, sobre: 'Sangue de dragão: pele dura, mais vida e, no fim, asas.',
      pvNivel: 1, caBase: 13,
      tracos: (x) => [
        [1, 'Ancestral dragão', 'Escolha um tipo de dragão e o dano dele. Você fala Dracônico e soma a proficiência em dobro nos testes de Carisma com dragões.'],
        [1, 'Resistência dracônica', 'Você tem 1 de vida a mais por nível de Feiticeiro. Sem armadura, sua CA é 13 + Destreza. A ficha já conta.'],
        [6, 'Afinidade elemental', `Magias com o dano do seu dragão causam ${sinal(x.m('cha'))} em uma rolagem. Por 1 ponto de feitiçaria, você sofre metade desse dano por 1 hora.`],
        [14, 'Asas de dragão', 'Com a ação bônus, crie asas e voe com o seu deslocamento. Não funciona com armadura que não foi feita para isso.'],
        [18, 'Presença de dragão', `Com uma ação e 5 pontos de feitiçaria, crie uma aura de 18 m por 1 minuto. Inimigos testam Sabedoria, CD ${x.cd('cha')}, ou ficam encantados ou com medo, como você escolher.`]] },
    { key: 'fiend', classe: 'Bruxo', nome: 'Patrono Ínfero', livro: SRD, sobre: 'Um pacto com um demônio: fogo e vida roubada.', aprende: true,
      magias: { 1: ['burning-hands', 'command'], 3: ['blindness-deafness', 'scorching-ray'], 5: ['fireball', 'stinking-cloud'], 7: ['fire-shield', 'wall-of-fire'], 9: ['flame-strike', 'hallow'] },
      tracos: (x) => [
        [1, 'Bênção sombria', `Quando você leva um inimigo a 0 de vida, ganhe ${Math.max(1, x.m('cha') + x.n)} de vida temporária.`],
        [6, 'Sorte sombria', 'Uma vez por descanso curto ou longo, some 1d10 em um teste ou resistência seu.'],
        [10, 'Couro de demônio', 'Depois de um descanso, escolha um tipo de dano e sofra metade dele. Arma mágica ou de prata ignora isso.'],
        [14, 'Passeio no inferno', 'Uma vez por descanso longo, ao acertar um ataque, mande o alvo para os planos inferiores até o fim do seu próximo turno. Se não for demônio, ele volta com 10d10 de dano psíquico.']] },
    { key: 'evocation', classe: 'Mago', nome: 'Escola de Evocação', livro: SRD, sobre: 'Explosões grandes que não machucam os amigos.',
      tracos: (x) => [
        [2, 'Estudioso da evocação', 'Copiar magias de evocação para o grimório custa metade do ouro e do tempo.'],
        [2, 'Moldar magias', 'Na sua magia de evocação, escolha até 1 + o círculo dela em criaturas. Elas passam no teste e não sofrem dano.'],
        [6, 'Truque potente', 'Quem passa no teste contra o seu truque de dano ainda sofre metade.'],
        [10, 'Evocação forte', `Some ${sinal(x.m('int'))} em uma rolagem de dano das suas magias de evocação.`],
        [14, 'Sobrecarga', 'Uma magia de até 5º círculo causa o dano máximo. A primeira vez é de graça; depois, até o descanso longo, você sofre dano necrótico que aumenta a cada uso.']] }
  ];

  const porKey = new Map(LISTA.map((s) => [s.key, s]));
  const da = (classe) => LISTA.filter((s) => s.classe === classe);
  const nivelDe = (classe) => ESCOLHE[classe] || 0;
  /* o que fica gravado: só código que existe e é daquela classe */
  const limpar = (raw) => Object.fromEntries(Object.entries(raw && typeof raw === 'object' ? raw : {}).filter(([c, k]) => porKey.get(k)?.classe === c));
  /* a subclasse em uma classe, se o nível já deixa */
  const em = (sheet, classe, nivel) => { const s = porKey.get(sheet?.multi?.sub?.[classe]); return s?.classe === classe && nivel >= nivelDe(classe) ? s : null; };
  /* as subclasses desta ficha: [{ s, x }] */
  function daFicha(raw) {
    const R = window.MesaRegras; if (!raw?.abilities || raw.system === 'livre' || raw.livre || !raw.multi?.sub) return [];
    const f = R.completar(raw), S = R.sys(f), m = (k) => S.mod(f.abilities[k]), p = S.profBonus(f.level);
    return R.classesOf(f).flatMap(({ name, level }) => { const s = em(f, name, level); return s ? [{ s, x: { n: level, p, m, cd: (k) => 8 + p + m(k) } }] : []; });
  }
  /* mesmo formato de MesaHomebrew.tracos */
  const tracos = (raw) => daFicha(raw).map(({ s, x }) => { const l = s.tracos(x); return { key: s.key, classe: s.classe, nome: s.nome, sobre: s.sobre, nivel: x.n, tem: l.filter(([n]) => n <= x.n), depois: l.filter(([n]) => n > x.n) }; });
  const curas = (raw) => daFicha(raw).flatMap(({ s, x }) => (s.curas ? s.curas(x) : []).map((c) => ({ id: 'sub-' + c.key, circulo: 0, tempo: '', maior: '', divide: false, lenta: false, ...c })));
  const curaMais = (raw, circulo) => (circulo ? daFicha(raw).reduce((n, { s }) => n + (s.curaMais?.(circulo) || 0), 0) : 0);
  const critico = (raw) => Math.min(20, ...daFicha(raw).map(({ s, x }) => s.critico?.(x.n) || 20));
  /* códigos das magias que o nível já dá; terreno só para quem escolhe um */
  const magias = (key, nivel, terreno) => { const s = porKey.get(key), l = s?.terrenos ? s.terrenos[terreno] : s?.magias; return Object.entries(l || {}).filter(([n]) => n <= nivel).flatMap(([, k]) => k); };
  window.MesaSubclasses = { lista: LISTA, porKey, da, nivelDe, limpar, em, tracos, curas, curaMais, critico, magias };
})();
