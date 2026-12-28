/* MesArcana · botões "Baixar aplicativo" e "Baixar launcher" (data-instalar), usados por index.html.
   Aplicativo: só no celular, e some quando o site já está aberto como aplicativo.
   Launcher do Mestre: só no Windows, e some dentro do próprio launcher. A pasta launcher/ gera o instalador.
   Android: chama a instalação do navegador. iPhone: a Apple não deixa o site instalar sozinho, então mostra os passos. */
(() => {
  const UA = navigator.userAgent;
  const IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
  const ANDROID = /Android/.test(UA);
  // WhatsApp, Instagram, Facebook e outros abrem links num navegador próprio, que não instala nada.
  const EMBUTIDO = /FBAN|FBAV|Instagram|WhatsApp|Discord|TikTok|musical_ly|Line\/|; wv\)/i.test(UA)
    || (IOS && !/Safari\//.test(UA));
  const aberto = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

  // o launcher tem o próprio aviso de falta de internet e não pode depender do sw.js para abrir
  if ('serviceWorker' in navigator && !window.MesArcanaLauncher) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch((e) => console.warn('MesArcana sw:', e)));
  }
  const WINDOWS = /Windows NT/.test(UA) && !window.MesArcanaLauncher;
  const INSTALADOR = 'https://github.com/GabryellOLunatico/MesArcana/releases/latest/download/MesArcana-Instalador.exe';
  if (!(IOS || ANDROID || WINDOWS) || aberto()) return;

  let pedido = null; // convite de instalação do navegador; serve uma vez só
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedido = e; });
  addEventListener('appinstalled', () => {
    pedido = null;
    document.querySelectorAll('.inst-btn').forEach((b) => b.remove());
    if (dlg?.open) dlg.close();
  });

  const CSS = `
.inst-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px}
.inst-btn svg{width:18px;height:18px;flex:none}
.inst-dlg{box-sizing:border-box;width:min(440px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;margin:auto;padding:22px;color:#eee;background:#141216;border:1px solid #a98546;border-radius:12px;box-shadow:0 18px 70px #000b;font:16px/1.5 Inter,system-ui,sans-serif;text-align:left}
.inst-dlg::backdrop{background:#000b}
.inst-dlg h2{margin:0 0 10px;font:700 20px/1.3 Cinzel,Georgia,serif;color:#dfbd78}
.inst-dlg ol{margin:0 0 14px;padding-left:24px;list-style:decimal}
.inst-dlg li{margin:0 0 10px}
.inst-dlg li svg{display:inline;width:20px;height:20px;vertical-align:-4px;color:#dfbd78}
.inst-dlg p{margin:0 0 14px}
.inst-dlg .inst-nota{font-size:14px;color:#b4b4be}
.inst-dlg .inst-acoes{display:flex;gap:8px;justify-content:flex-end}
.inst-dlg button{min-height:48px;padding:8px 16px;font:600 15px/1.2 Inter,system-ui,sans-serif;border:1px solid #a98546;border-radius:6px;background:#211d23;color:#eee;cursor:pointer}
.inst-dlg button.inst-copiar{background:#c5a15e;color:#17120a}
.inst-dlg :focus-visible{outline:2px solid #fff;outline-offset:2px}`;
  const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const BAIXAR = svg('M12 3.5v11M7.5 10.5l4.5 4.5 4.5-4.5M4.5 19.5h15');
  const COMPARTILHAR = svg('M12 14.5v-11M8.5 6.5 12 3l3.5 3.5M8 10H5.5v10.5h13V10H16');

  function passos() {
    if (WINDOWS) return {
      titulo: 'Launcher do Mestre',
      corpo: `<p>Um programa para Windows em que os atos, mapas e Cenas ficam guardados no seu computador. Os jogadores continuam pelo site e não precisam dele.</p>
<ol><li>Baixe e abra o instalador.</li><li>Entre com a mesma conta do Google.</li><li>Escolha a campanha e toque em <b>Preparar</b>.</li></ol>
<p class="inst-nota">Versão de teste. O Windows pode avisar que não conhece o programa, porque ele ainda não tem assinatura paga. Baixe só por este botão.</p>`,
      baixar: true
    };
    if (EMBUTIDO) return {
      titulo: `Abra no ${IOS ? 'Safari' : 'Chrome'} para baixar`,
      corpo: `<p>Você abriu o MesArcana por dentro de outro aplicativo, e daqui não dá para instalar.</p>
<ol><li>Toque em <b>Copiar link</b>.</li><li>Abra o <b>${IOS ? 'Safari' : 'Chrome'}</b> e cole o link.</li><li>Toque de novo em <b>Baixar aplicativo</b>.</li></ol>`,
      copiar: true
    };
    if (IOS) return {
      titulo: 'Baixar no iPhone',
      corpo: `<ol><li>Toque em <b>Compartilhar</b> ${COMPARTILHAR} no navegador. Se não achar, toque antes em <b>•••</b>.</li>
<li>Desça a lista e toque em <b>Adicionar à Tela de Início</b>. Se não aparecer, toque em <b>Ver Mais</b>.</li>
<li>Deixe <b>Abrir como App</b> ligado, se aparecer, e toque em <b>Adicionar</b>.</li></ol>
<p class="inst-nota">O aplicativo começa sem as fichas de quem joga como convidado no navegador. Entre com o Google nos dois para suas fichas aparecerem.</p>`
    };
    return {
      titulo: 'Baixar no Android',
      corpo: `<ol><li>Abra o menu do navegador, no&nbsp;botão&nbsp;<b>⋮</b>.</li>
<li>Toque em <b>Instalar e criar atalho</b>. Em alguns celulares o nome é <b>Adicionar à tela inicial</b> ou <b>Instalar app</b>.</li><li>Confirme em <b>Instalar</b>.</li></ol>
<p class="inst-nota">Se o MesArcana já está instalado, procure o ícone junto dos seus aplicativos.</p>`
    };
  }

  let dlg = null;
  function mostrarPassos() {
    if (!dlg) {
      const { titulo, corpo, copiar, baixar: instalador } = passos();
      dlg = document.createElement('dialog');
      dlg.className = 'inst-dlg';
      dlg.setAttribute('aria-labelledby', 'inst-titulo');
      dlg.innerHTML = `<h2 id="inst-titulo">${titulo}</h2>${corpo}<div class="inst-acoes">${copiar ? '<button type="button" class="inst-copiar">Copiar link</button>' : ''}${instalador ? `<a class="btn btn-primary" href="${INSTALADOR}">Baixar para Windows</a>` : ''}<button type="button" class="inst-fechar">Fechar</button></div>`;
      dlg.querySelector('.inst-fechar').onclick = () => dlg.close();
      const c = dlg.querySelector('.inst-copiar');
      if (c) c.onclick = async () => {
        // location.href inteiro: quem veio por convite não perde a mesa
        try { await navigator.clipboard.writeText(location.href); c.textContent = 'Link copiado'; }
        catch (e) { prompt('Copie o link:', location.href); }
      };
      document.body.append(dlg);
    }
    if (!dlg.open) dlg.showModal();
  }

  async function baixar() {
    if (!pedido) { mostrarPassos(); return; }
    const p = pedido;
    pedido = null;
    try { await p.prompt(); } catch (e) { mostrarPassos(); }
  }

  function montarBotoes() {
    const css = document.createElement('style');
    css.textContent = CSS;
    document.head.append(css);
    document.querySelectorAll('[data-instalar]').forEach((lugar) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'inst-btn ' + lugar.dataset.instalar;
      b.innerHTML = BAIXAR + `<span>${WINDOWS ? 'Baixar launcher' : 'Baixar aplicativo'}</span>`;
      b.addEventListener('click', baixar);
      lugar.replaceWith(b);
    });
  }
  if (WINDOWS) window.MesaInstalar = mostrarPassos; // o aviso do launcher, na vitrine, abre a mesma janela
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montarBotoes);
  else montarBotoes();
})();
