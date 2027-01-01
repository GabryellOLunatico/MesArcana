/* MesArcana · magias da ficha D&D 5e (2014)
   Usado por fichas.html (escolher as magias) e por arena.html (mostrar as do personagem), com regras.js e ataques.js.
   A aba Livros do index.html (consulta.js) usa só a lista de magias prontas.

   Números das magias: System Reference Document 5.1 (SRD 5.1), de Wizards of the Coast LLC, com a licença
   Creative Commons Attribution 4.0 (https://creativecommons.org/licenses/by/4.0/legalcode), traduzidos e resumidos.
   As frases são nossas, curtas e simples.

   Na ficha: sheet.spellList = [{ id, key, ...o que o jogador mudou }]
     key:    código da magia pronta, que não pode mudar (nome e frase podem); magia criada pelo jogador não tem key
     campos: nome, circulo (0 = truque), tempo, alcance, duracao, conc, ritual, comp, teste ('', 'ataque' ou o atributo
             da salvaguarda), dano, cura (o dano é vida devolvida), efeito
   Cada linha da lista: [key, nome, círculo, classes, tempo, alcance, duração, marcas, componentes, teste, dano, com espaço maior, frase]
     classes: a artífice · b bardo · c clérigo · d druida · f feiticeiro · m mago · p paladino · r ranger · x bruxo
     marcas:  c concentração · r ritual · t truque que cresce no nível 5, 11 e 17 · h cura · v a "cura" é vida extra · s soma o atributo */
