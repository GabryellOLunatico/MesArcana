// Firebase de mentira para os testes: os dados ficam no processo do Node (window.__nuvem) e várias páginas veem os mesmos.
// window.__uid é a conta (window.__nome, o nome dela, se for outro); window.__semRede = true imita a internet caída; window.__visitante = true abre sem login.
// window.__negado = parte de um caminho: a nuvem recusa ler e gravar ali, como as regras fariam.
const uid = window.__uid || 'mestre';
const user = { uid, displayName: window.__nome || uid, email: uid + '@example.com', emailVerified: true, isAnonymous: false, providerData: [{ providerId: 'google.com' }], getIdToken: async () => 'x' };
const auth = { currentUser: window.__visitante ? null : user, authStateReady: async () => {} };
export const initializeApp = () => ({}), getApp = () => ({}), getAuth = () => auth;
export const onAuthStateChanged = (_a, f) => { window.__authCb = f; setTimeout(() => f(auth.currentUser), 20); return () => {}; };
export const signInWithPopup = async () => { if (!auth.currentUser) { auth.currentUser = user; window.__authCb?.(user); } return { user }; }, reauthenticateWithPopup = async () => ({ user });
// login do launcher: só aceita a prova que entrar-launcher.html devolveu
export const initializeAuth = () => auth, inMemoryPersistence = {}, browserPopupRedirectResolver = {};
export const signInWithCredential = async (_a, c) => { if (c?.idToken !== 'falso.login.google') throw Object.assign(Error('credencial'), { code: 'auth/invalid-credential' }); return signInWithPopup(); }, reauthenticateWithCredential = signInWithCredential;
export const signOut = async () => { auth.currentUser = null; window.__authCb?.(null); };
export const deleteUser = async () => { window.__contaApagada = true; auth.currentUser = null; window.__authCb?.(null); };
export class GoogleAuthProvider { setCustomParameters() {} static credential(idToken) { return { idToken }; } static credentialFromResult() { return { idToken: 'falso.login.google' }; } }

