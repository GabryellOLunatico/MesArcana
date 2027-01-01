/* MesArcana · subclasses da ficha D&D 5e (2014)
   Usado por fichas.html (escolher e ler) e por arena.html (contas, curas e leitura). Carrega antes de regras.js.

   Os textos são resumos escritos pelo MesArcana, nunca cópia de livro. As do grupo SRD vêm do System Reference Document 5.1
   (SRD 5.1), de Wizards of the Coast LLC, com a licença Creative Commons Attribution 4.0
   (https://creativecommons.org/licenses/by/4.0/legalcode).

   Na ficha: sheet.multi.sub = { Guerreiro: 'champion' }, uma por classe. O código (key) não pode mudar; nome e frase podem.
   Cada entrada: { key, classe, nome, livro, sobre, tracos(x) = [[nível, nome, frase]] } e, quando existe:
     magias    { nível da classe: [códigos de magias.js] }; com "terrenos", { terreno: { nível: [...] } }
     aprende   true = as magias só entram na lista para aprender; sem ele, estão sempre preparadas
     fora      { nível: [nomes] } das magias que o livro dá e magias.js não tem, por não estarem no SRD
     arcano    true = dá magia a uma classe que não tem (entra em multi.arcane)
     golpes    níveis em que ganha mais um ataque por ação     marciais  true = ensina as armas marciais
     critico   nível => menor número do d20 que é crítico com arma
     pvNivel   vida a mais por nível nesta classe      caBase   CA sem armadura, antes da Destreza
     curaMais  círculo => vida a mais em magia de cura   curas(x)  como em homebrew.js, com usos por descanso longo
   x = { n: nível na classe, p: proficiência, m(atributo): modificador, cd(atributo): dificuldade } */
