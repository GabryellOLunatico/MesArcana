// Testa firestore.rules no emulador do Firestore: quem entra por convite, quem não entra e quem lê o código.
// Uso: node .github/check-regras.mjs caminho/do/cloud-firestore-emulator.jar   (precisa de Java)
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';

const PORTA = 8787, BASE = `http://127.0.0.1:${PORTA}/v1/projects/teste/databases/(default)/documents`;
const emulador = spawn('java', ['-jar', process.argv[2], '--host', '127.0.0.1', '--port', String(PORTA), '--rules', 'firestore.rules'], { stdio: ['ignore', 'pipe', 'pipe'] });
let saida = ''; for (const s of [emulador.stdout, emulador.stderr]) s.on('data', (d) => { saida += d; });
// a conta dona do site, como está em firestore.rules
const DONO = /'email', ''\) == '([^']+)'/.exec(readFileSync('firestore.rules', 'utf8'))[1];
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString('base64url');
const conta = (uid, provedor = 'google.com') => `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ iss: 'https://securetoken.google.com/teste', aud: 'teste', sub: uid, user_id: uid, ...(uid === 'dono' && { email: DONO, email_verified: true }), iat: 1, exp: 9999999999, firebase: { sign_in_provider: provedor, identities: {} } })}.`;
const valor = (v) => (Array.isArray(v) ? { arrayValue: { values: v.map(valor) } } : v && typeof v === 'object' ? { mapValue: campos(v) } : typeof v === 'number' ? { integerValue: String(v) } : typeof v === 'boolean' ? { booleanValue: v } : { stringValue: v });
const campos = (o) => ({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, valor(v)])) });
async function pede(uid, metodo, caminho, dados) {
  const mascara = metodo === 'PATCH' && dados?.$so ? '?' + dados.$so.map((k) => 'updateMask.fieldPaths=' + k).join('&') : '';
  const { $so, ...resto } = dados || {};
  const r = await fetch(BASE + caminho + mascara, { method: metodo, headers: { 'Content-Type': 'application/json', ...(uid && { Authorization: 'Bearer ' + (uid === 'owner' ? 'owner' : conta(uid)) }) }, ...(dados && { body: JSON.stringify(campos(resto)) }) });
  if (![200, 403, 404].includes(r.status)) throw Error(`${metodo} ${caminho}: ${r.status} ${await r.text()}`);
  return r.status !== 403;
}
const fim = Date.now() + 40000;
for (;;) { try { await fetch(`http://127.0.0.1:${PORTA}/`); break; } catch { if (Date.now() > fim) { console.log('O emulador não abriu.\n' + saida); emulador.kill(); process.exit(1); } await new Promise((ok) => setTimeout(ok, 200)); } }

let falhas = 0;
const confere = async (nome, esperado, acao) => { let r; try { r = await acao; } catch (e) { r = e.message; } if (r !== esperado) falhas++; console.log((r === esperado ? '✓ ' : '✗ ') + nome + (r === esperado ? '' : ` (deu ${r})`)); };
const M = '/artifacts/app/public/data/mesas/m1', C = 'a'.repeat(36), C2 = 'b'.repeat(36);
const pedido = (uid, status, codigo) => ({ uid, name: uid, status, ...(codigo && { codigo }) });
const entra = (uid, status, codigo) => pede(uid, 'PATCH', `${M}/pedidos/${uid}`, pedido(uid, status, codigo));

// a mesma consulta que pistas.js faz; sem `para`, pede a lista toda
async function lista(uid, para) {
  const where = para && { fieldFilter: { field: { fieldPath: 'para' }, op: 'ARRAY_CONTAINS_ANY', value: valor(para) } };
  const r = await fetch(`${BASE}${M}:runQuery`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + conta(uid) }, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'pistas' }], ...(where && { where }) } }) });
  return r.ok ? (await r.json()).filter((x) => x.document).map((x) => x.document.name.split('/').pop()).sort().join() : 'negado';
}
await pede('owner', 'PATCH', '/artifacts/app/users/mestre/limites/mesas', { mesas: ['m1', 'm9'], aberta: 'm9' });
await confere('Mestre cria a mesa', true, pede('mestre', 'PATCH', M, { name: 'Mesa', ownerUid: 'mestre' }));
// a mesa é baixada por todo visitante: campo grande, campo estranho e hora no futuro ficam de fora
const M9 = M.replace('m1', 'm9'), mesaInteira = (x) => ({ id: 'm9', name: 'Mesa', model: 'D&D', theme: 'x', date: '2027-01-02', time: '20:00', gmName: 'Mestre', started: false, sessionStatus: 'scheduled', ownerUid: 'mestre', updatedAt: Date.now(), healing: { enabled: true, short: 50, long: 100 }, ...x });
const LONGO = 'x'.repeat(201), AMANHA = Date.now() + 3 * 86400000;
for (const [nome, x] of [['texto enorme', { theme: LONGO }], ['campo inventado', { lixo: 'a' }], ['hora no futuro', { updatedAt: AMANHA }], ['texto escondido na cura', { healing: { enabled: true, short: 50, long: 100, lixo: 'a' } }]])
  await confere('mesa nova com ' + nome + ' é recusada', false, pede('mestre', 'PATCH', M9, mesaInteira(x)));
