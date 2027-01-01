/* MesArcana · buffs da ficha
   Usado por fichas.html (escolher e criar) e por arena.html (aplicar no combate). Precisa de regras.js.

   Números: System Reference Document 5.1 (SRD 5.1), de Wizards of the Coast LLC, com a licença Creative Commons
   Attribution 4.0 (https://creativecommons.org/licenses/by/4.0/legalcode), traduzidos e resumidos. Só Bruxaria vem de fora dele.

   Na ficha: sheet.buffList = [{ id, key }] para buff pronto, ou, para o que o jogador criou ou editou,
     { id, nome, tipo, valor, turnos, alvo, alcance, custo, efeito, regra }
     tipo: attack (acerto), ca, damage (dano) ou condition (só um aviso)   alvo: self, ally, enemy ou any
     custo: action, bonus, reaction ou free      regra: só na cópia de um buff pronto que é aviso (condicoes.js)
   O código (key) de um buff pronto não pode mudar; nome, números e frase podem.
   O buff pronto segue a regra do livro, com dado e vantagem, que fica em condicoes.js com a mesma key. O número daqui vale para
   a cópia que o jogador muda: perto da média, 1d4 vira 2 e 1d6 vira 3.
   Um turno acaba quando acaba a vez de quem recebeu, então o que dura "até a sua próxima vez" usa 2. */
