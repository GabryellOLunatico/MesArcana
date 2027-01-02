# Mapa do código

Onde fica cada coisa no MesArcana. As regras de cada função do site estão no [README](../README.md), e o jeito de trabalhar, no [CONTRIBUTING](../CONTRIBUTING.md).

## Visão geral

É um site estático, em HTML, CSS e JavaScript puros, sem framework e sem build. O que está na `main` é o que o navegador recebe. Login e banco de dados são do Firebase (Authentication e Firestore), e não existe servidor próprio neste repositório.

```
index.html  (hub: mesas, loja, crônicas, livros, login)
  │  fala com o Firestore
  │
  ├── arena.html     aberta dentro do hub, num iframe; não fala com o Firestore
  │
fichas.html, bestiario.html  (páginas separadas; falam com o Firestore por conta própria)

launcher/    programa para Windows que abre o mesmo site
```

## Páginas

| Arquivo | O que tem |
|---|---|
| `index.html` | Hub inteiro: login, mesas, pedidos e convites, Loja Arcana e skins, avisos, preparação da sessão, crônicas e a ligação da arena com a nuvem |
| `arena.html` | Tabuleiro, combate, iniciativa, mapas, atos, Cenas, bestiário e chat |
| `fichas.html` | Criar e editar fichas, com gravação na conta |
| `bestiario.html` | Criaturas prontas e os monstros que o Mestre cria |
| `privacidade.html` | O que o site guarda |
| `404.html` | Endereço que não existe. Sem ela, a Cloudflare Pages mostraria a página inicial no lugar |
| `entrar-launcher.html` | Login do launcher, feito no navegador |

As três páginas principais têm o CSS e a maior parte do JavaScript dentro do próprio arquivo. Para achar um trecho, procure os títulos em comentário: `/* ── ... ── */` em `index.html` e `/* ===== ... ===== */` em `arena.html` e `fichas.html`.

`wrangler.jsonc` e `.assetsignore` dizem à Cloudflare o que publicar. O projeto se chama `mesarcana-site`; não troque para `mesarcana`, que é o Worker de pagamento da loja.

## Arquivos compartilhados

São scripts comuns, não módulos. Cada um deixa um objeto em `window`, e **a ordem das tags `<script>` importa**. O comentário no alto de cada arquivo explica o formato dos dados.