await confere('mesa como o site grava é aceita', true, pede('mestre', 'PATCH', M9, mesaInteira()));
await confere('texto enorme não entra depois', false, pede('mestre', 'PATCH', M9, mesaInteira({ gmName: LONGO })));
await confere('hora no futuro não entra depois', false, pede('mestre', 'PATCH', M9, mesaInteira({ updatedAt: AMANHA })));
await confere('Mestre edita a mesa', true, pede('mestre', 'PATCH', M9, mesaInteira({ name: 'Outro nome', started: true })));
await pede('owner', 'PATCH', M9, mesaInteira({ theme: LONGO, arena: 'de antes' }));
await confere('mesa antiga, com campo de antes e texto longo, ainda encerra a sessão', true, pede('mestre', 'PATCH', M9, { started: false, sessionStatus: 'ended', updatedAt: Date.now(), $so: ['started', 'sessionStatus', 'updatedAt'] }));
await confere('mesa antiga é regravada sem o campo de antes', true, pede('mestre', 'PATCH', M9, mesaInteira()));
// até 3 mesas por conta e uma sessão aberta por vez; x = null apaga
async function junto(uid, ...escritas) {
  const writes = escritas.map(([c, x]) => { const name = 'projects/teste/databases/(default)/documents/artifacts/app' + c; return x ? { update: { name, ...campos(x) } } : { delete: name }; });
  const r = await fetch(`${BASE}:commit`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + conta(uid) }, body: JSON.stringify({ writes }) });
  if (![200, 403].includes(r.status)) throw Error(`${r.status} ${await r.text()}`);
  return r.status === 200;
}
const LIM = '/users/zeca/limites/mesas', mz = (n, started = false) => [`/public/data/mesas/z${n}`, { name: 'z' + n, ownerUid: 'zeca', started }], lim = (mesas, aberta = '') => [LIM, { mesas: mesas.map((n) => 'z' + n), aberta: aberta && 'z' + aberta }];
await confere('mesa sem vaga reservada é recusada', false, junto('zeca', mz(1)));
await confere('primeira mesa entra com a vaga', true, junto('zeca', lim([1]), mz(1)));
await confere('segunda mesa entra', true, junto('zeca', lim([1, 2]), mz(2)));
await confere('terceira mesa entra', true, junto('zeca', lim([1, 2, 3]), mz(3)));
await confere('quarta mesa é recusada', false, junto('zeca', lim([1, 2, 3, 4]), mz(4)));
await confere('não dá para tirar da lista uma mesa que existe', false, junto('zeca', lim([2, 3, 4]), mz(4)));
await confere('nem para apagar a lista e começar outra', false, junto('zeca', [LIM, null]));
await confere('outra conta não mexe na lista', false, junto('ana', lim([])));
await confere('abrir sem marcar a mesa é recusado', false, junto('zeca', mz(1, true)));
await confere('abrir a primeira', true, junto('zeca', lim([1, 2, 3], 1), mz(1, true)));
await confere('editar a mesa aberta', true, junto('zeca', [mz(1)[0], { ...mz(1, true)[1], theme: 'x' }]));
await confere('preparar outra com uma aberta', true, junto('zeca', [mz(2)[0], { ...mz(2)[1], theme: 'x' }]));
await confere('abrir a segunda com a primeira aberta é recusado', false, junto('zeca', lim([1, 2, 3], 2), mz(2, true)));
await confere('nem soltando a marca antes', false, junto('zeca', lim([1, 2, 3])));
await confere('encerrar uma e abrir a outra no mesmo envio', true, junto('zeca', lim([1, 2, 3], 2), mz(1), mz(2, true)));
await confere('excluir uma mesa', true, junto('zeca', [mz(3)[0], null]));
await confere('depois de excluir, cabe outra', true, junto('zeca', lim([1, 2, 4], 2), mz(4)));
const dentro = (n, c, x) => [mz(n)[0] + '/' + c, x];
await confere('restaurar uma campanha inteira num envio só', true, (async () => await junto('zeca', [mz(4)[0], null]) && await junto('zeca', lim([1, 2, 4], 2), mz(4),
  dentro(4, 'arenaV21/mapa', { id: 'a', src: 'data:image/jpeg;base64,x' }), dentro(4, 'arena/atual', { ownerUid: 'zeca' }), dentro(4, 'arenaPrivada/monstros', { x: 'a' }), dentro(4, 'anotacoesMestre/principal', { texto: '', ownerUid: 'zeca' }),
  dentro(4, 'anotacoesMestre/preparacao', { json: '{}', ownerUid: 'zeca' }), dentro(4, 'arenaV21/private', { json: '{}' }), dentro(4, 'arenaV21/pasta', { de: 'abcdefgh12345' })))());
