// Testa firestore.rules no emulador do Firestore: quem entra por convite, quem não entra e quem lê o código.
// Uso: node .github/check-regras.mjs caminho/do/cloud-firestore-emulator.jar   (precisa de Java)
import { spawn } from 'node:child_process';

const PORTA = 8787, BASE = `http://127.0.0.1:${PORTA}/v1/projects/teste/databases/(default)/documents`;
const emulador = spawn('java', ['-jar', process.argv[2], '--host', '127.0.0.1', '--port', String(PORTA), '--rules', 'firestore.rules'], { stdio: ['ignore', 'pipe', 'pipe'] });
let saida = ''; for (const s of [emulador.stdout, emulador.stderr]) s.on('data', (d) => { saida += d; });
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString('base64url');
const conta = (uid, provedor = 'google.com') => `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ iss: 'https://securetoken.google.com/teste', aud: 'teste', sub: uid, user_id: uid, iat: 1, exp: 9999999999, firebase: { sign_in_provider: provedor, identities: {} } })}.`;
const valor = (v) => (typeof v === 'number' ? { integerValue: String(v) } : typeof v === 'boolean' ? { booleanValue: v } : { stringValue: v });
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

await confere('Mestre cria a mesa', true, pede('mestre', 'PATCH', M, { name: 'Mesa', ownerUid: 'mestre' }));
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
await confere('e continua sem ler o estado do Mestre', false, pede('ana', 'GET', `${M}/arenaV21/private`));
await confere('pedido comum continua valendo', true, entra('bia', 'pendente'));
await confere('pedido comum não se aprova sozinho', false, entra('bia', 'aprovado'));
await confere('pendente com o código entra', true, entra('bia', 'aprovado', C));
await confere('Mestre remove a jogadora', true, pede('mestre', 'PATCH', `${M}/pedidos/ana`, { status: 'recusado', decidedAt: 1, $so: ['status', 'decidedAt'] }));
await confere('e troca o código', true, pede('mestre', 'PATCH', `${M}/convite/atual`, { codigo: C2 }));
await confere('removida não volta com o link antigo', false, entra('ana', 'aprovado', C));
await confere('nem apagando o pedido e tentando de novo', false, pede('ana', 'DELETE', `${M}/pedidos/ana`).then(() => entra('ana', 'aprovado', C)));
await confere('outro Mestre não mexe no convite', false, pede('outro', 'DELETE', `${M}/convite/atual`));
await confere('Mestre apaga o convite', true, pede('mestre', 'DELETE', `${M}/convite/atual`));
await confere('convite apagado não vale mais', false, entra('ana', 'aprovado', C2));
emulador.kill();
process.exit(falhas ? 1 : 0);
