// O Google não aceita login em janela de programa. O launcher abre o navegador do Mestre numa página do MesArcana;
// ela faz o login e devolve a prova dele por um formulário para este computador, só para esta tentativa.
const http = require('node:http');
const crypto = require('node:crypto');

function pedirLogin({ site, abrir, prazo = 5 * 60000 }) {
  // o código de 128 bits é o que vale; alguns navegadores mandam a origem como "null" ao ir de https para o computador
  const estado = crypto.randomBytes(16).toString('hex'), origem = new URL(site).origin;
  let cancelar;
  const fim = new Promise((ok, no) => {
    const server = http.createServer((req, res) => {
      const responde = (n, t) => { res.writeHead(n, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'", Connection: 'close' }); res.end('<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><title>MesArcana</title><body style="font:18px system-ui;background:#09090b;color:#f4f4f6;display:grid;place-items:center;height:90vh;text-align:center"><p>' + t + '</p></body></html>'); };
      const porta = server.address()?.port;
      if (req.method !== 'POST' || req.url !== '/entrar' || req.headers.host !== `127.0.0.1:${porta}` || ![origem, 'null'].includes(req.headers.origin)) return responde(404, 'Nada aqui.');
      let corpo = '';
      req.on('data', (c) => { corpo += c; if (corpo.length > 20000) req.destroy(); });
      req.on('end', () => {
        const f = new URLSearchParams(corpo), e = f.get('estado') || '', idToken = f.get('idToken') || '';
        if (e.length !== estado.length || !crypto.timingSafeEqual(Buffer.from(e), Buffer.from(estado)) || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(idToken)) return responde(400, 'Este login não vale mais. Volte ao launcher e tente de novo.');
        responde(200, 'Pronto! Pode fechar esta aba e voltar ao launcher.');
        encerra(); ok({ idToken });
      });
    });
    const tempo = setTimeout(() => { encerra(); no(Error('tempo')); }, prazo);
    const encerra = () => { clearTimeout(tempo); server.close(); };
    cancelar = () => { encerra(); no(Error('cancelado')); };
    server.on('error', no);
    server.listen(0, '127.0.0.1', () => abrir(new URL(`entrar-launcher.html#porta=${server.address().port}&estado=${estado}`, site).href));
  });
  return { fim, cancelar: () => cancelar(), codigo: estado.slice(0, 4).toUpperCase() };
}
module.exports = { pedirLogin };
