/* MesArcana · efeito de campo no mapa (arena.html)
   O Mestre marca terreno difícil e cobertura no editor. Só ele vê as casas; a conta vale para todos.
   Os dados e as regras ficam na arena (campo54, custo37, valor37). Aqui fica o pincel e o desenho. Não mexe na visão.
   Carrega depois de combate.js. */
'use strict';
const PINCEL54 = [['dif', 'Terreno difícil'], ['2', 'Meia cobertura (+2)'], ['5', 'Três quartos (+5)'], ['99', 'Cobertura total']];
const desenho54 = camada35('campo54', true);
{
  const t = $('terrain18'), barra = t.querySelector('.tools18');
  barra.insertAdjacentHTML('beforeend', '<button type="button" data-t="campo54">Efeito de campo</button>');
  barra.insertAdjacentHTML('afterend', '<div id="pincel54" hidden><label>Efeito de campo<select id="campo54-qual">' + PINCEL54.map(([v, n]) => opt18(v, n)).join('') + '</select></label><p class="subtle">Toque nas casas para marcar ou tirar. Uma casa pode ter terreno difícil e cobertura. Os jogadores não veem.</p></div>');
  const botoes = t.querySelectorAll('.tools18 button[data-t]');
  botoes.forEach((b) => { b.onclick = () => { tool18 = b.dataset.t; botoes.forEach((x) => x.classList.toggle('sel', x === b)); $('pincel54').hidden = tool18 !== 'campo54'; }; });
}
{
  const edita = editHex;
  editHex = function (k) {
    const c = cells.get(k); if (!c || !master() || !editorMode || busy || !['campo54', 'erase'].includes(tool18)) return edita.apply(this, arguments);
    if (tool18 === 'erase') { delete c.dif54; delete c.cob54; return edita.apply(this, arguments); }
    if (c.wall) return msg('Aqui tem uma barreira. Ela já fecha a passagem e o ataque.');
    const v = $('campo54-qual').value;
    if (v === 'dif') c.dif54 ? delete c.dif54 : c.dif54 = true; else c.cob54 === +v ? delete c.cob54 : c.cob54 = +v;
    savePresets(); saveMap21Local(); draw();
  };
  const d = draw; draw = function () { const r = d.apply(this, arguments); pintar54(); return r; };
}
function pintar54() {
  const h = !master() ? '' : [...cells.values()].filter((c) => !c.wall && (c.dif54 || c.cob54)).map((c) => '<polygon class="' + (c.dif54 ? 'dif54' : '') + (c.cob54 ? ' cob54' : '') + '" points="' + cellPoints(c) + '"/><text x="' + c.x + '" y="' + (c.y + 4) + '">' + [c.dif54 && '×2', c.cob54 && (c.cob54 === 99 ? 'total' : '+' + c.cob54)].filter(Boolean).join(' ') + '</text>').join('');
  if (desenho54.dataset.h !== h) { desenho54.dataset.h = h; desenho54.innerHTML = h; }
  desenho54.setAttribute('class', editorMode ? 'edita54' : '');
}
