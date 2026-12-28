// Biblioteca do Mestre no computador: uma pasta por campanha, com os textos em .json e as imagens e os vídeos em
// arquivos comuns ao lado. A página só escolhe o código da campanha e o nome da peça; o caminho é montado aqui.
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const ID = /^[a-z0-9]{8,40}$/;
const PECA = /^(campanha|mesa|(ato|atomapa|cena)-[a-z0-9]{1,24})$/;
const TIPOS = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'video/mp4': 'mp4' };
const EXT = Object.fromEntries(Object.entries(TIPOS).map(([t, e]) => [e, t]));
const MAXIMO = 60 * 1024 * 1024;

class Biblioteca {
  constructor(raiz) { this.raiz = raiz; this.fila = new Map(); }

  pasta(id) {
    if (typeof id !== 'string' || !ID.test(id)) throw Error('Campanha inválida');
    return path.join(this.raiz, id);
  }
  peca(id, nome) {
    if (typeof nome !== 'string' || !PECA.test(nome)) throw Error('Arquivo inválido');
    return path.join(this.pasta(id), nome);
  }
  // Uma gravação por vez em cada campanha: duas seguidas do mesmo arquivo nunca se misturam.
  emFila(id, f) {
    const antes = this.fila.get(id) || Promise.resolve(), vez = antes.catch(() => {}).then(f);
    this.fila.set(id, vez); return vez;
  }
  async tudoGravado() { await Promise.allSettled([...this.fila.values()]); }

  async existe(id) {
    try { await fs.access(path.join(this.pasta(id), 'campanha.json')); return true; } catch { return false; }
  }
  async criar(nome) {
    const id = Date.now().toString(36) + crypto.randomBytes(5).toString('hex');
    await fs.mkdir(this.pasta(id), { recursive: true });
    await this.gravar(id, 'campanha', { nome: String(nome || '').slice(0, 120), criada: new Date().toISOString() });
    return id;
  }
  async copiar(de) {
    if (!await this.existe(de)) throw Error('Pasta não encontrada');
    await this.fila.get(de)?.catch(() => {});
    const id = Date.now().toString(36) + crypto.randomBytes(5).toString('hex');
    await fs.cp(this.pasta(de), this.pasta(id), { recursive: true, dereference: false });
    return id;
  }
  async listar(id) {
    const nomes = (await fs.readdir(this.pasta(id))).filter((n) => n.endsWith('.json')).map((n) => n.slice(0, -5));
    return nomes.filter((n) => PECA.test(n) && n !== 'campanha');
  }

  // Grava num arquivo provisório e troca no fim: faltar luz no meio não estraga o que já existia.
  async #troca(destino, conteudo) {
    const prov = destino + '.novo';
    const f = await fs.open(prov, 'w');
    try { await f.writeFile(conteudo); await f.sync(); } finally { await f.close(); }
    await fs.rename(prov, destino);
  }
  gravar(id, nome, dados) {
    const base = this.peca(id, nome);
    if (!dados || typeof dados !== 'object' || Array.isArray(dados)) throw Error('Conteúdo inválido');
    const { src, ...resto } = dados;
    delete resto.arquivo;
    let midia = null;
    if (src !== undefined) {
      const m = /^data:([a-z0-9]+\/[a-z0-9]+);base64,([A-Za-z0-9+/=]+)$/.exec(String(src));
      if (!m || !TIPOS[m[1]]) throw Error('Tipo de arquivo não aceito');
      // cada versão tem um nome: o .json antigo continua apontando para a mídia antiga até ser trocado
      midia = { bytes: Buffer.from(m[2], 'base64'), nome: `${nome}.${crypto.randomBytes(4).toString('hex')}.${TIPOS[m[1]]}` };
      resto.arquivo = midia.nome;
    }
    const texto = JSON.stringify(resto);
    if (texto.length > MAXIMO || midia?.bytes.length > MAXIMO) throw Error('Arquivo grande demais');
    return this.emFila(id, async () => {
      await fs.mkdir(path.dirname(base), { recursive: true });
      if (midia) await this.#troca(path.join(path.dirname(base), midia.nome), midia.bytes);
      await this.#troca(base + '.json', texto);
      await this.#limpa(id, nome, midia?.nome);
    });
  }
  async #limpa(id, nome, fica) {
    for (const n of await fs.readdir(this.pasta(id)))
      if (new RegExp(`^${nome}\\.[a-f0-9]{8}\\.(jpg|png|webp|mp4)$`).test(n) && n !== fica) await fs.rm(path.join(this.pasta(id), n), { force: true });
  }
  async ler(id, nome) {
    const base = this.peca(id, nome);
    await this.fila.get(id)?.catch(() => {});
    let dados;
    try { dados = JSON.parse(await fs.readFile(base + '.json', 'utf8')); } catch (e) { if (e.code === 'ENOENT') return null; throw e; }
    if (!dados || typeof dados !== 'object') return null;
    const { arquivo, ...resto } = dados;
    delete resto.src;
    if (arquivo === undefined) return resto;
    // o .json pode ter sido mexido à mão: só vale um arquivo desta peça, dentro desta pasta, e nunca um atalho
    const ext = new RegExp(`^${nome}\\.[a-f0-9]{8}\\.(jpg|png|webp|mp4)$`).exec(String(arquivo))?.[1];
    if (!ext) throw Error('Arquivo inválido');
    const alvo = path.join(this.pasta(id), arquivo), st = await fs.lstat(alvo);
    if (!st.isFile() || st.size > MAXIMO) throw Error('Arquivo inválido');
    return { ...resto, src: `data:${EXT[ext]};base64,` + (await fs.readFile(alvo)).toString('base64') };
  }
  apagar(id, nome) {
    const base = this.peca(id, nome);
    if (nome === 'campanha') throw Error('Arquivo inválido');
    return this.emFila(id, async () => { await fs.rm(base + '.json', { force: true }); await this.#limpa(id, nome, null); });
  }
}
module.exports = { Biblioteca };
