/* MesArcana · Discord: avisos e rolagens da mesa num canal, por um webhook que o Mestre cria no Discord.
   Usado por index.html. Só o navegador do Mestre envia. O endereço do webhook deixa qualquer um escrever no canal,
   por isso fica em mesas/{id}/anotacoesMestre/discord, que só o Mestre lê. */
'use strict';
window.MesaDiscord = (api) => {
  const OPCOES = { sessao: 'Quando a sessão começa e termina', combate: 'Quando um combate começa e termina', pistas: 'Pistas mostradas a todos', rolagens: 'Rolagens e ataques à vista dos jogadores' };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // o nome de um personagem não pode virar formatação nem link; menções são barradas em allowed_mentions
  const md = (s, max = 100) => String(s ?? '').slice(0, max).replace(/[\\*_~`|>#\[\]()<@:-]/g, '\\$&').replace(/\s+/g, ' ').trim();
  const endereco = (s) => { const m = String(s || '').trim().match(/^https:\/\/(?:(?:canary|ptb)\.)?discord(?:app)?\.com\/api\/(?:v\d+\/)?webhooks\/(\d{15,25})\/([\w-]{40,100})\/?(?:\?\S*)?$/); return m ? `https://discord.com/api/webhooks/${m[1]}/${m[2]}` : ''; };
  const ref = (mid) => api.doc(api.db(), ...api.caminho(mid, 'anotacoesMestre', 'discord'));
  const limpar = (d) => ({ url: endereco(d?.url), ...Object.fromEntries(Object.keys(OPCOES).map((k) => [k, d ? d[k] === true : true])) });

  const guardado = new Map(); // conta/mesa -> promessa da configuração
  function config(mid) {
    const k = api.uid() + '/' + mid;
    if (!guardado.has(k)) guardado.set(k, api.getDoc(ref(mid)).then((s) => limpar(s.data())).catch((err) => { guardado.delete(k); console.warn('MesArcana: Discord', err); return limpar(null); }));
    return guardado.get(k);
  }

  /* ── envio: junta o que acontece em poucos segundos numa mensagem só, porque o Discord limita quantas aceita ── */
  const filas = new Map(); // url -> { linhas, timer, ocupada }
  const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
  async function postar(url, texto) {
    for (let n = 0; n < 4; n++) {
      let r;
      try { r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: texto, username: 'MesArcana', allowed_mentions: { parse: [] }, flags: 4 }), referrerPolicy: 'no-referrer' }); }
      catch (_e) { await espera(2000 * (n + 1)); continue; } // sem internet
      if (r.ok) return 'ok';
      if (r.status === 429) { const j = await r.json().catch(() => ({})); await espera(Math.min(30000, (Number(j.retry_after) || 2) * 1000 + 200)); continue; }
      if (r.status === 401 || r.status === 404) return 'sumiu';
      if (r.status < 500) return 'recusou';
      await espera(2000 * (n + 1));
    }
    return 'falhou';
  }
  const avisados = new Set();
  function enviar(url, linha) {
    const f = filas.get(url) || { linhas: [], timer: null, ocupada: false }; filas.set(url, f);
    f.linhas.push(linha.slice(0, 1900)); if (f.linhas.length > 100) f.linhas.splice(0, f.linhas.length - 100);
    if (!f.ocupada && !f.timer) f.timer = setTimeout(() => esvaziar(url, f), 2500);
  }
  async function esvaziar(url, f) {
    clearTimeout(f.timer); f.timer = null; f.ocupada = true;
    while (f.linhas.length) {
      let texto = f.linhas.shift();
      while (f.linhas.length && texto.length + f.linhas[0].length < 1950) texto += '\n' + f.linhas.shift();
      const r = await postar(url, texto);
      if (r === 'sumiu') {
        f.linhas = [];
        if (!avisados.has(url)) { avisados.add(url); api.avisar('O Discord não achou mais o webhook desta mesa. Crie outro e cole de novo em Discord.'); }
      }
      if (f.linhas.length) await espera(2100);
    }
    f.ocupada = false;
  }
  async function avisa(mid, tipo, linha) {
    if (!api.db() || !api.dono(mid)) return;
    const c = await config(mid);
    if (c.url && c[tipo]) enviar(c.url, linha);
  }

  /* ── o que a arena mostra aos jogadores vira mensagem. `pub` é o estado público: já vem sem os personagens ocultos ── */
  let antes = null;
  const dados = (t) => (Array.isArray(t) ? t : []).filter((d) => d && Number.isFinite(d.n)).slice(0, 12).map((d) => `d${d.s}: ${d.n}`).join(', ');
  function linhaDa(r) {
    const q = md(r.who, 60);
    if (r.result) { const x = r.result; return `⚔️ **${q}** atacou **${md(x.target, 60)}** com ${md(x.name, 60)}: ${x.dmg === null || x.dmg === undefined ? 'errou' : `${x.kind === 'critical' ? '**acerto crítico**' : 'acertou'}, **${Number(x.dmg) || 0}** de dano`}.`; }
    if (r.area) return `💥 **${q}** · ${md(r.area.nome, 60)}: ` + ((r.area.alvos || []).slice(0, 12).map((a) => `${md(a.n, 40)} ${a.ok ? 'passou' : 'falhou'}${a.d ? ` (${Number(a.d) || 0} de dano)` : ''}`).join(', ') || 'ninguém à vista') + '.';
    if (!r.trace?.length) return '';
    return `🎲 **${q}** · ${md(r.title, 80)}: **${Number(r.total) || 0}** (${dados(r.trace)})`;
  }
  function arena(mid, pub) {
    const rolls = Array.isArray(pub.rolls) ? pub.rolls : [], v = antes?.mid === mid ? antes : null;
    antes = { mid, vistas: new Set(rolls.map((r) => r.id)), fase: pub.phase };
    if (!v) return; // acabou de abrir: o que já estava lá não é novidade
    const luta = (f) => f === 'combat' || f === 'initiative';
    if (luta(pub.phase) && !luta(v.fase)) avisa(mid, 'combate', '⚔️ **O combate começou!** Rolem a iniciativa.');
    for (const r of rolls) if (!v.vistas.has(r.id)) { const l = linhaDa(r); if (l) avisa(mid, 'rolagens', l); }
    if (!luta(pub.phase) && luta(v.fase)) avisa(mid, 'combate', '🏁 O combate terminou.');
  }
  // rolagem livre da Carta de Dados, sua ou de um jogador
  const rolagem = (mid, e) => { if (e?.trace?.length) avisa(mid, 'rolagens', `🎲 **${md(e.quem || 'Mesa', 60)}** · ${md(e.titulo, 80)}: **${Number(e.total) || 0}** (${dados(e.trace)})`); };
  const sessao = (mid, nome, comecou) => avisa(mid, 'sessao', comecou ? `🟢 **A sessão de ${md(nome)} começou!**\nEntre pela mesa: ${location.origin}${location.pathname}` : `🌙 A sessão de **${md(nome)}** terminou. Até a próxima!`);
  const pista = (mid, p) => avisa(mid, 'pistas', `📜 **Nova pista: ${md(p.titulo || 'sem título', 120)}**` + (p.texto ? '\n>>> ' + p.texto.slice(0, 1500).replace(/[\\*_~`|#\[\]<@]/g, '\\$&') : p.img ? '\nVeja a imagem na mesa, em Pistas.' : ''));

  /* ── janela ── */
  async function abrir(mid, nome) {
    if (!api.db() || !api.dono(mid)) return api.avisar('Só o Mestre desta mesa liga o Discord.');
    document.querySelector('.disc37')?.remove();
    const d = document.createElement('dialog'); d.className = 'jan37 baixa disc37'; d.setAttribute('aria-label', 'Discord');
    d.innerHTML = '<div class="topo37"><h2>Discord</h2><button type="button" data-d="fechar" aria-label="Fechar">✕</button></div><p class="aviso37" role="status"></p><div class="corpo37"><p class="vazio37">Abrindo…</p></div><div class="pe37" hidden></div>';
    document.body.append(d); d.showModal();
    const el = (s) => d.querySelector(s), aviso = (t) => { el('.aviso37').textContent = t; }, fechar = () => { d.close(); d.remove(); };
    d.addEventListener('cancel', (e) => { e.preventDefault(); fechar(); });
    let ocupado = false;
    d.addEventListener('click', async (e) => {
      const a = e.target.closest('[data-d]')?.dataset.d; if (!a) return;
      if (a === 'fechar') return fechar();
      if (ocupado) return;
      if (a === 'ver') { const i = el('#url37'); i.type = i.type === 'password' ? 'text' : 'password'; return; }
      const url = endereco(el('#url37').value), k = api.uid() + '/' + mid;
      if (a !== 'desligar' && !url) return aviso('Este não parece ser o endereço de um webhook do Discord. Ele começa com https://discord.com/api/webhooks/');
      if (a === 'desligar' && !await api.confirmar('Parar de mandar mensagens desta mesa para o Discord?', 'Desligar')) return;
      ocupado = true; d.querySelectorAll('.pe37 button').forEach((b) => { b.disabled = true; });
      try {
        if (a === 'testar') {
          aviso('Mandando um teste…');
          const r = await postar(url, `✅ A mesa **${md(nome)}** está ligada ao MesArcana.`);
          aviso({ ok: 'Funcionou! Veja a mensagem no canal. Falta tocar em Guardar.', sumiu: 'O Discord não achou este webhook. Copie o endereço de novo.', recusou: 'O Discord recusou a mensagem. O webhook precisa ser de um canal de texto comum.', falhou: 'Não consegui falar com o Discord. Confira a internet.' }[r]);
        } else if (a === 'guardar') {
          const novo = { url, ...Object.fromEntries(Object.keys(OPCOES).map((o) => [o, el(`[name=${o}]`).checked])) };
          await api.setDoc(ref(mid), novo); guardado.set(k, Promise.resolve(limpar(novo))); avisados.delete(url);
          aviso('Guardado. Os avisos saem enquanto você estiver com a arena aberta.'); el('[data-d=desligar]').hidden = false;
        } else if (a === 'desligar') {
          await api.deleteDoc(ref(mid)); guardado.delete(k); el('#url37').value = ''; el('[data-d=desligar]').hidden = true; aviso('Desligado.');
        }
      } catch (err) { console.warn('MesArcana: Discord', err); aviso('Não deu para guardar. Confira a internet e tente de novo.'); }
      ocupado = false; d.querySelectorAll('.pe37 button').forEach((b) => { b.disabled = false; });
    });
    let c;
    try { c = limpar((await api.getDoc(ref(mid))).data()); } catch (err) { console.warn('MesArcana: Discord', err); el('.corpo37').innerHTML = ''; return aviso('Não deu para abrir agora. Confira a internet e tente de novo.'); }
    if (!d.isConnected) return;
    el('.corpo37').innerHTML = `<p class="dica37">Os avisos da mesa <b>${esc(nome)}</b> aparecem num canal do seu servidor.</p>
      <details ${c.url ? '' : 'open'}><summary class="marca37">Como pegar o endereço</summary><ol class="passos37"><li>No Discord, abra <b>Configurações do servidor</b>, depois <b>Integrações</b> e <b>Webhooks</b>.</li><li>Crie um webhook e escolha o canal.</li><li>Toque em <b>Copiar URL do webhook</b> e cole aqui.</li></ol><p class="dica37">No celular, se essa opção não aparecer, abra discord.com no navegador e peça o <b>site para computador</b>. Você precisa da permissão Gerenciar Webhooks.</p></details>
      <label class="campo37">Endereço do webhook<input id="url37" type="password" autocomplete="off" spellcheck="false" placeholder="https://discord.com/api/webhooks/…" value="${esc(c.url)}"></label>
      <p class="dica37">Não mostre este endereço a ninguém: quem tem ele escreve no canal. <button type="button" data-d="ver">Mostrar ou esconder</button></p>
      ${Object.entries(OPCOES).map(([k, t]) => `<label class="marca37"><input type="checkbox" name="${k}" ${c[k] ? 'checked' : ''}>${t}</label>`).join('')}`;
    el('.pe37').innerHTML = `<button type="button" data-d="testar">Mandar teste</button><button type="button" class="forte" data-d="guardar">Guardar</button><button type="button" class="perigo" data-d="desligar" ${c.url ? '' : 'hidden'}>Desligar</button>`;
    el('.pe37').hidden = false;
  }

  return { abrir, arena, rolagem, sessao, pista, endereco };
};
