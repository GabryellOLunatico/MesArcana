/* MesArcana · a calculadora do site
   Toda conta do jogo passa por aqui: o painel (index.html), a ficha (fichas.html), a Arena (arena.html) e o bestiário (bestiario.html)
   mandam os números, e a calculadora devolve o resultado. Os arquivos de regras (regras.js, ataques.js, magias.js, condicoes.js, danos.js,
   buffs.js, monstros.js, livre.js…) sabem QUAL conta cada classe, magia ou condição pede; COMO fazer a conta é daqui.
   Carrega antes de todos eles. As funções que recebem um personagem (u) ou um ataque (a) usam esses arquivos só na hora da conta.
   Nada aqui mexe na tela nem na nuvem. Conta nova entra aqui, com um caso em .github/check-contas.mjs, que também avisa se uma
   conta de jogo for escrita em outro arquivo. Conta de desenho (tela, câmera, animação) não é do jogo e fica onde está. */
(() => {
  'use strict';
  /* ===== Números ===== */
  const prende = (n, min, max) => Math.max(min, Math.min(max, n));
  /* número inteiro entre min e max; o que não der para ler vira "vazio" */
  const inteiro = (v, min, max, vazio = 0) => prende(Math.trunc(Number(v)) || vazio, min, max);
  const metade = (n) => Math.floor(n / 2), metadeCima = (n) => Math.ceil(n / 2), dobro = (n) => n * 2; // o jogo arredonda para baixo, salvo quando a regra diz
  const restante = (total, gasto) => Math.max(0, total - gasto);
  const comSinal = (n) => (n < 0 ? '-' : '+') + Math.abs(n);
  const somaTexto = (n) => (n ? (n < 0 ? ' - ' : ' + ') + Math.abs(n) : ''); // "1d8" + somaTexto(3) = "1d8 + 3"
  /* quantos degraus de nível já foram alcançados: marcos([5, 11, 17], 11) = 2 */
  const marcos = (niveis, nivel) => niveis.filter((n) => nivel >= n).length;
  /* reparte um total entre as partes, sem perder ponto no arredondamento */
  function reparte(partes, total) {
    const s = partes.reduce((n, p) => n + p.n, 0);
    if (s <= 0 || total === s) return partes;
    const r = partes.map((p) => ({ ...p, n: Math.floor(p.n * total / s) })); r[0].n += total - r.reduce((n, p) => n + p.n, 0);
    return r;
  }

  /* ===== Conta escrita pelo jogador (ficha livre) =====
     ps: pedaços { v: número } | { b: bloco } | { op }; valor(bloco) devolve o número dele. + - * / e parênteses; a divisão arredonda para baixo */
  function resolver(ps, valor) {
    let i = 0;
    const vez = (o) => ps[i]?.op === o && ++i;
    const fator = () => {
      if (vez('-')) return -fator();
      if (vez('+')) return fator();
      if (vez('(')) { const v = soma(); if (!vez(')')) throw Error('Falta fechar o parêntese.'); return v; }
      const p = ps[i++];
      if (p?.v !== undefined) return p.v;
      if (p?.b) return valor(p.b);
      throw Error('A conta está incompleta.');
    };
    const termo = () => { let v = fator(); for (;;) { if (vez('*')) v *= fator(); else if (vez('/')) { const d = fator(); if (!d) throw Error('Não dá para dividir por zero.'); v = Math.floor(v / d); } else return v; } };
    const soma = () => { let v = termo(); for (;;) { if (vez('+')) v += termo(); else if (vez('-')) v -= termo(); else return v; } };
    const v = soma();
    if (i < ps.length) throw Error('Falta um sinal entre os números.');
    return prende(Math.trunc(v), -99999, 99999);
  }

  /* ===== Ficha ===== */
  const mod = (valor) => { const n = Number(valor); return Number.isNaN(n) ? 0 : Math.floor((n - 10) / 2); };
  const modDe = (valor) => mod(Number(valor) || 10); // atributo que falta vale 10
  const proficiencia = (nivel) => Math.ceil(prende(Number(nivel) || 1, 1, 20) / 4) + 1;
  /* peso: 0 não sabe, 0,5 metade da proficiência, 1 sabe, 2 em dobro */
  const teste = (modificador, prof, peso) => modificador + Math.floor(prof * peso);
  const dificuldade = (prof, modificador) => 8 + prof + modificador;
  const passiva = (bonus) => 10 + bonus;
  /* vida: dado cheio no 1º nível; nos outros, a média do dado para cima, e cada nível dá pelo menos 1. extra: o que a raça e a subclasse dão por nível */
  const vidaInicial = (dado, con, extra = 0) => dado + con + extra;
  const vidaDosNiveis = (niveis, dado, con, extra = 0) => niveis * (Math.max(1, metade(dado) + 1 + con) + extra);
  /* vida máxima nova sem curar: quem está ferido continua com o mesmo ferimento */
  const mudaVidaMax = (atual, max, novo) => prende(atual + novo - max, 0, novo);
  /* CA de armadura: max é o limite de Destreza (0 não soma, vazio não limita) */
  const caArmadura = (base, des, max = 99) => base + (max === 0 ? 0 : Math.min(des, max));
  /* nível de conjurador. classes: [{ nivel, parte: 1, 1/2 ou 1/3, cima }]. Uma só arredonda para cima; duas ou mais, para baixo, menos a que tem "cima" */
  function nivelConjurador(classes) {
    const cada = classes.map(({ nivel, parte, cima }) => ({ n: nivel / Math.round(1 / parte), cima }));
    return cada.length === 1 ? Math.ceil(cada[0].n) : cada.reduce((s, { n, cima }) => s + (cima ? Math.ceil(n) : Math.floor(n)), 0);
  }
  /* Bruxo: espaços do pacto, e os círculos do Arcano Místico */
  const pacto = (nivel) => (nivel ? { n: nivel >= 17 ? 4 : nivel >= 11 ? 3 : nivel >= 2 ? 2 : 1, circle: Math.min(5, Math.ceil(nivel / 2)) } : null);
  const arcanos = (nivel) => [6, 7, 8, 9].filter((c) => nivel >= c * 2 - 1);
  const nivelPorXp = (tabela, xp) => Math.max(1, marcos(tabela, Number(xp) || 0));
  const somaXp = (xp, delta) => Math.max(0, (Number(xp) || 0) + delta);
  /* XP do combate: cada herói leva a sua parte, e o resto vai de 1 em 1 para os primeiros */
  const divideXp = (total, herois) => Array.from({ length: herois }, (_, j) => Math.floor(total / herois) + (j < total % herois ? 1 : 0));

  /* ===== Distância ===== */
  const METROS = 1.5; // cada casa do mapa, que no livro são 5 pés
  const pesEmMetros = (pes) => +(pes * 0.3).toFixed(1), metrosEmPes = (m) => Math.round(m / METROS) * 5;
  const casasDePes = (pes) => Math.max(1, Math.round(pes / 5)), alcanceDePes = (pes) => prende(Math.round(pes / 5) * METROS, 1.5, 100);
  /* deslocamento escrito na ficha ("9m (30 pés)") em casas */
  function casasDoTexto(v) {
    const s = String(v ?? ''), num = (t) => parseFloat(t.replace(',', '.')), pes = s.match(/(\d+(?:[.,]\d+)?)\s*p[ée]s/i), m = s.match(/(\d+(?:[.,]\d+)?)\s*m/i), n = parseFloat(s);
    return casasDePes(pes ? num(pes[1]) : m ? num(m[1]) / 0.3 : Number.isFinite(n) ? n : 30);
  }
  /* quantas casas de movimento custa entrar em uma casa */
  const custoCasa = (material, dobra) => Math.max(1, Math.round(material || 1), dobra ? 2 : 1);

  /* ===== Atributos, perícias e proficiência ===== */
  const attributeNames={forca:'Força',destreza:'Destreza',constituicao:'Constituição',inteligencia:'Inteligência',sabedoria:'Sabedoria',carisma:'Carisma'};
  const signed=comSinal, meter=m=>m.toLocaleString('pt-BR')+' m';
  const has18=(a,k)=>Array.isArray(a)&&a.includes(k);
  function prof18(u){return u.livre36?0:u.team==='herois'?proficiencia(u.level18):(u.proficiency??2)}
  function tier18(u,label){return has18(u.expertise18,label)?2:has18(u.trained18,label)?1:u.half18 ? .5 : 0}
  function skillMod18(u,label,attr,tier=tier18(u,label)){if(u.livre36)return u.livre36.t.find(t=>t.n.toLowerCase()===label.toLowerCase())?.b??0;if(Number.isInteger(u.extra50?.[label]))return u.extra50[label];return teste(u.attributes[attr]??0,prof18(u),tier)}
  const iniProf18=u=>u.livre36?0:MesaRegras.INICIATIVA_RACA.includes(u.race)?prof18(u):u.half18?metade(prof18(u)):0;
  /* sub: o que a subclasse soma */
  const iniMod36=(u,sub=0)=>u.livre36?u.livre36.ini.b:(u.attributes.destreza??0)+iniProf18(u)+sub;
  const iniDe18=(u,sub=0)=>' (DES'+(!iniProf18(u)?'':MesaRegras.INICIATIVA_RACA.includes(u.race)?' + proficiência':' + metade da proficiência')+(sub?' + subclasse':'')+')';
  function passive18(u){return passiva(skillMod18(u,'Percepção','sabedoria'))}
  /* atributo de conjuração: o escolhido na ficha; na criatura sem escolha, o maior entre INT, SAB e CAR */
  function conjura47(u){return u.spell18??(u.team==='inimigos'?['inteligencia','sabedoria','carisma'].reduce((a,b)=>(u.attributes[b]??0)>(u.attributes[a]??0)?b:a):'inteligencia')}
  function spellDC18(u){
   if(u.livre36)return u.livre36.cd;
   const base=dificuldade(prof18(u),0),cd=base+(u.attributes[conjura47(u)]??0);if(u.team!=='inimigos'||!u.nd18)return cd;
   // a do painel vale se o Mestre mexeu nela; criaturas salvas antes traziam o maior atributo de qualquer tipo
   const salva=u.ndStats18[5],a=Object.values(u.attributes),m=['inteligencia','sabedoria','carisma'].map(k=>u.attributes[k]??0);
   return u.srd21&&(salva===base+Math.max(...a)||salva===base+Math.max(...m))?cd:salva;
  }
  const skills16={Atletismo:'forca',Acrobacia:'destreza',Furtividade:'destreza',Prestidigitação:'destreza',Arcanismo:'inteligencia',História:'inteligencia',Investigação:'inteligencia',Natureza:'inteligencia',Religião:'inteligencia','Adestrar Animais':'sabedoria',Intuição:'sabedoria',Medicina:'sabedoria',Percepção:'sabedoria',Sobrevivência:'sabedoria',Atuação:'carisma',Enganação:'carisma',Intimidação:'carisma',Persuasão:'carisma'};
  const skillsFor18=u=>({...skills16,...(u.customSkills18??{})});
  function testInfo18(u,v){
   if(v.startsWith('l:')){const t=u.livre36?.t[+v.slice(2)]||{n:'Teste',b:0,d:1};return {attr:'',label:t.n,tier:0,b36:t.b,d36:t.d}}
   const pos=v.indexOf(':'),k=v.slice(0,pos),n=v.slice(pos+1),attr=k==='s'?skillsFor18(u)[n]:k==='t'?u.toolAttr30?.[n]??'destreza':n;
   const label=k==='a'?attributeNames[n]:k==='r'?'Resistência de '+attributeNames[n]:n;
   const tier=k==='s'?tier18(u,n):k==='r'?+has18(u.saves18,n):k==='t'?has18(u.tools18,n)?1+has18(u.expertise18,n):u.half18 ? .5 : 0:u.half18 ? .5 : 0;
   return {attr,label,tier};
  }
  const usos41=u=>restante(prof18(u),u.sugou41||0);
  const bonus41=u=>u.effects.filter(e=>e.sangue).reduce((n,e)=>n+e.value,0);
  const fraco41=(u,a)=>!!a?.sangue&&u.hp*2<=u.max; // com metade da vida ou menos, morde com vantagem
  const semSangue41=u=>/morto-vivo|constructo|undead|construct\b/i.test((u.race||'')+' '+(u.className||''));
  /* salvaguardas, perícias e defesas da criatura. Perícia fora da conta do livro (Lich, +18 em Arcanismo) guarda o total em extra50 */
  function defesasDe50(u,m){
   const pe=m.pe||[],conta=(n,x)=>teste(mod(m.ab[MesaMonstros.PERICIAS[n]]),m.pb,x);
   u.saves18=(m.sv||[]).map(k=>MesaMonstros.ATRIBUTOS[k]);u.trained18=pe.map(([n])=>n);u.expertise18=pe.filter(([n,v])=>v===conta(n,2)).map(([n])=>n);
   const fora=pe.filter(([n,v])=>v!==conta(n,1)&&v!==conta(n,2));if(fora.length)u.extra50=Object.fromEntries(fora);else delete u.extra50;
   u.def50={rs:m.rs||[],im:m.im||[],vu:m.vu||[]};
  }

  /* ===== Dados ===== */
  const sorteia=lista=>lista[Math.floor(Math.random()*lista.length)];
  function die(s,trace){let n=1+Math.floor(Math.random()*s);if(trace)trace.push({s,n});return n}
  /* 4d6 tirando o menor: { dice: do maior ao menor, soma } */
  function atributo4d6(){const dice=[die(6),die(6),die(6),die(6)].sort((x,y)=>y-x);return {dice,soma:dice[0]+dice[1]+dice[2]}}
  /* n d20, e fica o maior; com 0 ou menos, rola 2 - n e fica o menor (ficha livre) */
  function rola20(n,trace){const l=Array.from({length:n>0?Math.min(n,10):Math.min(2-n,10)},()=>die(20,trace));return {l,n:n>0?Math.max(...l):Math.min(...l)}}
  const mediaDados=(n,lados,bonus=0)=>Math.floor(n*(lados+1)/2)+bonus;
  const doisDados=critical=>critical?2:1; // o crítico dobra os dados
  function modifierTerms(raw){
   raw=String(raw).replace(/\s/g,'')||'0';
   if(raw.length>160||!(/^[+-]?(?:\d{1,3}d\d{1,3}|\d{1,4})(?:[+-](?:\d{1,3}d\d{1,3}|\d{1,4}))*$/i.test(raw)))throw Error('Modificador inválido. Use 0, +3 ou 1d4+3.');
   const terms=raw.match(/[+-]?[^+-]+/g).map(token=>{
   const sign=token.startsWith('-')?-1:1,[a,b]=token.replace(/^[+-]/,'').toLowerCase().split('d').map(Number);
   if(b!==undefined&&(a<1||a>100||b<1||b>1000))throw Error('Dado extra fora do limite.');
   return {sign,a,b}});
   if(terms.reduce((n,t)=>n+(t.b!==undefined?t.a:0),0)>100)throw Error('Limite de 100 dados extras.');
   return terms
  }
  function rollModifier(terms,trace){return terms.reduce((sum,{sign,a,b})=>sum+sign*(b===undefined?a:Array.from({length:a},()=>die(b,trace)).reduce((x,y)=>x+y,0)),0)}
  // dado de 1 face é dano fixo: não rola e não dobra no crítico
  function rollDice50(d,trace,critical=false){if(d.sides===1)return d.dice;let n=0;for(let k=d.dice*doisDados(critical);k>0;k--)n+=die(d.sides,trace);return n}
  const dados51=(l,trace)=>l.reduce((n,s)=>n+Math.sign(s)*die(Math.abs(s),trace),0);
  /* d: quantos d20 a ficha livre rola (0 ou menos: fica o menor). Vantagem e desvantagem somam ou tiram um dado */
  function rollAdv18(trace,gain,lose,d){
   if(d!==undefined&&d!==1){
    const {l,n}=rola20(d+!!gain-!!lose,trace);
    trace.forEach(t=>t.used18=false);trace[l.indexOf(n)].used18=true;return n}
   const a=die(20,trace);if(Boolean(gain)===Boolean(lose))return a;
   const b=die(20,trace),index=(gain?b>a:b<a)?1:0;trace[index].used18=true;trace[1-index].used18=false;return index?b:a;
  }
  /* dados de dano de um ataque: o principal (dice/sides) e os extras, como 1d6 + 1d8 */
  const validDie=d=>!!d&&Number.isInteger(d.dice)&&d.dice>=1&&d.dice<=20&&Number.isInteger(d.sides)&&d.sides>=2&&d.sides<=1000;
  const extraDice=a=>Array.isArray(a.extraDice)?a.extraDice.filter(validDie).slice(0,5).map(({dice,sides,tipo,cd,teste,metade})=>({dice,sides,...(tipo&&{tipo:MesaDanos.tipo(tipo)}),...(cd>0&&Object.hasOwn(attributeNames,teste)&&{cd,teste,metade:!!metade})})):[];
  const damageDice=a=>[{dice:a.dice,sides:a.sides},...extraDice(a)];
  const diceText=list=>list.map(d=>d.dice+'d'+d.sides).join(' + ');
  /* lê "1d8 + 2d4"; vazio vira lista vazia, texto inválido vira null */
  function parseDice(raw){const t=String(raw).toLowerCase().replace(/\s/g,'').replace(/^\+/,'');if(!t)return [];
   const list=t.split('+').map(x=>{const m=/^(\d{0,2})d(\d{1,4})$/.exec(x);return m&&{dice:m[1]===''?1:+m[1],sides:+m[2]}});return list.length<=5&&list.every(validDie)?list:null}
  /* os dados extras em texto e de volta; vazio vira lista vazia, texto inválido vira null */
  const extraText50=a=>extraDice(a).map(d=>diceText([d])+(d.tipo?' '+d.tipo:'')+(d.cd?', '+attributeNames[d.teste].slice(0,3).toUpperCase()+' '+d.cd+(d.metade?', metade':''):'')).join(' + ');
  function parseExtra50(raw){const t=String(raw).trim().replace(/^\+/,'');if(!t)return [];const l=MesaDanos.extras(t).map(({fixo,...d})=>d);return l.length&&l.length===t.split('+').length&&l.every(validDie)?l:null}

  /* ===== Magia com espaço maior =====
     maior: "+1d6" por círculo acima, "+1d8 2" a cada dois */
  function porCirculo(maior,vezes){const x=/^\+(\d+)d(\d+)( 2)?$/.exec(maior||'');return {n:x?Math.max(0,Math.floor(vezes/(x[3]?2:1))*x[1]):0,lados:x?+x[2]:0}}
  function subirDados(conta,maior,vezes){const {n,lados}=porCirculo(maior,vezes);return n>0&&conta?conta+'+'+n+'d'+lados:conta}
  /* a cura: subirCura('1d8 + 3', '+1d8', 2) = '3d8 + 3' */
  function subirCura(conta,maior,circulos){
   const x=/^\+(\d+)(d\d+)?$/.exec(maior||''),n=x&&circulos>0?x[1]*circulos:0;if(!n)return conta;
   const base=/^(\d+)(d\d+)?(?![\dd])/.exec(conta);
   return base&&base[2]===x[2]?Number(base[1])+n+(x[2]||'')+conta.slice(base[0].length):conta+' + '+n+(x[2]||'');
  }
  /* truque: o dano cresce nos níveis 5, 11 e 17 */
  const vezesTruque=nivel=>1+marcos([5,11,17],nivel);
  /* Mísseis mágicos: 3 dardos de 1d4 + 1, e mais 1 por círculo */
  const misseis=circulo=>{const n=3+Math.max(0,circulo-1);return n+'d4+'+n};

  /* ===== Ataque, dano e defesa ===== */
  /* corpo: ataque corpo a corpo; forca: usa Força. Arma arremessada com o alvo longe é ataque à distância. */
  const golpe51=(a,dist=1.5)=>({perto:dist<=1.5,corpo:!longe51(a,dist),forca:a.attribute==='forca',arma:!a.magia});
  const danoFixo51=(u,a,dist)=>MesaCondicoes.dano(u,golpe51(a,dist));
  /* É ataque à distância? E até onde vai, com o alcance longo da arma (depois do alcance normal, com desvantagem). */
  const longe51=(a,dist)=>{const t=MesaAtaques.jeito(a.name);return t==='arremesso'?dist>Math.min(3,a.range):t?t==='longe':a.animation==='ranged'||a.animation!=='melee'&&a.range>3};
  const alcance51=a=>Math.max(a.range,MesaAtaques.longo(a)),textoAlcance51=a=>meter(a.range)+(alcance51(a)>a.range?' (até '+meter(alcance51(a))+' com desvantagem)':'');
  const damageLabel=a=>{const l=damageDice(a).filter(d=>d.sides>1&&!d.cd),fixo=a.bonus+(a.sides===1?a.dice:0);return (l.length?diceText(l)+(fixo?' '+signed(fixo):''):String(Math.max(0,fixo)))+extraDice(a).filter(d=>d.cd).map(d=>' + '+diceText([d])+(d.tipo?' '+d.tipo:'')+' ('+attributeNames[d.teste]+' '+d.cd+(d.metade?', metade':'')+')').join('')};
  const maxDamage=a=>Math.max(0,damageDice(a).reduce((n,d)=>n+d.dice*d.sides,0)+a.bonus);
  function counterDamage(a,natural){return Math.ceil(maxDamage(a)*Math.max(0,Math.min(5,6-natural))/5)}
  /* condicoes.js sabe o que cada condição e cada buff muda; aqui ficam os dados e as jogadas */
  const effectiveCA=u=>MesaCondicoes.ca(u);
  /* ===== TIPOS DE DANO =====
     danos.js sabe as regras; aqui fica de onde vem cada coisa. def50 = { rs, im, vu } é do bestiário ou do que o Mestre marcou;
     a resistência da raça do herói sai da própria raça. Os jogadores não recebem def50 (v21Writes, em index.html). */
  function defesa50(u){const d=u.def50||{},fx=MesaCondicoes.defesas(u);return {rs:[...fx.rs,...MesaDanos.limpar(d.rs),...(u.team==='herois'&&!u.livre36?MesaDanos.daRaca(u.race):[])],im:[...MesaDanos.limpar(d.im),...fx.im],vu:d.vu}}
  // sem tipo guardado, vale o escrito no fim do nome ("Mordida · perfurante") ou o da arma com aquele nome
  function tipo50(a){return MesaDanos.tipo(a.tipo)||MesaDanos.tipo((/·([^·]+)$/.exec(a.name)||[])[1])||MesaAtaques.tipoDe({name:a.name})}
  /* Quem está caído levanta quando anda: gasta metade do deslocamento. Sem o bastante para levantar, rasteja, e cada casa vale duas. */
  function passos51(u){
   const caido=u.effects.some(e=>MesaCondicoes.regraDe(e)?.chao),meia=metade(MesaCondicoes.velocidade(u)),resta=Math.max(0,u.left);
   if(!caido)return {casas:resta,levanta:false,gasto:1,custo:0};
   return resta>=Math.max(1,meia)?{casas:resta-meia,levanta:true,gasto:1,custo:meia}:{casas:metade(resta),levanta:false,gasto:2,custo:0};
  }
  /* o que soma no d20 do ataque, sem e com os efeitos do momento */
  const attackMod=(u,a)=>a.fixedAttack??((u.attributes[a.attribute]??0)+(a.proficient!==false?prof18(u):0)+(a.hitBonus||0));
  const attackBonus=(u,a)=>attackMod(u,a)+MesaCondicoes.acerto(u,!a.magia);
  /* o ataque com o dano já somado; b é o alvo, a dist metros */
  const damageAttack=(u,a,b=null,dist=1.5)=>{const mais=MesaCondicoes.extras(u,b,!a.magia);
   return {...a,bonus:a.bonus+(a.damageAttribute?(u.attributes[a.damageAttribute]??0):0)+danoFixo51(u,a,dist),...(mais.length&&{extraDice:[...mais,...extraDice(a)]})}};

  /* ===== Vida ===== */
  /* a vida temporária vai primeiro: { temp: o que sobra dela, passa: o que chega na vida } */
  const gastaTemp = (temp, n) => { const t = Math.min(temp || 0, n); return { temp: (temp || 0) - t, passa: n - t }; };
  const ferir = ({ hpCurr, hpTemp }, n) => { const { temp, passa } = gastaTemp(hpTemp, n); return { hpTemp: temp, hpCurr: restante(hpCurr, passa) }; };
  const curar = (max, atual, n) => Math.min(max, atual + n);
  /* vida temporária não soma: vale a maior */
  const novaTemp = (atual, n) => (n > (atual || 0) ? Math.min(9999, n) : atual || 0);
  /* dados de vida: o descanso longo devolve metade, no mínimo 1; cada um rende o dado mais a Constituição */
  const dadosQueVoltam = (total) => Math.max(1, metade(total)), mediaDadoVida = (lados, con) => Math.max(1, lados / 2 + 0.5 + con);
  /* d20 contra a morte: { volta: 20 natural, ok, falha } */
  const contraMorte = (n) => ({ volta: n === 20, ok: n >= 10 ? 1 : 0, falha: n >= 10 ? 0 : n === 1 ? 2 : 1 });
  /* quanto o descanso devolve: a parte (em %) do que falta, para cima */
  const descanso = (max, atual, parte) => Math.ceil((max - atual) * parte / 100);

  /* ===== Mapa ===== */
  /* casas tocadas pela linha entre a e b na grade quadrada, um grupo por passo (duas quando a linha passa na divisa) */
  function squareLine(a,b){const n=Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r)),span=v=>[...new Set([Math.ceil(v-.5-1e-9),Math.floor(v+.5+1e-9)])],out=[];
   for(let k=1;k<n;k++){const q=a.q+(b.q-a.q)*k/n,r=a.r+(b.r-a.r)*k/n;out.push(span(q).flatMap(x=>span(r).map(y=>[x,y])))}
   return out}
  const distance=(a,b,quadrada)=>(quadrada?Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r)):Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q+a.r-b.q-b.r)))*METROS;

  /* dá para ver de a até b? parede(q, r) diz se a casa é barreira. No quadrado, a linha passa se um caminho pelas casas tocadas está livre */
  function linhaLivre(a,b,parede,quadrada){
   if(quadrada){
    const steps=[[[a.q,a.r]],...squareLine(a,b),[[b.q,b.r]]];
    if(steps.slice(1,-1).some(g=>g.every(([q,r])=>parede(q,r))))return false;
    return steps.slice(1).every((g,i)=>steps[i].some(([q,r])=>g.some(([x,y])=>q===x||r===y||!(parede(q,y)&&parede(x,r)))));
   }
   const n=distance(a,b)/METROS;
   for(let k=1;k<n;k++){const t=k/n;let q=a.q+(b.q-a.q)*t,r=a.r+(b.r-a.r)*t,z=-q-r;let Q=Math.round(q),R=Math.round(r),Z=Math.round(z);if(Math.abs(Q-q)>Math.abs(R-r)&&Math.abs(Q-q)>Math.abs(Z-z))Q=-R-Z;else if(Math.abs(R-r)>Math.abs(Z-z))R=-Q-Z;if(parede(Q,R))return false}
   return true;
  }
  /* u está na linha entre a e b? */
  const noCaminho=(a,b,u,quadrada)=>quadrada?squareLine(a,b).some(g=>g.some(([q,r])=>q===u.q&&r===u.r)):distance(a,u)+distance(u,b)===distance(a,b);
  /* a casa c fica entre de e ate, a no máximo "meia" da reta? (x e y no desenho do mapa) */
  const entreCasas=(de,ate,c,meia)=>{const dx=ate.x-de.x,dy=ate.y-de.y,n=Math.hypot(dx,dy),x=c.x-de.x,y=c.y-de.y,reto=(x*dx+y*dy)/n;return reto>0&&reto<n&&Math.abs(y*dx-x*dy)/n<=meia};
  /* A área de uma magia pega a casa c? a: { forma, tam em metros, giro }; mira: a casa tocada; de: a casa de quem usa;
     casa: distância entre duas casas vizinhas no desenho. Quem barra a visão é linhaLivre. */
  function areaPega(a,mira,de,c,casa,quadrada){
   const dist=(p,q)=>distance(p,q,quadrada);
   if(a.forma==='raio')return dist(mira,c)<=a.tam;
   // quadrado: n casas de lado. Muralha: 1 casa de largura, atravessada na frente de quem usa; "Virar" gira 45 graus.
   if(a.forma==='quadrado'){const fila=quadrada?casa:casa*.866,dentro=(d,p)=>{const n=Math.round(a.tam/METROS*casa/p);return d/p>-n/2+.01&&d/p<=n/2+.01};return dentro(c.x-mira.x,casa)&&dentro(c.y-mira.y,fila)}
   if(a.forma==='muro'){
    const g=(de&&de!==mira?Math.round(Math.atan2(mira.y-de.y,mira.x-de.x)/(Math.PI/4))*Math.PI/4:-Math.PI/2)+Math.PI/2+a.giro*Math.PI/4,x=c.x-mira.x,y=c.y-mira.y;
    return dist(mira,c)<=a.tam/2&&Math.abs(y*Math.cos(g)-x*Math.sin(g))<=casa/2+1;
   }
   // cone: tão largo quanto a distância. linha: 1,5 m de largura. cubo: tão largo quanto comprido.
   if(!de||de===mira||c===de||dist(de,c)>a.tam)return false;
   const n=Math.hypot(mira.x-de.x,mira.y-de.y),ux=(mira.x-de.x)/n,uy=(mira.y-de.y)/n,x=c.x-de.x,y=c.y-de.y,reto=x*ux+y*uy,lado=Math.abs(y*ux-x*uy);
   return reto>0&&lado<=(a.forma==='cone'?reto/2:a.forma==='cubo'?a.tam/METROS*casa/2:casa/2)+1;
  }

  /* ===== Nível de desafio ===== */
  const valorNd = (nd) => { const [a, b] = String(nd).split('/'); return b ? a / b : +a || 0; };
  /* dano de um turno da criatura, do menor ao maior: "4–11". vezes: ataques por turno */
  const faixaDano=(a,vezes)=>{const l=[a,...(a.extraDice||[]).filter(d=>!d.cd)];return l.reduce((n,d)=>n+d.dice,a.bonus)*vezes+'–'+l.reduce((n,d)=>n+d.dice*d.sides,a.bonus)*vezes};
  /* um ataque que dá, em média, o dano que o ND pede: { mu: ataques por turno, dados, lados, bonus } */
  function ataqueDoNd(nd,lo,hi,modificador){
    const v = valorNd(nd), mu = v >= 17 ? 3 : v >= 5 ? 2 : 1, media = (lo + hi) / 2 / mu, bonus = media < 3 ? 0 : Math.max(0, modificador);
    if (media < 1) return { mu, dados: 0, lados: 0, bonus: 1 };
    let melhor = null;
    for (const lados of [4, 6, 8, 10, 12]) {
      const dados = Math.max(1, Math.round((media - bonus) / ((lados + 1) / 2))), erro = Math.abs(dados * (lados + 1) / 2 + bonus - media) + Math.max(0, dados - 6);
      if (dados <= 20 && (!melhor || erro < melhor.erro)) melhor = { dados, lados, erro };
    }
    return { mu, dados: melhor.dados, lados: melhor.lados, bonus };
  }
  function split24(v){const [lo,hi]=String(v[4]).split('–').map(Number);return {prof:v[0],ca:v[1],hp:v[2],hit:v[3],min:lo,max:hi??lo,cd:v[5],xp:v[6]}}
  function numbersOf24(u){
   const ND=MesaMonstros.ND,v=split24(u.ndStats18??ND[u.nd18]??ND['0']),a=u.attack;
   if(!u.ndStats18&&a){v.hit=a.fixedAttack??(u.attributes?.[a.attribute]??0)+(u.proficiency??2);v.min=a.dice+a.bonus;v.max=a.dice*a.sides+a.bonus}
   return {...v,min:Math.max(0,v.min),max:Math.max(0,v.max),ca:u.ca,hp:u.max};
  }

  /* ===== Roteiro do Mestre ===== */
  /* Dungeon Master's Guide D&D 5e (p. 274) — Monster Statistics by Challenge Rating */
  const DMG_CR_TABLE = [
    { cr: '0', prof: 2, ac: 13, hp: 6, atk: 3, dmg: '0–1', dc: 13, xp: 10 },
    { cr: '1/8', prof: 2, ac: 13, hp: 20, atk: 3, dmg: '2–3', dc: 13, xp: 25 },
    { cr: '1/4', prof: 2, ac: 13, hp: 42, atk: 3, dmg: '4–5', dc: 13, xp: 50 },
    { cr: '1/2', prof: 2, ac: 13, hp: 60, atk: 3, dmg: '6–8', dc: 13, xp: 100 },
    { cr: '1', prof: 2, ac: 13, hp: 78, atk: 3, dmg: '9–14', dc: 13, xp: 200 },
    { cr: '2', prof: 2, ac: 13, hp: 93, atk: 3, dmg: '15–20', dc: 13, xp: 450 },
    { cr: '3', prof: 2, ac: 13, hp: 108, atk: 4, dmg: '21–26', dc: 13, xp: 700 },
    { cr: '4', prof: 2, ac: 14, hp: 123, atk: 5, dmg: '27–32', dc: 14, xp: 1100 },
    { cr: '5', prof: 3, ac: 15, hp: 138, atk: 6, dmg: '33–38', dc: 15, xp: 1800 },
    { cr: '6', prof: 3, ac: 15, hp: 153, atk: 6, dmg: '39–44', dc: 15, xp: 2300 },
    { cr: '7', prof: 3, ac: 15, hp: 168, atk: 6, dmg: '45–50', dc: 15, xp: 2900 },
    { cr: '8', prof: 3, ac: 16, hp: 183, atk: 7, dmg: '51–56', dc: 16, xp: 3900 },
    { cr: '9', prof: 4, ac: 16, hp: 198, atk: 7, dmg: '57–62', dc: 16, xp: 5000 },
    { cr: '10', prof: 4, ac: 17, hp: 213, atk: 7, dmg: '63–68', dc: 16, xp: 5900 },
    { cr: '11', prof: 4, ac: 17, hp: 228, atk: 8, dmg: '69–74', dc: 17, xp: 7200 },
    { cr: '12', prof: 4, ac: 17, hp: 243, atk: 8, dmg: '75–80', dc: 17, xp: 8400 },
    { cr: '13', prof: 5, ac: 18, hp: 258, atk: 8, dmg: '81–86', dc: 18, xp: 10000 },
    { cr: '14', prof: 5, ac: 18, hp: 273, atk: 8, dmg: '87–92', dc: 18, xp: 11500 },
    { cr: '15', prof: 5, ac: 18, hp: 288, atk: 8, dmg: '93–98', dc: 18, xp: 13000 },
    { cr: '16', prof: 5, ac: 18, hp: 303, atk: 9, dmg: '99–104', dc: 18, xp: 15000 },
    { cr: '17', prof: 6, ac: 19, hp: 318, atk: 10, dmg: '105–110', dc: 19, xp: 18000 },
    { cr: '18', prof: 6, ac: 19, hp: 333, atk: 10, dmg: '111–116', dc: 19, xp: 20000 },
    { cr: '19', prof: 6, ac: 19, hp: 348, atk: 10, dmg: '117–122', dc: 19, xp: 22000 },
    { cr: '20', prof: 6, ac: 19, hp: 375, atk: 10, dmg: '123–140', dc: 19, xp: 25000 },
    { cr: '21', prof: 7, ac: 19, hp: 420, atk: 11, dmg: '141–158', dc: 20, xp: 33000 },
    { cr: '22', prof: 7, ac: 19, hp: 465, atk: 11, dmg: '159–176', dc: 20, xp: 41000 },
    { cr: '23', prof: 7, ac: 19, hp: 510, atk: 11, dmg: '177–194', dc: 20, xp: 50000 },
    { cr: '24', prof: 7, ac: 19, hp: 555, atk: 12, dmg: '195–212', dc: 21, xp: 62000 },
    { cr: '25', prof: 8, ac: 19, hp: 600, atk: 12, dmg: '213–230', dc: 21, xp: 75000 },
    { cr: '26', prof: 8, ac: 19, hp: 645, atk: 12, dmg: '231–248', dc: 21, xp: 90000 },
    { cr: '27', prof: 8, ac: 19, hp: 690, atk: 13, dmg: '249–266', dc: 22, xp: 105000 },
    { cr: '28', prof: 8, ac: 19, hp: 735, atk: 13, dmg: '267–284', dc: 22, xp: 120000 },
    { cr: '29', prof: 9, ac: 19, hp: 780, atk: 13, dmg: '285–302', dc: 22, xp: 135000 },
    { cr: '30', prof: 9, ac: 19, hp: 825, atk: 14, dmg: '303–320', dc: 23, xp: 155000 }
  ];
  // XP por personagem (Fácil, Médio, Difícil, Mortal) nos níveis 1 a 20: Guia do Mestre 5e, p. 82.
  const PREP_XP = [
    [25, 50, 75, 100], [50, 100, 150, 200], [75, 150, 225, 400], [125, 250, 375, 500], [250, 500, 750, 1100],
    [300, 600, 900, 1400], [350, 750, 1100, 1700], [450, 900, 1400, 2100], [550, 1100, 1600, 2400], [600, 1200, 1900, 2800],
    [800, 1600, 2400, 3600], [1000, 2000, 3000, 4500], [1100, 2200, 3400, 5100], [1250, 2500, 3800, 5700], [1400, 2800, 4300, 6400],
    [1600, 3200, 4800, 7200], [2000, 3900, 5900, 8800], [2100, 4200, 6300, 9500], [2400, 4900, 7300, 10900], [2800, 5700, 8500, 12700]
  ];
  function encounterDifficulty(enc, grupo) {
    const count = enc.monstros.reduce((n, m) => n + m.qtd, 0);
    const xp = enc.monstros.reduce((n, m) => n + m.qtd * (DMG_CR_TABLE.find((r) => r.cr === m.nd)?.xp || 0), 0);
    if (!count) return { label: 'Sem monstros', badge: '', xp: 0, adjusted: 0 };
    // Multiplicador por quantidade; grupos pequenos sobem um degrau e grupos grandes descem um.
    const steps = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5];
    let step = count === 1 ? 1 : count === 2 ? 2 : count <= 6 ? 3 : count <= 10 ? 4 : count <= 14 ? 5 : 6;
    if (grupo.qtd < 3) step += 1;
    else if (grupo.qtd > 5) step -= 1;
    const adjusted = Math.round(xp * steps[step]);
    const reached = PREP_XP[grupo.nivel - 1].filter((limit) => adjusted >= limit * grupo.qtd).length;
    const [label, badge] = [['Trivial', ''], ['Fácil', 'badge-emerald'], ['Médio', 'badge-gold'], ['Difícil', 'badge-amber'], ['Mortal', 'badge-crimson']][reached];
    return { label, badge, xp, adjusted };
  }

  window.MesaCalculadora = {
    prende, inteiro, metade, metadeCima, dobro, restante, comSinal, somaTexto, marcos, reparte, resolver,
    modDe, proficiencia, teste, dificuldade, passiva, vidaInicial, vidaDosNiveis, mudaVidaMax, caArmadura, nivelConjurador, pacto, arcanos, nivelPorXp, somaXp, divideXp,
    pesEmMetros, metrosEmPes, casasDePes, alcanceDePes, casasDoTexto, custoCasa, sorteia, atributo4d6, rola20, mediaDados, doisDados,
    porCirculo, subirDados, subirCura, vezesTruque, misseis, gastaTemp, curar, novaTemp, dadosQueVoltam, mediaDadoVida, contraMorte,
    linhaLivre, noCaminho, entreCasas, areaPega, valorNd, faixaDano, ataqueDoNd,
    METROS, mod, signed, meter, attributeNames, effectiveCA, golpe51, danoFixo51, longe51, alcance51, textoAlcance51, validDie, extraDice, damageDice, diceText,
    parseDice, extraText50, parseExtra50, damageLabel, maxDamage, die, modifierTerms, rollModifier, rollDice50, defesa50, tipo50, counterDamage,
    passos51, iniProf18, iniMod36, iniDe18, squareLine, skills16, has18, prof18, tier18, skillMod18, conjura47, spellDC18, dados51, usos41, semSangue41,
    fraco41, bonus41, rollAdv18, passive18, split24, numbersOf24, skillsFor18, testInfo18, defesasDe50, attackMod, attackBonus, damageAttack, ferir, descanso, distance,
    DMG_CR_TABLE, encounterDifficulty
  };
})();
