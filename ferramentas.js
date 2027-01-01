/* Kits e ferramentas da ficha D&D 5e (2014), em frases curtas e simples.
   Cada item é [código, nome, atributo sugerido, frase]. O código fica gravado na ficha:
   pode mudar nome e frase à vontade, mas não o código.
   A regra deixa o Mestre escolher o atributo do teste; o daqui é só o ponto de partida. */
(() => {
  const GRUPOS = {
    'Kits': [
      ['disguise', 'Kit de Disfarce', 'cha', 'Maquiagem, tinta de cabelo e acessórios. Serve para parecer outra pessoa.'],
      ['forgery', 'Kit de Falsificação', 'dex', 'Papéis, tintas e selos. Serve para fazer documentos falsos.'],
      ['herbalism', 'Kit de Herbalismo', 'wis', 'Serve para reconhecer plantas e fazer remédios. Com ele, você faz poção de cura.'],
      ['poisoner', 'Kit de Venenos', 'int', 'Frascos e produtos químicos. Serve para fazer e usar venenos.']
    ],
    'Aventura': [
      ['thieves', 'Ferramentas de Ladrão', 'dex', 'O kit do ladrão. Serve para abrir fechaduras e desarmar armadilhas.'],
      ['navigator', 'Ferramentas de Navegação', 'wis', 'Serve para achar o caminho no mar e não se perder.']
    ],
    'Artesão': [
      ['smith', 'Ferramentas de Ferreiro', 'str', 'Serve para trabalhar o metal e consertar armas e armaduras.'],
      ['brewer', 'Suprimentos de Cervejeiro', 'int', 'Serve para fazer cerveja e outras bebidas.'],
      ['mason', 'Ferramentas de Pedreiro', 'str', 'Serve para cortar pedra e construir com ela.'],
      ['alchemist', 'Suprimentos de Alquimista', 'int', 'Serve para misturar substâncias, como ácido e fogo de alquimista.'],
      ['calligrapher', 'Suprimentos de Calígrafo', 'dex', 'Serve para escrever com letra bonita.'],
      ['carpenter', 'Ferramentas de Carpinteiro', 'str', 'Serve para construir e consertar coisas grandes de madeira.'],
      ['cartographer', 'Ferramentas de Cartógrafo', 'int', 'Serve para desenhar e entender mapas.'],
      ['cobbler', 'Ferramentas de Sapateiro', 'dex', 'Serve para fazer e consertar sapatos e botas.'],
      ['cook', 'Utensílios de Cozinheiro', 'wis', 'Serve para preparar boa comida.'],
      ['glassblower', 'Ferramentas de Vidreiro', 'dex', 'Serve para fazer garrafas e outras peças de vidro.'],
      ['jeweler', 'Ferramentas de Joalheiro', 'int', 'Serve para fazer joias e saber quanto valem as pedras preciosas.'],
      ['leatherworker', 'Ferramentas de Coureiro', 'dex', 'Serve para fazer e consertar coisas de couro.'],
      ['painter', 'Suprimentos de Pintor', 'dex', 'Serve para pintar quadros e desenhar.'],
      ['potter', 'Ferramentas de Oleiro', 'dex', 'Serve para fazer potes e vasos de barro.'],
      ['tinker', 'Ferramentas de Funileiro', 'dex', 'Serve para consertar objetos e montar pequenas máquinas.'],
      ['weaver', 'Ferramentas de Tecelão', 'dex', 'Serve para fazer e consertar roupas e tecidos.'],
      ['woodcarver', 'Ferramentas de Entalhador', 'dex', 'Serve para esculpir madeira e fazer flechas.']
    ],
    'Instrumentos musicais': [
      ['lute', 'Alaúde', 'cha', 'Instrumento de cordas, parecido com um violão.'],
      ['shawm', 'Charamela', 'cha', 'Instrumento de sopro de madeira, com som forte.'],
      ['flute', 'Flauta', 'cha', 'Instrumento de sopro, leve e fácil de levar.'],
      ['panflute', 'Flauta de Pã', 'cha', 'Vários tubos juntos. Cada um faz uma nota.'],
      ['bagpipes', 'Gaita de Foles', 'cha', 'Instrumento de sopro com uma bolsa de ar.'],
      ['lyre', 'Lira', 'cha', 'Instrumento de cordas, parecido com uma harpa pequena.'],
      ['dulcimer', 'Saltério', 'cha', 'Instrumento de cordas que fica deitado. Você toca com varinhas.'],
      ['drum', 'Tambor', 'cha', 'Instrumento de bater. Marca o ritmo.'],
      ['horn', 'Trompa', 'cha', 'Instrumento de sopro que se ouve de longe.'],
      ['viol', 'Viola', 'cha', 'Instrumento de cordas, tocado com arco.']
    ],
    'Jogos': [
      ['cards', 'Baralho', 'wis', 'Serve para jogar cartas e apostar.'],
      ['dice', 'Dados', 'wis', 'Serve para jogar dados e apostar.'],
      ['dragonchess', 'Xadrez do Dragão', 'int', 'Jogo de tabuleiro para quem gosta de pensar.'],
      ['threedragon', 'Aposta dos Três Dragões', 'wis', 'Jogo de cartas com dragões, comum nas tavernas.']
    ],
    'Veículos': [
      ['land', 'Veículos Terrestres', 'dex', 'Saber conduzir carroças e carruagens.'],
      ['water', 'Veículos Aquáticos', 'dex', 'Saber conduzir barcos e navios.']
    ],
    // "livre": qualquer um usa, sem proficiência e sem teste próprio
    'Kits que todos usam': [
      ['healer', 'Kit de Curandeiro', '', 'Tem 10 usos. Gaste 1 para salvar quem está com 0 de vida, sem precisar de teste.'],
      ['climber', 'Kit de Escalada', '', 'Prende você na parede. Se cair, não cai mais de 7,5 metros.'],
      ['mess', 'Kit de Refeição', '', 'Prato, copo e talheres para comer na viagem.']
    ]
  };

  const lista = Object.entries(GRUPOS).flatMap(([grupo, itens]) =>
    itens.map(([key, nome, ability, frase]) => ({ key, nome, ability, frase, grupo, livre: !ability })));
  const todas = lista.filter((t) => !t.livre).map((t) => t.key);
  const doGrupo = (g) => lista.filter((t) => t.grupo === g).map((t) => t.key);

  /* O que cada raça dá. fixas = já vem com a raça; escolher = quantas o jogador escolhe em "opcoes";
     troca = vale só até o próximo descanso (e pode ser arma ou perícia no lugar). */
  const ANAO = { escolher: 1, opcoes: ['smith', 'brewer', 'mason'] };
  const TRANSE = { escolher: 2, opcoes: todas, troca: true };
  const racas = {
    'Anão': ANAO, 'Anão da Colina': ANAO, 'Anão da Montanha': ANAO,
    'Gnomo das Rochas': { fixas: ['tinker'] },
    'Forjado Bélico (Warforged)': { escolher: 1, opcoes: todas },
    'Autognomo': { escolher: 2, opcoes: todas },
    'Vedalkeano': { escolher: 1, opcoes: todas },
    'Sátiro': { escolher: 1, opcoes: doGrupo('Instrumentos musicais') },
    'Eladrin': TRANSE, 'Elfo do Mar': TRANSE, 'Shadar-kai': TRANSE,
    'Elfo Astral': { ...TRANSE, escolher: 1 },
    'Githyanki': { ...TRANSE, escolher: 1 }
  };

  /* Quem pode ter cada item. Fora destas listas, o kit fica bloqueado na ficha,
     a não ser que a raça dê ou que o Mestre libere. */
  const ARTESAO = doGrupo('Artesão'), INSTRUMENTOS = doGrupo('Instrumentos musicais'), JOGOS = doGrupo('Jogos');
  const HB = window.MesaHomebrew?.campo('kits') || {}; // homebrews oficiais (homebrew.js)
  const classes = {
    ...HB,
    'Artífice': ['thieves', ...ARTESAO],
    'Bardo': INSTRUMENTOS,
    'Druida': ['herbalism'],
    'Ladino': ['thieves'],
    'Monge': [...ARTESAO, ...INSTRUMENTOS]
  };
  // o que a classe libera quando NÃO é a primeira (multiclasse): bem menos que acima
  const multiclasse = { ...HB, 'Bardo': INSTRUMENTOS, 'Ladino': ['thieves'] };
  // [nome, itens, outros nomes]. Antecedentes do Livro do Jogador; o nome aparece como sugestão na ficha.
  const antecedentes = [
    ['Acólito', []],
    ['Artesão de Guilda', ARTESAO, ['artesão', 'mercador de guilda']],
    ['Artista', ['disguise', ...INSTRUMENTOS], ['gladiador']],
    ['Charlatão', ['disguise', 'forgery'], ['charlatã']],
    ['Criminoso', ['thieves', ...JOGOS], ['criminosa', 'espião', 'espiã']],
    ['Eremita', ['herbalism']],
    ['Forasteiro', INSTRUMENTOS, ['forasteira']],
    ['Herói do Povo', ['land', ...ARTESAO], ['heroína do povo']],
    ['Marinheiro', ['navigator', 'water'], ['marinheira', 'pirata']],
    ['Nobre', JOGOS, ['cavaleiro', 'cavaleira']],
    ['Órfão', ['disguise', 'thieves'], ['órfã']],
    ['Sábio', []],
    ['Soldado', ['land', ...JOGOS], ['soldada']]
  ].map(([nome, itens, outros = []]) => ({ nome, itens, nomes: [nome, ...outros] }));
  /* Perícias que combinam com o kit. É regra da casa, não do livro: a perícia deixa ter o kit,
     mas ele entra sem a proficiência marcada. */
  const pericias = {
    disguise: ['deception', 'performance'],
    forgery: ['deception'],
    herbalism: ['medicine', 'nature'],
    poisoner: ['medicine', 'nature'],
    thieves: ['sleight_of_hand'],
    navigator: ['survival'],
    alchemist: ['arcana'],
    land: ['animal_handling'],
    ...Object.fromEntries(INSTRUMENTOS.map((k) => [k, ['performance']]))
  };

  window.MesaFerramentas = { lista, racas, classes, multiclasse, antecedentes, pericias };
})();