| Arquivo | Objeto | Hub | Arena | Fichas | Para quê |
|---|---|:-:|:-:|:-:|---|
| `calculadora.js` | `MesaCalculadora` | ✓ | ✓ | ✓ | Toda conta do jogo passa por aqui. É o primeiro a carregar. Também em `bestiario.html` |
| `dados.js` | `MesaDados` | ✓ | ✓ | ✓ | Carta de dados, rolagens e desenho das skins |
| `ornamentos.js` | `MesaSom`, `MesaPedra` | ✓ | ✓ | ✓ | Sons, faíscas e as animações da pedra no topo do hub |
| `reportar.js` | `MesaBug` | ✓ | ✓ | ✓ | Botão Reportar bug |
| `menu.js` | | | | ✓ | Barra de navegação do celular em Fichas e no bestiário. No hub, a barra é o próprio menu |
| `regras.js` | `MesaRegras` | | ✓ | ✓ | Classes, raças, perícias e contas do D&D 5e. Precisa de `racas.js`, `ferramentas.js` e `ataques.js` antes |
| `homebrew.js` | `MesaHomebrew` | | ✓ | ✓ | Homebrews oficiais. Carrega antes de `ferramentas.js`, `condicoes.js`, `ataques.js`, `regras.js` e `buffs.js` |
| `subclasses.js` | `MesaSubclasses` | | ✓ | ✓ | Subclasses. Carrega antes de `regras.js` |
| `racas.js` | `MesaRacas`, `MesaRacasSobre` | | ✓ | ✓ | Traços das raças |
| `ferramentas.js` | `MesaFerramentas` | | ✓ | ✓ | Kits e ferramentas |
| `danos.js` | `MesaDanos` | | ✓ | ✓ | Tipos de dano, resistência, imunidade e vulnerabilidade. Também em `bestiario.html` |
| `ataques.js` | `MesaAtaques` | | ✓ | ✓ | Armas, ataques prontos e leitura do texto antigo |
| `monstros.js` | `MesaMonstros` | no roteiro | ✓ | | Criaturas do SRD e contas dos monstros. Também em `bestiario.html` |
| `magias.js` | `MesaMagias` | na aba Livros | ✓ | ✓ | Magias |
| `condicoes.js` | `MesaCondicoes` | | ✓ | ✓ | Condições e o que elas mudam. Carrega antes de `buffs.js` |
| `buffs.js` | `MesaBuffs` | | ✓ | ✓ | Buffs. Precisa de `regras.js` |
| `animacoes.js` | `MesaAnim` | | ✓ | ✓ | Animações dos ataques |
| `livre.js` | `MesaLivre` | | ✓ | ✓ | Ficha livre, para outros sistemas |
| `livre-editor.js` | `MesaLivreEditor` | | | ✓ | Tela da ficha livre |
| `combate.js` | usa as funções da arena | | ✓ | | Magia em área, desfazer, régua e sinal. Carrega depois da arena |
| `cura.js` | usa as funções da arena | | ✓ | | Magias de cura e curas de homebrew. Carrega depois de `combate.js` |
| `campo.js` | usa as funções da arena | | ✓ | | Terreno difícil e cobertura que só o Mestre vê no mapa. Carrega depois de `combate.js` |
| `jogador.js` | usa as funções da arena | | ✓ | | O que o jogador faz sozinho na mesa online, vida e XP de volta para a ficha, Dados de Vida. Carrega depois de `cura.js` |
| `guia.js` | nenhum | | ✓ | | Guia da primeira sessão |
| `pistas.js` | `MesaPistas` | ✓ | | | Pistas e quadro de investigação |
| `discord.js` | `MesaDiscord` | ✓ | | | Avisos no Discord |
| `consulta.js` | `MesaConsulta` | ✓ | | | Aba Livros |
| `instalar.js` | nenhum | ✓ | | | Botões Baixar aplicativo e Baixar launcher |
| `painel-launcher.js` | `MesArcanaPainel` | ✓ | | | Painel do launcher; no navegador não faz nada |

Estilos: `ornamentos.css` e `celular.css` valem nas três páginas; `pistas.css` e `botoes.css` (menu, placas e loja com desenho), só no hub. O `arena-estilo.css` leva o mesmo visual aos botões, painéis, chat e barras de rolagem da arena. O `sw.js` não guarda arquivos: só mostra um aviso quando falta internet.

## Hub e arena

A arena roda num iframe chamado `arena-v18` e não tem acesso ao Firebase. As duas páginas trocam recados com `postMessage`:

- **Do hub para a arena:** nomes que começam com `host:`. Exemplos: `host:init` (abre a mesa), `host:data` (estado novo), `host:action` (jogada de um jogador), `host:map`, `host:atos`, `host:bestiario` (monstros do Mestre).
- **Da arena para o hub:** nomes com `v` e um número. Exemplos: `v18:ready`, `v18:save` (gravar o estado), `v18:action` (jogada do jogador), `v18:feito` (jogada resolvida), `v18:atos`, `v37:pistas`.

Quem recebe confere a origem e a janela que mandou. Ao criar um recado novo, mantenha essa conferência e, no hub, confira também se quem pede é o Mestre da mesa. Em `index.html`, procure `addEventListener('message'`; em `arena.html`, procure `ponte com o painel principal`.

### O caminho de uma jogada

1. O jogador age na arena dele, que manda `v18:action` ao hub.
2. O hub grava a jogada em `arenaV21acoes/{uid}`.
3. O hub do Mestre recebe e repassa à arena dele com `host:action`.
4. **A arena do Mestre resolve:** confere a vez, rola os dados e muda o estado.
5. O hub do Mestre grava `arenaV21/private` (tudo) e `arenaV21/public` (só o que os jogadores podem ver).
6. Os jogadores recebem o estado novo com `host:data`, e a jogada sai da nuvem.

Uma regra nova de combate precisa valer na tela do Mestre, porque é ela que decide. A do jogador só escolhe e mostra.

## Banco de dados

