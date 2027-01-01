/* MesArcana · condições e efeitos: o que cada um muda no combate.
   Usado por arena.html (contas do combate), buffs.js (texto dos buffs prontos) e combate.js (testes de resistência).

   Um efeito no personagem da Arena é { id, name, kind, value, remaining } e pode ter:
     regra  a chave de REGRAS; sem ela, um aviso (kind 'condition') é reconhecido pelo nome ("Caído", "Envenenado 2")
     de     id18 de quem pôs · cd dificuldade de quem pôs · fica true = não acaba sozinho · barrados id18 de quem falhou contra o Santuário

   Uma regra pode ter:
     ataca    1 ou -1: vantagem ou desvantagem em quem está com ela · forca: só vale para ataque corpo a corpo com Força, na própria vez
     contra   1 ou -1 para quem ataca a pessoa · 'caido': 1 de perto, -1 de longe · critico: acerto de perto é crítico
     trava    não usa ação nem reação · parado: não anda · semReacao · vel: multiplica o deslocamento · golpe: ataques a mais · umGolpe
     falha    falha sozinha em Força e Destreza · salva { atributo: 1 ou -1 } · testa 1 ou -1 em teste de atributo · testaCom { atributo: 1 }
     dado     lados de um dado somado no ataque e na resistência; negativo tira · acerto, dano, ca, des: números somados (des: na resistência de Destreza)
     arma     os números só valem para arma · extra { dice, sides, tipo }: dado a mais no dano
     marca    lados do dado a mais que só quem pôs causa nesta pessoa · rs, im: defesas · caMin: CA sem armadura, antes da Destreza
     valor    usa também o número do efeito · gasta: acaba no próximo ataque ou teste · atacou: acaba quando a pessoa ataca · conjurou: também com magia que não ataca
     prato    comida: um prato novo tira o outro
     ateVez   acaba quando começa a vez da pessoa · teste: o alvo resiste com este atributo · repete: tenta de novo no fim da vez dele */