(() => {
  'use strict';
  /* nível em que cada classe escolhe a subclasse */
  const ESCOLHE = { 'Bárbaro': 3, Bardo: 3, Bruxo: 1, 'Clérigo': 1, Druida: 2, Feiticeiro: 1, Guerreiro: 3, Ladino: 3, Mago: 2, Monge: 3, Paladino: 3, 'Guardiao (Ranger)': 3 };
  const SRD = 'Livres (SRD 5.1)', PHB = 'Livro do Jogador';
  const sinal = (n) => (n < 0 ? '-' : '+') + Math.abs(n);
  const vezes = (m) => (m > 1 ? m + ' vezes' : '1 vez');
  const copia = (escola) => `Copiar magias de ${escola} para o grimório custa metade do ouro e do tempo.`;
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
        [14, 'Sobrecarga', 'Uma magia de até 5º círculo causa o dano máximo. A primeira vez é de graça; depois, até o descanso longo, você sofre dano necrótico que aumenta a cada uso.']] },

    /* ── Livro do Jogador de 2014, fora do SRD: resumos do MesArcana, sem nada copiado ── */
    { key: 'totem', classe: 'Bárbaro', nome: 'Caminho do Guerreiro Totêmico', livro: PHB, sobre: 'Um espírito animal guia a sua Fúria.',
      tracos: () => [
        [3, 'Amigo dos bichos', 'Você conjura Falar com animais e Sentidos da besta, só como ritual.'],
        [3, 'Totem', 'Escolha 1, que vale na Fúria. Urso: metade de todo dano, menos psíquico. Águia: Disparada com a ação bônus, e ataques de oportunidade contra você têm desvantagem. Lobo: aliados têm vantagem de perto contra inimigos a até 1,5 m de você.'],
        [6, 'Aspecto do animal', 'Escolha 1. Urso: carrega o dobro e tem vantagem para empurrar, puxar, erguer e quebrar. Águia: enxerga bem a mais de 1 km e percebe normalmente na penumbra. Lobo: rastreia andando rápido e se esconde andando normal.'],
        [10, 'Conversa com espíritos', 'Você conjura Comunhão com a natureza, só como ritual.'],
        [14, 'Laço com o totem', 'Escolha 1, que vale na Fúria. Urso: inimigos ao seu lado têm desvantagem para atacar outra pessoa. Águia: você voa no seu turno, e cai se terminar no ar. Lobo: ao acertar de perto, derrube com a ação bônus alguém Grande ou menor.']] },
    { key: 'valor', classe: 'Bardo', nome: 'Colégio da Bravura', livro: PHB, sobre: 'O bardo que canta a batalha de dentro dela.', golpes: [6], marciais: true,
      tracos: () => [
        [3, 'Treino de guerra', 'Você sabe usar armadura média, escudo e armas marciais. A ficha já conta as armas.'],
        [3, 'Inspiração de combate', 'Quem tem o seu dado de Inspiração também pode somá-lo ao dano de uma arma ou, com a reação, à CA contra um ataque.'],
        [6, 'Ataque Extra', 'Ataque 2 vezes quando usar a ação de Atacar. A Arena já conta.'],
        [14, 'Magia e espada', 'Depois de conjurar uma magia de Bardo com a ação, ataque com arma usando a ação bônus.']] },
    { key: 'knowledge', classe: 'Clérigo', nome: 'Domínio do Conhecimento', livro: PHB, sobre: 'Estuda segredos e lê pensamentos.',
      magias: { 1: ['command', 'identify'], 3: ['augury', 'suggestion'], 5: ['nondetection', 'speak-with-dead'], 7: ['arcane-eye', 'confusion'], 9: ['legend-lore', 'scrying'] },
      tracos: (x) => [
        [1, 'Bênção do saber', 'Aprenda 2 idiomas e 2 perícias entre Arcanismo, História, Natureza e Religião. Nessas perícias, sua proficiência vale em dobro.'],
        [2, 'Saber antigo', 'Canalizar Divindade: por 10 minutos, você é proficiente em uma perícia ou ferramenta.'],
        [6, 'Ler a mente', `Canalizar Divindade: alguém a até 18 m testa Sabedoria, CD ${x.cd('wis')}. Se falhar, você lê o que a pessoa pensa por 1 minuto e pode conjurar Sugestão nela, sem gastar espaço e sem teste.`],
        [8, 'Truque forte', `Some ${sinal(x.m('wis'))} ao dano dos seus truques de Clérigo.`],
        [17, 'Ver o passado', 'Medite e veja cenas do passado de um objeto na sua mão ou do lugar em volta. 1 vez por descanso curto ou longo.']] },
    { key: 'light', classe: 'Clérigo', nome: 'Domínio da Luz', livro: PHB, sobre: 'Fogo e clarão contra a escuridão.',
      magias: { 1: ['burning-hands', 'faerie-fire'], 3: ['flaming-sphere', 'scorching-ray'], 5: ['daylight', 'fireball'], 7: ['guardian-of-faith', 'wall-of-fire'], 9: ['flame-strike', 'scrying'] },
      tracos: (x) => [
        [1, 'Mais um truque', 'Você aprende o truque Luz.'],
        [1, 'Clarão protetor', `Quando alguém que você vê a até 9 m ataca você, use a reação para dar desvantagem. ${vezes(x.m('wis'))} por descanso longo. Quem não pode ser cegado ignora.`],
        [2, 'Brilho da aurora', `Canalizar Divindade: a luz apaga escuridão mágica a até 9 m. Inimigos testam Constituição, CD ${x.cd('wis')}, e sofrem 2d10 + ${Math.max(2, x.n)} radiante, ou metade se passarem.`],
        [6, 'Clarão para todos', 'O Clarão protetor também defende outra pessoa a até 9 m.'],
        [8, 'Truque forte', `Some ${sinal(x.m('wis'))} ao dano dos seus truques de Clérigo.`],
        [17, 'Coroa de luz', 'Com uma ação, brilhe por 1 minuto. Inimigos a até 18 m têm desvantagem para resistir a magias de fogo ou radiantes.']] },
    { key: 'nature', classe: 'Clérigo', nome: 'Domínio da Natureza', livro: PHB, sobre: 'O sacerdote das matas e dos bichos.',
      magias: { 1: ['animal-friendship', 'speak-with-animals'], 3: ['barkskin', 'spike-growth'], 5: ['plant-growth', 'wind-wall'], 7: ['dominate-beast'], 9: ['insect-plague', 'tree-stride'] }, fora: { 7: ['Vinha que agarra'] },
      tracos: (x) => [
        [1, 'Aprendiz da natureza', 'Você sabe usar armadura pesada e aprende 1 truque de Druida e 1 perícia: Adestrar Animais, Natureza ou Sobrevivência.'],
        [2, 'Encantar bichos e plantas', `Canalizar Divindade: animais e plantas a até 9 m testam Sabedoria, CD ${x.cd('wis')}, ou ficam seus amigos por 1 minuto ou até sofrerem dano.`],
        [6, 'Amortecer elementos', 'Quando você ou alguém a até 9 m sofre dano de ácido, frio, fogo, raio ou trovão, use a reação para cortar esse dano pela metade.'],
        [8, 'Golpe divino', `Uma vez por turno, sua arma causa mais ${x.n >= 14 ? 2 : 1}d8 de frio, fogo ou raio. No nível 14 são 2d8.`],
        [17, 'Senhor da natureza', 'Com a ação bônus, dê ordens aos animais e plantas que você encantou.']] },
    { key: 'tempest', classe: 'Clérigo', nome: 'Domínio da Tempestade', livro: PHB, sobre: 'Raio e trovão em armadura pesada.', marciais: true,
      magias: { 1: ['fog-cloud', 'thunderwave'], 3: ['gust-of-wind', 'shatter'], 5: ['call-lightning', 'sleet-storm'], 7: ['control-water', 'ice-storm'], 9: ['insect-plague'] }, fora: { 9: ['Onda destrutiva'] },
      tracos: (x) => [
        [1, 'Treino de guerra', 'Você sabe usar armas marciais e armadura pesada. A ficha já conta as armas.'],
        [1, 'Fúria da tempestade', `Quando alguém a até 1,5 m acerta você, use a reação: 2d8 de raio ou trovão, ou metade se passar em Destreza, CD ${x.cd('wis')}. ${vezes(x.m('wis'))} por descanso longo.`],
        [2, 'Ira destruidora', 'Canalizar Divindade: um dano seu de raio ou trovão vale o máximo dos dados.'],
        [6, 'Raio que empurra', 'Quando você causa dano de raio em alguém Grande ou menor, pode empurrar até 3 m.'],
        [8, 'Golpe divino', `Uma vez por turno, sua arma causa mais ${x.n >= 14 ? 2 : 1}d8 de trovão. No nível 14 são 2d8.`],
        [17, 'Filho da tempestade', 'Ao ar livre, você voa com o seu deslocamento.']] },
    { key: 'trickery', classe: 'Clérigo', nome: 'Domínio da Trapaça', livro: PHB, sobre: 'Sombras, disfarces e cópias de si.',
      magias: { 1: ['charm-person', 'disguise-self'], 3: ['mirror-image', 'pass-without-trace'], 5: ['blink', 'dispel-magic'], 7: ['dimension-door', 'polymorph'], 9: ['dominate-person', 'modify-memory'] },
      tracos: (x) => [
        [1, 'Bênção do trapaceiro', 'Com uma ação, toque outra pessoa. Por 1 hora, ela tem vantagem em Furtividade.'],
        [2, 'Cópia ilusória', 'Canalizar Divindade: crie uma cópia sua a até 9 m, por 1 minuto, com concentração. Mova a cópia 9 m com a ação bônus e conjure de onde ela está. Com você e ela ao lado do alvo, seus ataques têm vantagem.'],
        [6, 'Manto de sombras', 'Canalizar Divindade: fique invisível até o fim do próximo turno, ou até atacar ou conjurar.'],
        [8, 'Golpe divino', `Uma vez por turno, sua arma causa mais ${x.n >= 14 ? 2 : 1}d8 de veneno. No nível 14 são 2d8.`],
        [17, 'Quatro cópias', 'A Cópia ilusória cria até 4 cópias, e a ação bônus move todas.']] },
    { key: 'war', classe: 'Clérigo', nome: 'Domínio da Guerra', livro: PHB, sobre: 'A fé na ponta da espada.', marciais: true,
      magias: { 1: ['divine-favor', 'shield-of-faith'], 3: ['magic-weapon', 'spiritual-weapon'], 5: ['spirit-guardians'], 7: ['freedom-of-movement', 'stoneskin'], 9: ['flame-strike', 'hold-monster'] }, fora: { 5: ['Manto do cruzado'] },
      tracos: (x) => [
        [1, 'Treino de guerra', 'Você sabe usar armas marciais e armadura pesada. A ficha já conta as armas.'],
        [1, 'Sacerdote da guerra', `Quando você usa a ação de Atacar, ataque mais uma vez com a ação bônus. ${vezes(x.m('wis'))} por descanso longo.`],
        [2, 'Golpe guiado', 'Canalizar Divindade: some 10 em um ataque seu, depois de ver o dado e antes de saber se acertou.'],
        [6, 'Bênção do deus da guerra', 'Canalizar Divindade: com a reação, some 10 no ataque de alguém a até 9 m.'],
        [8, 'Golpe divino', `Uma vez por turno, sua arma causa mais ${x.n >= 14 ? 2 : 1}d8 do dano dela. No nível 14 são 2d8.`],
        [17, 'Corpo de batalha', 'Você sofre metade do dano de corte, perfuração e concussão de armas sem magia.']] },
    { key: 'moon', classe: 'Druida', nome: 'Círculo da Lua', livro: PHB, sobre: 'Luta na forma de feras cada vez maiores.',
      tracos: (x) => [
        [2, 'Forma de combate', 'Use a Forma Selvagem com a ação bônus. Transformado, gaste um espaço de magia com a ação bônus e recupere 1d8 de vida por círculo dele.'],
        [2, 'Formas do círculo', `Você vira animais de ND até ${x.n >= 6 ? Math.floor(x.n / 3) : 1}. A partir do nível 6, o limite é o nível de Druida dividido por 3.`],
        [6, 'Ataque primitivo', 'Transformado, seus ataques contam como mágicos.'],
        [10, 'Forma elemental', 'Gaste 2 usos de Forma Selvagem para virar um elemental do ar, da água, do fogo ou da terra.'],
        [14, 'Mil formas', 'Você conjura Alterar-se quando quiser, sem gastar espaço.']] },
    { key: 'battle-master', classe: 'Guerreiro', nome: 'Mestre de Batalha', livro: PHB, sobre: 'Vence com técnica: manobras e dados de superioridade.',
      tracos: (x) => [
        [3, 'Superioridade em combate', `Você conhece ${x.n >= 15 ? 9 : x.n >= 10 ? 7 : x.n >= 7 ? 5 : 3} manobras e tem ${x.n >= 15 ? 6 : x.n >= 7 ? 5 : 4} dados d${x.n >= 18 ? 12 : x.n >= 10 ? 10 : 8}. Cada manobra gasta 1, e todos voltam no descanso curto. Quando a manobra pede teste, a CD é ${Math.max(x.cd('str'), x.cd('dex'))}.`],
        [3, 'Aprendiz da guerra', 'Você sabe usar 1 ferramenta de artesão.'],
        [7, 'Conhecer o inimigo', 'Observe alguém por 1 minuto fora do combate. O Mestre diz se a pessoa é melhor, igual ou pior que você em 2 pontos, como Força, CA ou vida.'],
        [10, 'Superioridade melhor', 'Seus dados viram d10. No nível 18, viram d12.'],
        [15, 'Implacável', 'Se você rola iniciativa sem nenhum dado de superioridade, recupera 1.']] },
    { key: 'eldritch-knight', classe: 'Guerreiro', nome: 'Cavaleiro Arcano', livro: PHB, sobre: 'Espada em uma mão e magia de Mago na outra.', arcano: true,
      tracos: () => [
        [3, 'Magias de Mago', 'Você conjura com Inteligência. Começa com 2 truques e 3 magias, quase sempre de abjuração ou evocação. A ficha já mostra os espaços.'],
        [3, 'Arma ligada', 'Ligue até 2 armas a você com um ritual de 1 hora. Ninguém desarma você delas, e a ação bônus traz a arma para a sua mão.'],
        [7, 'Magia de guerra', 'Depois de usar a ação em um truque, ataque com arma usando a ação bônus.'],
        [10, 'Golpe arcano', 'Quem você acerta com arma tem desvantagem na próxima resistência contra magia sua, até o fim do seu próximo turno.'],
        [15, 'Investida arcana', 'Ao usar Surto de Ação, teletransporte-se até 9 m.'],
        [18, 'Magia de guerra maior', 'Depois de usar a ação em uma magia, ataque com arma usando a ação bônus.']] },
    { key: 'shadow', classe: 'Monge', nome: 'Caminho da Sombra', livro: PHB, sobre: 'O ninja: some em um canto escuro e aparece em outro.',
      tracos: () => [
        [3, 'Artes da sombra', 'Por 2 de ki, conjure Escuridão, Visão no escuro, Passos sem pegadas ou Silêncio. Você também aprende o truque Ilusão menor.'],
        [6, 'Passo da sombra', 'Na penumbra ou no escuro, use a ação bônus para ir a outro ponto escuro a até 18 m. Seu próximo ataque de perto no turno tem vantagem.'],
        [11, 'Manto de sombra', 'Na penumbra ou no escuro, use uma ação para ficar invisível até atacar, conjurar ou entrar na luz.'],
        [17, 'Oportunista', 'Quando outra pessoa acerta alguém a até 1,5 m de você, use a reação para atacar esse alvo de perto.']] },
    { key: 'four-elements', classe: 'Monge', nome: 'Caminho dos Quatro Elementos', livro: PHB, sobre: 'Molda fogo, água, terra e ar com o ki.',
      tracos: (x) => [
        [3, 'Discípulo dos elementos', `Você faz pequenos efeitos com os elementos e escolhe 1 disciplina. ${x.n >= 5 ? `Pode gastar até ${x.n >= 17 ? 6 : x.n >= 13 ? 5 : x.n >= 9 ? 4 : 3} de ki em cada magia das disciplinas` : 'A partir do nível 5, pode gastar mais ki para deixar a magia mais forte'}. CD ${x.cd('wis')}.`],
        [6, 'Segunda disciplina', 'Aprenda mais 1 disciplina. A cada escolha, você também pode trocar uma antiga.'],
        [11, 'Terceira disciplina', 'Aprenda mais 1 disciplina.'],
        [17, 'Quarta disciplina', 'Aprenda mais 1 disciplina.']] },
    { key: 'ancients', classe: 'Paladino', nome: 'Juramento dos Anciões', livro: PHB, sobre: 'Defende a vida, a luz e as florestas.',
      magias: { 3: ['speak-with-animals'], 5: ['misty-step', 'moonbeam'], 9: ['plant-growth', 'protection-from-energy'], 13: ['ice-storm', 'stoneskin'], 17: ['commune-with-nature', 'tree-stride'] }, fora: { 3: ['Golpe enredante'] },
      tracos: (x) => [
        [3, 'Ira da natureza', `Canalizar Divindade: vinhas prendem alguém a até 3 m. O alvo testa Força ou Destreza, CD ${x.cd('cha')}, e repete no fim de cada turno.`],
        [3, 'Expulsar os infiéis', `Canalizar Divindade: fadas e demônios a até 9 m testam Sabedoria, CD ${x.cd('cha')}, ou fogem por 1 minuto.`],
        [7, 'Aura de proteção mágica', `Você e aliados a até ${x.n >= 18 ? 9 : 3} m sofrem metade do dano de magias. No nível 18 a aura chega a 9 m.`],
        [15, 'Sentinela imortal', 'Uma vez por descanso longo, quando cairia a 0 de vida, você fica com 1. A velhice também não enfraquece você.'],
        [20, 'Campeão ancião', 'Uma vez por descanso longo, por 1 minuto: recupere 10 de vida no começo do turno, conjure magias de Paladino com a ação bônus, e inimigos a até 3 m têm desvantagem contra suas magias e Canalizar Divindade.']] },
    { key: 'vengeance', classe: 'Paladino', nome: 'Juramento de Vingança', livro: PHB, sobre: 'Escolhe um culpado e não solta mais.',
      magias: { 3: ['bane', 'hunters-mark'], 5: ['hold-person', 'misty-step'], 9: ['haste', 'protection-from-energy'], 13: ['banishment', 'dimension-door'], 17: ['hold-monster', 'scrying'] },
      tracos: (x) => [
        [3, 'Condenar inimigo', `Canalizar Divindade: alguém a até 18 m testa Sabedoria, CD ${x.cd('cha')}. Se falhar, fica com medo e não anda por 1 minuto ou até sofrer dano. Se passar, anda metade. Demônios e mortos-vivos têm desvantagem.`],
        [3, 'Voto de inimizade', 'Canalizar Divindade: com a ação bônus, escolha alguém a até 3 m. Por 1 minuto, seus ataques contra essa criatura têm vantagem.'],
        [7, 'Vingador incansável', 'Ao acertar um ataque de oportunidade, ande até metade do deslocamento, sem provocar outros.'],
        [15, 'Alma de vingança', 'Quando a criatura do seu Voto ataca, use a reação para atacar de perto essa criatura.'],
        [20, 'Anjo vingador', `Uma vez por descanso longo, por 1 hora: voe 18 m e crie uma aura de 9 m. Inimigos testam Sabedoria, CD ${x.cd('cha')}, ou ficam com medo, e ataques contra eles têm vantagem.`]] },
    { key: 'beast-master', classe: 'Guardiao (Ranger)', nome: 'Mestre das Feras', livro: PHB, sobre: 'Luta ao lado de um companheiro animal.',
      tracos: (x) => [
        [3, 'Companheiro animal', `Um animal Médio ou menor, de ND até 1/4, luta com você. Ele soma ${x.p} na CA, nos ataques, no dano e no que sabe fazer, e tem ${4 * Math.max(3, x.n)} de vida, ou a dele, se for maior. Ele anda sozinho; para atacar, gaste a sua ação.`],
        [7, 'Treino especial', 'Quando o companheiro não ataca, use a ação bônus para ele correr, desengajar, esquivar ou ajudar.'],
        [11, 'Fúria bestial', 'Quando você manda atacar, o companheiro ataca 2 vezes.'],
        [15, 'Magia dividida', 'A magia que você conjura em si também vale para o companheiro a até 9 m.']] },
    { key: 'assassin', classe: 'Ladino', nome: 'Assassino', livro: PHB, sobre: 'O primeiro golpe costuma ser o último.',
      tracos: (x) => [
        [3, 'Ferramentas do ofício', 'Você sabe usar Kit de Disfarce e Kit de Venenos.'],
        [3, 'Assassinar', 'Você tem vantagem contra quem ainda não jogou no combate. Acerto em criatura surpresa é crítico.'],
        [9, 'Identidade falsa', 'Com 7 dias e 25 po, crie uma identidade completa, com documentos e conhecidos.'],
        [13, 'Impostor', 'Depois de 3 horas estudando alguém, imite a fala, a letra e o jeito. Vantagem em Enganação se desconfiarem.'],
        [17, 'Golpe mortal', `Quem está surpreso e é acertado por você testa Constituição, CD ${x.cd('dex')}, ou sofre o dobro do dano.`]] },
    { key: 'arcane-trickster', classe: 'Ladino', nome: 'Trapaceiro Arcano', livro: PHB, sobre: 'Rouba com mãos mágicas e engana com ilusões.', arcano: true,
      tracos: () => [
        [3, 'Magias de Mago', 'Você conjura com Inteligência. Começa com 3 truques, um deles Mãos mágicas, e 3 magias, quase sempre de encantamento ou ilusão. A ficha já mostra os espaços.'],
        [3, 'Mãos mágicas ágeis', 'Sua mão mágica é invisível. Ela guarda e pega objetos de outras pessoas, abre fechaduras e desarma armadilhas, também com a ação bônus.'],
        [9, 'Emboscada mágica', 'Se você está escondido ao conjurar, o alvo tem desvantagem para resistir nesse turno.'],
        [13, 'Trapaceiro versátil', 'Com a ação bônus, a mão distrai alguém a até 1,5 m dela. Você tem vantagem contra essa criatura até o fim do turno.'],
        [17, 'Ladrão de magias', 'Uma vez por descanso longo, use a reação quando alguém conjura em você. Se a pessoa falha na resistência, a magia não funciona, e você pode usá-la por 8 horas, se tiver círculo para isso.']] },
    { key: 'wild-magic', classe: 'Feiticeiro', nome: 'Magia Selvagem', livro: PHB, sobre: 'Nem você sabe o que vai acontecer.',
      tracos: () => [
        [1, 'Surto selvagem', 'Depois de uma magia sua de 1º círculo ou maior, o Mestre pode pedir 1d20. Se cair 1, role na tabela de efeitos do livro.'],
        [1, 'Marés do caos', 'Ganhe vantagem em um ataque, teste ou resistência. Volta no descanso longo, ou antes, se o Mestre usar um surto depois de uma magia sua.'],
        [6, 'Dobrar a sorte', 'Com a reação e 2 pontos de feitiçaria, some ou tire 1d4 do ataque, teste ou resistência de outra criatura.'],
        [14, 'Caos controlado', 'No Surto selvagem, role 2 vezes e escolha.'],
        [18, 'Bombardeio de magia', 'Uma vez por turno, se um dado de dano da sua magia cai no máximo, role mais um igual e some.']] },
    { key: 'archfey', classe: 'Bruxo', nome: 'Patrono Arquifada', livro: PHB, sobre: 'Um pacto com a corte das fadas: charme e susto.', aprende: true,
      magias: { 1: ['faerie-fire', 'sleep'], 3: ['calm-emotions'], 5: ['blink', 'plant-growth'], 7: ['dominate-beast', 'greater-invisibility'], 9: ['dominate-person', 'seeming'] }, fora: { 3: ['Força fantasmagórica'] },
      tracos: (x) => [
        [1, 'Presença feérica', `Com uma ação, quem está em um cubo de 3 m que sai de você testa Sabedoria, CD ${x.cd('cha')}, ou fica encantado ou com medo até o fim do seu próximo turno. 1 vez por descanso curto ou longo.`],
        [6, 'Fuga na névoa', 'Ao sofrer dano, use a reação para ficar invisível e se teletransportar até 18 m. Dura até o começo do seu próximo turno, ou até atacar ou conjurar. 1 vez por descanso curto ou longo.'],
        [10, 'Defesa encantadora', `Ninguém encanta você. Com a reação, devolva a tentativa: a criatura testa Sabedoria, CD ${x.cd('cha')}, ou fica encantada por 1 minuto.`],
        [14, 'Delírio sombrio', `Com uma ação, alguém a até 18 m testa Sabedoria, CD ${x.cd('cha')}, ou fica preso em uma ilusão por 1 minuto, com concentração, sem ver nem ouvir o mundo. 1 vez por descanso curto ou longo.`]] },
    { key: 'great-old-one', classe: 'Bruxo', nome: 'Patrono Grande Antigo', livro: PHB, sobre: 'Algo distante e estranho fala na sua cabeça.', aprende: true,
      magias: { 1: ['hideous-laughter'], 3: ['detect-thoughts'], 5: ['clairvoyance', 'sending'], 7: ['dominate-beast', 'black-tentacles'], 9: ['dominate-person', 'telekinesis'] }, fora: { 1: ['Sussurros dissonantes'], 3: ['Força fantasmagórica'] },
      tracos: () => [
        [1, 'Mente desperta', 'Fale na mente de quem você vê a até 9 m. A criatura só precisa saber algum idioma.'],
        [6, 'Proteção entrópica', 'Quando atacam você, use a reação para dar desvantagem. Se errarem, seu próximo ataque contra essa criatura tem vantagem. 1 vez por descanso curto ou longo.'],
        [10, 'Escudo de pensamentos', 'Ninguém lê sua mente sem você deixar. Você sofre metade do dano psíquico, e quem causou sofre o mesmo tanto.'],
        [14, 'Criar servo', 'Toque um humanoide incapacitado: ele fica encantado por você, e vocês se falam pela mente. Acaba com Remover maldição ou quando você escolhe outro.']] },
    { key: 'abjuration', classe: 'Mago', nome: 'Escola de Abjuração', livro: PHB, sobre: 'Magia de proteção e um escudo só seu.',
      tracos: (x) => [
        [2, 'Estudioso da abjuração', copia('abjuração')],
        [2, 'Proteção arcana', `Ao conjurar uma abjuração de 1º círculo ou maior, crie um escudo com ${Math.max(0, 2 * Math.max(2, x.n) + x.m('int'))} de vida, que sofre o dano no seu lugar. Depois, cada abjuração devolve a ele o dobro do círculo. Crie 1 por descanso longo.`],
        [6, 'Proteger os outros', 'Com a reação, seu escudo sofre o dano de alguém a até 9 m.'],
        [10, 'Abjuração melhor', `Some ${x.p} nos testes de atributo que suas abjurações pedem, como em Contramágica e Dissipar magia.`],
        [14, 'Resistência a magia', 'Você tem vantagem para resistir a magias e sofre metade do dano delas.']] },
    { key: 'conjuration', classe: 'Mago', nome: 'Escola de Conjuração', livro: PHB, sobre: 'Cria objetos, troca de lugar e chama criaturas.',
      tracos: () => [
        [2, 'Estudioso da conjuração', copia('conjuração')],
        [2, 'Conjuração menor', 'Com uma ação, crie a até 3 m um objeto de até 90 cm e 5 kg que você já viu. Ele some em 1 hora ou se for danificado.'],
        [6, 'Troca benigna', 'Com uma ação, teletransporte-se até 9 m ou troque de lugar com um aliado Médio ou Pequeno. Volta no descanso longo ou ao conjurar uma conjuração de 1º círculo ou maior.'],
        [10, 'Conjuração focada', 'Sofrer dano não quebra a sua concentração em magias de conjuração.'],
        [14, 'Invocações fortes', 'Criaturas que você cria ou invoca com conjuração ganham 30 de vida temporária.']] },
    { key: 'divination', classe: 'Mago', nome: 'Escola de Adivinhação', livro: PHB, sobre: 'Vê o futuro e troca os dados por ele.',
      tracos: (x) => [
        [2, 'Estudioso da adivinhação', copia('adivinhação')],
        [2, 'Presságio', `Depois do descanso longo, role ${x.n >= 14 ? 3 : 2}d20 e guarde. Troque um ataque, teste ou resistência de quem você vê por um desses números, antes da rolagem. 1 por turno.`],
        [6, 'Adivinho experiente', 'Ao gastar um espaço de 2º círculo ou maior em adivinhação, recupere um espaço de círculo menor, até o 5º.'],
        [10, 'Terceiro olho', 'Com uma ação, escolha até o próximo descanso: enxergar no escuro a 18 m, ver o Plano Etéreo a 18 m, ler qualquer idioma ou ver o invisível a 3 m.'],
        [14, 'Presságio maior', 'O Presságio passa a guardar 3 dados.']] },
    { key: 'enchantment', classe: 'Mago', nome: 'Escola de Encantamento', livro: PHB, sobre: 'Um olhar, uma palavra, e o outro obedece.',
      tracos: (x) => [
        [2, 'Estudioso do encantamento', copia('encantamento')],
        [2, 'Olhar hipnótico', `Com uma ação, alguém a até 1,5 m testa Sabedoria, CD ${x.cd('int')}, ou fica encantado, parado e sem agir até o fim do seu próximo turno. Você pode manter com a sua ação. Não repete no mesmo alvo até o descanso longo.`],
        [6, 'Charme instintivo', `Quando alguém a até 9 m ataca você, use a reação. A criatura testa Sabedoria, CD ${x.cd('int')}, ou ataca quem estiver mais perto dela.`],
        [10, 'Dividir encantamento', 'Encantamento de 1º círculo ou maior que pega 1 alvo pode pegar 2.'],
        [14, 'Mudar memórias', `Quem você encantou não percebe. Além disso, um alvo testa Inteligência, CD ${x.cd('int')}, ou esquece até ${Math.max(1, 1 + x.m('cha'))} h do tempo em que esteve encantado.`]] },
    { key: 'illusion', classe: 'Mago', nome: 'Escola de Ilusão', livro: PHB, sobre: 'Engana os olhos até a mentira virar verdade.',
      tracos: () => [
        [2, 'Estudioso da ilusão', copia('ilusão')],
        [2, 'Ilusão menor melhor', 'Você aprende Ilusão menor, e ela faz som e imagem ao mesmo tempo.'],
        [6, 'Ilusão maleável', 'Com uma ação, mude uma ilusão sua que dura 1 minuto ou mais.'],
        [10, 'Cópia ilusória', 'Com a reação, faça um ataque contra você errar. 1 vez por descanso curto ou longo.'],
        [14, 'Realidade ilusória', 'Com a ação bônus, torne real por 1 minuto um objeto de uma ilusão sua de 1º círculo ou maior. Ele não pode causar dano.']] },
    { key: 'necromancy', classe: 'Mago', nome: 'Escola de Necromancia', livro: PHB, sobre: 'Tira força da morte e comanda os que voltam.',
      tracos: (x) => [
        [2, 'Estudioso da necromancia', copia('necromancia')],
        [2, 'Colheita sombria', 'Uma vez por turno, quando sua magia de 1º círculo ou maior mata alguém, recupere o dobro do círculo em vida, ou o triplo se for necromancia. Não vale com mortos-vivos e constructos.'],
        [6, 'Servos mortos-vivos', `Animar mortos entra no seu grimório e ergue mais um. Os mortos-vivos que você cria têm mais ${Math.max(6, x.n)} de vida e somam ${x.p} no dano com arma.`],
        [10, 'Acostumado à morte', 'Você sofre metade do dano necrótico, e nada diminui a sua vida máxima.'],
        [14, 'Comandar mortos-vivos', `Com uma ação, um morto-vivo a até 18 m testa Carisma, CD ${x.cd('int')}, ou obedece a você. Os mais inteligentes resistem melhor.`]] },
    { key: 'transmutation', classe: 'Mago', nome: 'Escola de Transmutação', livro: PHB, sobre: 'Muda a matéria, o corpo e uma pedra especial.',
      tracos: () => [
        [2, 'Estudioso da transmutação', copia('transmutação')],
        [2, 'Alquimia menor', 'Troque por um tempo o material de um objeto: madeira, pedra, ferro, cobre ou prata. São 10 minutos para cada cubo de 30 cm, e dura até 1 hora, com concentração.'],
        [6, 'Pedra do transmutador', 'Em 8 horas, crie uma pedra que dá 1 benefício a quem a carrega: enxergar no escuro a 18 m; mais 3 m de deslocamento sem carga pesada; proficiência para resistir com Constituição; ou metade do dano de ácido, frio, fogo, raio ou trovão.'],
        [10, 'Mudar de forma', 'Metamorfose entra no seu grimório. Uma vez por descanso curto ou longo, conjure em você sem gastar espaço, para virar um animal de ND até 1.'],
        [14, 'Mestre transmutador', 'Com uma ação, gaste a pedra até o descanso longo para: trocar um objeto de até 1,5 m por outro de mesmo valor ou menor; curar tudo e tirar doença e veneno; trazer alguém de volta à vida; ou deixar alguém até 3d10 anos mais jovem.']] }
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
  const fora = (key, nivel) => Object.entries(porKey.get(key)?.fora || {}).filter(([n]) => n <= nivel).flatMap(([, l]) => l);
  const marciais = (raw) => daFicha(raw).some(({ s }) => s.marciais);
  /* a subclasse que dá magia a uma classe (Cavaleiro Arcano, Trapaceiro Arcano) */
  const arcana = (classe) => LISTA.find((s) => s.arcano && s.classe === classe)?.key;
  window.MesaSubclasses = { lista: LISTA, porKey, da, nivelDe, limpar, em, tracos, curas, curaMais, critico, magias, fora, marciais, arcana };
})();
