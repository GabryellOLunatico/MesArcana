// No Windows, depois de `npm run instalador`: instala uma versão antiga de verdade, abre e espera ela virar a nova sozinha.
import { execFileSync, spawn } from 'node:child_process';
import { createReadStream, realpathSync } from 'node:fs';
import { mkdtemp, readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url)), PORTA = 8123;
const nova = JSON.parse(await readFile(join(AQUI, 'package.json'), 'utf8')).version;
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
const ps = (c) => execFileSync('powershell', ['-NoProfile', '-Command', c], { encoding: 'utf8' }).trim();

execFileSync('npx', ['electron-builder', '--win', '--publish', 'never', '-c.extraMetadata.version=0.0.1', `-c.publish.url=http://127.0.0.1:${PORTA}`, '-c.directories.output=saida/velha'], { cwd: AQUI, stdio: 'inherit', shell: true });

const pedidos = [];
const servidor = createServer(async (q, r) => {
  const nome = new URL(q.url, 'http://x').pathname.slice(1); pedidos.push(nome);
  if (!['latest.yml', 'MesArcana-Instalador.exe'].includes(nome)) return r.writeHead(404).end();
  const f = join(AQUI, 'saida', nome); r.writeHead(200, { 'content-length': (await stat(f)).size }); createReadStream(f).pipe(r);
}).listen(PORTA, '127.0.0.1');

// nome comprido: o Windows do GitHub dá a pasta temporária como RUNNER~1, e o programa reabre com o caminho inteiro
const pasta = join(realpathSync.native(await mkdtemp(join(tmpdir(), 'mesarcana-instalado-'))), 'MesArcana'), exe = join(pasta, 'MesArcana.exe');
const versao = () => { try { return ps(`(Get-Item '${exe}' -ErrorAction SilentlyContinue).VersionInfo.ProductVersion`); } catch { return ''; } };
const abertos = () => { try { return Number(ps(`@(Get-Process MesArcana -ErrorAction SilentlyContinue | Where-Object Path -eq '${exe}').Count`)); } catch { return 0; } };
// /D= vai por último e sem aspas: é a regra do instalador
execFileSync(join(AQUI, 'saida', 'velha', 'MesArcana-Instalador.exe'), ['/S', `/D=${pasta}`], { windowsVerbatimArguments: true });
if (!versao().startsWith('0.0.1')) throw Error('a versão antiga não instalou: ' + versao());
console.log('✓ Versão antiga instalada');
spawn(exe, [], { detached: true, stdio: 'ignore' }).unref();

const fim = Date.now() + 240000;
while (!(versao().startsWith(nova) && abertos())) {
  if (Date.now() > fim) { console.log(`✗ versão ${versao()}, abertos ${abertos()}, pedidos ${pedidos}`); console.log(ps('Get-Process MesArcana -ErrorAction SilentlyContinue | Format-List Id,Path,StartTime | Out-String')); process.exit(1); }
  await espera(3000);
}
await espera(8000);
if (!abertos()) { console.log('✗ a versão nova fechou depois de abrir'); process.exit(1); }
console.log(`✓ Ela baixou a ${nova}, instalou e abriu de novo sozinha`);
ps(`Get-Process MesArcana -ErrorAction SilentlyContinue | Where-Object Path -eq '${exe}' | Stop-Process -Force`);
servidor.close(); process.exit(0);
