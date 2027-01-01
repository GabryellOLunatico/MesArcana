/* Traços raciais da ficha D&D 5e (2014), em frases curtas e simples.
   Chave = nome da raça em fichas.html. Cada traço é [nome, frase].
   A ficha troca os códigos pelos números do personagem:
     {P} = bônus de proficiência · {2P} = o dobro dele
     {FOR} {DES} {CON} {CAR} = modificador, já com sinal
     {CD CON} = 8 + proficiência + modificador
   Os textos aparecem conforme a raça escolhida; não são gravados na ficha. */
(() => {
  const DORMIR = 'Volta após descanso longo.';
  const VEZES = 'Usa {P} vezes. ' + DORMIR;
  const UMA = 'Usa 1 vez. ' + DORMIR;
  const CADA = 'Cada uma, 1 vez. Voltam após descanso longo.';

  const VISAO = ['Visão no escuro', 'Enxerga no escuro até 18 metros.'];
  const VISAO36 = ['Visão no escuro', 'Enxerga no escuro até 36 metros.'];
  const FEERICO = ['Sangue feérico', 'Tem vantagem para resistir a ser enfeitiçado.'];
  const FEERICO_SONO = ['Sangue feérico', 'Tem vantagem para resistir a ser enfeitiçado. Magia não faz você dormir.'];
  const PERCEPCAO = ['Sentidos aguçados', 'Marque a perícia Percepção.'];
  const TRANSE = ['Transe', 'Não dorme. Medita 4 horas e já descansa.'];
  const TRANSE_PROF = ['Transe', 'Não dorme. Medita 4 horas e já descansa. Depois, escolhe 2 armas ou ferramentas para saber usar até o próximo descanso.'];
  const PORTE = ['Corpo forte', 'Carrega e empurra peso como se fosse um tamanho maior.'];
  const VOO = ['Asas', 'Pode voar. Não voa com armadura média ou pesada.'];
  const ANFIBIO = ['Anfíbio', 'Respira no ar e na água.'];
  const LEGADO = ['Legado', 'Marque 2 perícias que quiser. Se já tinha outra raça, pode manter as perícias dela no lugar.'];
  const RES_MAGIA = ['Resiste a magia', 'Tem vantagem para resistir a magias.'];
  const VENENO = ['Resiste a veneno', 'Tem vantagem contra veneno e sofre metade do dano dele.'];
  const INCANSAVEL = ['Não cai fácil', 'Se chegar a 0 de vida, fica com 1. ' + UMA];
  const FOLEGO_1H = ['Fôlego', 'Prende a respiração por até 1 hora.'];
  const SENTINELA = ['Descanso parado', 'Não dorme. Fica 6 horas parado, mas acordado.'];
  const NAO_PRECISA = 'Não precisa comer, beber nem respirar.';
  const ATRIB = 'Escolha INT, SAB ou CAR para essas magias.';
  const garra = (nome, tipo, dado = '1d6') => [nome, `Ataque sem arma: ${dado}{FOR} de dano ${tipo}.`];
  const metade = (nome, tipo) => [nome, `Sofre metade do dano ${tipo}.`];

  const ELFO = [VISAO, PERCEPCAO, FEERICO_SONO, TRANSE];
  const ARMAS_ELFO = ['Armas de elfo', 'Sabe usar espada longa, espada curta, arco longo e arco curto.'];
  const ANAO = [VISAO, VENENO,
    ['Armas de anão', 'Sabe usar machado de batalha, machadinha, martelo leve e martelo de guerra.'],
    ['Ferramentas', 'Escolha uma: ferreiro, cervejeiro ou pedreiro.'],
    ['Conhece pedras', 'Em História sobre construções de pedra, soma +{2P} no lugar da proficiência.']];
  const HALFLING = [
    ['Sortudo', 'Tirou 1 no d20? Role de novo e use o novo valor.'],
    ['Corajoso', 'Tem vantagem para resistir ao medo.'],
    ['Ágil', 'Passa pelo espaço de criaturas maiores que você.']];
  const GNOMO = [VISAO, ['Esperteza', 'Tem vantagem para resistir a magia com INT, SAB e CAR.']];
  const sopro = (forma) => ['Sopro de dragão', `No lugar de um ataque, sopra em ${forma}. Causa 1d10 de dano (2d10 no nível 5, 3d10 no 11, 4d10 no 17). O alvo testa DES, CD {CD CON}: se passar, sofre metade. ${VEZES}`];
  const RES_DRACO = ['Pele de dragão', 'Sofre metade do dano do tipo do seu dragão.'];

  window.MesaRacas = {
    /* Livro do Jogador */
    'Humano': [['Versátil', 'Ganha +1 em todos os atributos.']],
    'Humano Variante': [['Perícia', 'Marque 1 perícia que quiser.'], ['Talento', 'Escolha 1 talento.']],
    'Elfo': ELFO,
    'Alto Elfo': [...ELFO, ARMAS_ELFO, ['Truque', 'Escolha 1 truque de mago. Usa INT.'], ['Idioma', 'Fala mais 1 idioma.']],
    'Elfo da Floresta': [...ELFO, ARMAS_ELFO, ['Pés rápidos', 'Anda 10,5 metros.'], ['Some na mata', 'Pode se esconder em folhas, chuva, neve ou névoa.']],
    'Elfo Negro (Drow)': [VISAO36, PERCEPCAO, FEERICO_SONO, TRANSE,
      ['Sol forte atrapalha', 'No sol direto, tem desvantagem para atacar e para enxergar.'],
      ['Magia drow', `Truque: globos de luz. Nível 3: fogo das fadas. Nível 5: escuridão. ${CADA} Usa CAR.`],
      ['Armas drow', 'Sabe usar rapieira, espada curta e besta de mão.']],
    'Anão': ANAO,
    'Anão da Colina': [...ANAO, ['Vida extra', 'Ganha +1 de vida máxima por nível. Some você mesmo.']],
    'Anão da Montanha': [...ANAO, ['Armaduras', 'Sabe usar armadura leve e média.']],
    'Halfling': HALFLING,
    'Halfling Pés-Leves': [...HALFLING, ['Furtivo', 'Pode se esconder atrás de alguém maior que você.']],
    'Halfling Robusto': [...HALFLING, VENENO],
    'Draconato': [
      ['Seu dragão', 'Escolha a cor. Negro ou cobre: ácido. Azul ou bronze: raio. Latão, ouro ou vermelho: fogo. Prata ou branco: frio. Verde: veneno.'],
      ['Sopro de dragão', 'Gasta a ação. Causa 2d6 de dano (3d6 no nível 6, 4d6 no 11, 5d6 no 16). Negro, azul, latão, bronze e cobre: linha de 9 metros. Os outros: cone de 4,5 metros. O alvo testa DES, CD {CD CON}. Se for frio ou veneno, testa CON. Se passar, sofre metade. Usa 1 vez. Volta após qualquer descanso.'],
      RES_DRACO],
    'Gnomo': GNOMO,
    'Gnomo da Floresta': [...GNOMO, ['Ilusão', 'Conhece o truque ilusão menor. Usa INT.'], ['Fala com bichos', 'Passa ideias simples para animais pequenos.']],
    'Gnomo das Rochas': [...GNOMO, ['Conhece máquinas', 'Em História sobre itens mágicos ou máquinas, soma +{2P} no lugar da proficiência.'], ['Inventor', 'Sabe usar ferramentas de funileiro. Com 1 hora e 10 peças de ouro, monta um brinquedo, um isqueiro ou uma caixa de música.']],
    'Meio-Elfo': [VISAO, FEERICO_SONO, ['Perícias', 'Marque 2 perícias que quiser.']],
    'Meio-Orc': [VISAO, ['Ameaçador', 'Marque a perícia Intimidação.'], INCANSAVEL, ['Golpe selvagem', 'No crítico corpo a corpo, rola mais 1 dado de dano da arma.']],
    'Tiefling': [VISAO, metade('Resiste a fogo', 'de fogo'), ['Magia infernal', `Truque: taumaturgia. Nível 3: repreensão infernal. Nível 5: escuridão. ${CADA} Usa CAR.`]],

    /* Monstros do Multiverso */
    'Aarakocra': [VOO, garra('Garras', 'cortante'), ['Vento', `Nível 3: magia lufada de vento. ${UMA} ${ATRIB}`]],
    'Aasimar': [VISAO, ['Proteção celestial', 'Sofre metade do dano necrótico e radiante.'],
      ['Mãos que curam', `Gasta a ação e toca alguém. Cura {P}d4 de vida. ${UMA}`],
      ['Luz', 'Conhece o truque luz. Usa CAR.'],
      ['Forma celestial', `Nível 3: gasta a ação bônus e se transforma por 1 minuto. Uma vez por turno, causa +{P} de dano. Escolha uma forma: assustar quem está perto, queimar quem está perto ou voar. ${UMA}`]],
    'Bugbear': [VISAO, FEERICO, ['Braços longos', 'No seu turno, alcança mais 1,5 metro corpo a corpo.'], PORTE,
      ['Sorrateiro', 'Marque a perícia Furtividade. Cabe em lugares pequenos.'],
      ['Ataque surpresa', 'Causa +2d6 de dano em quem ainda não agiu no combate.']],
    'Centauro': [['Investida', 'Andou 9 metros reto e acertou com arma corpo a corpo? Ataca com os cascos como ação bônus.'],
      ['Corpo de cavalo', 'Carrega mais peso. Escalar é muito difícil para você.'],
      garra('Cascos', 'de impacto'), ['Natureza', 'Marque 1 perícia: Adestramento, Medicina, Natureza ou Sobrevivência.']],
    'Changeling': [['Bom de conversa', 'Marque 2 perícias: Atuação, Enganação, Intimidação, Intuição ou Persuasão.'],
      ['Muda de forma', 'Gasta a ação e muda o rosto, o corpo e a voz. Seus números e roupas não mudam.']],
    'Duergar (Anão Cinzento)': [VISAO36, ['Magia duergar', `Só em você. Nível 3: aumentar/reduzir. Nível 5: invisibilidade. ${CADA} ${ATRIB}`],
      VENENO, ['Mente firme', 'Tem vantagem para resistir a ser enfeitiçado ou atordoado.']],
    'Eladrin': [VISAO, FEERICO, PERCEPCAO,
      ['Passo mágico', `Gasta a ação bônus e se teleporta até 9 metros. ${VEZES}`],
      ['Sua estação', 'Nível 3: o teleporte ganha um efeito. Outono: enfeitiça. Inverno: assusta. Primavera: leva um amigo no seu lugar. Verão: causa {P} de dano de fogo.'],
      ['Transe', `${TRANSE_PROF[1]} Também pode trocar de estação.`]],
    'Elfo do Mar': [VISAO, FEERICO, PERCEPCAO, ANFIBIO, metade('Resiste a frio', 'de frio'), ['Amigo do mar', 'Passa ideias simples para animais que nadam.'], TRANSE_PROF],
    'Fada': [VOO, ['Magia das fadas', `Truque: arte druídica. Nível 3: fogo das fadas. Nível 5: aumentar/reduzir. ${CADA} ${ATRIB}`]],
    'Firbolg': [['Magia firbolg', `Detectar magia e disfarçar-se. ${CADA} ${ATRIB}`],
      ['Ficar invisível', `Gasta a ação bônus. Dura até seu próximo turno ou até você atacar. ${VEZES}`],
      PORTE, ['Fala com a natureza', 'Bichos e plantas entendem você. Tem vantagem em CAR com eles.']],
    'Genasi da Água': [VISAO, metade('Resiste a ácido', 'de ácido'), ANFIBIO,
      ['Magia da água', `Truque: borrifo de ácido. Nível 3: criar ou destruir água. Nível 5: andar sobre as águas. ${CADA} ${ATRIB}`]],
    'Genasi do Ar': [VISAO, ['Fôlego sem fim', 'Prende a respiração o tempo que quiser.'], metade('Resiste a raio', 'elétrico'),
      ['Magia do vento', `Truque: toque chocante. Nível 3: queda suave. Nível 5: levitação. ${CADA} ${ATRIB}`]],
    'Genasi do Fogo': [VISAO, metade('Resiste a fogo', 'de fogo'),
      ['Magia do fogo', `Truque: criar chamas. Nível 3: mãos flamejantes. Nível 5: lâmina de chamas. ${CADA} ${ATRIB}`]],
    'Genasi da Terra': [VISAO, ['Anda na terra', 'Chão difícil não atrasa você.'],
      ['Pele de pedra', `Truque: proteção contra lâminas. Também pode usar como ação bônus. Como ação bônus, usa {P} vezes. ${DORMIR} ${ATRIB}`],
      ['Sem rastro', `Nível 5: magia passos sem pegadas. ${UMA}`]],
    'Githyanki': [['Saber astral', 'Após descanso longo, escolhe 1 perícia e 1 arma ou ferramenta para saber usar até o próximo.'],
      ['Magia da mente', `Truque: mãos mágicas (mão invisível). Nível 3: salto. Nível 5: passo nebuloso. ${CADA} ${ATRIB}`],
      metade('Mente forte', 'psíquico')],
    'Githzerai': [['Magia da mente', `Truque: mãos mágicas (mão invisível). Nível 3: escudo arcano. Nível 5: detectar pensamentos. ${CADA} ${ATRIB}`],
      ['Mente calma', 'Tem vantagem para resistir ao medo e a ser enfeitiçado.'], metade('Mente forte', 'psíquico')],
    'Gnomo das Profundezas (Svirfneblin)': [VISAO36,
      ['Magia svirfneblin', `Nível 3: disfarçar-se. Nível 5: indetectável. ${CADA} ${ATRIB}`],
      ['Esperteza', 'Tem vantagem para resistir a magia com INT, SAB e CAR.'],
      ['Camuflagem', `Ganha vantagem em Furtividade. ${VEZES}`]],
    'Goblin': [VISAO, FEERICO, ['Fúria dos pequenos', `Causa +{P} de dano em alguém maior que você. Só 1 vez por turno. ${VEZES}`],
      ['Fuga rápida', 'Pode se esconder ou recuar sem ser atacado como ação bônus.']],
    'Golias': [['Pequeno gigante', 'Marque a perícia Atletismo. Carrega mais peso.'],
      ['Filho da montanha', 'Sofre metade do dano de frio. Aguenta grandes alturas.'],
      ['Duro como pedra', `Sofreu dano? Use a reação e diminua 1d12{CON} do dano. ${VEZES}`]],
    'Harengon': [['Começa rápido', 'Soma +{P} na iniciativa. O site já soma.'], PERCEPCAO,
      ['Pé de sorte', 'Falhou para resistir com DES? Use a reação e some 1d4.'],
      ['Pulo de coelho', `Gasta a ação bônus e pula {PULO} metros sem ser atacado por sair de perto. ${VEZES}`]],
    'Hobgoblin': [VISAO, FEERICO, ['Ajuda rápida', `Pode Ajudar como ação bônus. ${VEZES}`],
      ['Ajuda melhor', 'Nível 3: ao Ajudar, escolha um extra. Vida temporária (1d6+{P}) para os dois, andar mais 3 metros, ou atrapalhar o alvo.'],
      ['Força do grupo', `Errou um d20? Some +1 por aliado que você vê até 9 metros (no máximo +3). ${VEZES}`]],
    'Kenku': [['Copia tudo', 'Tem vantagem para copiar escrita ou objetos.'],
      ['Boa memória', `Marque 2 perícias que quiser. Pode ter vantagem em uma perícia marcada. ${VEZES}`],
      ['Imita sons', 'Imita sons e vozes. Para notar, o outro testa Intuição, CD {CD CAR}.']],
    'Kobold': [VISAO, ['Grito de dragão', `Gasta a ação bônus. Você e seus amigos têm vantagem para atacar inimigos até 3 metros de você. ${VEZES}`],
      ['Legado kobold', 'Escolha um: 1 perícia (Arcanismo, Investigação, Medicina, Prestidigitação ou Sobrevivência), vantagem contra medo, ou 1 truque de feiticeiro.']],
    'Minotauro': [garra('Chifres', 'perfurante'), ['Investida', 'Usou Disparada e andou 6 metros? Ataca com os chifres como ação bônus.'],
      ['Empurrão', 'Acertou corpo a corpo? Gasta a ação bônus e empurra o alvo 3 metros. Ele testa FOR, CD {CD FOR}.'],
      ['Nunca se perde', 'Sempre sabe onde é o norte. Tem vantagem em Sobrevivência para achar o caminho.']],
    'Orc': [VISAO, ['Adrenalina', `Corre (Disparada) como ação bônus e ganha {P} de vida temporária. ${VEZES}`], PORTE, INCANSAVEL],
    'Povo-Lagarto': [garra('Mordida', 'cortante'), ['Fôlego', 'Prende a respiração por até 15 minutos.'],
      ['Mordida faminta', `Morde como ação bônus. Se acertar, ganha {P} de vida temporária. ${VEZES}`],
      ['Pele dura', 'Sem armadura, sua CA é {CA13}. Escudo soma.'],
      ['Natureza', 'Marque 2 perícias: Adestramento, Furtividade, Medicina, Natureza, Percepção ou Sobrevivência.']],
    'Sátiro': [garra('Cabeçada', 'de impacto'), RES_MAGIA, ['Pulo alegre', 'Ao pular, role 1d8. Cada ponto dá mais 30 centímetros.'],
      ['Festeiro', 'Marque Atuação e Persuasão. Sabe tocar 1 instrumento.']],
    'Shadar-kai': [VISAO, FEERICO, PERCEPCAO, metade('Resiste a necrótico', 'necrótico'),
      ['Bênção da Rainha Corvo', `Gasta a ação bônus e se teleporta até 9 metros. No nível 3, também sofre metade de todo dano até seu próximo turno. ${VEZES}`], TRANSE_PROF],
    'Tabaxi': [VISAO, garra('Garras', 'cortante'), ['Jeito de gato', 'Marque Percepção e Furtividade.'],
      ['Corrida felina', 'Anda o dobro em um turno. Para usar de novo, fique um turno sem andar.']],
    'Tortle': [garra('Garras', 'cortante'), FOLEGO_1H, ['Casco', 'Sua CA é 17, sem somar DES. Não usa armadura. Escudo soma.'],
      ['Natureza', 'Marque 1 perícia: Adestramento, Furtividade, Medicina, Natureza, Percepção ou Sobrevivência.'],
      ['Entrar no casco', 'Gasta a ação. Ganha +4 de CA e vantagem para resistir com FOR e CON. Mas não anda, não usa reação e tem desvantagem com DES. Sai com ação bônus.']],
    'Transmorfo (Shifter)': [VISAO, ['Instinto', 'Marque 1 perícia: Acrobacia, Atletismo, Intimidação ou Sobrevivência.'],
      ['Virar fera', `Gasta a ação bônus. Dura 1 minuto e dá {2P} de vida temporária. ${VEZES}`],
      ['Seu tipo de fera', 'Escolha um para quando virar fera. Pele grossa: +1d6 de vida temporária e +1 de CA. Presas: morde (1d6{FOR}) como ação bônus. Veloz: anda mais 3 metros. Caçador: vantagem em testes de SAB.']],
    'Tritão': [VISAO, ANFIBIO, ['Magia do mar', `Névoa obscurecente. Nível 3: lufada de vento. Nível 5: andar sobre as águas. ${CADA} ${ATRIB}`],
      ['Amigo do mar', 'Passa ideias simples para criaturas que nadam.'], metade('Resiste a frio', 'de frio')],
    'Yuan-ti': [VISAO, RES_MAGIA, VENENO,
      ['Magia de cobra', `Truque: rajada de veneno. Amizade animal: sempre, só com cobras. Nível 3: sugestão. ${UMA} ${ATRIB}`]],

    /* Ravenloft */
    'Dhampir': [VISAO, LEGADO, ['Morto por dentro', 'Não precisa respirar.'],
      ['Anda na parede', 'Escala na mesma velocidade que anda. No nível 3, anda em paredes e no teto com as mãos livres.'],
      ['Mordida de vampiro', 'Causa 1d4{CON} de dano perfurante. Use CON para atacar. Com metade da vida ou menos, morde com vantagem.'],
      ['Sugar sangue', `Ao morder um ser vivo, escolha: cura o dano que a mordida causou, ou soma esse dano no seu próximo teste ou ataque. ${VEZES}`]],
    'Renascido (Reborn)': [LEGADO, VENENO,
      ['Já morreu uma vez', 'Tem vantagem contra doença e nos testes contra a morte. ' + NAO_PRECISA],
      ['Não dorme', 'Fica 4 horas parado e já descansa. Magia não faz você dormir.'],
      ['Lembrança do passado', `Some 1d6 em um teste de perícia, depois de ver o d20. ${VEZES}`]],
    'Sangue Maldito (Hexblood)': [VISAO, LEGADO,
      ['Amuleto sinistro', `Gasta a ação bônus e tira um fio de cabelo, unha ou dente. Quem levar isso pode receber recados seus na mente, até 16 quilômetros. Você também pode ver e ouvir por ele por 1 minuto. ${UMA}`],
      ['Magia de bruxa', `Disfarçar-se e bruxaria. ${CADA} ${ATRIB}`]],

    /* Eberron */
    'Forjado Bélico (Warforged)': [VENENO, ['Corpo construído', NAO_PRECISA + ' Não pega doença. Magia não faz você dormir.'], SENTINELA,
      ['Placas no corpo', 'Ganha +1 de CA. O botão de recalcular já soma. Leva 1 hora para pôr ou tirar armadura.'],
      ['Feito para algo', 'Marque 1 perícia e escolha 1 ferramenta.']],
    'Kalashtar': [['Duas mentes', 'Tem vantagem para resistir com SAB.'], metade('Mente forte', 'psíquico'),
      ['Fala na mente', 'Fala na mente de quem você vê, até {TELE} metros. Com uma ação, deixa 1 criatura responder por 1 hora.'],
      ['Não sonha', 'Magias que usam sonhos não pegam em você.']],

    /* Ravnica e Theros */
    'Híbrido Simic': [VISAO, ['Parte animal', 'Escolha uma: planar, escalar, ou respirar e nadar na água.'],
      ['Segunda parte animal', 'Nível 5: escolha outra da lista acima, ou uma destas. Garras que agarram: 1d6{FOR}. Casca: +1 de CA sem armadura pesada. Cuspe ácido: 2d10 (3d10 no nível 11, 4d10 no 17) até 9 metros; o alvo testa DES, CD {CD CON}.']],
    'Leonino': [VISAO, garra('Garras', 'cortante', '1d4'), ['Caçador', 'Marque 1 perícia: Atletismo, Intimidação, Percepção ou Sobrevivência.'],
      ['Rugido', 'Gasta a ação bônus e assusta quem está até 3 metros. O alvo testa SAB, CD {CD CON}. Usa 1 vez. Volta após qualquer descanso.']],
    'Loxodonte': [PORTE, ['Calmo', 'Tem vantagem para resistir ao medo e a ser enfeitiçado.'], ['Pele dura', 'Sem armadura, sua CA é {CA12CON}. Escudo soma.'],
      ['Tromba', 'Pega, empurra e agarra até 1,5 metro. Serve para respirar debaixo da água. Não segura arma nem escudo.'],
      ['Bom faro', 'Tem vantagem em testes que usam o cheiro.']],
    'Vedalkeano': [['Mente fria', 'Tem vantagem para resistir com INT, SAB e CAR.'],
      ['Preciso', 'Escolha 1 ferramenta e 1 perícia: Arcanismo, Atuação, História, Investigação, Medicina ou Prestidigitação. Some 1d4 nos testes com elas.'],
      ['Respira na água', `Por até 1 hora. ${UMA}`]],

    /* Spelljammer */
    'Autognomo': [['Corpo de metal', 'Sem armadura, sua CA é {CA13}.'], ['Feito para vencer', `Some 1d4 em um ataque, teste ou resistência, depois de ver o d20. ${VEZES}`],
      ['Conserto', 'A magia consertar deixa você gastar 1 dado de vida para se curar. Magias de cura funcionam em você.'],
      ['Máquina', 'Sofre metade do dano de veneno. Não pega doença. Tem vantagem contra veneno e paralisia. ' + NAO_PRECISA],
      SENTINELA, ['Ferramentas', 'Escolha 2 ferramentas.']],
    'Elfo Astral': [VISAO, FEERICO, PERCEPCAO, ['Fogo astral', 'Escolha 1 truque: globos de luz, luz ou chama sagrada. Usa INT, SAB ou CAR.'],
      ['Passo das estrelas', `Gasta a ação bônus e se teleporta até 9 metros. ${VEZES}`],
      ['Transe', 'Não dorme. Medita 4 horas e já descansa. Depois, escolhe 1 perícia e 1 arma ou ferramenta para saber usar até o próximo descanso.']],
    'Giff': [['Golpe astral', `Acertou com uma arma? Cause +{P} de dano. Só 1 vez por turno. ${VEZES}`],
      ['Armas de fogo', 'Sabe usar todas. Não perde tempo recarregando e atira longe sem desvantagem.'],
      ['Corpo de hipopótamo', 'Tem vantagem em testes e resistências de FOR. Carrega mais peso.']],
    'Hadozee': [['Pés como mãos', 'Usa os pés para pegar ou abrir coisas como ação bônus.'],
      ['Planar', 'Caiu de 3 metros ou mais? Use a reação para planar. Não sofre dano da queda.'],
      ['Esquiva', `Sofreu dano? Use a reação e diminua 1d6+{P} do dano. ${VEZES}`]],
    'Plasmoide': [VISAO, ['Corpo mole', 'Sem roupa e sem carga, passa em frestas de 2,5 centímetros. Tem vantagem para agarrar e para escapar.'], FOLEGO_1H,
      VENENO, metade('Resiste a ácido', 'de ácido'),
      ['Muda o corpo', 'Gasta a ação para ter braços e pernas ou virar uma massa. Com ação bônus, estica um braço de 3 metros para pegar coisas leves.']],
    'Thri-kreen': [VISAO, ['Casca dura', 'Sem armadura, sua CA é {CA13}.'], ['Muda de cor', 'Gasta a ação e fica da cor do lugar. Tem vantagem para se esconder ali.'],
      ['Quatro braços', 'Os 2 braços menores pegam objetos ou seguram armas leves.'],
      ['Não dorme', 'Fica acordado no descanso longo.'], ['Fala na mente', 'Fala na mente de quem deixar, até 36 metros.']],

    /* Outros livros */
    'Draconato Cromático': [['Seu dragão', 'Escolha a cor. Negro: ácido. Azul: raio. Verde: veneno. Vermelho: fogo. Branco: frio.'], sopro('linha de 9 metros'), RES_DRACO,
      ['Escudo de dragão', `Nível 5: gasta a ação e não sofre o dano do tipo do seu dragão por 1 minuto. ${UMA}`]],
    'Draconato de Gemas': [['Seu dragão', 'Escolha a pedra. Ametista: energia. Cristal: radiante. Esmeralda: psíquico. Safira: trovão. Topázio: necrótico.'], sopro('cone de 4,5 metros'), RES_DRACO,
      ['Fala na mente', 'Manda recados na mente de quem você vê, até 9 metros.'], ['Asas de luz', `Nível 5: gasta a ação bônus e voa por 1 minuto. ${UMA}`]],
    'Draconato Metálico': [['Seu dragão', 'Escolha o metal. Latão ou ouro: fogo. Bronze: raio. Cobre: ácido. Prata: frio.'], sopro('cone de 4,5 metros'), RES_DRACO,
      ['Segundo sopro', `Nível 5: no lugar de um ataque, sopra em cone de 4,5 metros, CD {CD CON}. Escolha: o alvo perde as ações (testa CON), ou é jogado 6 metros e cai (testa FOR). ${UMA}`]],
    'Grung': [PERCEPCAO, ANFIBIO, ['Imune a veneno', 'Veneno não faz nada em você.'],
      ['Pele venenosa', 'Quem toca em você testa CON, CD 12, ou fica envenenado por 1 minuto.'],
      ['Arma venenosa', 'Pode passar o veneno em arma de furar. O alvo testa CON, CD 12, ou sofre +2d4 de dano.'],
      ['Pulo alto', 'Pula até 7,5 metros de distância e 4,5 metros de altura.'],
      ['Precisa de água', 'Fique 1 hora na água por dia. Se não, ganha 1 nível de exaustão.']],
    'Kender': [['Sem medo', `Tem vantagem para resistir ao medo. Se falhar, pode passar mesmo assim. ${UMA}`],
      ['Curioso', 'Marque 1 perícia: Furtividade, Intuição, Investigação, Prestidigitação ou Sobrevivência.'],
      ['Provocar', `Gasta a ação bônus e provoca alguém até 18 metros. O alvo testa SAB, CD 8+{P}+seu INT, SAB ou CAR. Se falhar, tem desvantagem para atacar os outros até seu próximo turno. ${VEZES}`]],
    'Linhagem Personalizada': [['Talento', 'Escolha 1 talento.'], ['Escolha um', 'Enxergar no escuro até 18 metros, ou marcar 1 perícia.']],
    'Locathah': [['Pele dura', 'Sem armadura, sua CA é {CA12}. Escudo soma.'], ['Atento e forte', 'Marque Atletismo e Percepção.'],
      ['Vontade forte', 'Tem vantagem para resistir a feitiço, medo, paralisia, veneno, atordoamento e sono.'],
      ['Respira na água', 'Respira no ar e na água. Precisa mergulhar a cada 4 horas.']],
    'Owlin (Povo-Coruja)': [VISAO36, VOO, ['Penas silenciosas', 'Marque a perícia Furtividade.']],
    'Verdan': [['Sangue que cura', 'No descanso curto, tirou 1 ou 2 no dado de vida? Role de novo.'],
      ['Fala na mente', 'Passa ideias simples para quem você vê, até 9 metros.'], ['Bom de conversa', 'Marque a perícia Persuasão.'],
      ['Mente atenta', 'Tem vantagem para resistir com SAB e CAR.']]
  };

  /* O que é cada raça, em uma ou duas frases simples. Aparece logo abaixo do campo Raça. */
  window.MesaRacasSobre = {
    'Humano': 'Gente comum, como nós. Aprende rápido e serve para qualquer classe.',
    'Humano Variante': 'Humano que já começa com um talento especial. Serve para qualquer classe.',
    'Elfo': 'Povo mágico de orelhas pontudas. Vive séculos. É ágil e enxerga bem.',
    'Alto Elfo': 'Elfo estudioso, que já nasce sabendo um truque de magia. Bom para mago.',
    'Elfo da Floresta': 'Elfo que vive na mata. É rápido e sabe se esconder. Bom para Ranger.',
    'Elfo Negro (Drow)': 'Elfo que vive debaixo da terra. Vê muito bem no escuro e tem magia própria.',
    'Anão': 'Baixo, forte e teimoso. Vive em montanhas. Aguenta bem o veneno.',
    'Anão da Colina': 'Anão sábio e muito resistente. Tem mais vida. Bom para clérigo.',
    'Anão da Montanha': 'Anão muito forte, que usa armadura. Bom para lutar de perto.',
    'Halfling': 'Povo bem pequeno, calmo e com muita sorte.',
    'Halfling Pés-Leves': 'Halfling simpático, que se esconde fácil. Bom para ladino.',
    'Halfling Robusto': 'Halfling mais resistente. Aguenta bem o veneno.',
    'Draconato': 'Parece um dragão em pé. É forte e solta sopro de fogo, gelo ou outro.',
    'Gnomo': 'Povo pequeno, curioso e muito inteligente. Resiste bem a magia.',
    'Gnomo da Floresta': 'Gnomo que faz ilusões e conversa com bichos pequenos.',
    'Gnomo das Rochas': 'Gnomo inventor, que monta pequenas máquinas.',
    'Meio-Elfo': 'Filho de humano com elfo. É simpático e sabe fazer de tudo.',
    'Meio-Orc': 'Filho de humano com orc. É forte, bate pesado e não cai fácil.',
    'Tiefling': 'Tem chifres e cauda, por causa de sangue de demônio. Usa magia e resiste ao fogo.',
    'Aarakocra': 'Homem-pássaro. Tem asas e voa desde o começo.',
    'Aasimar': 'Tem sangue de anjo. Cura com as mãos e brilha na luta.',
    'Bugbear': 'Goblin grande e peludo. Tem braços longos e ataca de surpresa.',
    'Centauro': 'Metade gente, metade cavalo. Corre muito e dá coices.',
    'Changeling': 'Muda o rosto e o corpo quando quer. Ótimo para enganar.',
    'Duergar (Anão Cinzento)': 'Anão que vive debaixo da terra. Pode crescer e ficar invisível.',
    'Eladrin': 'Elfo do mundo das fadas. Muda com as estações e se teleporta.',
    'Elfo do Mar': 'Elfo que vive no mar. Nada bem e respira na água.',
    'Fada': 'Bem pequena, com asas. Voa e faz magia.',
    'Firbolg': 'Gigante gentil, que protege a floresta. Fica invisível e fala com bichos.',
    'Genasi da Água': 'Tem o poder da água no sangue. Nada e respira no fundo do mar.',
    'Genasi do Ar': 'Tem o poder do vento no sangue. É rápido e nunca perde o fôlego.',
    'Genasi do Fogo': 'Tem o poder do fogo no sangue. Solta chamas e resiste a elas.',
    'Genasi da Terra': 'Tem o poder da pedra no sangue. É firme e anda bem em qualquer chão.',
    'Githyanki': 'Guerreiro magro que vive entre os mundos. Usa o poder da mente.',
    'Githzerai': 'Vive como monge. Tem a mente calma e se protege com ela.',
    'Gnomo das Profundezas (Svirfneblin)': 'Gnomo que vive debaixo da terra. Vê longe no escuro e se esconde bem.',
    'Goblin': 'Pequeno, verde e esperto. Bate e foge rápido.',
    'Golias': 'Quase um gigante. Vem da montanha, é forte e aguenta pancada.',
    'Harengon': 'Homem-coelho. Pula longe e costuma agir primeiro.',
    'Hobgoblin': 'Goblin soldado. Luta melhor junto com o grupo.',
    'Kenku': 'Homem-corvo sem asas. Imita qualquer som ou voz.',
    'Kobold': 'Pequeno, parecido com um lagarto. Tem um pouco de dragão e ajuda o grupo a acertar.',
    'Minotauro': 'Homem com cabeça de touro. Ataca com os chifres e nunca se perde.',
    'Orc': 'Grande e muito forte. Corre para cima do inimigo e não cai fácil.',
    'Povo-Lagarto': 'Homem-lagarto. Tem pele dura, morde e nada bem.',
    'Sátiro': 'Metade gente, metade bode. Adora festa e resiste a magia.',
    'Shadar-kai': 'Elfo do mundo das sombras. Serve à Rainha Corvo e se teleporta.',
    'Tabaxi': 'Homem-gato. É muito rápido, escala e se esconde bem.',
    'Tortle': 'Homem-tartaruga. O casco protege sem precisar de armadura.',
    'Transmorfo (Shifter)': 'Tem sangue de lobisomem. Vira meio fera durante a luta.',
    'Tritão': 'Guardião do fundo do mar. Respira na água e controla o vento e a névoa.',
    'Yuan-ti': 'Gente com sangue de cobra. Resiste a magia e a veneno.',
    'Dhampir': 'Meio vampiro. Morde para ganhar força e anda pelas paredes.',
    'Renascido (Reborn)': 'Morreu e voltou. Não come, não dorme e lembra de outra vida.',
    'Sangue Maldito (Hexblood)': 'Mudado pela magia de uma bruxa. Lança maldições e espia de longe.',
    'Forjado Bélico (Warforged)': 'Homem de metal e madeira, feito para a guerra. Não come nem dorme.',
    'Kalashtar': 'Gente ligada a um espírito dos sonhos. Fala direto na mente dos outros.',
    'Híbrido Simic': 'Gente com partes de animal, criada em laboratório. Você escolhe as partes.',
    'Leonino': 'Homem-leão. É forte e assusta com o rugido.',
    'Loxodonte': 'Homem-elefante. É calmo e forte, e usa a tromba como mão.',
    'Vedalkeano': 'Alto e de pele azul. Pensa com calma e faz tudo com cuidado.',
    'Autognomo': 'Robô feito por gnomos. Tem corpo de metal e pode ser consertado.',
    'Elfo Astral': 'Elfo que vive entre as estrelas. Usa luz e se teleporta.',
    'Giff': 'Homem-hipopótamo. É muito forte e adora armas de fogo.',
    'Hadozee': 'Homem-macaco. Usa os pés como mãos e plana no ar.',
    'Plasmoide': 'Feito de gosma. Muda de forma e passa por frestas.',
    'Thri-kreen': 'Homem-inseto de quatro braços. Tem casca dura e fala pela mente.',
    'Draconato Cromático': 'Draconato de dragão colorido. Solta sopro em linha reta, bem longe.',
    'Draconato de Gemas': 'Draconato de dragão de pedra preciosa. Fala na mente e ganha asas de luz.',
    'Draconato Metálico': 'Draconato de dragão de metal. Tem dois tipos de sopro.',
    'Grung': 'Homem-sapo pequeno. A pele tem veneno. Precisa de água todo dia.',
    'Kender': 'Pequeno, curioso e sem medo. Irrita os inimigos com provocações.',
    'Linhagem Personalizada': 'Você inventa a raça. Ganha um talento e escolhe um poder.',
    'Locathah': 'Homem-peixe. Nada bem, tem pele dura e mente forte.',
    'Owlin (Povo-Coruja)': 'Homem-coruja. Voa sem fazer barulho e vê longe no escuro.',
    'Verdan': 'Goblin mudado por uma magia antiga. É simpático e fala na mente.'
  };
})();