(() => {
  'use strict';
  const LISTA = [
    ["druidcraft", "Arte druídica", 0, "d", "1 ação", "9 m", "Na hora", "", "V, S", "", "", "", "Pequeno efeito da natureza: prever o clima, abrir uma flor, acender uma vela."],
    ["shillelagh", "Bordão místico", 0, "d", "1 ação bônus", "Toque", "1 minuto", "", "V, S, M", "", "", "", "Seu bordão ou clava causa 1d8 e usa o atributo da magia."],
    ["acid-splash", "Borrifo de ácido", 0, "afm", "1 ação", "18 m", "Na hora", "t", "V, S", "dex", "1d6 ácido", "", "Joga ácido em 1 alvo, ou em 2 que estejam colados."],
    ["sacred-flame", "Chama sagrada", 0, "c", "1 ação", "18 m", "Na hora", "t", "V, S", "dex", "1d8 radiante", "", "Luz cai do céu no alvo. Cobertura não ajuda."],
    ["thorn-whip", "Chicote de espinhos", 0, "ad", "1 ação", "9 m", "Na hora", "t", "V, S, M", "ataque", "1d6 perfurante", "", "Puxa o alvo 3 metros para perto de você."],
    ["mending", "Consertar", 0, "abcdfm", "1 minuto", "Toque", "Na hora", "", "V, S, M", "", "", "", "Conserta um rasgo ou quebra pequena em um objeto."],
    ["dancing-lights", "Globos de luz", 0, "abfm", "1 ação", "36 m", "1 minuto", "c", "V, S, M", "", "", "", "Cria até 4 luzes que voam e você move."],
    ["true-strike", "Golpe certeiro", 0, "bfmx", "1 ação", "9 m", "1 rodada", "c", "S", "", "", "", "No próximo turno, tem vantagem no primeiro ataque contra o alvo."],
    ["minor-illusion", "Ilusão menor", 0, "bfmx", "1 ação", "9 m", "1 minuto", "", "S, M", "", "", "", "Cria um som ou a imagem de um objeto."],
    ["light", "Luz", 0, "abcfm", "1 ação", "Toque", "1 hora", "", "V, M", "dex", "", "", "Um objeto brilha como tocha."],
    ["mage-hand", "Mãos mágicas", 0, "abfmx", "1 ação", "9 m", "1 minuto", "", "V, S", "", "", "", "Mão fantasma que pega e leva coisas de até 5 kg."],
    ["message", "Mensagem", 0, "abfm", "1 ação", "36 m", "1 rodada", "", "V, S, M", "", "", "", "Cochicha para alguém longe, e só ele ouve e responde."],
    ["guidance", "Orientação", 0, "acd", "1 ação", "Toque", "1 minuto", "c", "V, S", "", "", "", "O alvo soma 1d4 em um teste de atributo."],
    ["spare-the-dying", "Poupar os moribundos", 0, "ac", "1 ação", "Toque", "Na hora", "", "V, S", "", "", "", "Alguém com 0 de vida para de morrer."],
    ["prestidigitation", "Prestidigitação", 0, "abfmx", "1 ação", "3 m", "1 hora", "", "V, S", "", "", "", "Truque pequeno: limpar, sujar, acender, esfriar ou dar sabor."],
    ["produce-flame", "Produzir chama", 0, "d", "1 ação", "Você (joga a 9 m)", "10 minutos", "t", "V, S", "ataque", "1d8 fogo", "", "Chama na mão que ilumina e pode ser atirada."],
    ["fire-bolt", "Raio de fogo", 0, "afm", "1 ação", "36 m", "Na hora", "t", "V, S", "ataque", "1d10 fogo", "", "Atira fogo em uma criatura ou objeto."],
    ["ray-of-frost", "Raio de gelo", 0, "afm", "1 ação", "18 m", "Na hora", "t", "V, S", "ataque", "1d8 frio", "", "Raio frio. O alvo anda 3 metros a menos."],
    ["poison-spray", "Rajada de veneno", 0, "adfmx", "1 ação", "3 m", "Na hora", "t", "V, S", "con", "1d12 veneno", "", "Sopra gás venenoso em alguém perto."],
    ["eldritch-blast", "Rajada mística", 0, "x", "1 ação", "36 m", "Na hora", "", "V, S", "ataque", "1d10 energia", "", "Raio de energia. No nível 5 são 2 raios, no 11 são 3 e no 17 são 4."],
    ["resistance", "Resistência", 0, "acd", "1 ação", "Toque", "1 minuto", "c", "V, S, M", "", "", "", "O alvo soma 1d4 em uma salvaguarda."],
    ["thaumaturgy", "Taumaturgia", 0, "c", "1 ação", "9 m", "1 minuto", "", "V", "", "", "", "Pequeno sinal divino: voz alta, tremor ou chama que muda."],
    ["chill-touch", "Toque arrepiante", 0, "fmx", "1 ação", "36 m", "1 rodada", "t", "V, S", "ataque", "1d8 necrótico", "", "Mão fantasma. O alvo não recupera vida até o seu próximo turno."],
    ["shocking-grasp", "Toque chocante", 0, "afm", "1 ação", "Toque", "Na hora", "t", "V, S", "ataque", "1d8 raio", "", "Choque. O alvo não pode usar reação. Vantagem contra quem usa metal."],
    ["vicious-mockery", "Zombaria viciosa", 0, "b", "1 ação", "18 m", "Na hora", "t", "V", "wis", "1d4 psíquico", "", "Ofensa mágica. O alvo tem desvantagem no próximo ataque."],
    ["alarm", "Alarme", 1, "amr", "1 minuto", "9 m", "8 horas", "r", "V, S, M", "", "", "", "Avisa quando alguém entra no lugar."],
    ["animal-friendship", "Amizade animal", 1, "bdr", "1 ação", "9 m", "24 horas", "", "V, S, M", "wis", "", "", "Um animal vê que você não quer fazer mal a ele."],
    ["grease", "Área escorregadia", 1, "am", "1 ação", "18 m (área de 3 m)", "1 minuto", "", "V, S, M", "dex", "", "", "O chão fica liso, e quem falha cai."],
    ["mage-armor", "Armadura arcana", 1, "fm", "1 ação", "Toque", "8 horas", "", "V, S, M", "", "", "", "Sem armadura, a CA do alvo vira 13 + Destreza."],
    ["bless", "Bênção", 1, "cp", "1 ação", "9 m", "1 minuto", "c", "V, S, M", "", "", "", "Até 3 aliados somam 1d4 nos ataques e salvaguardas."],
    ["goodberry", "Bom fruto", 1, "dr", "1 ação", "Toque", "Na hora", "", "V, S, M", "", "", "", "Cria 10 frutinhas. Cada uma cura 1 de vida e alimenta por 1 dia."],
    ["hex", "Bruxaria", 1, "x", "1 ação bônus", "27 m", "1 hora", "c", "V, S, M", "", "1d6 necrótico", "", "Seus ataques no alvo causam mais esse dano. Ele piora em um atributo."],
    ["command", "Comando", 1, "cp", "1 ação", "18 m", "1 rodada", "", "V", "wis", "", "", "Dá uma ordem de uma palavra: pare, fuja, largue."],
    ["comprehend-languages", "Compreender idiomas", 1, "bfmx", "1 ação", "Você", "1 hora", "r", "V, S, M", "", "", "", "Entende tudo o que ouve e lê."],
    ["entangle", "Constrição", 1, "d", "1 ação", "27 m (área de 6 m)", "1 minuto", "c", "V, S", "str", "", "", "Plantas prendem quem está na área."],
    ["create-or-destroy-water", "Criar ou destruir água", 1, "cd", "1 ação", "9 m", "Na hora", "", "V, S, M", "", "", "", "Cria ou some com até 40 litros de água."],
    ["cure-wounds", "Curar ferimentos", 1, "abcdpr", "1 ação", "Toque", "Na hora", "hs", "V, S", "", "1d8", "+1d8", "Toca em alguém e devolve vida."],
    ["detect-magic", "Detectar magia", 1, "abcdfmpr", "1 ação", "Você", "10 minutos", "cr", "V, S", "", "", "", "Sente magia por perto."],
    ["detect-evil-and-good", "Detectar o bem e o mal", 1, "cp", "1 ação", "Você", "10 minutos", "c", "V, S", "", "", "", "Sente celestiais, demônios, fadas e mortos-vivos por perto."],
    ["detect-poison-and-disease", "Detectar veneno e doença", 1, "cdpr", "1 ação", "Você", "10 minutos", "cr", "V, S, M", "", "", "", "Sente veneno e doença por perto."],
    ["floating-disk", "Disco flutuante", 1, "m", "1 ação", "9 m", "1 hora", "r", "V, S, M", "", "", "", "Disco que carrega até 250 kg e segue você."],
    ["disguise-self", "Disfarçar-se", 1, "abfm", "1 ação", "Você", "1 hora", "", "V, S", "", "", "", "Muda a sua aparência."],
    ["find-familiar", "Encontrar familiar", 1, "m", "1 hora", "3 m", "Na hora", "r", "V, S, M", "", "", "", "Chama um espírito em forma de animal para ajudar."],
    ["charm-person", "Enfeitiçar pessoa", 1, "bdfmx", "1 ação", "9 m", "1 hora", "", "V, S", "wis", "", "", "Uma pessoa passa a ver você como amigo."],
    ["illusory-script", "Escrita ilusória", 1, "bmx", "1 minuto", "Toque", "10 dias", "r", "S, M", "", "", "", "Só quem você escolher consegue ler o texto."],
    ["shield", "Escudo arcano", 1, "fm", "1 reação", "Você", "1 rodada", "", "V, S", "", "", "", "Ganha +5 na CA até o seu próximo turno. Vale contra o ataque que acertou."],
    ["shield-of-faith", "Escudo da fé", 1, "cp", "1 ação bônus", "18 m", "10 minutos", "c", "V, S, M", "", "", "", "O alvo ganha +2 na CA."],
    ["speak-with-animals", "Falar com animais", 1, "bdr", "1 ação", "Você", "10 minutos", "r", "V, S", "", "", "", "Conversa com bichos."],
    ["divine-favor", "Favor divino", 1, "p", "1 ação bônus", "Você", "1 minuto", "c", "V, S", "", "1d4 radiante", "", "Seus ataques com arma causam mais 1d4."],
    ["faerie-fire", "Fogo das fadas", 1, "abd", "1 ação", "18 m (área de 6 m)", "1 minuto", "c", "V", "dex", "", "", "Quem falha brilha, e os ataques contra ele têm vantagem."],
    ["heroism", "Heroísmo", 1, "bp", "1 ação", "Toque", "1 minuto", "c", "V, S", "", "", "", "O alvo não sente medo e ganha vida extra todo turno."],
    ["identify", "Identificação", 1, "abm", "1 minuto", "Toque", "Na hora", "r", "V, S, M", "", "", "", "Descobre o que um item mágico faz."],
    ["silent-image", "Imagem silenciosa", 1, "bfm", "1 ação", "18 m", "10 minutos", "c", "V, S, M", "", "", "", "Cria uma imagem falsa, sem som."],
    ["inflict-wounds", "Infligir ferimentos", 1, "c", "1 ação", "Toque", "Na hora", "", "V, S", "ataque", "3d10 necrótico", "+1d10", "O seu toque causa um ferimento grave."],
    ["color-spray", "Leque cromático", 1, "fm", "1 ação", "Você (cone de 4,5 m)", "1 rodada", "", "V, S, M", "", "", "", "Luzes cegam inimigos. Rola 6d10: afeta essa quantidade de vida, começando por quem tem menos."],
    ["burning-hands", "Mãos flamejantes", 1, "fm", "1 ação", "Você (cone de 4,5 m)", "Na hora", "", "V, S", "dex", "3d6 fogo", "+1d6", "Fogo sai das suas mãos em leque."],
    ["hunters-mark", "Marca do caçador", 1, "r", "1 ação bônus", "27 m", "1 hora", "c", "V", "", "1d6", "", "Seus ataques com arma no alvo causam mais 1d6."],
    ["magic-missile", "Mísseis mágicos", 1, "fm", "1 ação", "36 m", "Na hora", "", "V, S", "", "1d4 + 1 energia", "+1 dardo", "3 dardos que acertam sempre. Cada um causa esse dano."],
    ["fog-cloud", "Névoa", 1, "dfmr", "1 ação", "36 m", "1 hora", "c", "V, S", "", "", "", "Nuvem que ninguém enxerga através."],
    ["thunderwave", "Onda trovejante", 1, "bdfm", "1 ação", "Você (área de 4,5 m)", "Na hora", "", "V, S", "con", "2d8 trovão", "+1d8", "Onda de som. Quem falha é empurrado 3 metros."],
    ["chromatic-orb", "Orbe cromático", 1, "fm", "1 ação", "27 m", "Na hora", "", "V, S, M", "ataque", "3d8", "+1d8", "Escolha: ácido, frio, fogo, raio, veneno ou trovão."],
    ["healing-word", "Palavra curativa", 1, "bcd", "1 ação bônus", "18 m", "Na hora", "hs", "V", "", "1d4", "+1d4", "Cura alguém de longe com uma palavra."],
    ["longstrider", "Passos longos", 1, "abdmr", "1 ação", "Toque", "1 hora", "", "V, S, M", "", "", "", "O alvo anda 3 metros a mais."],
    ["bane", "Perdição", 1, "bc", "1 ação", "9 m", "1 minuto", "c", "V, S, M", "cha", "", "", "Até 3 inimigos tiram 1d4 dos ataques e salvaguardas."],
    ["protection-from-evil-and-good", "Proteção contra o bem e o mal", 1, "cmpx", "1 ação", "Toque", "10 minutos", "c", "V, S, M", "", "", "", "Protege de celestiais, demônios, fadas e mortos-vivos."],
    ["purify-food-and-drink", "Purificar alimentos", 1, "acdp", "1 ação", "3 m", "Na hora", "r", "V, S", "", "", "", "Tira veneno e doença da comida e da bebida."],
    ["feather-fall", "Queda suave", 1, "abfm", "1 reação", "18 m", "1 minuto", "", "V, M", "", "", "", "Até 5 criaturas caem devagar e não se machucam."],
    ["ray-of-sickness", "Raio adoecente", 1, "fm", "1 ação", "18 m", "Na hora", "", "V, S", "ataque", "2d8 veneno", "+1d8", "O alvo testa Constituição. Se falhar, fica envenenado."],
    ["witch-bolt", "Raio de bruxa", 1, "fmx", "1 ação", "9 m", "1 minuto", "c", "V, S, M", "ataque", "1d12 raio", "+1d12", "Todo turno, use a ação para ferir o alvo de novo."],
    ["guiding-bolt", "Raio guia", 1, "c", "1 ação", "36 m", "1 rodada", "", "V, S", "ataque", "4d6 radiante", "+1d6", "Luz fere o alvo. O próximo ataque contra ele tem vantagem."],
    ["hellish-rebuke", "Repreensão infernal", 1, "x", "1 reação", "18 m", "Na hora", "", "V, S", "dex", "2d10 fogo", "+1d10", "Quando alguém fere você, ele pega fogo."],
    ["expeditious-retreat", "Retirada acelerada", 1, "afmx", "1 ação bônus", "Você", "10 minutos", "c", "V, S", "", "", "", "Pode correr com a ação bônus."],
    ["hideous-laughter", "Riso histérico", 1, "bm", "1 ação", "9 m", "1 minuto", "c", "V, S, M", "wis", "", "", "O alvo cai no chão rindo e não consegue agir."],
    ["jump", "Salto", 1, "adfmr", "1 ação", "Toque", "1 minuto", "", "V, S, M", "", "", "", "O alvo pula 3 vezes mais longe."],
    ["sanctuary", "Santuário", 1, "ac", "1 ação bônus", "9 m", "1 minuto", "", "V, S, M", "", "", "", "Quem quer atacar o alvo precisa passar no teste primeiro."],
    ["unseen-servant", "Servo invisível", 1, "bmx", "1 ação", "18 m", "1 hora", "r", "V, S, M", "", "", "", "Ajudante invisível que faz tarefas simples."],
    ["sleep", "Sono", 1, "bfm", "1 ação", "27 m (raio de 6 m)", "1 minuto", "", "V, S, M", "", "", "", "Rola 5d8: essa quantidade de vida dorme, começando por quem tem menos."],
    ["false-life", "Vitalidade falsa", 1, "afm", "1 ação", "Você", "1 hora", "hv", "V, S, M", "", "1d4 + 4", "+5", "Ganha 1d4 + 4 de vida extra."],
    ["calm-emotions", "Acalmar emoções", 2, "bc", "1 ação", "18 m (raio de 6 m)", "1 minuto", "c", "V, S", "cha", "", "", "Acalma pessoas, tira medo e encanto."],
    ["alter-self", "Alterar-se", 2, "afm", "1 ação", "Você", "1 hora", "c", "V, S", "", "", "", "Muda o seu corpo: respira na água, muda de rosto ou ganha garras."],
    ["enhance-ability", "Aprimorar atributo", 2, "abcdf", "1 ação", "Toque", "1 hora", "c", "V, S, M", "", "", "", "O alvo tem vantagem nos testes de um atributo."],
    ["spiritual-weapon", "Arma espiritual", 2, "c", "1 ação bônus", "18 m", "1 minuto", "s", "V, S", "ataque", "1d8 energia", "+1d8 2", "Arma de luz que ataca com a sua ação bônus."],
    ["magic-weapon", "Arma mágica", 2, "amp", "1 ação bônus", "Toque", "1 hora", "c", "V, S", "", "", "", "Uma arma ganha +1 no acerto e no dano."],
    ["knock", "Arrombar", 2, "bfm", "1 ação", "18 m", "Na hora", "", "V", "", "", "", "Abre uma fechadura, com um barulho alto."],
    ["augury", "Augúrio", 2, "c", "1 minuto", "Você", "Na hora", "r", "V, S, M", "", "", "", "Pergunta se um plano vai dar certo ou errado."],
    ["enlarge-reduce", "Aumentar/Reduzir", 2, "afm", "1 ação", "9 m", "1 minuto", "c", "V, S, M", "con", "", "", "O alvo cresce (+1d4 no dano) ou encolhe (-1d4 no dano)."],
    ["arcanists-magic-aura", "Aura mágica do arcanista", 2, "m", "1 ação", "Toque", "24 horas", "", "V, S, M", "", "", "", "Engana magias que descobrem coisas sobre o alvo."],
    ["aid", "Auxílio", 2, "acp", "1 ação", "9 m", "8 horas", "", "V, S, M", "", "", "", "Até 3 aliados ganham 5 de vida e de vida máxima."],
    ["magic-mouth", "Boca mágica", 2, "abm", "1 minuto", "9 m", "Até ser dissipada", "r", "V, S, M", "", "", "", "Um objeto fala um recado quando algo acontece."],
    ["enthrall", "Cativar", 2, "bx", "1 ação", "18 m", "1 minuto", "", "V, S", "wis", "", "", "Quem ouve presta atenção em você e percebe menos os outros."],
    ["blindness-deafness", "Cegueira/Surdez", 2, "bcfm", "1 ação", "9 m", "1 minuto", "", "V", "con", "", "", "O alvo fica cego ou surdo."],
    ["continual-flame", "Chama contínua", 2, "acm", "1 ação", "Toque", "Até ser dissipada", "", "V, S, M", "", "", "", "Chama que não queima e não apaga."],
    ["find-steed", "Convocar montaria", 2, "p", "10 minutos", "9 m", "Na hora", "", "V, S", "", "", "", "Chama um espírito em forma de cavalo ou outra montaria."],
    ["spike-growth", "Crescer espinhos", 2, "dr", "1 ação", "45 m", "10 minutos", "c", "V, S, M", "", "2d4 perfurante", "", "Chão de espinhos: esse dano a cada 1,5 metro andado."],
    ["gentle-repose", "Descanso tranquilo", 2, "cm", "1 ação", "Toque", "10 dias", "r", "V, S, M", "", "", "", "Um corpo morto não apodrece nem vira morto-vivo."],
    ["shatter", "Despedaçar", 2, "bfmx", "1 ação", "18 m (raio de 3 m)", "Na hora", "", "V, S, M", "con", "3d8 trovão", "+1d8", "Barulho forte que fere criaturas e quebra objetos."],
    ["branding-smite", "Destruição marcante", 2, "p", "1 ação bônus", "Você", "1 minuto", "c", "V", "", "2d6 radiante", "+1d6", "Seu próximo acerto com arma causa mais dano, e o alvo brilha."],
    ["detect-thoughts", "Detectar pensamentos", 2, "bfm", "1 ação", "Você", "1 minuto", "c", "V, S, M", "", "", "", "Lê o que os outros estão pensando."],
    ["find-traps", "Encontrar armadilhas", 2, "cdr", "1 ação", "36 m", "Na hora", "", "V, S", "", "", "", "Sente se há armadilhas na sua vista."],
    ["darkness", "Escuridão", 2, "fmx", "1 ação", "18 m", "10 minutos", "c", "V, M", "", "", "", "Escuro mágico, que nem visão no escuro atravessa."],
    ["flaming-sphere", "Esfera flamejante", 2, "dm", "1 ação", "18 m (raio de 1,5 m)", "1 minuto", "c", "V, S, M", "dex", "2d6 fogo", "+1d6", "Bola de fogo que você empurra com a ação bônus."],
    ["heat-metal", "Esquentar metal", 2, "abd", "1 ação", "18 m", "1 minuto", "c", "V, S, M", "con", "2d8 fogo", "+1d8", "Metal fica em brasa. Repete o dano com a ação bônus."],
    ["acid-arrow", "Flecha ácida", 2, "m", "1 ação", "27 m", "Na hora", "", "V, S, M", "ataque", "4d4 ácido", "+1d4", "Acertou: causa mais 2d4 no fim do próximo turno do alvo. Errou: metade do dano."],
    ["hold-person", "Imobilizar pessoa", 2, "bcdfmx", "1 ação", "18 m", "1 minuto", "c", "V, S, M", "wis", "", "", "Uma pessoa fica paralisada. Testa de novo no fim de cada turno."],
    ["invisibility", "Invisibilidade", 2, "abfmx", "1 ação", "Toque", "1 hora", "c", "V, S, M", "", "", "", "O alvo some até atacar ou fazer magia."],
    ["flame-blade", "Lâmina de chamas", 2, "d", "1 ação bônus", "Você", "10 minutos", "c", "V, S, M", "ataque", "3d6 fogo", "+1d6 2", "Espada de fogo na mão. Atacar com ela gasta a ação."],
    ["levitate", "Levitação", 2, "afm", "1 ação", "18 m", "10 minutos", "c", "V, S, M", "", "", "", "O alvo sobe até 6 metros no ar."],
    ["locate-animals-or-plants", "Localizar animais ou plantas", 2, "bdr", "1 ação", "Você", "Na hora", "r", "V, S, M", "", "", "", "Descobre onde está um tipo de bicho ou planta."],
    ["locate-object", "Localizar objeto", 2, "bcdmpr", "1 ação", "Você", "10 minutos", "c", "V, S, M", "", "", "", "Sente para que lado está um objeto."],
    ["gust-of-wind", "Lufada de vento", 2, "dfm", "1 ação", "Você (linha de 18 m)", "1 minuto", "c", "V, S, M", "str", "", "", "Vento forte empurra quem falha 4,5 metros."],
    ["animal-messenger", "Mensageiro animal", 2, "bdr", "1 ação", "9 m", "24 horas", "r", "V, S, M", "", "", "", "Um bicho pequeno leva um recado."],
    ["blur", "Nublar", 2, "afm", "1 ação", "Você", "1 minuto", "c", "V", "", "", "", "Quem ataca você tem desvantagem."],
    ["prayer-of-healing", "Oração curativa", 2, "c", "10 minutos", "9 m", "Na hora", "hs", "V", "", "2d8", "+1d8", "Cura até 6 pessoas, fora do combate."],
    ["misty-step", "Passo nebuloso", 2, "fmx", "1 ação bônus", "Você", "Na hora", "", "V", "", "", "", "Aparece em outro lugar que você vê, a até 9 metros."],
    ["pass-without-trace", "Passos sem pegadas", 2, "dr", "1 ação", "Você", "1 hora", "c", "V, S, M", "", "", "", "Você e seus aliados somam 10 em Furtividade."],
    ["spider-climb", "Patas de aranha", 2, "afmx", "1 ação", "Toque", "1 hora", "c", "V, S, M", "", "", "", "O alvo anda em paredes e no teto."],
    ["barkskin", "Pele de árvore", 2, "dr", "1 ação", "Toque", "1 hora", "c", "V, S, M", "", "", "", "A CA do alvo não fica menor que 16."],
    ["protection-from-poison", "Proteção contra veneno", 2, "acdpr", "1 ação", "Toque", "1 hora", "", "V, S", "", "", "", "Tira um veneno e protege contra outros."],
    ["scorching-ray", "Raio ardente", 2, "fm", "1 ação", "36 m", "Na hora", "", "V, S", "ataque", "2d6 fogo", "+1 raio", "3 raios. Role um ataque para cada um. Cada um causa esse dano."],
    ["ray-of-enfeeblement", "Raio do enfraquecimento", 2, "mx", "1 ação", "18 m", "1 minuto", "c", "V, S", "ataque", "", "", "Se acertar, o alvo causa metade do dano com ataques de Força. Testa Constituição no fim de cada turno."],
    ["moonbeam", "Raio lunar", 2, "d", "1 ação", "36 m (raio de 1,5 m)", "1 minuto", "c", "V, S, M", "con", "2d10 radiante", "+1d10", "Luz da lua fere quem entra ou começa o turno nela."],
    ["mirror-image", "Reflexos", 2, "fmx", "1 ação", "Você", "1 minuto", "", "V, S", "", "", "", "3 cópias suas confundem quem ataca."],
    ["lesser-restoration", "Restauração menor", 2, "abcdpr", "1 ação", "Toque", "Na hora", "", "V, S", "", "", "", "Tira uma doença, cegueira, surdez, paralisia ou veneno."],
    ["silence", "Silêncio", 2, "bcr", "1 ação", "36 m", "10 minutos", "cr", "V, S", "", "", "", "Na área não há som, nem magia que precise de voz."],
    ["suggestion", "Sugestão", 2, "bfmx", "1 ação", "9 m", "8 horas", "c", "V, M", "wis", "", "", "O alvo faz algo que você sugere e que pareça razoável."],
    ["web", "Teia", 2, "afm", "1 ação", "18 m (área de 6 m)", "1 hora", "c", "V, S, M", "dex", "", "", "Teias prendem quem está na área."],
    ["arcane-lock", "Tranca arcana", 2, "am", "1 ação", "Toque", "Até ser dissipada", "", "V, S, M", "", "", "", "Tranca uma porta ou baú com magia."],
    ["rope-trick", "Truque da corda", 2, "am", "1 ação", "Toque", "1 hora", "", "V, S, M", "", "", "", "Corda leva a um esconderijo onde cabem 8."],
    ["see-invisibility", "Ver invisibilidade", 2, "abfm", "1 ação", "Você", "1 hora", "", "V, S, M", "", "", "", "Enxerga o que está invisível."],
    ["warding-bond", "Vínculo protetor", 2, "c", "1 ação", "Toque", "1 hora", "", "V, S, M", "", "", "", "O alvo ganha +1 na CA e sofre metade do dano. Você sofre o mesmo dano que ele."],
    ["darkvision", "Visão no escuro", 2, "adfmr", "1 ação", "Toque", "8 horas", "", "V, S, M", "", "", "", "O alvo enxerga no escuro até 18 metros."],
    ["zone-of-truth", "Zona da verdade", 2, "bcp", "1 ação", "18 m (raio de 4,5 m)", "10 minutos", "", "V, S", "cha", "", "", "Quem falha não consegue mentir."],
    ["water-walk", "Andar sobre as águas", 3, "acdfr", "1 ação", "9 m", "1 hora", "r", "V, S, M", "", "", "", "Até 10 criaturas andam em cima da água."],
    ["animate-dead", "Animar mortos", 3, "cm", "1 minuto", "3 m", "Na hora", "", "V, S, M", "", "", "", "Ossos ou um corpo viram um morto-vivo que obedece você."],
    ["fireball", "Bola de fogo", 3, "fm", "1 ação", "45 m (raio de 6 m)", "Na hora", "", "V, S, M", "dex", "8d6 fogo", "+1d6", "Explosão de fogo. Quem passa no teste sofre metade."],
    ["magic-circle", "Círculo mágico", 3, "cmpx", "1 minuto", "3 m (raio de 3 m)", "1 hora", "", "V, S, M", "cha", "", "", "Um tipo de criatura não entra ou não sai do círculo."],
    ["clairvoyance", "Clarividência", 3, "bcfm", "10 minutos", "1,6 km", "10 minutos", "c", "V, S, M", "", "", "", "Vê ou ouve um lugar longe que você conhece."],
    ["conjure-animals", "Conjurar animais", 3, "dr", "1 ação", "18 m", "1 hora", "c", "V, S", "", "", "", "Chama espíritos em forma de bichos para lutar."],
    ["counterspell", "Contramágica", 3, "fmx", "1 reação", "18 m", "Na hora", "", "S", "", "", "", "Interrompe a magia de outro na hora."],
    ["call-lightning", "Convocar relâmpagos", 3, "d", "1 ação", "36 m (raio de 1,5 m)", "10 minutos", "c", "V, S", "dex", "3d10 raio", "+1d10", "Nuvem de onde cai um raio por turno, com a sua ação."],
    ["plant-growth", "Crescer plantas", 3, "bdr", "1 ação", "45 m", "Na hora", "", "V, S", "", "", "", "Plantas crescem e atrasam quem passa."],
    ["create-food-and-water", "Criar alimentos", 3, "acp", "1 ação", "9 m", "Na hora", "", "V, S", "", "", "", "Cria comida e água para 15 pessoas."],
    ["dispel-magic", "Dissipar magia", 3, "abcdfmpx", "1 ação", "36 m", "Na hora", "", "V, S", "", "", "", "Acaba com magias que estão no alvo."],
    ["sending", "Enviar mensagem", 3, "bcm", "1 ação", "Sem limite", "1 rodada", "", "V, S, M", "", "", "", "Manda 25 palavras a alguém, em qualquer lugar."],
    ["spirit-guardians", "Espíritos guardiões", 3, "c", "1 ação", "Você (raio de 4,5 m)", "10 minutos", "c", "V, S, M", "wis", "3d8 radiante", "+1d8", "Espíritos ao seu redor ferem e atrasam inimigos."],
    ["speak-with-dead", "Falar com os mortos", 3, "bc", "1 ação", "3 m", "10 minutos", "", "V, S, M", "", "", "", "Um morto responde 5 perguntas."],
    ["speak-with-plants", "Falar com plantas", 3, "bdr", "1 ação", "Você", "10 minutos", "", "V, S", "", "", "", "Conversa com plantas por perto."],
    ["beacon-of-hope", "Farol da esperança", 3, "c", "1 ação", "9 m", "1 minuto", "c", "V, S", "", "", "", "Aliados recebem o máximo das curas e resistem melhor."],
    ["gaseous-form", "Forma gasosa", 3, "fmx", "1 ação", "Toque", "1 hora", "c", "V, S, M", "", "", "", "O alvo vira nuvem e passa por frestas."],
    ["meld-into-stone", "Fundir-se às rochas", 3, "cd", "1 ação", "Toque", "8 horas", "r", "V, S", "", "", "", "Entra em uma pedra e fica escondido."],
    ["tongues", "Idiomas", 3, "bcfmx", "1 ação", "Toque", "1 hora", "", "V, M", "", "", "", "O alvo fala e entende qualquer língua."],
    ["major-image", "Imagem maior", 3, "bfmx", "1 ação", "36 m", "10 minutos", "c", "V, S, M", "", "", "", "Imagem falsa com som, cheiro e temperatura."],
    ["slow", "Lentidão", 3, "fm", "1 ação", "36 m (área de 12 m)", "1 minuto", "c", "V, S, M", "wis", "", "", "Até 6 inimigos ficam lentos, com -2 na CA."],
    ["daylight", "Luz do dia", 3, "cdfpr", "1 ação", "18 m", "1 hora", "", "V, S", "", "", "", "Luz forte que afasta o escuro mágico."],
    ["fear", "Medo", 3, "bfmx", "1 ação", "Você (cone de 9 m)", "1 minuto", "c", "V, S, M", "wis", "", "", "Quem falha larga o que segura e foge."],
    ["phantom-steed", "Montaria fantasmagórica", 3, "m", "1 minuto", "9 m", "1 hora", "r", "V, S", "", "", "", "Cria um cavalo mágico muito rápido."],
    ["wind-wall", "Muralha de vento", 3, "dr", "1 ação", "36 m (linha de 15 m)", "1 minuto", "c", "V, S, M", "str", "3d8 impacto", "", "Parede de vento que desvia flechas."],
    ["nondetection", "Não detecção", 3, "bmr", "1 ação", "Toque", "8 horas", "", "V, S, M", "", "", "", "Magias não acham o alvo."],
    ["sleet-storm", "Nevasca", 3, "dfm", "1 ação", "45 m (raio de 12 m)", "1 minuto", "c", "V, S, M", "dex", "", "", "Gelo e neve: ninguém enxerga e quem falha cai."],
    ["stinking-cloud", "Névoa fétida", 3, "bfm", "1 ação", "27 m (raio de 6 m)", "1 minuto", "c", "V, S, M", "con", "", "", "Gás ruim. Quem falha perde a ação."],
    ["hypnotic-pattern", "Padrão hipnótico", 3, "bfmx", "1 ação", "36 m (área de 9 m)", "1 minuto", "c", "S, M", "wis", "", "", "Quem falha fica parado, sem agir. Acorda se levar dano."],
    ["mass-healing-word", "Palavra curativa em massa", 3, "c", "1 ação bônus", "18 m", "Na hora", "hs", "V", "", "1d4", "+1d4", "Cura até 6 aliados de longe."],
    ["tiny-hut", "Pequena cabana", 3, "bm", "1 minuto", "Você", "8 horas", "r", "V, S, M", "", "", "", "Cabana mágica segura para 9 pessoas dormirem."],
    ["blink", "Piscar", 3, "afm", "1 ação", "Você", "1 minuto", "", "V, S", "", "", "", "No fim do turno, com 11 ou mais no d20, some até o próximo."],
    ["protection-from-energy", "Proteção contra energia", 3, "acdfmr", "1 ação", "Toque", "1 hora", "c", "V, S", "", "", "", "Metade do dano de ácido, frio, fogo, raio ou trovão."],
    ["lightning-bolt", "Relâmpago", 3, "fm", "1 ação", "Você (linha de 30 m)", "Na hora", "", "V, S, M", "dex", "8d6 raio", "+1d6", "Raio em linha reta. Quem passa no teste sofre metade."],
    ["remove-curse", "Remover maldição", 3, "cmpx", "1 ação", "Toque", "Na hora", "", "V, S", "", "", "", "Tira as maldições do alvo."],
    ["water-breathing", "Respirar na água", 3, "adfmr", "1 ação", "9 m", "24 horas", "r", "V, S, M", "", "", "", "Até 10 criaturas respiram embaixo da água."],
    ["revivify", "Revivificar", 3, "acp", "1 ação", "Toque", "Na hora", "", "V, S, M", "", "", "", "Traz de volta quem morreu há até 1 minuto, com 1 de vida."],
    ["bestow-curse", "Rogar maldição", 3, "bcm", "1 ação", "Toque", "1 minuto", "c", "V, S", "wis", "", "", "O alvo fica amaldiçoado. Você escolhe o efeito."],
    ["glyph-of-warding", "Símbolo de proteção", 3, "abcm", "1 hora", "Toque", "Até ser dissipada", "", "V, S, M", "dex", "5d8", "+1d8", "Marca escondida que explode em 6 metros (ácido, frio, fogo, raio ou trovão) ou solta uma magia."],
    ["vampiric-touch", "Toque vampírico", 3, "mx", "1 ação", "Você", "1 minuto", "c", "V, S", "ataque", "3d6 necrótico", "+1d6", "Fere o alvo, e você ganha metade do dano em vida."],
    ["haste", "Velocidade", 3, "afm", "1 ação", "9 m", "1 minuto", "c", "V, S, M", "", "", "", "Dobro do deslocamento, +2 na CA e uma ação a mais. Quando acaba, perde um turno."],
    ["fly", "Voo", 3, "afmx", "1 ação", "Toque", "10 minutos", "c", "V, S, M", "", "", "", "O alvo voa 18 metros por turno."],
    ["divination", "Adivinhação", 4, "c", "1 ação", "Você", "Na hora", "r", "V, S, M", "", "", "", "Faz uma pergunta ao seu deus sobre os próximos 7 dias."],
    ["secret-chest", "Arca secreta", 4, "am", "1 ação", "Toque", "Na hora", "", "V, S, M", "", "", "", "Esconde um baú em outro plano e chama de volta."],
    ["phantasmal-killer", "Assassino fantasmagórico", 4, "m", "1 ação", "36 m", "1 minuto", "c", "V, S", "wis", "4d10 psíquico", "+1d10", "O alvo vê o seu pior medo e sofre a cada turno."],
    ["banishment", "Banimento", 4, "cfmpx", "1 ação", "18 m", "1 minuto", "c", "V, S, M", "cha", "", "", "Manda o alvo para outro lugar por um tempo."],
    ["faithful-hound", "Cão fiel", 4, "am", "1 ação", "9 m", "8 horas", "", "V, S, M", "ataque", "4d8 perfurante", "", "Cão invisível que vigia e morde."],
    ["compulsion", "Compulsão", 4, "b", "1 ação", "9 m", "1 minuto", "c", "V, S", "wis", "", "", "Você escolhe para onde os alvos andam."],
    ["confusion", "Confusão", 4, "bdfm", "1 ação", "27 m (raio de 3 m)", "1 minuto", "c", "V, S, M", "wis", "", "", "Quem falha age sem controle."],
    ["conjure-minor-elementals", "Conjurar elementais menores", 4, "dm", "1 minuto", "27 m", "1 hora", "c", "V, S", "", "", "", "Chama pequenos elementais para lutar."],
    ["conjure-woodland-beings", "Conjurar seres da floresta", 4, "dr", "1 ação", "18 m", "1 hora", "c", "V, S, M", "", "", "", "Chama fadas para lutar."],
    ["control-water", "Controlar a água", 4, "cdm", "1 ação", "90 m (raio de 7,5 m)", "10 minutos", "c", "V, S, M", "str", "2d8 impacto", "", "Move, abre ou gira a água de uma área de 30 metros. O dano é o do redemoinho."],
    ["dominate-beast", "Dominar besta", 4, "df", "1 ação", "18 m", "1 minuto", "c", "V, S", "wis", "", "", "Controla um animal."],
    ["fire-shield", "Escudo de fogo", 4, "m", "1 ação", "Você", "10 minutos", "", "V, S, M", "", "2d8 fogo ou frio", "", "Resiste a fogo ou frio. Quem acerta você de perto sofre esse dano."],
    ["resilient-sphere", "Esfera resiliente", 4, "am", "1 ação", "9 m", "1 minuto", "c", "V, S, M", "dex", "", "", "Bola que prende e protege quem está dentro."],
    ["fabricate", "Fabricar", 4, "am", "10 minutos", "36 m", "Na hora", "", "V, S", "", "", "", "Transforma material em um objeto pronto."],
    ["guardian-of-faith", "Guardião da fé", 4, "c", "1 ação", "9 m (raio de 3 m)", "8 horas", "", "V", "dex", "20 radiante", "", "Guarda de luz: 20 de dano em inimigo que chega perto."],
    ["giant-insect", "Inseto gigante", 4, "d", "1 ação", "9 m", "10 minutos", "c", "V, S", "", "", "", "Insetos ficam gigantes e obedecem você."],
    ["greater-invisibility", "Invisibilidade maior", 4, "bfm", "1 ação", "Toque", "1 minuto", "c", "V, S", "", "", "", "Fica invisível até quando ataca."],
    ["locate-creature", "Localizar criatura", 4, "bcdmpr", "1 ação", "Você", "1 hora", "c", "V, S, M", "", "", "", "Sente para que lado está uma criatura."],
    ["blight", "Malogro", 4, "dfmx", "1 ação", "9 m", "Na hora", "", "V, S", "con", "8d8 necrótico", "+1d8", "Seca a vida do alvo. Quem passa no teste sofre metade."],
    ["polymorph", "Metamorfose", 4, "bdfm", "1 ação", "18 m", "1 hora", "c", "V, S, M", "wis", "", "", "Transforma o alvo em um animal."],
    ["stone-shape", "Moldar rochas", 4, "acdm", "1 ação", "Toque", "Na hora", "", "V, S, M", "", "", "", "Dá a forma que quiser a uma pedra."],
    ["freedom-of-movement", "Movimentação livre", 4, "abcdr", "1 ação", "Toque", "1 hora", "", "V, S, M", "", "", "", "Nada prende nem atrasa o alvo."],
    ["wall-of-fire", "Muralha de fogo", 4, "dfm", "1 ação", "36 m (linha de 18 m)", "1 minuto", "c", "V, S, M", "dex", "5d8 fogo", "+1d8", "Parede de fogo que fere quem está perto ou atravessa."],
    ["arcane-eye", "Olho arcano", 4, "am", "1 ação", "9 m", "1 hora", "c", "V, S, M", "", "", "", "Olho invisível que voa e mostra o que vê."],
    ["stoneskin", "Pele de pedra", 4, "adfmr", "1 ação", "Toque", "1 hora", "c", "V, S, M", "", "", "", "Metade do dano de armas comuns."],
    ["dimension-door", "Porta dimensional", 4, "bfmx", "1 ação", "150 m", "Na hora", "", "V", "", "4d6 energia", "", "Vai para outro lugar e pode levar alguém. Se o lugar estiver ocupado, sofre esse dano."],
    ["death-ward", "Proteção contra a morte", 4, "cp", "1 ação", "Toque", "8 horas", "", "V, S", "", "", "", "Na primeira vez que chegar a 0 de vida, fica com 1."],
    ["private-sanctum", "Santuário particular", 4, "am", "10 minutos", "36 m", "24 horas", "", "V, S, M", "", "", "", "Lugar protegido de espiões e de magia de busca."],
    ["ice-storm", "Tempestade de gelo", 4, "dfm", "1 ação", "90 m (raio de 6 m)", "Na hora", "", "V, S, M", "dex", "2d8 impacto + 4d6 frio", "+1d8", "Pedras de gelo caem na área."],
    ["black-tentacles", "Tentáculos negros", 4, "m", "1 ação", "27 m (área de 6 m)", "1 minuto", "c", "V, S, M", "dex", "3d6 impacto", "", "Tentáculos ferem e prendem quem está na área."],
    ["hallucinatory-terrain", "Terreno alucinatório", 4, "bdmx", "10 minutos", "90 m", "24 horas", "", "V, S, M", "", "", "", "Um terreno parece ser outro."],
    ["planar-binding", "Âncora planar", 5, "bcdm", "1 hora", "18 m", "24 horas", "", "V, S, M", "cha", "", "", "Prende um ser de outro plano para servir você."],
    ["animate-objects", "Animar objetos", 5, "abfm", "1 ação", "36 m", "1 minuto", "c", "V, S", "", "", "", "Até 10 objetos ganham vida e lutam por você."],
    ["tree-stride", "Caminhar em árvores", 5, "dr", "1 ação", "Você", "1 minuto", "c", "V, S", "", "", "", "Entra em uma árvore e sai em outra."],
    ["teleportation-circle", "Círculo de teletransporte", 5, "bfm", "1 minuto", "3 m", "1 rodada", "", "V, M", "", "", "", "Abre passagem para um círculo que você conhece."],
    ["flame-strike", "Coluna de chamas", 5, "c", "1 ação", "18 m (raio de 3 m)", "Na hora", "", "V, S, M", "dex", "4d6 fogo + 4d6 radiante", "+1d6", "Fogo do céu cai na área."],
    ["commune", "Comunhão", 5, "c", "1 minuto", "Você", "1 minuto", "r", "V, S, M", "", "", "", "Seu deus responde 3 perguntas com sim ou não."],
    ["commune-with-nature", "Comunhão com a natureza", 5, "dr", "1 minuto", "Você", "Na hora", "r", "V, S", "", "", "", "Descobre coisas sobre as terras ao redor."],
    ["antilife-shell", "Concha antivida", 5, "d", "1 ação", "Você", "1 hora", "c", "V, S", "", "", "", "Seres vivos não chegam perto de você."],
    ["cone-of-cold", "Cone de frio", 5, "fm", "1 ação", "Você (cone de 18 m)", "Na hora", "", "V, S, M", "con", "8d8 frio", "+1d8", "Sopro gelado. Quem passa no teste sofre metade."],
    ["legend-lore", "Conhecimento lendário", 5, "bcm", "10 minutos", "Você", "Na hora", "", "V, S, M", "", "", "", "Conta a história de uma pessoa, lugar ou objeto famoso."],
    ["conjure-elemental", "Conjurar elemental", 5, "dm", "1 minuto", "27 m", "1 hora", "c", "V, S, M", "", "", "", "Chama um elemental para obedecer você."],
    ["hallow", "Consagrar", 5, "c", "24 horas", "Toque (raio de 18 m)", "Até ser dissipada", "", "V, S, M", "cha", "", "", "Torna um lugar sagrado e protegido."],
    ["contact-other-plane", "Contato extraplanar", 5, "mx", "1 minuto", "Você", "1 minuto", "r", "V", "int", "", "", "Faz 5 perguntas a um ser de outro plano. Pode ferir a sua mente."],
    ["creation", "Criação", 5, "afm", "1 minuto", "9 m", "Especial", "", "V, S, M", "", "", "", "Cria um objeto de pano, madeira, pedra ou metal."],
    ["passwall", "Criar passagem", 5, "m", "1 ação", "9 m", "1 hora", "", "V, S, M", "", "", "", "Abre um túnel em uma parede."],
    ["mass-cure-wounds", "Curar ferimentos em massa", 5, "bcd", "1 ação", "18 m", "Na hora", "hs", "V, S", "", "3d8", "+1d8", "Cura até 6 aliados perto de um ponto."],
    ["awaken", "Despertar", 5, "bd", "8 horas", "Toque", "Na hora", "", "V, S, M", "", "", "", "Um animal ou planta passa a pensar e falar."],
    ["mislead", "Despistar", 5, "bm", "1 ação", "Você", "1 hora", "c", "S", "", "", "", "Fica invisível e deixa uma cópia no lugar."],
    ["dispel-evil-and-good", "Dissipar o bem e o mal", 5, "cp", "1 ação", "Você", "1 minuto", "c", "V, S, M", "cha", "", "", "Protege você e pode mandar criaturas de volta ao plano delas."],
    ["dominate-person", "Dominar pessoa", 5, "bfm", "1 ação", "18 m", "1 minuto", "c", "V, S", "wis", "", "", "Controla o que uma pessoa faz."],
    ["hold-monster", "Imobilizar monstro", 5, "bfmx", "1 ação", "27 m", "1 minuto", "c", "V, S, M", "wis", "", "", "Uma criatura fica paralisada. Testa de novo no fim de cada turno."],
    ["arcane-hand", "Mão arcana", 5, "am", "1 ação", "36 m", "1 minuto", "c", "V, S, M", "", "", "", "Mão gigante que bate, empurra, segura ou protege."],
    ["geas", "Missão", 5, "bcdmp", "1 minuto", "18 m", "30 dias", "", "V", "wis", "5d10 psíquico", "", "O alvo tem de cumprir uma ordem ou sofre 5d10 de dano."],
    ["modify-memory", "Modificar memória", 5, "bm", "1 ação", "9 m", "1 minuto", "c", "V, S", "wis", "", "", "Muda o que alguém lembra."],
    ["wall-of-force", "Muralha de energia", 5, "m", "1 ação", "36 m", "10 minutos", "c", "V, S, M", "", "", "", "Parede invisível que nada quebra."],
    ["wall-of-stone", "Muralha de pedra", 5, "adfm", "1 ação", "36 m", "10 minutos", "c", "V, S, M", "", "", "", "Cria uma parede de pedra."],
    ["cloudkill", "Névoa mortal", 5, "fm", "1 ação", "36 m (raio de 6 m)", "10 minutos", "c", "V, S", "con", "5d8 veneno", "+1d8", "Nuvem de veneno que anda para longe de você."],
    ["contagion", "Praga", 5, "cd", "1 ação", "Toque", "7 dias", "", "V, S", "ataque", "", "", "O toque passa uma doença grave. O alvo testa Constituição no fim de cada turno."],
    ["insect-plague", "Praga de insetos", 5, "cdf", "1 ação", "90 m (raio de 6 m)", "10 minutos", "c", "V, S, M", "con", "4d10 perfurante", "+1d10", "Gafanhotos ferem quem está na área."],
    ["reincarnate", "Reencarnação", 5, "d", "1 hora", "Toque", "Na hora", "", "V, S, M", "", "", "", "Traz um morto de volta em outro corpo."],
    ["greater-restoration", "Restauração maior", 5, "abcd", "1 ação", "Toque", "Na hora", "", "V, S, M", "", "", "", "Tira maldição, petrificação, encanto ou cansaço."],
    ["raise-dead", "Reviver os mortos", 5, "bcp", "1 hora", "Toque", "Na hora", "", "V, S, M", "", "", "", "Traz de volta quem morreu há até 10 dias."],
    ["seeming", "Similaridade", 5, "bfm", "1 ação", "9 m", "8 horas", "", "V, S", "", "", "", "Muda a aparência de várias pessoas."],
    ["dream", "Sonho", 5, "bmx", "1 minuto", "Especial", "8 horas", "", "V, S, M", "wis", "3d6 psíquico", "", "Fala com alguém no sonho, ou causa pesadelo."],
    ["telekinesis", "Telecinésia", 5, "fm", "1 ação", "18 m", "10 minutos", "c", "V, S", "", "", "", "Move criaturas e objetos com a mente."],
    ["scrying", "Vidência", 5, "bcdmx", "10 minutos", "Você", "10 minutos", "c", "V, S, M", "wis", "", "", "Vê e ouve alguém que está longe."],
    ["telepathic-bond", "Vínculo telepático", 5, "m", "1 ação", "9 m", "1 hora", "r", "V, S, M", "", "", "", "Até 8 aliados conversam pela mente."],
    ["planar-ally", "Aliado planar", 6, "c", "10 minutos", "18 m", "Na hora", "", "V, S", "", "", "", "Pede ajuda a um ser de outro plano."],
    ["eyebite", "Ataque visual", 6, "bfmx", "1 ação", "Você", "1 minuto", "c", "V, S", "wis", "", "", "Seu olhar faz dormir, dá medo ou deixa doente."],
    ["heroes-feast", "Banquete de heróis", 6, "cd", "10 minutos", "9 m", "Na hora", "", "V, S, M", "", "", "", "Comida que cura, protege do medo e dá mais vida."],
    ["blade-barrier", "Barreira de lâminas", 6, "c", "1 ação", "27 m (linha de 30 m)", "10 minutos", "c", "V, S", "dex", "6d10 cortante", "", "Parede de lâminas que gira e corta."],
    ["wind-walk", "Caminhar no vento", 6, "d", "1 minuto", "9 m", "8 horas", "", "V, S, M", "", "", "", "Você e até 10 aliados viram nuvem e voam rápido."],
    ["flesh-to-stone", "Carne para pedra", 6, "mx", "1 ação", "18 m", "1 minuto", "c", "V, S, M", "con", "", "", "O alvo vai virando pedra."],
    ["circle-of-death", "Círculo da morte", 6, "fmx", "1 ação", "45 m (raio de 18 m)", "Na hora", "", "V, S, M", "con", "8d6 necrótico", "+2d6", "Energia da morte em uma área grande."],
    ["conjure-fey", "Conjurar fada", 6, "dx", "1 minuto", "27 m", "1 hora", "c", "V, S", "", "", "", "Chama uma fada para obedecer você."],
    ["contingency", "Contingência", 6, "m", "10 minutos", "Você", "10 dias", "", "V, S, M", "", "", "", "Deixa uma magia pronta para quando algo acontecer."],
    ["instant-summons", "Convocação instantânea", 6, "m", "1 minuto", "Toque", "Até ser dissipada", "r", "V, S, M", "", "", "", "Chama um objeto seu para a mão."],
    ["chain-lightning", "Corrente de relâmpagos", 6, "fm", "1 ação", "45 m", "Na hora", "", "V, S, M", "dex", "10d8 raio", "", "O raio acerta 1 alvo e pula para mais 3."],
    ["create-undead", "Criar mortos-vivos", 6, "cmx", "1 minuto", "3 m", "Na hora", "", "V, S, M", "", "", "", "Corpos viram carniçais que obedecem você."],
    ["heal", "Cura completa", 6, "cd", "1 ação", "18 m", "Na hora", "h", "V, S", "", "70", "+10", "Cura muita vida e tira cegueira, surdez e doença."],
    ["irresistible-dance", "Dança irresistível", 6, "bm", "1 ação", "9 m", "1 minuto", "c", "V", "", "", "", "O alvo dança e não consegue sair do lugar."],
    ["disintegrate", "Desintegrar", 6, "fm", "1 ação", "18 m", "Na hora", "", "V, S, M", "dex", "10d6 + 40 energia", "+3d6", "Raio verde. Quem chega a 0 de vida vira pó."],
    ["harm", "Doença plena", 6, "c", "1 ação", "18 m", "Na hora", "", "V, S", "con", "14d6 necrótico", "", "Doença tira muita vida, mas não mata."],
    ["find-the-path", "Encontrar o caminho", 6, "bcd", "1 minuto", "Você", "24 horas", "c", "V, S, M", "", "", "", "Sabe o melhor caminho até um lugar."],
    ["freezing-sphere", "Esfera congelante", 6, "m", "1 ação", "90 m (raio de 18 m)", "Na hora", "", "V, S, M", "con", "10d6 frio", "+1d6", "Bola de gelo que explode em uma área grande."],
    ["globe-of-invulnerability", "Globo de invulnerabilidade", 6, "fm", "1 ação", "Você", "1 minuto", "c", "V, S, M", "", "", "", "Magias até o 5º círculo não entram."],
    ["programmed-illusion", "Ilusão programada", 6, "bm", "1 ação", "36 m", "Até ser dissipada", "", "V, S, M", "", "", "", "Ilusão que começa quando algo acontece."],
    ["move-earth", "Mover terra", 6, "dfm", "1 ação", "36 m", "2 horas", "c", "V, S, M", "", "", "", "Muda a forma do chão devagar."],
    ["wall-of-thorns", "Muralha de espinhos", 6, "d", "1 ação", "36 m (linha de 18 m)", "10 minutos", "c", "V, S, M", "dex", "7d8 perfurante", "+1d8", "Parede de espinhos que corta quem passa."],
    ["wall-of-ice", "Muralha de gelo", 6, "m", "1 ação", "36 m (raio de 3 m)", "10 minutos", "c", "V, S, M", "dex", "10d6 frio", "+2d6", "Parede de gelo que fere quem está no lugar."],
    ["word-of-recall", "Palavra de recordação", 6, "c", "1 ação", "1,5 m", "Na hora", "", "V", "", "", "", "Volta com até 5 aliados para um lugar sagrado seu."],
    ["forbiddance", "Proibição", 6, "c", "10 minutos", "Toque", "24 horas", "r", "V, S, M", "", "", "", "Ninguém entra no lugar com teletransporte."],
    ["guards-and-wards", "Proteger fortaleza", 6, "bm", "10 minutos", "Toque", "24 horas", "", "V, S, M", "", "", "", "Enche um prédio de proteções mágicas."],
    ["sunbeam", "Raio solar", 6, "dfm", "1 ação", "Você (linha de 18 m)", "1 minuto", "c", "V, S, M", "con", "6d8 radiante", "", "Raio de luz que fere e cega. Pode repetir todo turno."],
    ["magic-jar", "Recipiente arcano", 6, "m", "1 minuto", "Você", "Até ser dissipada", "", "V, S, M", "cha", "", "", "Sua alma pode entrar no corpo de outro."],
    ["mass-suggestion", "Sugestão em massa", 6, "bfmx", "1 ação", "18 m", "24 horas", "", "V, M", "wis", "", "", "Até 12 criaturas fazem o que você sugere."],
    ["transport-via-plants", "Teletransporte por árvores", 6, "d", "1 ação", "3 m", "1 rodada", "", "V, S", "", "", "", "Entra em uma planta e sai em outra, bem longe."],
    ["true-seeing", "Visão da verdade", 6, "bcfmx", "1 ação", "Toque", "1 hora", "", "V, S, M", "", "", "", "Vê tudo como é de verdade, até o invisível."],
    ["delayed-blast-fireball", "Bola de fogo adiada", 7, "fm", "1 ação", "45 m (raio de 6 m)", "1 minuto", "c", "V, S, M", "dex", "12d6 fogo", "+1d6", "Conta de fogo que fica mais forte até explodir."],
    ["conjure-celestial", "Conjurar celestial", 7, "c", "1 minuto", "27 m", "1 hora", "c", "V, S", "", "", "", "Chama um celestial para ajudar."],
    ["finger-of-death", "Dedo da morte", 7, "fmx", "1 ação", "18 m", "Na hora", "", "V, S", "con", "7d8 + 30 necrótico", "", "Dor terrível. Uma pessoa morta por ela vira zumbi."],
    ["arcane-sword", "Espada arcana", 7, "bm", "1 ação", "18 m", "1 minuto", "c", "V, S, M", "ataque", "3d10 energia", "", "Espada de energia que ataca com a ação bônus."],
    ["etherealness", "Forma etérea", 7, "bcfmx", "1 ação", "Você", "8 horas", "", "V, S", "", "", "", "Vai para o plano etéreo e atravessa coisas."],
    ["reverse-gravity", "Inverter a gravidade", 7, "dfm", "1 ação", "30 m (raio de 15 m)", "1 minuto", "c", "V, S, M", "dex", "", "", "Tudo na área cai para cima."],
    ["sequester", "Isolamento", 7, "m", "1 ação", "Toque", "Até ser dissipada", "", "V, S, M", "", "", "", "Esconde e faz dormir uma criatura ou objeto."],
    ["magnificent-mansion", "Mansão magnífica", 7, "bm", "1 minuto", "90 m", "24 horas", "", "V, S, M", "", "", "", "Cria uma mansão com comida e criados."],
    ["mirage-arcane", "Miragem arcana", 7, "bdm", "10 minutos", "Até onde enxerga", "10 dias", "", "V, S", "", "", "", "Muda como um terreno enorme parece e se sente."],
    ["divine-word", "Palavra divina", 7, "c", "1 ação bônus", "9 m", "Na hora", "", "V", "cha", "", "", "Inimigos com pouca vida ficam surdos, cegos, atordoados ou morrem."],
    ["forcecage", "Prisão de energia", 7, "bmx", "1 ação", "30 m", "1 hora", "", "V, S, M", "", "", "", "Jaula invisível que prende quem está dentro."],
    ["project-image", "Projetar imagem", 7, "bm", "1 ação", "800 km", "24 horas", "c", "V, S, M", "", "", "", "Uma cópia sua aparece longe, e você fala por ela."],
    ["prismatic-spray", "Rajada prismática", 7, "fm", "1 ação", "Você (cone de 18 m)", "Na hora", "", "V, S", "dex", "", "", "Raios de várias cores. Role 1d8 para saber o efeito em cada alvo."],
    ["regenerate", "Regeneração", 7, "bcd", "1 minuto", "Toque", "1 hora", "h", "V, S, M", "", "4d8 + 15", "", "Cura na hora, e mais 1 por turno. Membros perdidos voltam."],
    ["resurrection", "Ressurreição", 7, "bc", "1 hora", "Toque", "Na hora", "", "V, S, M", "", "", "", "Traz de volta quem morreu há até 100 anos."],
    ["symbol", "Símbolo", 7, "bcm", "1 minuto", "Toque", "Até ser dissipada", "", "V, S, M", "con", "", "", "Marca que solta um efeito ruim em quem chega perto. O teste muda com o símbolo: o da morte é Constituição e causa 10d10 necrótico."],
    ["simulacrum", "Simulacro", 7, "m", "12 horas", "Toque", "Até ser dissipada", "", "V, S, M", "", "", "", "Cria uma cópia de alguém feita de neve."],
    ["teleport", "Teletransporte", 7, "bfm", "1 ação", "3 m", "Na hora", "", "V", "", "", "", "Leva você e até 8 aliados para longe."],
    ["fire-storm", "Tempestade de fogo", 7, "cdf", "1 ação", "45 m (10 cubos de 3 m)", "Na hora", "", "V, S", "dex", "7d10 fogo", "", "Chamas em até 10 cubos de 3 metros."],
    ["plane-shift", "Viagem planar", 7, "cdfmx", "1 ação", "Toque", "Na hora", "", "V, S, M", "cha", "", "", "Leva o grupo para outro plano, ou manda um inimigo."],
    ["antipathy-sympathy", "Antipatia/Simpatia", 8, "dm", "1 hora", "18 m", "10 dias", "", "V, S, M", "wis", "", "", "O alvo atrai ou afasta um tipo de criatura."],
    ["holy-aura", "Aura sagrada", 8, "c", "1 ação", "Você", "1 minuto", "c", "V, S, M", "", "", "", "Aliados resistem melhor, e quem ataca eles tem desvantagem."],
    ["antimagic-field", "Campo antimagia", 8, "cm", "1 ação", "Você", "1 hora", "c", "V, S, M", "", "", "", "Perto de você, nenhuma magia funciona."],
    ["clone", "Clone", 8, "m", "1 hora", "Toque", "Na hora", "", "V, S, M", "", "", "", "Cópia do corpo que espera o caso de você morrer."],
    ["control-weather", "Controlar o clima", 8, "cdm", "10 minutos", "Você", "8 horas", "c", "V, S, M", "", "", "", "Muda o tempo em até 8 km."],
    ["dominate-monster", "Dominar monstro", 8, "bfmx", "1 ação", "18 m", "1 hora", "c", "V, S", "wis", "", "", "Controla qualquer criatura."],
    ["feeblemind", "Enfraquecer o intelecto", 8, "bdmx", "1 ação", "45 m", "Na hora", "", "V, S, M", "int", "4d6 psíquico", "", "Destrói a mente do alvo: INT e CAR viram 1."],
    ["sunburst", "Explosão solar", 8, "dfm", "1 ação", "45 m (raio de 18 m)", "Na hora", "", "V, S, M", "con", "12d6 radiante", "", "Luz do sol fere e cega em uma área grande."],
    ["animal-shapes", "Formas animais", 8, "d", "1 ação", "9 m", "24 horas", "c", "V, S", "", "", "", "Aliados viram animais."],
    ["glibness", "Lábia", 8, "bx", "1 ação", "Você", "1 hora", "", "V", "", "", "", "Em teste de Carisma, pode trocar o dado por 15."],
    ["maze", "Labirinto", 8, "m", "1 ação", "18 m", "10 minutos", "c", "V, S", "", "", "", "Prende o alvo em um labirinto."],
    ["mind-blank", "Limpar a mente", 8, "bm", "1 ação", "Toque", "24 horas", "", "V, S", "", "", "", "Ninguém lê nem fere a mente do alvo."],
    ["incendiary-cloud", "Nuvem incendiária", 8, "fm", "1 ação", "45 m (raio de 6 m)", "1 minuto", "c", "V, S", "dex", "10d8 fogo", "", "Nuvem de fogo que anda."],
    ["power-word-stun", "Palavra de poder: atordoar", 8, "bfmx", "1 ação", "18 m", "Na hora", "", "V", "", "", "", "Quem tem até 150 de vida fica atordoado."],
    ["demiplane", "Semiplano", 8, "mx", "1 ação", "18 m", "1 hora", "", "S", "", "", "", "Porta para uma sala vazia em outro plano."],
    ["earthquake", "Terremoto", 8, "cdf", "1 ação", "150 m (raio de 30 m)", "1 minuto", "c", "V, S, M", "dex", "", "", "O chão treme, abre buracos e derruba prédios."],
    ["imprisonment", "Aprisionamento", 9, "mx", "1 minuto", "9 m", "Até ser dissipada", "", "V, S, M", "wis", "", "", "Prende o alvo para sempre."],
    ["meteor-swarm", "Chuva de meteoros", 9, "fm", "1 ação", "1,6 km (raio de 12 m)", "Na hora", "", "V, S", "dex", "20d6 fogo + 20d6 impacto", "", "4 bolas de fogo caem do céu."],
    ["mass-heal", "Cura completa em massa", 9, "c", "1 ação", "18 m", "Na hora", "h", "V, S", "", "700", "", "Divide 700 de vida entre quem você escolher."],
    ["wish", "Desejo", 9, "fm", "1 ação", "Você", "Na hora", "", "V", "", "", "", "Copia uma magia até o 8º círculo, ou faz um pedido."],
    ["weird", "Encarnação fantasmagórica", 9, "m", "1 ação", "36 m (raio de 9 m)", "1 minuto", "c", "V, S", "wis", "", "", "Várias criaturas veem o seu pior medo. Quem falha de novo no fim do turno sofre 4d10."],
    ["true-polymorph", "Metamorfose verdadeira", 9, "bmx", "1 ação", "9 m", "1 hora", "c", "V, S, M", "wis", "", "", "Transforma o alvo em outra criatura ou objeto."],
    ["shapechange", "Mudar de forma", 9, "dm", "1 ação", "Você", "1 hora", "c", "V, S, M", "", "", "", "Vira qualquer criatura que você já viu."],
    ["prismatic-wall", "Muralha prismática", 9, "m", "1 ação", "18 m", "10 minutos", "", "V, S", "", "", "", "Parede de 7 cores, cada uma com um perigo."],
    ["power-word-kill", "Palavra de poder: matar", 9, "bfmx", "1 ação", "18 m", "Na hora", "", "V", "", "", "", "Quem tem até 100 de vida morre na hora."],
    ["time-stop", "Parar o tempo", 9, "fm", "1 ação", "Você", "Na hora", "", "V", "", "", "", "O tempo para, e você joga 1d4 + 1 turnos seguidos."],
    ["gate", "Portal", 9, "cfm", "1 ação", "18 m", "1 minuto", "c", "V, S, M", "", "", "", "Abre passagem para outro plano."],
    ["astral-projection", "Projeção astral", 9, "cmx", "1 hora", "3 m", "Especial", "", "V, S, M", "", "", "", "Você e até 8 aliados viajam pelo plano astral."],
    ["true-resurrection", "Ressurreição verdadeira", 9, "cd", "1 hora", "Toque", "Na hora", "", "V, S, M", "", "", "", "Traz de volta quem morreu há até 200 anos."],
    ["foresight", "Sexto sentido", 9, "bdmx", "1 minuto", "Toque", "8 horas", "", "V, S, M", "", "", "", "O alvo tem vantagem em tudo, e os ataques contra ele têm desvantagem."],
    ["storm-of-vengeance", "Tempestade da vingança", 9, "d", "1 ação", "Até onde enxerga", "1 minuto", "c", "V, S", "con", "2d6 trovão", "", "Tempestade enorme que piora a cada turno."]
  ];
  const LETRAS = { 'Artífice': 'a', Bardo: 'b', Clérigo: 'c', Druida: 'd', Feiticeiro: 'f', Mago: 'm', Paladino: 'p', 'Guardiao (Ranger)': 'r', Bruxo: 'x', Guerreiro: 'm', Ladino: 'm' };
  const MAX = 60;
  const TAM = { nome: 60, tempo: 30, alcance: 60, duracao: 40, comp: 20, dano: 40, efeito: 300 };
  const TESTES = { ataque: 'Rola ataque', str: 'Força', dex: 'Destreza', con: 'Constituição', int: 'Inteligência', wis: 'Sabedoria', cha: 'Carisma' };
  const prontas = LISTA.map(([key, nome, circulo, classes, tempo, alcance, duracao, marcas, comp, teste, dano, maior, efeito]) =>
    ({ key, nome, circulo, classes, tempo, alcance, duracao, conc: marcas.includes('c'), ritual: marcas.includes('r'), cresce: marcas.includes('t'),
      cura: marcas.includes('h'), vida: marcas.includes('v'), soma: marcas.includes('s'), comp, teste, dano, maior, efeito }));
  /* quem passa no teste: sofre metade do dano, a não ser nestas ('nada') ou nas que ferem de qualquer jeito ('tudo') */
  const PASSOU = { ...Object.fromEntries(['acid-splash', 'sacred-flame', 'poison-spray', 'vicious-mockery', 'black-tentacles', 'disintegrate', 'phantasmal-killer', 'dream', 'storm-of-vengeance'].map((k) => [k, 'nada'])),
    'heat-metal': 'tudo', feeblemind: 'tudo', geas: 'tudo' };
  const passou = (m) => PASSOU[m.key] || 'metade';
  /* como fica quem falha: [condição, turnos] */
  const FICA = { grease: ['Caído', 10], entangle: ['Impedido', 10], web: ['Impedido', 10], 'black-tentacles': ['Impedido', 10], 'sleet-storm': ['Caído', 10], earthquake: ['Caído', 10], fear: ['Amedrontado', 10], weird: ['Amedrontado', 10],
    'stinking-cloud': ['Névoa fétida', 1], sunbeam: ['Cego', 1], sunburst: ['Cego', 10], 'hold-person': ['Paralisado', 10], 'hold-monster': ['Paralisado', 10], 'charm-person': ['Enfeitiçado', 20], 'blindness-deafness': ['Cego', 10], 'phantasmal-killer': ['Amedrontado', 10] };
  /* sem teste: os dados dizem quanta vida é afetada, de quem tem menos para quem tem mais */
  const POUCO = { sleep: { dados: '5d8', maior: '+2d8', fica: ['Inconsciente', 10] }, 'color-spray': { dados: '6d10', maior: '+2d10', fica: ['Cego', 1] } };
  /* ataques que uma conjuração faz: Rajada mística cresce com o nível, Raio ardente com o círculo */
  const raiosDe = (m, nivel) => (m.key === 'eldritch-blast' ? 1 + (nivel >= 5) + (nivel >= 11) + (nivel >= 17) : m.key === 'scorching-ray' ? 3 : 1);
  const porKey = new Map(prontas.map((m) => [m.key, m]));
  const simples = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const porNome = new Map(prontas.map((m) => [simples(m.nome), m]));

  /* o que fica gravado: só o código e o que o jogador mudou nela */
  function limpar(lista) {
    const ids = new Set();
    return (Array.isArray(lista) ? lista : []).filter((m) => m && typeof m === 'object').slice(0, MAX).map((m, i) => {
      let id = String(m.id || '').replace(/[^\w-]/g, '').slice(0, 40) || 'm' + (i + 1);
      while (ids.has(id)) id += 'x';
      ids.add(id);
      const base = porKey.get(m.key), r = { id, ...(base && { key: base.key }) };
      const por = (k, v) => { if (!base ? v !== '' && v !== false : v !== base[k]) r[k] = v; };
      for (const [k, n] of Object.entries(TAM)) if (m[k] !== undefined) por(k, String(m[k] ?? '').slice(0, n));
      for (const k of ['conc', 'ritual', 'cura']) if (m[k] !== undefined) por(k, m[k] === true);
      if (m.circulo !== undefined) { const n = Math.max(0, Math.min(9, Math.trunc(Number(m.circulo)) || 0)); if (n !== base?.circulo) r.circulo = n; }
      const anim = window.MesaAtaques.limparAnim(m.anim); if (anim) r.anim = anim;
      if (m.teste !== undefined) por('teste', TESTES[m.teste] ? m.teste : '');
      return r;
    });
  }
  const VAZIA = { nome: '', circulo: 0, tempo: '1 ação', alcance: '', duracao: '', conc: false, ritual: false, comp: '', teste: '', dano: '', cura: false, efeito: '', maior: '' };
  /* dano que o jogador escreveu vale como está: não cresce com o nível nem soma o atributo de novo */
  const inteira = (m) => ({ ...VAZIA, ...porKey.get(m.key), ...m, ...(m.dano !== undefined && { cresce: false, soma: false }) });
  /* pronta = igual à do livro; a animação é só visual e não conta como mudança */
  const pronta = (m) => porKey.has(m.key) && Object.keys(limpar([m])[0]).filter((k) => k !== 'anim').length === 2;
  const daFicha = (sheet) => limpar(sheet?.spellList).map(inteira).sort((a, b) => a.circulo - b.circulo || a.nome.localeCompare(b.nome));

  /* o atributo é o da classe que tem a magia; quem não é de classe com magia usa o maior entre INT, SAB e CAR */
  function atributo(sheet, m) {
    const R = window.MesaRegras, nomes = R.classesOf(sheet).map((c) => c.name).filter((n) => R.CONJURA[n]);
    const nome = nomes.find((n) => m.classes?.includes(LETRAS[n]) && !['Guerreiro', 'Ladino'].includes(n)) || nomes.find((n) => !['Guerreiro', 'Ladino'].includes(n)) || nomes.find((n) => m.classes?.includes('m'));
    return R.CONJURA[nome] || ['int', 'wis', 'cha'].sort((a, b) => sheet.abilities[b] - sheet.abilities[a])[0];
  }
  /* o mesmo atributo, para o ataque que só tem o nome da magia (ataques.js) */
  const atributoDe = (ficha, nome) => atributo(window.MesaRegras.completar(ficha), porNome.get(simples(nome)) || {});
  /* os números de quem lança: { mod, acerto, cd, dano } */
  function conta(ficha, m) {
    const R = window.MesaRegras, sheet = R.completar(ficha), S = R.sys(sheet), k = atributo(sheet, m), mod = S.mod(sheet.abilities[k]), prof = S.profBonus(sheet.level);
    const vezes = m.cresce ? 1 + (sheet.level >= 5) + (sheet.level >= 11) + (sheet.level >= 17) : 1;
    let dano = vezes > 1 ? m.dano.replace(/^(\d+)d/, (all, n) => n * vezes + 'd') : m.dano;
    if (m.soma && mod) dano = dano.replace(/^\d+d\d+/, (d) => d + (mod < 0 ? ' - ' : ' + ') + Math.abs(mod));
    return { atributo: k, mod, acerto: mod + prof, cd: 8 + mod + prof, dano, raios: raiosDe(m, sheet.level) };
  }
  const circulo = (n) => (n ? n + 'º círculo' : 'Truque');
  /* tudo o que se mostra de uma magia, em pares [nome, valor] */
  function linhas(ficha, m) {
    const c = conta(ficha, m);
    return [['Tempo de conjuração', m.tempo], ['Alcance', m.alcance], ['Duração', m.duracao], ['Concentração', m.conc ? 'Sim' : ''], ['Ritual', m.ritual ? 'Sim' : ''], ['Componentes', m.comp],
      ['Para acertar', m.teste === 'ataque' ? 'd20 ' + (c.acerto < 0 ? '- ' : '+ ') + Math.abs(c.acerto) : ''],
      ['O alvo testa', m.teste && m.teste !== 'ataque' ? `${TESTES[m.teste]}, precisa de ${c.cd}` : ''],
      ['Quem passa', m.teste && m.teste !== 'ataque' && !m.cura && m.dano ? { metade: 'Sofre metade do dano', nada: 'Não sofre dano', tudo: 'Sofre o dano mesmo assim' }[passou(m)] : ''],
      [m.vida ? 'Vida extra' : m.cura ? 'Cura' : 'Dano', c.dano], ['Raios', c.raios > 1 ? `${c.raios}, um ataque para cada` : ''], ['Com espaço maior', m.maior ? (/ 2$/.test(m.maior) ? m.maior.slice(0, -2) + ' a cada 2 círculos' : m.maior + ' por círculo') : '']].filter(([, v]) => v);
  }

  /* magias em que se rola ataque, no formato de attackList (ataques.js): entram sozinhas nas ações da Arena */
  function ataques(sheet) {
    return daFicha(sheet).filter((m) => m.teste === 'ataque' && !m.cura && m.nome && m.dano).map((m) => {
      const c = conta(sheet, m), longe = /(\d+(?:,\d+)?) m\b/.exec(m.alcance);
      return { id: m.id, name: m.nome, ability: c.atributo, prof: true, dice: conta(sheet, { ...m, soma: false }).dano, addMod: !!m.soma, hit: 0, dmg: 0, ...(m.anim && { anim: m.anim }), range: longe ? parseFloat(longe[1].replace(',', '.')) : 1.5 };
    });
  }
  /* magias que devolvem vida, prontas para a Arena (cura.js). alvos: quantas pessoas; divide: um total só para todos;
     lenta: demora minutos, só serve fora do combate. Vida extra fica de fora: a Arena não tem esse campo. */
  function curas(sheet) {
    return daFicha(sheet).filter((m) => m.cura && !m.vida && m.nome).flatMap((m) => {
      const dano = /\d+(?:d\d+)?(?:\s*[+-]\s*\d+(?:d\d+)?)*/i.exec(conta(sheet, m).dano)?.[0], longe = /(\d+(?:,\d+)?) ?m\b/.exec(m.alcance), divide = m.key === 'mass-heal';
      return !dano ? [] : [{ id: m.id, key: m.key, nome: m.nome, circulo: m.circulo, tempo: m.tempo, dano, maior: m.maior, divide,
        alvos: divide ? Infinity : m.key === 'prayer-of-healing' || /em massa/i.test(m.nome) || /^mass-/.test(m.key || '') ? 6 : 1,
        alcance: longe ? parseFloat(longe[1].replace(',', '.')) : /^você/i.test(m.alcance) ? 0 : 1.5,
        bonus: /b[oô]nus/i.test(m.tempo), lenta: /minuto|hora/i.test(m.tempo) }];
    });
  }
  /* o que a magia rola com um espaço maior: subir('1d8 + 3', '+1d8', 2) = '3d8 + 3' */
  function subir(conta, maior, circulos) {
    const x = /^\+(\d+)(d\d+)?$/.exec(maior || ''), n = x && circulos > 0 ? x[1] * circulos : 0;
    if (!n) return conta;
    const base = /^(\d+)(d\d+)?(?![\dd])/.exec(conta);
    return base && base[2] === x[2] ? Number(base[1]) + n + (x[2] || '') + conta.slice(base[0].length) : conta + ' + ' + n + (x[2] || '');
  }
  /* o que a Arena precisa para gastar o espaço de um ataque com magia: { id, c: círculo, maior, dura: fica ativa e ataca de novo sem gastar, raios } */
  function gasto(sheet, nome) {
    const n = simples(nome), m = daFicha(sheet).find((x) => simples(x.nome) === n) || porNome.get(n); if (!m) return null;
    const raios = raiosDe(m, Number(window.MesaRegras.completar(sheet).level) || 1);
    return m.circulo || raios > 1 ? { id: m.id || m.key, c: m.circulo, maior: m.maior || '', dura: /^\d.*(minuto|hora)/.test(m.duracao), raios } : null;
  }
  const tem = (sheet) => new Set(daFicha(sheet).map((m) => simples(m.nome)));
  /* o que está escrito no texto livre e ainda não está na lista: a magia pronta de mesmo nome ou uma nova com o que foi escrito */
  function sugestoes(sheet) {
    const ja = tem(sheet), l = [];
    for (const linha of String(sheet.spells || '').split(/[\n;]/)) {
      const [, nome, resto] = /^[\s•*·-]*([^(:\n]{2,60}?)\s*(?:[(:]\s*(.*))?$/.exec(linha) || [];
      const n = simples(nome); if (!n || ja.has(n) || /^(\d+|truques?|cantrips?|magias?( (conhecidas|preparadas|de .*))?|(nivel|circulo).*|\d+ ?o? ?(circulo|nivel).*)$/.test(n)) continue;
      const p = porNome.get(n) || prontas.find((m) => (' ' + n + ' ').startsWith(' ' + simples(m.nome) + ' '));
      if (p && ja.has(simples(p.nome))) continue;
      ja.add(simples(p ? p.nome : nome));
      l.push(p ? { key: p.key } : { nome: nome.trim(), efeito: (resto || '').replace(/\)\s*$/, '').trim(), circulo: Number(/(\d)\s*[ºo°]?\s*(?:c[ií]rculo|n[ií]vel)/i.exec(linha)?.[1]) || 0 });
    }
    return l;
  }
  /* magias prontas de um círculo; soClasse = só as das classes da ficha */
  function escolher(sheet, circ, busca, soClasse) {
    const R = window.MesaRegras, letras = R.classesOf(sheet).map((c) => LETRAS[c.name]).filter(Boolean), b = simples(busca);
    return prontas.filter((m) => (b ? simples(m.nome).includes(b) : m.circulo === circ) && (!soClasse || letras.some((x) => m.classes.includes(x))));
  }

  window.MesaMagias = { prontas, max: MAX, TESTES, TAM, LETRAS, limpar, inteira, pronta, daFicha, conta, atributoDe, linhas, gasto, passou, FICA, POUCO, circulo, ataques, curas, subir, sugestoes, escolher };
})();