(() => {
  'use strict';
  const C = window.MesaCalculadora;
  const ARMA = ['concussão', 'cortante', 'perfurante'];
  const PARADO = { trava: true, parado: true, falha: true, contra: 1 };
  const REGRAS = {
    // condições do livro
    agarrado: { nome: 'Agarrado', parado: true, diz: 'Não anda.' },
    amedrontado: { nome: 'Amedrontado', ataca: -1, testa: -1, diz: 'Desvantagem para atacar e em testes. Tire quando não estiver mais vendo o que dá medo.' },
    atordoado: { nome: 'Atordoado', ...PARADO, diz: 'Não age nem anda. Falha em Força e Destreza. Quem ataca tem vantagem.' },
    caido: { nome: 'Caído', ataca: -1, contra: 'caido', chao: true, diz: 'Desvantagem para atacar. De perto é mais fácil acertar; de longe, mais difícil. Andar gasta metade do movimento para levantar.' },
    cego: { nome: 'Cego', ataca: -1, contra: 1, diz: 'Desvantagem para atacar. Quem ataca tem vantagem.' },
    enfeiticado: { nome: 'Enfeitiçado', diz: 'Não pode atacar quem enfeitiçou. O Mestre decide o resto.' },
    envenenado: { nome: 'Envenenado', ataca: -1, testa: -1, diz: 'Desvantagem para atacar e em testes.' },
    exausto: { nome: 'Exausto', testa: -1, diz: 'Desvantagem em testes. Escreva o nível no nome, como "Exausto 3", para o resto valer.' },
    impedido: { nome: 'Impedido', parado: true, ataca: -1, contra: 1, salva: { destreza: -1 }, diz: 'Não anda. Desvantagem para atacar e na resistência de Destreza. Quem ataca tem vantagem.' },
    incapacitado: { nome: 'Incapacitado', trava: true, diz: 'Não usa ação nem reação.' },
    inconsciente: { nome: 'Inconsciente', ...PARADO, chao: true, longe: -1, critico: true, diz: 'Não age nem anda. Falha em Força e Destreza. Acerto de perto é crítico.' },
    invisivel: { nome: 'Invisível', ataca: 1, contra: -1, some: true, diz: 'Vantagem para atacar. Quem ataca tem desvantagem.' },
    paralisado: { nome: 'Paralisado', ...PARADO, critico: true, diz: 'Não age nem anda. Falha em Força e Destreza. Quem ataca tem vantagem, e acerto de perto é crítico.' },
    petrificado: { nome: 'Petrificado', ...PARADO, rs: 'tudo', im: ['veneno'], diz: 'Virou pedra: não age, e sofre metade de todo dano.' },
    surdo: { nome: 'Surdo', diz: 'Não ouve. Não muda os números.' },
    // magias que deixam a pessoa em mais de uma condição
    hipnose: { nome: 'Hipnotizado', trava: true, parado: true },
    riso: { nome: 'Riso histérico', trava: true, parado: true, ataca: -1, contra: 'caido', chao: true },
    // buffs prontos (buffs.js); o que tem número próprio aqui não usa o do efeito
    ajudar: { nome: 'Ajuda', ajuda: true, ataca: 1, testa: 1, gasta: true, texto: 'Vantagem no próximo ataque ou teste' },
    furia: { nome: 'Fúria', valor: true, furia: true, rs: ARMA, salva: { forca: 1 }, testaCom: { forca: 1 } },
    'ataque-descuidado': { nome: 'Ataque descuidado', ataca: 1, forca: true, contra: 1, ateVez: true, texto: 'Vantagem, sua e de quem ataca você' },
    inspiracao: { nome: 'Inspiração', inspira: true, gasta: true },
    heroismo: { nome: 'Heroísmo', semMedo: true, temp: true, texto: 'Sem medo e vida temporária todo turno' },
    bencao: { nome: 'Bênção', dado: 4, texto: '+1d4 no acerto e nas resistências' },
    perdicao: { nome: 'Perdição', dado: -4, teste: 'carisma', texto: '-1d4 no acerto e nas resistências' },
    santuario: { nome: 'Santuário', santuario: true, atacou: true, texto: 'Protege de ataques' },
    'arma-sagrada': { nome: 'Arma sagrada', valor: true, arma: true },
    'favor-divino': { nome: 'Favor divino', arma: true, extra: { dice: 1, sides: 4, tipo: 'radiante' }, texto: '+1d4 no dano' },
    'armadura-arcana': { nome: 'Armadura arcana', caMin: 13, texto: 'CA 13 + Destreza' },
    'escudo-arcano': { nome: 'Escudo arcano', ca: 5, ateVez: true },
    'arma-magica': { nome: 'Arma mágica', arma: true, acerto: 1, dano: 1, texto: '+1 no acerto e no dano' },
    velocidade: { nome: 'Velocidade', ca: 2, vel: 2, golpe: 1, salva: { destreza: 1 }, texto: '+2 na CA, anda o dobro e +1 ataque' },
    nublar: { nome: 'Nublar', contra: -1, texto: 'Desvantagem para quem ataca você' },
    invisibilidade: { nome: 'Invisibilidade', ataca: 1, contra: -1, some: true, atacou: true, conjurou: true, texto: 'Vantagem para atacar, até atacar' },
    bruxaria: { nome: 'Bruxaria', marca: 6, tipo: 'necrótico', texto: '+1d6 no dano em um inimigo' },
    'marca-do-cacador': { nome: 'Marca do caçador', marca: 6, arma: true, texto: '+1d6 no dano em um inimigo' },
    'defesa-paciente': { nome: 'Defesa paciente', contra: -1, salva: { destreza: 1 }, esquiva: true, ateVez: true, texto: 'Desvantagem para quem ataca você' },
    'fogo-das-fadas': { nome: 'Fogo das fadas', contra: 1, revela: true, teste: 'destreza', texto: 'Vantagem para quem ataca o inimigo' },
    lentidao: { nome: 'Lentidão', ca: -2, des: -2, vel: 0.5, semReacao: true, umGolpe: true, teste: 'sabedoria', repete: true, texto: '-2 na CA e anda metade' },
    // homebrews oficiais (homebrew.js)
    ...Object.assign({}, ...(window.MesaHomebrew?.classes || []).map((c) => c.regras))
  };
  const CONDICOES = ['caido', 'envenenado', 'cego', 'amedrontado', 'agarrado', 'impedido', 'atordoado', 'paralisado', 'inconsciente', 'incapacitado', 'invisivel', 'enfeiticado', 'petrificado', 'surdo', 'exausto'];
  const simples = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  /* como as pessoas e as magias escrevem cada uma; vale o começo do nome */
  const NOMES = [['caido', /^(caid|derrubad|prostrad|area escorregadia)/], ['envenenado', /^envenenad/], ['cego', /^(ceg[oa]\b|cegueira)/], ['amedrontado', /^(amedrontad|assustad|apavorad|(com )?medo\b)/],
    ['agarrado', /^agarrad/], ['impedido', /^(impedid|contid|enredad|constricao\b|teia\b|carne para pedra)/], ['atordoado', /^atordoad/], ['paralisado', /^(paralisad|paralisia|imobilizar|imobilizad)/],
    ['inconsciente', /^(inconsciente|dormindo|adormecid|sono\b)/], ['incapacitado', /^(incapacitad|nevoa fetida)/], ['invisivel', /^invisivel/], ['enfeiticado', /^enfeiticad/], ['petrificado', /^petrificad/],
    ['surdo', /^surd[oa]/], ['exausto', /^(exaust|exaustao)/], ['hipnose', /^(hipnotizad|padrao hipnotico)/], ['riso', /^riso histerico/],
    ['fogo-das-fadas', /^fogo das fadas/], ['perdicao', /^perdicao/], ['lentidao', /^(lentidao|lento\b|lenta\b)/]];
  const chaveDe = (e) => (Object.hasOwn(REGRAS, e?.regra || '') ? e.regra : e?.kind === 'condition' ? NOMES.find(([, r]) => r.test(simples(e.name)))?.[0] || '' : '');
  const regraDe = (e) => {
    const k = chaveDe(e), r = REGRAS[k]; if (!r) return null;
    if (k !== 'exausto') return r;
    const n = Number(/\d/.exec(e.name)?.[0]) || 1; // cada nível traz também os de baixo
    return { ...r, ...(n >= 2 && { vel: 0.5 }), ...(n >= 3 && { ataca: -1, todasSalvas: -1 }), ...(n >= 5 && { parado: true }) };
  };
  /* as regras que valem agora: [{ e, r, nome }]. Herói com 0 PV está inconsciente. */
  function ativas(u) {
    let l = (u.effects || []).map((e) => ({ e, r: regraDe(e) })).filter((x) => x.r).map((x) => ({ ...x, nome: x.e.name || x.r.nome }));
    if (u.hp <= 0) l.push({ e: {}, r: REGRAS.inconsciente, nome: 'Inconsciente' });
    if (l.some((x) => x.r.semMedo)) l = l.filter((x) => x.r !== REGRAS.amedrontado);
    if (l.some((x) => x.r.revela)) l = l.filter((x) => !x.r.some);
    const preso = l.some((x) => x.r.trava || x.r.parado);
    return preso ? l.filter((x) => !x.r.esquiva) : l; // quem não pode se mexer não esquiva
  }
  const tem = (u, campo) => ativas(u).some((x) => x.r[campo]);
  const chaves = (u) => (u.effects || []).map(chaveDe).filter(Boolean);
  const trava = (u) => tem(u, 'trava'), parado = (u) => tem(u, 'parado');
  const soma = (u, campo, serve = () => true) => ativas(u).reduce((n, x) => n + (serve(x.r) ? x.r[campo] || 0 : 0), 0);

  /* Vantagens de um ataque de a em b. golpe: { perto: está a até 1,5 m, corpo: ataque corpo a corpo, forca: usa Força }, vez: é a vez de a */
  function ataque(a, b, golpe, vez = true) {
    const bom = [], ruim = [];
    for (const { r, nome } of ativas(a)) {
      if (!r.ataca || r.forca && !(golpe.corpo && golpe.forca && vez)) continue;
      (r.ataca > 0 ? bom : ruim).push(nome);
    }
    let critico = false;
    for (const { r, nome } of ativas(b)) {
      const v = r.contra === 'caido' ? (golpe.perto ? 1 : -1) : r.contra;
      if (v) (v > 0 ? bom : ruim).push('alvo: ' + nome);
      if (r.longe && !golpe.perto) ruim.push('alvo no chão, de longe');
      if (r.critico && golpe.perto) critico = true;
    }
    return { bom, ruim, critico };
  }
  /* Teste de resistência: { falha, bom, ruim, soma, dados: [lados, …] } */
  function salva(u, attr) {
    const o = { falha: '', bom: [], ruim: [], soma: 0, dados: [] };
    for (const { e, r, nome } of ativas(u)) {
      if (r.falha && (attr === 'forca' || attr === 'destreza')) o.falha ||= nome;
      const v = r.salva?.[attr] || r.todasSalvas; if (v) (v > 0 ? o.bom : o.ruim).push(nome);
      if (attr === 'destreza') o.soma += r.des || 0;
      if (r.dado) o.dados.push(r.dado);
      if (r.lampejo) o.soma += Number(e.value) || 0;
      if (r.inspira) o.dados.push(dadoInspira(e));
    }
    return o;
  }
  /* Teste de atributo ou perícia */
  function teste(u, attr) {
    const o = { bom: [], ruim: [], soma: 0, dados: [] };
    for (const { e, r, nome } of ativas(u)) {
      const v = r.testaCom?.[attr] || r.testa; if (v) (v > 0 ? o.bom : o.ruim).push(nome);
      if (r.lampejo) o.soma += Number(e.value) || 0;
      if (r.inspira) o.dados.push(dadoInspira(e));
    }
    return o;
  }
  // o número do efeito é a média do dado: 3 é 1d6, 6 é 1d12
  const dadoInspira = (e) => C.prende(C.dobro(Number(e.value) || 3), 6, 12);
  const dadosAtaque = (u) => ativas(u).flatMap(({ e, r }) => (r.dado ? [r.dado] : r.inspira ? [dadoInspira(e)] : []));
  const textoDados = (l) => l.map((n) => (n < 0 ? ' -1d' : ' +1d') + Math.abs(n)).join('');

  /* números dos efeitos no acerto e no dano; arma: false para magia. Efeito sem regra soma o valor dele em tudo. */
  const livres = (u, kind) => (u.effects || []).filter((e) => e.kind === kind && !regraDe(e)).reduce((n, e) => n + e.value, 0);
  const acerto = (u, arma = true) => livres(u, 'attack') + soma(u, 'acerto', (r) => !r.arma || arma) + ativas(u).reduce((n, { e, r }) => n + ((r.valor || r.dois) && e.kind === 'attack' && (!r.arma || arma) && (!r.magia || !arma) ? e.value : 0), 0);
  const dano = (u, { arma = true, corpo = false, forca = false } = {}) => livres(u, 'damage') + soma(u, 'dano', (r) => !r.arma || arma)
    + ativas(u).reduce((n, { e, r }) => n + (r.furia ? (arma && corpo && forca ? e.value : 0) : r.valor && e.kind === 'damage' && (!r.arma || arma) || r.dois && arma ? e.value : 0), 0);
  /* dados a mais no dano de quem ataca; b é o alvo, para as marcas */
  const extras = (u, b, arma = true) => [...ativas(u).filter(({ r }) => r.extra && (!r.arma || arma)).map(({ r }) => ({ ...r.extra })),
    ...(b ? ativas(b).filter(({ e, r }) => r.marca && e.de && e.de === u.id18 && (!r.arma || arma)).map(({ r }) => ({ dice: 1, sides: r.marca, ...(r.tipo && { tipo: r.tipo }) })) : [])];
  function ca(u) {
    const min = Math.max(0, ...ativas(u).map(({ r }) => (r.caMin ? r.caMin + (u.attributes?.destreza || 0) : 0)));
    const n = Math.max(u.ca, min) + livres(u, 'ca') + soma(u, 'ca') + ativas(u).reduce((n, { e, r }) => n + (r.valor && e.kind === 'ca' ? e.value : 0), 0);
    return (u.effects || []).some((e) => e.kind === 'ca_half') ? C.metade(n) : n;
  }
  function defesas(u) {
    const l = ativas(u);
    return { rs: l.flatMap(({ r }) => (r.rs === 'tudo' ? window.MesaDanos.TIPOS : r.rs || [])), im: l.flatMap(({ r }) => r.im || []) };
  }
  /* deslocamento em casas */
  function velocidade(u) { return parado(u) ? 0 : Math.floor(ativas(u).reduce((n, { r }) => n * (r.vel || 1), u.speed)); }
  /* tira do personagem os efeitos que têm este campo na regra; devolve os nomes. Mexe na própria lista: o alvo pode ser uma cópia. */
  function tira(u, campo) {
    const fora = [];
    for (let i = (u.effects || []).length - 1; i >= 0; i--) if (regraDe(u.effects[i])?.[campo]) fora.unshift(...u.effects.splice(i, 1).map((e) => e.name));
    return fora;
  }
  const motivo = (bom, ruim) => [bom.length && 'vantagem: ' + bom.join(', '), ruim.length && 'desvantagem: ' + ruim.join(', ')].filter(Boolean).join(' · ');
  const lista = CONDICOES.map((key) => ({ key, nome: REGRAS[key].nome, diz: REGRAS[key].diz }));
  window.MesaCondicoes = { REGRAS, lista, chaveDe, chaves, regraDe, ativas, tem, trava, parado, ataque, salva, teste, dadosAtaque, textoDados, acerto, dano, extras, ca, defesas, velocidade, tira, motivo };
})();
