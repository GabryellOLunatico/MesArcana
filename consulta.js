/* MesArcana · consulta rápida da aba Livros: magias, condições e ações, em português.
   Usado por index.html. As magias vêm de magias.js, que só carrega quando alguém abre a aba.
   Condições e ações: resumo nosso do System Reference Document 5.1 (SRD 5.1), de Wizards of the Coast LLC,
   licença Creative Commons Attribution 4.0 (https://creativecommons.org/licenses/by/4.0/legalcode). */
(() => {
  const CONDICOES = [
    ['Agarrado', 'Não anda (deslocamento 0). Acaba se quem agarra ficar incapacitado ou se algo afastar os dois.'],
    ['Amedrontado', 'Tem desvantagem em ataques e testes enquanto vê o que causa o medo. Não chega mais perto dele por vontade própria.'],
    ['Atordoado', 'Fica incapacitado, não anda e mal fala. Falha nas salvaguardas de Força e Destreza. Ataques contra ele têm vantagem.'],
    ['Caído', 'Só rasteja até se levantar, o que gasta metade do deslocamento. Tem desvantagem para atacar. Ataques a até 1,5 m têm vantagem; de mais longe, desvantagem.'],
    ['Cego', 'Não vê e falha em testes que dependem da visão. Ataca com desvantagem, e ataques contra ele têm vantagem.'],
    ['Enfeitiçado', 'Não ataca quem o enfeitiçou nem mira nele habilidades ou magias que ferem. Quem o enfeitiçou tem vantagem em testes sociais com ele.'],
    ['Envenenado', 'Tem desvantagem em ataques e testes de atributo.'],
    ['Exaustão', 'Tem 6 níveis que se somam: 1 desvantagem em testes; 2 metade do deslocamento; 3 desvantagem em ataques e salvaguardas; 4 metade da vida máxima; 5 não anda; 6 morte. Um descanso longo com comida e água tira 1 nível.'],
    ['Impedido', 'Não anda (deslocamento 0). Ataca com desvantagem, e ataques contra ele têm vantagem. Desvantagem em salvaguardas de Destreza.'],
    ['Incapacitado', 'Não usa ações nem reações.'],
    ['Inconsciente', 'Cai, solta o que segura e não percebe nada. Falha nas salvaguardas de Força e Destreza. Ataques contra ele têm vantagem, e os que acertam a até 1,5 m são críticos.'],
    ['Invisível', 'Só é visto com magia ou sentido especial. Ataca com vantagem, e ataques contra ele têm desvantagem. Ainda faz barulho e deixa rastros.'],
    ['Paralisado', 'Fica incapacitado, não anda nem fala. Falha nas salvaguardas de Força e Destreza. Ataques contra ele têm vantagem, e os que acertam a até 1,5 m são críticos.'],
    ['Petrificado', 'Vira pedra: incapacitado, não anda nem fala. Resiste a todo dano e não sofre veneno nem doença. Falha nas salvaguardas de Força e Destreza. Ataques contra ele têm vantagem.'],
    ['Surdo', 'Não ouve e falha em testes que dependem da audição.']
  ];
  const ACOES = [
    ['Ajudar', 'Um aliado ganha vantagem no próximo teste, ou no próximo ataque contra um inimigo a até 1,5 m de você.'],
    ['Atacar', 'Faz um ataque corpo a corpo ou à distância. Algumas classes fazem mais de um.'],
    ['Conjurar magia', 'Usa uma magia. O tempo de cada uma diz se gasta ação, ação bônus ou reação.'],
    ['Correr', 'Anda de novo o seu deslocamento neste turno.'],
    ['Desengajar', 'Seu movimento não provoca ataque de oportunidade até o fim do turno.'],
    ['Esconder', 'Testa Destreza (Furtividade) para sumir da vista dos inimigos.'],
    ['Esquivar', 'Até o seu próximo turno, ataques contra você têm desvantagem se você vê quem ataca, e você tem vantagem em salvaguardas de Destreza.'],
    ['Preparar', 'Escolhe um gatilho e o que vai fazer. Quando ele acontece, usa a sua reação.'],
    ['Procurar', 'Testa Sabedoria (Percepção) ou Inteligência (Investigação) para achar algo.'],
    ['Usar um objeto', 'Mexe com um objeto que pede a sua ação, como beber uma poção.'],
    ['Ataque de oportunidade', 'Reação: um ataque corpo a corpo contra um inimigo que você vê e que sai do seu alcance.'],
    ['Descanso curto', 'Pelo menos 1 hora. Pode gastar dados de vida para se curar.'],
    ['Descanso longo', 'Pelo menos 8 horas, uma vez por dia. Volta toda a vida e metade dos dados de vida.']
  ];
  const simples = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const POR_VEZ = 30;
  let lugar, aba = 'magias', quantos = POR_VEZ, carga = null;
  const q = (s) => lugar.querySelector(s);

  function carregarMagias() {
    return carga ||= new Promise((ok, erro) => {
      if (window.MesaMagias) return ok();
      const s = document.createElement('script');
      s.src = 'magias.js?v=7'; s.onload = ok;
      s.onerror = () => { carga = null; s.remove(); erro(Error('magias.js')); };
      document.head.append(s);
    });
  }
  const item = (nome, resumo, texto) => `<details class="surface-elevated p-3"><summary class="cursor-pointer"><strong>${esc(nome)}</strong>${resumo ? ` <span class="text-xs text-[#b4b4be]">${esc(resumo)}</span>` : ''}</summary><div class="text-sm mt-2 space-y-1">${texto}</div></details>`;
  function magia(m) {
    const T = window.MesaMagias.TESTES, linha = (r, v) => (v ? `<div><b>${r}:</b> ${esc(v)}</div>` : '');
    const classes = Object.entries({ Artífice: 'a', Bardo: 'b', Clérigo: 'c', Druida: 'd', Feiticeiro: 'f', Mago: 'm', Paladino: 'p', Ranger: 'r', Bruxo: 'x' }).filter(([, l]) => m.classes.includes(l)).map(([n]) => n).join(', ');
    return item(m.nome, (m.circulo ? m.circulo + 'º círculo' : 'Truque') + (m.conc ? ' · concentração' : '') + (m.ritual ? ' · ritual' : ''),
      `<p>${esc(m.efeito)}</p>` + linha('Tempo', m.tempo) + linha('Alcance', m.alcance) + linha('Duração', m.duracao) + linha('Componentes', m.comp)
      + linha(m.teste === 'ataque' ? 'Acerto' : 'Salvaguarda', T[m.teste]) + linha(m.vida ? 'Vida extra' : m.cura ? 'Cura' : 'Dano', m.dano) + linha('Com espaço maior', m.maior) + linha('Classes', classes));
  }
  async function mostrar() {
    const lista = q('.consulta-lista'), mais = q('.consulta-mais'), magias = aba === 'magias', b = simples(q('input').value.trim());
    q('.consulta-filtros').style.display = magias ? '' : 'none';
    lugar.querySelectorAll('[data-consulta]').forEach((x) => { x.classList.toggle('btn-primary', x.dataset.consulta === aba); x.setAttribute('aria-pressed', x.dataset.consulta === aba); });
    mais.hidden = true;
    if (!magias) {
      const achou = (aba === 'condicoes' ? CONDICOES : ACOES).filter((x) => simples(x.join(' ')).includes(b));
      lista.innerHTML = achou.map(([n, t]) => `<div class="surface-elevated p-3 text-sm"><strong>${esc(n)}</strong><p class="mt-1">${esc(t)}</p></div>`).join('') || '<p class="text-sm">Nada com esse nome.</p>';
      return;
    }
    try { await carregarMagias(); } catch (e) { lista.innerHTML = '<p class="text-sm">Não deu para carregar as magias. Confira a internet e abra a aba de novo.</p>'; return; }
    if (aba !== 'magias') return;
    const [classe, circulo] = [...lugar.querySelectorAll('select')].map((s) => s.value);
    const achou = window.MesaMagias.prontas.filter((m) => (!b || simples(m.nome).includes(b)) && (!classe || m.classes.includes(classe)) && (circulo === '' || m.circulo === Number(circulo)))
      .sort((x, y) => x.circulo - y.circulo || x.nome.localeCompare(y.nome));
    lista.innerHTML = achou.slice(0, quantos).map(magia).join('') || '<p class="text-sm">Nenhuma magia com esses filtros.</p>';
    mais.hidden = achou.length <= quantos;
    mais.textContent = `Mostrar mais (${achou.length - quantos})`;
  }
  function montar(el) {
    lugar = el;
    const op = (l) => l.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
    el.innerHTML = `<div class="flex flex-wrap gap-2"><button type="button" class="btn btn-sm" data-consulta="magias">Magias</button><button type="button" class="btn btn-sm" data-consulta="condicoes">Condições</button><button type="button" class="btn btn-sm" data-consulta="acoes">Ações e descanso</button></div>
<input type="search" class="input" placeholder="Buscar pelo nome" aria-label="Buscar na consulta" />
<div class="consulta-filtros grid grid-cols-2 gap-2"><select class="select" aria-label="Classe">${op([['', 'Todas as classes'], ['a', 'Artífice'], ['b', 'Bardo'], ['x', 'Bruxo'], ['c', 'Clérigo'], ['d', 'Druida'], ['f', 'Feiticeiro'], ['m', 'Mago'], ['p', 'Paladino'], ['r', 'Ranger']])}</select>
<select class="select" aria-label="Círculo">${op([['', 'Todos os círculos'], [0, 'Truques'], ...Array.from({ length: 9 }, (_, i) => [i + 1, i + 1 + 'º círculo'])])}</select></div>
<div class="consulta-lista space-y-2" aria-live="polite"></div><button type="button" class="btn w-full consulta-mais" hidden></button>
<p class="text-xs text-[#b4b4be]">Resumo em português, feito pela MesArcana, do <a class="underline" href="https://www.dndbeyond.com/srd" target="_blank" rel="noopener noreferrer">System Reference Document 5.1</a>, de Wizards of the Coast LLC, com a licença <a class="underline" href="https://creativecommons.org/licenses/by/4.0/legalcode" target="_blank" rel="noopener noreferrer">Creative Commons Attribution 4.0</a>.</p>`;
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-consulta]');
      if (b) { aba = b.dataset.consulta; quantos = POR_VEZ; mostrar(); }
      if (e.target.closest('.consulta-mais')) { quantos += POR_VEZ; mostrar(); }
    });
    const filtrar = () => { quantos = POR_VEZ; mostrar(); };
    el.addEventListener('input', filtrar);
  }
  window.MesaConsulta = { abrir(el) { if (el && lugar !== el) { montar(el); mostrar(); } } };
})();