await confere('excluir as mesas e a lista, como ao excluir a conta', true, (async () => await junto('zeca', [mz(1)[0], null], [mz(2)[0], null], [mz(4)[0], null]) && await junto('zeca', [LIM, null]))());
await confere('sem convite criado, ninguém entra direto', false, entra('ana', 'aprovado', C));
await confere('jogador não cria convite', false, pede('ana', 'PATCH', `${M}/convite/atual`, { codigo: C }));
await confere('código curto é recusado', false, pede('mestre', 'PATCH', `${M}/convite/atual`, { codigo: 'abc' }));
await confere('Mestre cria o convite', true, pede('mestre', 'PATCH', `${M}/convite/atual`, { codigo: C }));
await confere('jogador não lê o código', false, pede('ana', 'GET', `${M}/convite/atual`));
await confere('visitante não lê o código', false, pede('', 'GET', `${M}/convite/atual`));
await confere('jogador não se aprova sem código', false, entra('ana', 'aprovado'));
await confere('jogador não se aprova com código errado', false, entra('ana', 'aprovado', C2));
await confere('jogador não entra com o nome de outro', false, pede('ana', 'PATCH', `${M}/pedidos/bia`, pedido('bia', 'aprovado', C)));
await confere('antes de entrar, não lê a arena', false, pede('ana', 'GET', `${M}/arenaV21/public`));
await confere('com o código certo, entra direto', true, entra('ana', 'aprovado', C));
await confere('depois de entrar, lê a arena', true, pede('ana', 'GET', `${M}/arenaV21/public`));
const estado = (x) => pede('mestre', 'PATCH', `${M}/arenaV21/public`, { json: '{}', ...x });
await confere('Mestre grava o estado com a lista de jogadores', true, estado({ jogadores: ['ana'] }));
await confere('quem está na lista lê o estado', true, pede('ana', 'GET', `${M}/arenaV21/public`));
await confere('quem não está na lista nem foi aprovado não lê', false, pede('ze', 'GET', `${M}/arenaV21/public`));
await confere('visitante não lê o estado', false, pede('', 'GET', `${M}/arenaV21/public`));
await confere('Mestre lê o estado', true, pede('mestre', 'GET', `${M}/arenaV21/public`));
await confere('jogador não se põe na lista', false, pede('ze', 'PATCH', `${M}/arenaV21/public`, { json: '{}', jogadores: ['ze'] }));
await confere('fora da lista, o pedido aprovado ainda vale', true, estado({ jogadores: [] }).then(() => pede('ana', 'GET', `${M}/arenaV21/public`)));
await confere('estado antigo, sem a lista, continua abrindo', true, estado({}).then(() => pede('ana', 'GET', `${M}/arenaV21/public`)));
await confere('Mestre grava as figuras e a jogadora lê', true, pede('mestre', 'PATCH', `${M}/arena/figuras`, { json: '{}' }).then(() => pede('ana', 'GET', `${M}/arena/figuras`)));
await confere('quem não foi aprovado não lê as figuras', false, pede('ze', 'GET', `${M}/arena/figuras`));
await confere('a lista não abre o estado do Mestre', false, pede('mestre', 'PATCH', `${M}/arenaV21/private`, { json: '{}', jogadores: ['ana'] }).then(() => pede('ana', 'GET', `${M}/arenaV21/private`)));
const pista = (para, x) => ({ tipo: 'carta', titulo: 'Carta', texto: 'Oi', img: '', em: 1, para, ...x });
await confere('Mestre guarda uma pista só dele', true, pede('mestre', 'PATCH', `${M}/pistas/segredo`, pista([])));
await confere('Mestre mostra uma pista a todos', true, pede('mestre', 'PATCH', `${M}/pistas/todos`, pista(['*'])));
await confere('Mestre mostra uma pista só para a Ana', true, pede('mestre', 'PATCH', `${M}/pistas/daana`, pista(['ana'])));
await confere('Mestre mostra uma pista só para outro', true, pede('mestre', 'PATCH', `${M}/pistas/doze`, pista(['ze'])));
await confere('jogador não lê a pista guardada', false, pede('ana', 'GET', `${M}/pistas/segredo`));
await confere('jogador não lê a pista de outro', false, pede('ana', 'GET', `${M}/pistas/doze`));
await confere('jogador recebe as de todos e a dele', 'daana,todos', lista('ana', ['*', 'ana']));
await confere('jogador não lista todas as pistas', 'negado', lista('ana'));
await confere('jogador não pede as pistas de outro', 'negado', lista('ana', ['*', 'ze']));
await confere('quem não foi aprovado não recebe pistas', 'negado', lista('ze', ['*', 'ze']));
await confere('Mestre lista todas', 'daana,doze,segredo,todos', lista('mestre'));
await confere('jogador não cria pista', false, pede('ana', 'PATCH', `${M}/pistas/falsa`, pista(['*'])));
await confere('jogador não muda quem vê', false, pede('ana', 'PATCH', `${M}/pistas/daana`, pista(['*'])));
await confere('texto grande demais é recusado', false, pede('mestre', 'PATCH', `${M}/pistas/grande`, pista([], { texto: 'a'.repeat(6001) })));
await confere('jogador arruma o quadro', true, pede('ana', 'PATCH', `${M}/quadro/atual`, { p: { todos: { x: 1, y: 2 } }, f: {}, n: { n1: { t: 'Quem?' } } }));
await confere('jogador lê o quadro', true, pede('ana', 'GET', `${M}/quadro/atual`));
await confere('quem não foi aprovado não mexe no quadro', false, pede('ze', 'PATCH', `${M}/quadro/atual`, { p: {} }));
await confere('quem não foi aprovado não lê o quadro', false, pede('ze', 'GET', `${M}/quadro/atual`));
await confere('campo estranho no quadro é recusado', false, pede('ana', 'PATCH', `${M}/quadro/atual`, { outro: 'x' }));
await confere('jogador não apaga o quadro', false, pede('ana', 'DELETE', `${M}/quadro/atual`));
await confere('jogador não lê o endereço do Discord', false, pede('ana', 'GET', `${M}/anotacoesMestre/discord`));
await confere('e continua sem ler o estado do Mestre', false, pede('ana', 'GET', `${M}/arenaV21/private`));
await confere('pedido comum continua valendo', true, entra('bia', 'pendente'));
await confere('pedido comum não se aprova sozinho', false, entra('bia', 'aprovado'));
await confere('pendente com o código entra', true, entra('bia', 'aprovado', C));
await confere('Mestre remove a jogadora', true, pede('mestre', 'PATCH', `${M}/pedidos/ana`, { status: 'recusado', decidedAt: 1, $so: ['status', 'decidedAt'] }));
await confere('removida e fora da lista, não lê mais o estado', false, estado({ jogadores: [] }).then(() => pede('ana', 'GET', `${M}/arenaV21/public`)));
await confere('e troca o código', true, pede('mestre', 'PATCH', `${M}/convite/atual`, { codigo: C2 }));
await confere('removida não volta com o link antigo', false, entra('ana', 'aprovado', C));
await confere('nem apagando o pedido e tentando de novo', false, pede('ana', 'DELETE', `${M}/pedidos/ana`).then(() => entra('ana', 'aprovado', C)));
await confere('outro Mestre não mexe no convite', false, pede('outro', 'DELETE', `${M}/convite/atual`));
await confere('Mestre apaga o convite', true, pede('mestre', 'DELETE', `${M}/convite/atual`));
await confere('convite apagado não vale mais', false, entra('ana', 'aprovado', C2));
const A = '/artifacts/app/public/data/avisos/a1', aviso = (x) => ({ titulo: 'Oi', texto: 'Aviso', link: '', ativo: true, criadoEm: 1, ...x });
await confere('jogador não publica aviso', false, pede('ana', 'PATCH', A, aviso()));
await confere('dono do site publica aviso', true, pede('dono', 'PATCH', A, aviso()));
await confere('visitante lê o aviso', true, pede('', 'GET', A));
await confere('jogador não muda o aviso', false, pede('ana', 'PATCH', A, aviso({ titulo: 'Outro' })));
await confere('jogador não apaga o aviso', false, pede('ana', 'DELETE', A));
await confere('aviso comprido demais é recusado', false, pede('dono', 'PATCH', A, aviso({ texto: 'a'.repeat(301) })));
await confere('campo estranho no aviso é recusado', false, pede('dono', 'PATCH', A, aviso({ outro: 'x' })));
const foto = 'data:image/webp;base64,', cheia = foto + 'A'.repeat(90000 - foto.length);
await confere('dono do site publica aviso com imagem no limite', true, pede('dono', 'PATCH', A, aviso({ imagem: cheia })));
await confere('dono do site tira a imagem do aviso', true, pede('dono', 'PATCH', A, aviso({ imagem: '' })));
await confere('jogador não põe imagem no aviso', false, pede('ana', 'PATCH', A, aviso({ imagem: foto + 'AAAA' })));
await confere('imagem grande demais no aviso é recusada', false, pede('dono', 'PATCH', A, aviso({ imagem: cheia + 'A' })));
await confere('imagem em SVG no aviso é recusada', false, pede('dono', 'PATCH', A, aviso({ imagem: 'data:image/svg+xml;base64,AAAA' })));
await confere('endereço no lugar da imagem é recusado', false, pede('dono', 'PATCH', A, aviso({ imagem: 'https://exemplo.com/a.webp' })));
await confere('dono do site apaga o aviso', true, pede('dono', 'DELETE', A));
// ── jogadores online ──
const PRES = '/artifacts/app/public/data/presenca';
// a hora vem do servidor, como no serverTimestamp do site; `em` põe uma hora escolhida pelo jogador
async function sinal(quem, uid, { em, extra } = {}) {
  const w = { update: { name: 'projects/teste/databases/(default)/documents' + `${PRES}/${uid}`, fields: { ...(em && { em: { timestampValue: em } }), ...(extra && campos(extra).fields) } }, ...(!em && { updateTransforms: [{ fieldPath: 'em', setToServerValue: 'REQUEST_TIME' }] }) };
  const r = await fetch(`${BASE}:commit`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(quem && { Authorization: 'Bearer ' + conta(quem) }) }, body: JSON.stringify({ writes: [w] }) });
  if (![200, 403].includes(r.status)) throw Error(`${r.status} ${await r.text()}`);
  return r.ok;
}
await confere('jogadora grava o próprio sinal', true, sinal('ana', 'ana'));
await confere('e grava de novo', true, sinal('ana', 'ana'));
await confere('jogador não grava o sinal de outro', false, sinal('ze', 'ana'));
await confere('visitante não grava sinal', false, sinal('', 'ana'));
await confere('hora inventada é recusada', false, sinal('ana', 'ana', { em: '2099-01-01T00:00:00Z' }));
await confere('sinal com nome é recusado', false, sinal('ana', 'ana', { extra: { nome: 'Ana' } }));
await confere('quem tem conta vê o sinal da Ana', true, pede('ze', 'GET', `${PRES}/ana`));
await confere('visitante não vê o sinal da Ana', false, pede('', 'GET', `${PRES}/ana`));
await confere('ninguém lista quem está online', false, pede('ze', 'GET', PRES));
await confere('jogador não apaga o sinal de outro', false, pede('ze', 'DELETE', `${PRES}/ana`));
await confere('jogadora apaga o próprio sinal', true, pede('ana', 'DELETE', `${PRES}/ana`));
// ── dono do site online ──
const P = '/artifacts/app/public/data/presenca/dono';
const sinalDono = async (uid, campos = {}) => (await fetch(`${BASE}:commit`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + conta(uid) }, body: JSON.stringify({ writes: [{ update: { name: 'projects/teste/databases/(default)/documents' + P, fields: campos }, updateTransforms: [{ fieldPath: 'em', setToServerValue: 'REQUEST_TIME' }] }] }) })).status === 200;
await confere('jogador não se passa pelo dono online', false, sinalDono('ana'));
await confere('dono do site marca que está online', true, sinalDono('dono'));
await confere('o sinal não leva mais nada além da hora', false, sinalDono('dono', { nome: { stringValue: 'x' } }));
await confere('hora inventada é recusada', false, pede('dono', 'PATCH', P, { em: 1 }));
await confere('visitante vê se o dono está online', true, pede('', 'GET', P));
await confere('jogador não apaga o sinal', false, pede('ana', 'DELETE', P));
// ── códigos de presente ──
const RAIZ = '/artifacts/app', COD = 'LEGACY-ABCD-2345', PR = `${RAIZ}/presentes/${COD}`, nomeDoc = (p) => 'projects/teste/databases/(default)/documents' + p;
const presente = (x) => ({ skinId: 'legacy', limite: 2, usos: 0, ativo: true, ...x });
// o mesmo lote que resgataPresente grava; `sem` tira uma das partes
async function resgata(uid, usos, { sem = '', cod = COD, skin = 'legacy' } = {}) {
  const p = `${RAIZ}/presentes/${cod}`, w = [
    sem !== 'marca' && { update: { name: nomeDoc(`${p}/resgates/${uid}`), fields: {} }, updateTransforms: [{ fieldPath: 'em', setToServerValue: 'REQUEST_TIME' }] },
    sem !== 'uso' && { update: { name: nomeDoc(p), ...campos({ usos }) }, updateMask: { fieldPaths: ['usos'] } },
    sem !== 'licenca' && { update: { name: nomeDoc(`${RAIZ}/users/${uid}/skinLicenses/${skin}`), ...campos({ skinId: skin, presente: cod }) } }
  ].filter(Boolean);
  const r = await fetch(`${BASE}:commit`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + conta(uid) }, body: JSON.stringify({ writes: w }) });
  if (![200, 403].includes(r.status)) throw Error(`${r.status} ${await r.text()}`);
  return r.ok;
}
for (const s of ['legacy', 'outra']) await pede('owner', 'PATCH', `${RAIZ}/public/data/skins/${s}`, { active: false, creatorUid: 'dono', skin: { slug: s, price: 5 } });
await confere('jogador não cria código de presente', false, pede('ana', 'PATCH', PR, presente()));
await confere('código de dado que não existe é recusado', false, pede('dono', 'PATCH', PR, presente({ skinId: 'nada' })));
await confere('dono cria o código de presente', true, pede('dono', 'PATCH', PR, presente()));
await confere('jogador não lista os códigos', false, pede('ana', 'GET', `${RAIZ}/presentes`));
await confere('dono lista os códigos', true, pede('dono', 'GET', `${RAIZ}/presentes`));
await confere('jogador lê o código que conhece', true, pede('ana', 'GET', PR));
await confere('visitante não lê o código', false, pede('', 'GET', PR));
await confere('jogador não muda o limite', false, pede('ana', 'PATCH', PR, { limite: 99, $so: ['limite'] }));
for (const sem of ['marca', 'uso', 'licenca']) await confere(`resgate sem ${sem} é recusado`, false, resgata('ana', 1, { sem }));
await confere('código de um dado não entrega outro', false, resgata('ana', 1, { skin: 'outra' }));
await confere('uso contado errado é recusado', false, resgata('ana', 2));
await confere('Ana resgata o presente', true, resgata('ana', 1));
await confere('Ana não resgata de novo', false, resgata('ana', 2));
await confere('Ana apaga a licença', true, pede('ana', 'DELETE', `${RAIZ}/users/ana/skinLicenses/legacy`));
await confere('nem assim a Ana gasta outro uso', false, resgata('ana', 2));
await confere('Ana não apaga a marca do resgate', false, pede('ana', 'DELETE', `${PR}/resgates/ana`));
await confere('dono pausa o código', true, pede('dono', 'PATCH', PR, { ativo: false, $so: ['ativo'] }));
await confere('código pausado não entrega', false, resgata('bia', 2));
await confere('dono reativa o código', true, pede('dono', 'PATCH', PR, { ativo: true, $so: ['ativo'] }));
await confere('Bia usa a última vaga', true, resgata('bia', 2));
await confere('código esgotado não entrega', false, resgata('caio', 3));
await confere('jogador não dá licença paga a si mesmo', false, pede('caio', 'PATCH', `${RAIZ}/users/caio/skinLicenses/legacy`, { skinId: 'legacy' }));
emulador.kill();
process.exit(falhas ? 1 : 0);