const HORA = '__hora__';
export const getFirestore = () => ({}), serverTimestamp = () => HORA, deleteField = () => '__apaga__';
const rede = async () => { while (window.__semRede) await new Promise((r) => setTimeout(r, 50)); };
const nuvem = async (...a) => { await rede(); return JSON.parse(await window.__nuvem(JSON.stringify(a))); };
const junta = (a, s) => [a?.path, ...s].filter(Boolean).join('/');
export const doc = (a, ...s) => { const path = junta(a, s); return { path, id: path.split('/').pop() }; };
export const collection = (a, ...s) => ({ path: junta(a, s), col: true });
export const query = (c, ...w) => ({ ...c, where: w.filter((x) => x?.campo), ordem: w.find((x) => x?.ordem), limite: w.find((x) => x?.limite)?.limite }), where = (campo, op, valor) => ({ campo, op, valor }), orderBy = (ordem, dir) => ({ ordem, dir }), limit = (limite) => ({ limite });
const meta = { fromCache: false, hasPendingWrites: false };
const abre = (v) => (v && typeof v === 'object' ? (v.__ms ? { toMillis: () => v.__ms, seconds: v.__ms / 1000, toDate: () => new Date(v.__ms) } : Array.isArray(v) ? v.map(abre) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, abre(x)]))) : v);
const umDoc = (ref, v) => ({ id: ref.id, ref, metadata: meta, exists: () => v != null, data: () => (v == null ? undefined : abre(v)) });
const lista = (docs, mudou) => ({ docs, size: docs.length, empty: !docs.length, metadata: meta, forEach: (f) => docs.forEach(f), docChanges: () => mudou });
const ler = async (r) => { if (negado(r.path)) throw recusa(); return umDoc(r, await nuvem('get', r.path)); };
const corta = (c, l) => { const o = c.ordem; if (o) l = l.filter(([, v]) => v[o.ordem] !== undefined).sort((a, b) => (abre(a[1][o.ordem]) - abre(b[1][o.ordem])) * (o.dir === 'desc' ? -1 : 1)); return c.limite ? l.slice(0, c.limite) : l; };
const lerCol = async (c) => corta(c, (await nuvem('list', c.path)).map(([p, v]) => [p, v, umDoc(doc(null, p), v)]).filter(([, v]) => (c.where || []).every((w) => (w.op === 'array-contains-any' ? v[w.campo]?.some?.((x) => w.valor.includes(x)) : v[w.campo] === w.valor))));
export const getDoc = ler, getDocFromServer = ler;
export const getDocs = async (c) => lista((await lerCol(c)).map((x) => x[2]), []), getDocsFromServer = getDocs;
const negado = (p) => !!window.__negado && p.includes(window.__negado), recusa = () => Object.assign(Error('negado'), { code: 'permission-denied' });
const grava = async (ops) => { if (ops.some((o) => negado(o[1]))) throw recusa(); return nuvem('write', ops); };
const op = { set: (r, v, o) => ['set', r.path, v, !!o?.merge], update: (r, v) => ['update', r.path, v], delete: (r) => ['delete', r.path] };
export const setDoc = (...a) => grava([op.set(...a)]), updateDoc = (...a) => grava([op.update(...a)]), deleteDoc = (r) => grava([op.delete(r)]);
export const addDoc = async (c, v) => { const r = doc(c, 'd' + Math.random().toString(36).slice(2)); await setDoc(r, v); return r; };
const lote = () => { const ops = []; return { ops, set: (...a) => ops.push(op.set(...a)), update: (...a) => ops.push(op.update(...a)), delete: (r) => ops.push(op.delete(r)) }; };
export const writeBatch = () => { const l = lote(); return { ...l, commit: () => grava(l.ops) }; };
// como no Firestore: se o que a transação leu mudou antes de ela gravar, nada é gravado e ela recomeça
export const runTransaction = async (_d, f) => {
  for (let vez = 1; ; vez++) {
    const l = lote(), lidos = [], get = async (r) => { if (negado(r.path)) throw recusa(); const v = await nuvem('get', r.path); lidos.push(['confere', r.path, JSON.stringify(v)]); return umDoc(r, v); };
    const r = await f({ ...l, get });
    try { await grava([...lidos, ...l.ops]); return r; } catch (e) { if (vez === 5 || !String(e?.message).includes('mudou no meio')) throw e; }
  }
};
const ouvintes = new Set();
window.__mudou = (paths) => { for (const o of ouvintes) if (paths.some((p) => (o.r.col ? p.startsWith(o.r.path + '/') : p === o.r.path))) o.ver(); };
export const onSnapshot = (r, ...a) => {
  const [f, falha] = a.filter((x) => typeof x === 'function'), o = { r }; let antes = new Map(), vez = Promise.resolve(), vivo = true;
  o.ver = () => { vez = vez.then(async () => {
    if (vivo && negado(r.path)) { vivo = false; ouvintes.delete(o); falha?.(recusa()); return; } // como no Firestore, o erro encerra a escuta
    if (!r.col) { const s = await ler(r); if (vivo) f(s); return; }
    const agora = await lerCol(r), novo = new Map(agora.map(([p, v]) => [p, JSON.stringify(v)])), mudou = [];
    for (const [p, , s] of agora) if (!antes.has(p)) mudou.push({ type: 'added', doc: s }); else if (antes.get(p) !== novo.get(p)) mudou.push({ type: 'modified', doc: s });
    for (const p of antes.keys()) if (!novo.has(p)) mudou.push({ type: 'removed', doc: umDoc(doc(null, p), null) });
    antes = novo; if (vivo) f(lista(agora.map((x) => x[2]), mudou));
  }).catch((e) => console.error('firebase falso', e)); };
  ouvintes.add(o); setTimeout(o.ver, 10);
  return () => { vivo = false; ouvintes.delete(o); };
};
