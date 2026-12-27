/* MesArcana · deixa o site instalável e mostra um aviso quando falta internet.
   Não guarda nenhum arquivo: toda página vem da rede, então o aplicativo sempre abre a versão publicada. */
const SEM_REDE = `<!DOCTYPE html><html lang="pt-BR"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MesArcana sem internet</title>
<body style="margin:0;min-height:100vh;display:grid;place-content:center;justify-items:center;gap:16px;padding:24px;box-sizing:border-box;background:#09090b;color:#eee;font:17px/1.5 system-ui,sans-serif;text-align:center">
<h1 style="margin:0;font:700 26px Georgia,serif;color:#dfbd78">Sem internet</h1><p style="margin:0">O MesArcana precisa de conexão para abrir as mesas.</p>
<button onclick="location.reload()" style="min-height:48px;padding:0 22px;border:0;border-radius:6px;background:#c5a15e;color:#17120a;font:600 16px system-ui">Tentar de novo</button></body></html>`;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => new Response(SEM_REDE, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
});