Tudo fica em `artifacts/{appId}/`, e `appId` é `default-app-id` no site no ar. A lista completa, com quem lê e quem escreve, está no alto de [`firestore.rules`](../firestore.rules).

| Caminho | Conteúdo |
|---|---|
| `public/data/mesas/{id}` | A mesa na lista pública |
| `users/{uid}/limites/mesas` | As mesas da conta (até 3) e qual está com a sessão aberta. As regras conferem ao criar e ao abrir (`reservarMesa`) |
| `.../pedidos`, `.../convite` | Entrada na mesa |
| `.../arenaV21/private` e `.../public` | Estado da arena: do Mestre e dos jogadores |
| `.../arena/figuras` | Imagens dos tokens e texturas importadas, fora do estado que vai a cada jogada |
| `.../arenaV21/ato-*`, `atomapa-*`, `cena-*`, `mapa` | Biblioteca do Mestre |
| `.../arenaV21acoes/{uid}` | Jogadas à espera do Mestre |
| `.../pistas`, `.../quadro` | Investigação |
| `public/data/skins`, `avisos`, `cronicas`, `bugs` | Loja, avisos, crônicas e relatos |
| `public/data/presenca/{uid}` | Hora do último sinal de cada conta, para saber quem está online |
| `public/data/presenca/dono` | Hora do último sinal do dono do site, para a pedra do topo acender |
| `presentes/{codigo}` e `.../resgates/{uid}` | Códigos de presente e quem já usou |
| `users/{uid}/...` | Perfil, fichas, monstros do bestiário, crônicas privadas, backups e licenças de skin da conta |

### Gastar pouco do Firebase

O plano grátis tem limite diário de leituras e gravações e limite mensal de tráfego, e vale para o site inteiro.

- **Estado da arena:** vai para todos a cada jogada. Imagem ou texto grande não entra nele: em `index.html`, `separaFiguras` tira as imagens e `poeFiguras` põe de volta na tela do jogador.
- **Lista `jogadores` em `arenaV21/public`:** com ela, as regras não precisam consultar a mesa e o pedido a cada atualização.
- **Mesas:** a página escuta as 40 mexidas por último, as da conta e as em que a pessoa entrou, guardadas em `users/{uid}/estado/mesas`. Não volte a escutar a coleção inteira.
- **Online:** cada conta grava a hora a cada 5 minutos. Em outra tela, como um perfil, use `await MesaPresenca.ver(uid)`, que devolve `true` ou `false` e guarda a resposta por 5 minutos. Não escute a coleção `presenca`: cada gravação custaria uma leitura para cada pessoa online.

Visitantes não gravam na nuvem: os dados deles ficam só na aba do navegador.

## Nomes com número

Em `arena.html`, `combate.js`, `cura.js` e `jogador.js`, muitas funções e variáveis terminam em número, como `mesa35` ou `spawn28`. O número marca a leva de mudanças em que o nome entrou e evita repetição, porque tudo ali divide o mesmo escopo global. Ele não é uma versão: `spawn28` é o código em uso. Antes de criar um nome global, procure se ele já existe.

## Launcher

| Arquivo em `launcher/` | Para quê |
|---|---|
| `main.js` | Abre a janela e o site (`SITE`) |
| `preload.js` | As únicas funções que a página pode chamar |
| `biblioteca.js` | Lê e grava a pasta da campanha |
| `login.js` | Login do Google pelo navegador |
| `atualizar.js`, `atualizar.html` | Instala a versão nova antes de abrir o site |
| `teste.mjs` | Testes |
| `teste-atualizar.mjs` | Só no Windows: instala uma versão antiga e confere se ela se atualiza |

Aumentar `version` em `launcher/package.json` faz o merge publicar um instalador novo.

## Testes automáticos

| Arquivo em `.github/` | Para quê |
|---|---|
| `check-pages.mjs` | Abre cada página e falha se houver erro de script |
| `check-sessao.mjs` | Joga uma sessão curta, com `firebase-falso.js` no lugar do Firebase |
| `check-regras.mjs` | Testa `firestore.rules` no emulador |
| `workflows/check-pages.yml` | Roda os três em cada PR e na `main` |
| `workflows/launcher.yml` | Testa o launcher, gera e publica o instalador |