(() => {
  'use strict';
  const MAX = 20;
  const TIPOS = { attack: 'Acerto', ca: 'Classe de armadura (CA)', damage: 'Dano', condition: 'Só um aviso' };
  const ALVOS = { self: 'Só em você', ally: 'Você e aliados', enemy: 'Inimigos', any: 'Qualquer um' };
  const CUSTOS = { action: 'Ação', bonus: 'Ação bônus', reaction: 'Reação', free: 'Nada' };
  const TAM = { nome: 40, efeito: 200 };
  const nivel = (s, classe) => window.MesaRegras.nivelDe(s, classe);

  /* [key, nome, classes (vazio = todas), tipo, valor, turnos, alvo, alcance em metros, frase, o que gasta]; valor pode depender da ficha */
  const LISTA = [
    ['ajudar', 'Ajudar aliado', [], 'condition', 0, 1, 'ally', 1.5, 'O aliado rola o próximo teste ou ataque com 2 dados e fica com o maior.', 'action'],
    ['furia', 'Fúria', ['Bárbaro'], 'damage', (s) => (nivel(s, 'Bárbaro') >= 16 ? 4 : nivel(s, 'Bárbaro') >= 9 ? 3 : 2), 10, 'self', 0, 'Mais dano com arma de perto usando Força, metade do dano de armas e vantagem em testes de Força.', 'bonus'],
    ['ataque-descuidado', 'Ataque descuidado', ['Bárbaro'], 'condition', 0, 2, 'self', 0, 'Nesta vez, você ataca de perto com Força rolando 2 dados e fica com o maior. Quem ataca você também, até a sua próxima vez.', 'free'],
    ['inspiracao', 'Inspiração de bardo', ['Bardo'], 'attack', (s) => 3 + [5, 10, 15].filter((n) => nivel(s, 'Bardo') >= n).length, 20, 'ally', 18, 'O aliado soma um dado no próximo ataque ou teste.', 'bonus'],
    ['heroismo', 'Heroísmo', ['Bardo', 'Paladino'], 'condition', 0, 10, 'ally', 1.5, 'O aliado não fica com medo. No começo de cada turno, ganha vida temporária igual ao atributo de magia de quem usou.', 'action'],
    ['bencao', 'Bênção', ['Clérigo', 'Paladino'], 'attack', 2, 10, 'ally', 9, 'Soma 1d4 nos ataques e nos testes de resistência.', 'action'],
    ['escudo-da-fe', 'Escudo da fé', ['Clérigo', 'Paladino'], 'ca', 2, 20, 'ally', 18, 'Uma luz protege o aliado e fica mais difícil acertar nele.', 'bonus'],
    ['santuario', 'Santuário', ['Clérigo', 'Artífice'], 'condition', 0, 10, 'ally', 9, 'Quem quiser atacar o protegido precisa passar em um teste de Sabedoria. Acaba se o protegido atacar.', 'bonus'],
    ['arma-sagrada', 'Arma sagrada', ['Paladino'], 'attack', (s) => Math.max(1, Math.floor(((Number(s?.abilities?.cha) || 10) - 10) / 2)), 10, 'self', 0, 'Sua arma brilha e soma seu Carisma para acertar.', 'action'],
    ['favor-divino', 'Favor divino', ['Paladino'], 'damage', 2, 10, 'self', 0, 'Sua arma dá mais 1d4 de dano radiante.', 'bonus'],
    ['armadura-arcana', 'Armadura arcana', ['Mago', 'Feiticeiro'], 'ca', 3, 20, 'ally', 1.5, 'A CA vira 13 + Destreza. Só ajuda quem está sem armadura.', 'action'],
    ['escudo-arcano', 'Escudo arcano', ['Mago', 'Feiticeiro'], 'ca', 5, 2, 'self', 0, 'Um escudo mágico protege você até a sua próxima vez.', 'reaction'],
    ['arma-magica', 'Arma mágica', ['Mago', 'Paladino', 'Artífice'], 'attack', 1, 20, 'ally', 1.5, 'A arma fica mágica: soma 1 no acerto e 1 no dano.', 'bonus'],
    ['velocidade', 'Velocidade', ['Mago', 'Feiticeiro', 'Artífice'], 'ca', 2, 10, 'ally', 9, 'O aliado anda o dobro, ataca uma vez a mais e tem vantagem na resistência de Destreza.', 'action'],
    ['nublar', 'Nublar', ['Mago', 'Feiticeiro', 'Artífice'], 'condition', 0, 10, 'self', 0, 'Quem ataca você rola 2 dados e fica com o menor.', 'action'],
    ['invisibilidade', 'Invisibilidade', ['Mago', 'Feiticeiro', 'Bardo', 'Bruxo', 'Artífice'], 'condition', 0, 20, 'ally', 1.5, 'Vantagem para atacar, e quem ataca o aliado tem desvantagem. Acaba quando ele ataca ou lança magia.', 'action'],
    ['bruxaria', 'Bruxaria', ['Bruxo'], 'damage', 3, 20, 'enemy', 27, 'Seus ataques dão mais 1d6 de dano necrótico no inimigo que você amaldiçoou.', 'bonus'],
    ['marca-do-cacador', 'Marca do caçador', ['Guardiao (Ranger)'], 'damage', 3, 20, 'enemy', 27, 'Suas armas dão mais 1d6 de dano no inimigo que você marcou.', 'bonus'],
    ['defesa-paciente', 'Defesa paciente', ['Monge'], 'condition', 0, 2, 'self', 0, 'Quem ataca você rola 2 dados e fica com o menor, até a sua próxima vez.', 'bonus'],
    ['perdicao', 'Perdição', ['Clérigo', 'Bardo'], 'attack', -2, 10, 'enemy', 9, 'O inimigo tira 1d4 dos ataques e das resistências, se falhar em um teste de Carisma.', 'action'],
    ['fogo-das-fadas', 'Fogo das fadas', ['Druida', 'Bardo', 'Artífice'], 'condition', 0, 10, 'enemy', 18, 'O inimigo brilha, se falhar em um teste de Destreza. Quem ataca ele rola 2 dados e fica com o maior.', 'action'],
    ['lentidao', 'Lentidão', ['Mago', 'Feiticeiro'], 'ca', -2, 10, 'enemy', 36, 'Se falhar em um teste de Sabedoria, o inimigo anda metade, ataca só uma vez e não reage. Tenta de novo no fim de cada vez.', 'action']
  ];
  // homebrews oficiais (homebrew.js)
  for (const c of window.MesaHomebrew?.classes || []) for (const [key, nome, ...resto] of c.buffs) LISTA.push([key, nome, [c.nome], ...resto.map((v) => (typeof v === 'function' ? (s) => v(nivel(s, c.nome), Math.floor(((Number(s?.abilities?.[c.atributo]) || 10) - 10) / 2)) : v))]);
  const prontos = LISTA.map(([key, nome, classes, tipo, valor, turnos, alvo, alcance, efeito, custo]) => ({ key, nome, classes, tipo, valor, turnos, alvo, alcance, efeito, custo, regra: key }));
  const porKey = new Map(prontos.map((b) => [b.key, b]));
  const simples = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const entre = (v, min, max, vazio) => { const n = Number(v); return v === '' || v == null || !Number.isFinite(n) ? vazio : Math.max(min, Math.min(max, n)); };

  function limpar(lista) {
    const ids = new Set();
    return (Array.isArray(lista) ? lista : []).filter((b) => b && typeof b === 'object').slice(0, MAX).map((b, i) => {
      let id = String(b.id || '').replace(/[^\w-]/g, '').slice(0, 40) || 'b' + (i + 1);
      while (ids.has(id)) id += 'x';
      ids.add(id);
      if (porKey.has(b.key)) return { id, key: b.key };
      const tipo = TIPOS[b.tipo] ? b.tipo : 'condition';
      return { id, nome: String(b.nome ?? '').slice(0, TAM.nome), tipo, valor: tipo === 'condition' ? 0 : Math.trunc(entre(b.valor, -50, 50, 0)), turnos: Math.trunc(entre(b.turnos, 1, 20, 1)),
        alvo: ALVOS[b.alvo] ? b.alvo : 'self', alcance: entre(b.alcance, 0, 100, 0), custo: CUSTOS[b.custo] ? b.custo : 'action', efeito: String(b.efeito ?? '').slice(0, TAM.efeito),
        ...(tipo === 'condition' && porKey.get(b.regra)?.tipo === 'condition' && { regra: b.regra }) };
    });
  }
  /* o buff com todos os campos; o pronto já vem com o número certo para o nível da ficha */
  function inteiro(sheet, b) {
    const p = porKey.get(b.key);
    return p ? { ...p, id: b.id, valor: typeof p.valor === 'function' ? p.valor(sheet) : p.valor } : b;
  }
  const daFicha = (sheet) => limpar(sheet?.buffList).map((b) => inteiro(sheet, b));
  const texto = (b) => { const t = window.MesaCondicoes?.REGRAS[b.regra]?.texto; return typeof t === 'function' ? t(b.valor) : t; };
  const proprio = (b) => (b.regra === 'inspiracao' ? `+1d${b.valor * 2} no próximo ataque ou teste` : b.regra === 'furia' ? `+${b.valor} no dano com Força, metade do dano de armas` : texto(b));
  const muda = (b) => proprio(b) || (b.tipo === 'condition' ? 'Aviso' : `${b.valor < 0 ? '-' : '+'}${Math.abs(b.valor)} ${{ attack: 'no acerto', ca: 'na CA', damage: 'no dano' }[b.tipo]}`);

  /* o mesmo, para um efeito que já está no personagem da Arena */
  const diz = (e) => (e.regra && proprio({ regra: e.regra, valor: e.value })) || '';

  /* o que está escrito no texto livre e ainda não está na lista */
  function sugestoes(sheet) {
    const ja = new Set(daFicha(sheet).map((b) => simples(b.nome))), l = [];
    for (const linha of String(sheet.buffs || '').split(/[\n;]/)) {
      const [, nome, resto = ''] = /^[\s•*·-]*([^:(\n]{2,60}?)\s*(?:[:(]\s*(.*))?$/.exec(linha) || [], n = simples(nome).replace(/( \d+)+$/, '');
      if (!n || /^buffs?$/.test(n)) continue;
      const p = prontos.find((b) => (' ' + n + ' ').startsWith(' ' + simples(b.nome) + ' ')), chave = simples(p ? p.nome : nome);
      if (ja.has(chave)) continue;
      ja.add(chave);
      if (p) { l.push({ key: p.key }); continue; }
      const num = /([+-])\s*(\d{1,2})(?!\d*d)/.exec(linha), t = simples(linha);
      const tipo = !num ? 'condition' : /\b(ca|armadura|defesa)\b/.test(t) ? 'ca' : /\bdano\b/.test(t) ? 'damage' : /\b(acert\w*|ataques?)\b/.test(t) ? 'attack' : 'condition';
      const turnos = /(\d{1,2})\s*(turno|rodada)/i.exec(linha), min = /\b(minuto|min)\b/i.test(linha);
      l.push({ nome: nome.trim(), tipo, valor: num ? Number(num[1] + num[2]) : 0, turnos: turnos ? Number(turnos[1]) : min ? 10 : 1, alvo: 'self', alcance: 0, efeito: resto.replace(/\)\s*$/, '').trim() });
    }
    return limpar(l).slice(0, 8);
  }
  /* prontos da classe primeiro; os outros ficam em "ver todos" */
  const escolher = (sheet) => {
    const nomes = window.MesaRegras.classesOf(sheet).map((c) => c.name), serve = (b) => !b.classes.length || b.classes.some((c) => nomes.includes(c));
    const l = prontos.map((b) => inteiro(sheet, b));
    return { daClasse: l.filter(serve), outros: l.filter((b) => !serve(b)) };
  };

  /* ===== Arena ===== */
  function paraArena(sheet) {
    const usados = new Set();
    return daFicha(sheet).filter((b) => b.tipo === 'condition' || b.valor).map((b) => {
      const base = b.nome.trim() || 'Buff';
      let name = base; // a jogada é achada pelo nome
      for (let i = 2; usados.has(simples(name)); i++) name = base + ' ' + i;
      usados.add(simples(name));
      return { name, kind: b.tipo, value: b.valor, duration: b.turnos, target: b.alvo, range: b.alcance, custo: b.custo, ...(b.regra && { regra: b.regra }), note: b.efeito, ficha: true };
    });
  }
  /* Troca só o que veio da ficha; o que o Mestre criou no personagem da Arena fica, e vale mais quando o nome é igual */
  function juntar(atuais, novos) {
    const mestre = (atuais || []).filter((b) => !b.ficha), dele = new Set(mestre.map((b) => simples(b.name)));
    return [...novos.filter((b) => !dele.has(simples(b.name))), ...mestre];
  }
  window.MesaBuffs = { max: MAX, TIPOS, ALVOS, CUSTOS, TAM, limpar, inteiro, daFicha, muda, diz, sugestoes, escolher, paraArena, juntar };
})();
