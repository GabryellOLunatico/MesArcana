# MesArcana

Hub de RPG: mesas, fichas D&D 5e e arena de combate ao vivo. Site estático publicado no GitHub Pages.

Vai mexer no código? Comece por [CONTRIBUTING.md](CONTRIBUTING.md) (como trabalhar) e [docs/CODIGO.md](docs/CODIGO.md) (onde fica cada coisa).

## Publicar

O site fica em **https://mesarcana.github.io/MesArcana/**.

1. Em **Settings → Pages**: *Source* = **Deploy from a branch**, *Branch* = `main`, pasta `/ (root)`. Salve.
2. Os arquivos ficam na raiz do `main`: `index.html` (hub), `fichas.html`, `bestiario.html`, `arena.html`, `calculadora.js`, `homebrew.js`, `subclasses.js`, `monstros.js`, `danos.js`, `condicoes.js`, `ornamentos.css`, `ornamentos.js`, `celular.css`, `manifest.webmanifest`, `reportar.js`, `menu.js`, `instalar.js`, `consulta.js`, `combate.js`, `cura.js`, `campo.js`, `jogador.js`, `guia.js`, `livre.js`, `livre-editor.js`, `privacidade.html`, `404.html`, `sw.js`, `dados.js`, `racas.js`, `ferramentas.js`, `ataques.js`, `regras.js`, `magias.js`, `buffs.js`, `condicoes.js`, `animacoes.js`, `pistas.js`, `pistas.css`, `discord.js`, `painel-launcher.js`, `botoes.css`, `arena-estilo.css`, `entrar-launcher.html`, `.nojekyll` e a pasta `mar/`.

Para atualizar, abra um pull request: o que entra na `main` vai para o ar sozinho. O passo a passo está em [CONTRIBUTING.md](CONTRIBUTING.md).

## Sincronização online (Firebase)

Em `index.html`, procure `COLE_AQUI` (bloco `FIREBASE_CONFIG`) e cole a config do seu projeto Firebase.

No console do Firebase:
- **Authentication → Sign-in method**: ative *Anônimo* (convidados) e *Google* (login com Gmail; informe um e-mail de suporte).
- **Authentication → Settings → Authorized domains**: adicione `mesarcana.github.io`.
- **Firestore → Regras**: apague o que está lá e cole o conteúdo de [`firestore.rules`](firestore.rules). O GitHub não publica as regras sozinho: repita isso sempre que o arquivo mudar.

Sem a config do Firebase o site funciona normalmente, só que sem sincronização entre aparelhos e sem permissão de jogadores (tudo fica local).

## Registro com Google (Gmail)

O botão **Registrar no Site** abre o cadastro com a opção **Entrar com Google**. É opcional:

- Sem login, a pessoa joga como convidado (anônimo) e vê as mesas e a arena normalmente.
- Com login, as mesas ficam ligadas à conta e o Mestre pode mestrar de qualquer aparelho. Quem já tinha mesas como convidado mantém todas ao entrar.
- Navegadores embutidos (WhatsApp, Instagram, Facebook) costumam bloquear o login do Google. Nesse caso, abra o link no Chrome/Safari.

## Ficha livre (outros sistemas)

Em **Fichas → + Outro sistema**, a pessoa monta a ficha com blocos: atributo, teste, recurso, ataque, texto e lista. As contas usam os nomes dos blocos, como `10 + Agilidade` ou `1d8 + Força`; a divisão arredonda para baixo. Cada teste e ataque diz quantos d20 rola: com mais de um, fica o maior.

- `livre.js` tem o formato, as contas, os modelos e o que a arena recebe. `livre-editor.js` é a tela da página de fichas.
- **Na Arena** liga os blocos ao combate: vida, defesa, iniciativa, deslocamento, resistências e dificuldade das magias.
- O combate da arena continua sendo d20 contra a Defesa. Sistemas que não usam d20 podem ter a ficha, mas não o ataque automático.
- Os modelos são genéricos de propósito. Antes de pôr um com nome ou regra de um livro, confira a licença dele.

## Convite e guia

Cada conta tem até **3 mesas**. O Mestre pode deixar as três preparadas, mas só **uma sessão** fica aberta por vez: ao abrir outra, o site pergunta e encerra a anterior, sem perder o progresso. Para criar a quarta, é preciso excluir uma. Mesa encerrada sai da lista principal e fica no filtro **Encerradas** e na aba **Mestre**, pronta para abrir de novo. **Precisa das regras novas publicadas.**

**Convidar jogadores** oferece dois links. O que entra direto leva um código guardado em `mesas/{id}/convite/atual`, que só o Mestre lê; as regras do Firestore conferem o código. Trocar o link, recusar ou remover um jogador muda o código. Sem as regras novas publicadas, só funciona o convite com aprovação.

O guia da primeira sessão aparece para quem ainda não abriu nenhuma sessão, em `index.html` e, dentro da arena, em `guia.js`.

`.github/check-regras.mjs` testa `firestore.rules` no emulador oficial do Firestore.

## Pistas e quadro

O Mestre prepara cartas, bilhetes, fotos ou documentos em **Pistas** (botão 📜 da arena, cartão da mesa ou roteiro) e mostra a todos ou só a alguns jogadores. Cada um fica em `mesas/{id}/pistas/{pista}`; o campo `para` diz quem lê (`[]` só o Mestre, `['*']` todos, ou a lista de contas), e as regras do Firestore garantem isso. A imagem é reduzida para até 180 mil letras. Limite de 60 documentos por mesa.

O **Quadro** junta as pistas já mostradas. Todos da mesa podem mover, ligar e anotar. Ele fica em `mesas/{id}/quadro/atual`. A tela é `pistas.js`, com `pistas.css`. **Precisa das regras novas publicadas.**

## Discord

O Mestre cola o endereço de um webhook do Discord, e o navegador dele manda para o canal o começo e o fim da sessão, os combates, as rolagens à vista e as pistas mostradas a todos (`discord.js`). Só sai mensagem com a arena do Mestre aberta. O endereço permite escrever no canal, por isso fica em `mesas/{id}/anotacoesMestre/discord`, que só o Mestre lê. Nada disso precisa de servidor nem de regra nova.

## Combate rápido

`combate.js` carrega depois de `arena.html` e traz:

- **Magia em área** (só o Mestre): escolhe quem usa e a magia, toca no mapa e confirma. A arena acha os alvos, rola o teste de cada um e aplica o dano. As magias saem de `magias.js`: entram as que têm tamanho no alcance, como "45 m (raio de 6 m)", e um teste.
- **Desfazer e refazer** (só o Mestre): até 20 mudanças. Ficam na memória da arena aberta e somem ao recarregar a página ou trocar de mapa. No computador, Ctrl+Z e Ctrl+Y.
- **Régua e sinal** (todos): segurar o mapa e soltar mostra o lugar para a mesa; segurar e arrastar mede.

## Carta de dados

Hub, fichas e arena usam a mesma carta de dados, em `dados.js`: dados escolhidos (podem ser misturados, como 1d6 + 1d8; para tirar um, toque nele na linha de escolhidos ou use o botão direito), atributo, modificador e registro valem nas três páginas. Com login, ficam guardados por conta no aparelho; visitante guarda só na aba. As skins também são desenhadas por esse arquivo.

O efeito em volta do dado pode ser fogo, gelo, magia, raio, veneno, sombra, luz sagrada, natureza ou estrelas. Para criar outro, acrescente a função em `EFEITOS` e o nome em `skinEnums.effect`. O Criador de Skins leva uma cópia desse arquivo dentro dele: ao mudar o desenho aqui, atualize a cópia.

## Vitrine da loja

A aba **Mesas** mostra, acima da lista, até 6 dados publicados e ativos na Loja Arcana, com o nome e o preço de lá. Tocar no dado rola um D20 de brincadeira, que não entra no registro; tocar no nome abre a loja nele. Quem já tem um dado vê "Já é sua", e os que a pessoa não tem vêm primeiro. Sem dados na loja, ela mostra só os avisos.

Para corrigir o nome ou o preço de uma skin publicada, a conta dona do site toca em **Editar nome e preço**, na Loja Arcana ou em **Painel do site → Dados**. Quem tem acesso de criador vê **Publicar dados** no lugar do painel e edita só as próprias. Preço 0 deixa a skin gratuita para resgate, e quem já tem a skin continua com ela.

A cada 30 segundos, a vitrine troca entre a loja e um **aviso da comunidade**: loja, aviso, loja, próximo aviso. A troca espera se a pessoa está com o mouse ou o teclado ali, e **Parar troca** desliga.

- Só a conta dona do site vê **Painel do site → Avisos**, no menu do topo: criar, editar, ocultar e apagar. Os 5 mais novos aparecem na vitrine. O aviso pode levar uma imagem: o site a reduz antes de guardar, e ela abre grande no toque.
- Os avisos ficam em `public/data/avisos`. Para publicar, cole antes o `firestore.rules` deste repositório no console do Firebase.
- O primeiro aviso, do launcher, vem no próprio site (`AVISO_LAUNCHER`, em `index.html`) e aparece mesmo sem as regras novas. Editar ou ocultar grava uma cópia na nuvem, que passa a valer.

### Pedra da assinatura

A pedra no topo do hub traz as iniciais GDOF no alfabeto dos dragões. A imagem e as três animações, feitas pelo Gabryell, estão em `mar/runa/`: em repouso ela fica parada, acende quando o dono do site entra, vibra enquanto ele está online e apaga quando ele sai. Quem visita só baixa as animações (cerca de 1,5 MB) com ele online e a pedra à vista. Para saber disso, com o site à vista e a conta dona logada, ele grava a hora em `public/data/presenca/dono` a cada 5 minutos, e depois de 7 sem hora nova a pedra apaga. Todo visitante pode ler essa hora. Só funciona com o `firestore.rules` deste repositório publicado no console do Firebase.

### Jogadores online

O Mestre vê, em **Jogadores**, quem da mesa está online. O jogador aprovado vê o mesmo selo ao lado do nome do Mestre, no cartão da mesa.

- Cada conta com o hub ou a arena à vista grava a hora em `public/data/presenca/{uid}` a cada 5 minutos; depois de 7 sem hora nova, deixa de aparecer. As páginas de fichas e do bestiário não contam.
- Só quem entrou com o Google vê, uma pessoa por vez. Não existe lista de quem está online.
- Para se esconder, a pessoa toca no botão com o nome dela, no topo, e desmarca **Mostrar aos outros jogadores quando estou online**. Vale também para a pedra do dono do site.
- Só funciona com o `firestore.rules` deste repositório publicado no console do Firebase.

### Códigos de presente

Quem recebe um código toca em **Tenho um código**, na vitrine, ou abre a Loja Arcana, digita e ganha o dado em **Minhas skins**. É preciso entrar com o Google.

- Só a conta dona do site vê **Painel do site → Códigos de presente**, no menu do topo: escolhe um dado publicado, o começo do código (`LEGACY`, por exemplo) e quantas pessoas podem usar. O resto do código é sorteado, para ninguém adivinhar.
- Cada conta usa o mesmo código uma vez só. **Pausar** para de aceitar resgates; quem já ganhou continua com o dado.
- Para um dado só de presente, publique e toque em **Ocultar** em **Painel do site → Dados**: ele sai da loja, mas o código continua entregando.
- Ficam em `presentes/{codigo}`. Para funcionar, cole antes o `firestore.rules` deste repositório no console do Firebase.

## No celular

O `celular.css` ajusta hub, fichas e arena para tela pequena, em pé (até 650px de largura) e deitada (tela baixa com toque). Ele carrega por último e não muda o computador.

- A arena abre cobrindo a tela. O botão **☰**, dentro dela, mostra os botões da mesa: iniciar sessão, convidar, adicionar ficha e fechar.
- A fila de botões do Mestre desliza para o lado e inclui NPC e Cena. O mapa ocupa o espaço que sobra e a câmera vai até quem joga.
- O painel de ações começa curto; **Mais** mostra cura, descanso, respawn e outras ações. Ao atacar, a carta de dados não abre: toque no alvo e no botão grande.
- Com a arena aberta, a tela não apaga sozinha, nos navegadores que permitem. Se o Mestre troca de aplicativo, os jogadores são avisados e a jogada deles fica guardada até ele voltar.
- O botão **Baixar aplicativo** (`instalar.js`) aparece no hub só no celular. No Android, abre a instalação do navegador; no iPhone, mostra os passos (**Compartilhar → Adicionar à Tela de Início**), porque a Apple não deixa o site instalar sozinho. Dentro do WhatsApp, Instagram e parecidos, ensina a abrir no Chrome ou no Safari.
- O aplicativo é o próprio site: atualiza junto com o `main`. O `sw.js` não guarda arquivos, só mostra um aviso quando falta internet. Nome, cores e ícones ficam no `manifest.webmanifest` e em `mar/`.

## Onde ficam os atos e as Cenas

A mesa (`arenaV21/private`) guarda só a lista. Cada arquivo fica num documento que só o Mestre lê: `ato-{id}`, `atomapa-{id}` e `cena-{id}` (a imagem ou o vídeo da Cena).

- A arena pede esses arquivos ao painel por mensagem (`v18:atos`) e não sabe onde eles estão. No painel, `runActs` e `runScenes` são os únicos lugares que gravam e leem a biblioteca.
- Mesas antigas tinham a mídia das Cenas dentro delas. Ao abrir a arena do Mestre, cada mídia é gravada no seu arquivo e só depois sai da mesa.
- O que vai para a tela dos jogadores passa pela nuvem e tem limite: cerca de 525 KB por mapa e 640 KB por imagem ou vídeo de Cena.

## Launcher do Mestre

A pasta `launcher/` é um programa para Windows (Electron) que abre este mesmo site numa janela, com um painel de campanhas (`painel-launcher.js`). No navegador, nada disso aparece. Os jogadores continuam pelo site.

- **Dois modos por campanha:** na nuvem, como no site, ou na pasta do computador. `arenaV21/pasta` diz qual pasta é a da mesa; sem esse documento, tudo está na nuvem. **Guardar neste computador** copia e confere antes de trocar, e deixa a cópia antiga na nuvem. **Levar para a nuvem** faz o caminho de volta.
- **O que continua na nuvem:** o estado da mesa, o que está em cena, as jogadas e o chat. O limite de cada mapa e Cena em exibição é o mesmo do site.
- **Pasta:** `Documentos/MesArcana`, uma subpasta por campanha, com imagens e vídeos em arquivos comuns. Aberta no site ou em outro computador sem a pasta, a campanha avisa e não mexe nos atos.
- **Login:** o Google não aceita login em janela de programa. O launcher abre `entrar-launcher.html` no navegador, e a prova do login volta para `127.0.0.1` com um código que vale uma vez.
- **Segurança:** a página só alcança as funções de `launcher/preload.js`, e só a página principal do site pode chamá-las. `biblioteca.js` monta os caminhos e recusa qualquer nome ou tipo de arquivo que não seja do MesArcana.
- **Testar:** `cd launcher && npm ci && npm test`. Para abrir: `npm start`.
- **Publicar:** aumente `version` em `launcher/package.json`. No `main`, o GitHub gera o instalador no Windows e cria a publicação; o botão **Baixar launcher** (só no Windows) aponta para a última. O instalador ainda não tem assinatura, então o Windows avisa ao abrir.
- **Atualização obrigatória:** ao abrir, o launcher lê o `latest.yml` da última publicação. Com versão nova, ele baixa, confere o arquivo, instala e reabre antes de mostrar o site (`launcher/atualizar.js`). Nada é interrompido no meio da sessão. Se o GitHub não responder em 10 segundos, o site abre assim mesmo. Quem está na 0.1.1 recebe do site o pedido para baixar; a 0.1.0 precisa ser trocada à mão.
- **Quem publica, alcança:** toda publicação nova é instalada no computador dos Mestres. Só dê acesso de escrita ao repositório a quem você confia para isso.
- **Endereço do site:** fica em `SITE`, no `launcher/main.js`, e vai dentro do instalador. Se o site mudar de endereço, publique uma versão nova, e os launchers se atualizam sozinhos. A pasta das campanhas não muda.
- **`appId`:** ainda tem o nome da conta antiga de propósito. O Windows usa esse código para reconhecer o programa; se mudar, a versão nova entra como um segundo programa em vez de atualizar o que já existe.

## Quando o Mestre sai

As jogadas são resolvidas no aparelho do Mestre. Cada jogada fica em `arenaV21acoes/{uid}` até a arena dele resolver e salvar o resultado; só então sai da nuvem.

- No celular, ao trocar de aplicativo, a página grava `fora` em `arenaV21/public` e os jogadores veem o aviso. No computador, isso só acontece ao fechar a página.
- Se a internet do Mestre cai, o jogador recebe o aviso depois de 15 segundos sem resposta. Ele pode cancelar a jogada guardada.
- O estado da mesa guarda o código da última jogada de cada jogador (`feito`), para nenhuma valer duas vezes.
- Uma jogada guardada só vale se a vez ainda é a mesma e se tem até 6 horas.
- `node .github/check-sessao.mjs` joga uma sessão curta e confere tudo isso, com um Firebase de mentira.

## Privacidade e conta

`privacidade.html` diz o que o site guarda. Se passar a guardar algo novo, atualize a página. **Excluir minha conta** fica na janela do cadastro e apaga os dados e a conta Google do Firebase. Para apagar também as licenças de skin, publique o `firestore.rules` deste repositório.

## Aba Livros

`consulta.js` mostra magias, condições e ações em português, com base no SRD 5.1 (Creative Commons Attribution 4.0). Mantenha a citação da fonte. Não coloque links para cópias dos livros.

## Bestiário

`bestiario.html` mostra as 334 criaturas do SRD 5.1 em português e os monstros que o Mestre cria. Qualquer pessoa consulta; para criar é preciso entrar com o Google.

- As criaturas prontas e as contas ficam em `monstros.js`, que a página, a arena e o roteiro usam. O comentário no alto explica o formato.
- Cada criatura tem salvaguardas, perícias e os tipos de dano de que sofre metade, nada ou o dobro. Na arena, `danos.js` aplica isso em ataque, magia e magia em área. Em **Ficha**, aba **Habilidades**, o Mestre vê o quadro **Defesas** e muda o que quiser, também num personagem (Fúria, Draconato). Os jogadores não recebem essa lista.
- O dano extra de um ataque é rolado: `1d6 fogo` entra direto, e `2d8 veneno, CON 11, metade` pede um teste ao alvo.
- Os do Mestre ficam em `users/{uid}/bestiario/{id}`, com `json`, `name` e `updatedAt`. As regras atuais do Firestore já cobrem esse caminho.
- O hub manda os monstros do Mestre para a arena dele com `host:bestiario`. Eles aparecem primeiro em **Bestiário**, com modificadores, ataques e imagem. Os jogadores não recebem a lista nem as habilidades.
- No roteiro, o nome de um monstro (do SRD ou do Mestre) traz a ficha completa se o ND não for trocado.
- Os números são do SRD 5.1, com a licença Creative Commons Attribution 4.0. Mantenha o crédito.

## Ornamentos, animações e sons

As três páginas usam `ornamentos.css` (dourados e animações) e `ornamentos.js` (sons, faíscas e as animações da pedra no topo do hub). Os sons são gerados pelo navegador, sem arquivos de áudio.

- O botão **Som** no topo liga e desliga; a escolha fica salva no aparelho e vale para hub, fichas e arena. No celular, dentro da arena, o ajuste fica em **Ficha → Config.**, junto com o volume.
- Quem usa "reduzir movimento" no aparelho não vê as animações.
- Na arena, `animacoes.js` escolhe a animação pelo **nome do ataque**: "Machado grande", "Mordida", "Arco longo" e "Raio de gelo" têm desenhos diferentes. O elemento (fogo, gelo, veneno, radiante…) muda a cor e o impacto. Para um nome novo, acrescente a palavra em `FORMAS` ou `ELEMENTOS`.
- Na ficha, o botão **✦ Animação** de cada ataque (e de cada magia que rola ataque) troca a animação e o elemento por qualquer outro, com prévia. É só visual, e a mesa toda vê a escolha.

## Reportar bug

O botão **Reportar bug** no topo das três páginas (`reportar.js`) grava o relato em `artifacts/{appId}/public/data/bugs`, com a página, o aparelho e os últimos erros de script. É preciso estar com a conta Google.

- A leitura é aberta e o relato não leva nome, conta nem e-mail do jogador.
- No hub, o dono do site vê todos os relatos dentro da mesma janela e marca cada um como visto (selo dourado com um olho) ou resolvido (selo dourado com um D20).
- Os jogadores veem na mesma janela os relatos com selo e os que enviaram daquele aparelho.
- Só funciona depois de publicar o arquivo `firestore.rules` deste repositório em **Firestore → Regras**.

## Logo e imagens

O emblema do cabeçalho, o banner e o ícone da aba estão **embutidos dentro do `index.html`**: aparecem em qualquer hospedagem, mesmo se você subir só esse arquivo.

A pasta `mar/` tem `og.jpg`, a imagem de prévia ao colar o link no WhatsApp/Discord. Esses apps exigem endereço completo, por isso a tag `og:image` do `index.html` aponta para `https://mesarcana.github.io/MesArcana/mar/og.jpg`. Se o endereço do site mudar, atualize essa tag.

## Banco de dados dos jogadores

Quem entra com Google tem o **perfil, as fichas e as crônicas** salvos no Firestore, em `artifacts/{appId}/users/{uid}/`:

- `fichas/{id}` e `cronicas/{id}`: um documento por ficha/crônica (JSON), com data da última alteração.
- Documento `users/{uid}`: nome, papel (Mestre/Jogador), nome de Mestre e se a pessoa escondeu que está online (`escondeOnline`).

Como funciona:
- Salva sozinho (cerca de 1 segundo depois de editar) e atualiza os outros aparelhos da mesma conta em tempo real.
- Ao entrar num aparelho novo, as fichas da conta aparecem e a ficha padrão automática some.
- Os dados locais de convidado são levados para a conta no primeiro login.
- Ao **sair**, os dados da conta são apagados daquele aparelho (para não vazar num celular compartilhado). Eles continuam na nuvem. Antes de sair, o site confirma que tudo foi salvo.
- Convidados (sem login) ficam só no navegador, sem banco.
- Se o site mostrar "Sem permissão para salvar na nuvem", as regras acima ainda não foram publicadas.

## Indicador de nuvem (se os jogadores não veem a mesa)

No cabeçalho há um selo ☁ que mostra a conexão. Toque nele para ver o detalhe e forçar o reenvio das mesas pendentes.

| Selo | Significado | O que fazer |
|---|---|---|
| ☁ Online (verde) | Conectado: mesas e fichas sincronizam | Nada |
| ☁ Conectando… (amarelo) | Ainda entrando | Aguarde alguns segundos |
| ☁ Sem nuvem (amarelo) | O `FIREBASE_CONFIG` do `index.html` ainda tem `COLE_AQUI` | Cole a config do Firebase |
| ☁ Erro (vermelho) | Passe o mouse/toque: o motivo aparece (regras, login Anônimo desativado, domínio não autorizado, sem internet…) | Siga a mensagem |

O site só diz "Mesa publicada! Os jogadores já podem vê-la" quando a nuvem confirmou a gravação. Se a mesa foi criada sem conexão, ela fica salva no aparelho e é enviada sozinha quando a nuvem conectar.

## Permissão para jogar

Os jogadores veem as mesas na lista, mas **só entram na arena depois que o Mestre aprovar**:

1. O jogador toca em **🙋 Pedir para participar** (precisa ter cadastrado o nome).
2. O Mestre recebe um aviso e, no cartão da mesa, o botão **Jogadores (N novos)** abre a lista com **Aprovar**, **Recusar** e **Remover**.
3. Aprovado, o jogador vê **Entrar na Arena** e passa a receber a arena em tempo real. Se o Mestre o remover, ele sai da sessão na hora.

Valem as regras do banco acima, não só a tela: a arena fica num documento (`mesas/{id}/arena/atual`) que só o Mestre e os aprovados conseguem ler. O link de convite com a nuvem ativa não leva mais a arena junto; ele só aponta a mesa, e o jogador ainda precisa pedir. Jogadores veem o nome de quem pede; contas Google aparecem como verificadas.

## Imagem como mapa

Na arena, o Mestre toca em **Pôr mapa**, escolhe ou cola uma imagem e ajusta as casas. O site diminui a imagem para até 700 KB antes de salvar.

- A imagem não fica junto do estado da arena, que é gravado a cada jogada. A cópia do Mestre fica em `mesas/{id}/arenaV21/mapa` e a dos jogadores em `mesas/{id}/arena/mapa`, que só muda com a mesa em sessão. As regras atuais já cobrem os dois.
- Excluir a mesa apaga as duas. Com backup, a imagem vai para `users/{uid}/campanhasMapas/{id da mesa}` e volta na restauração.

## Atos (mapas em sequência)

Na arena, o Mestre toca em **Atos** e cria uma lista: cada ato tem nome, mapa e inimigos. Na sessão, **Próximo ato** leva a mesa toda. O mapa e os inimigos trocam; vida, condições, XP e fichas dos heróis ficam iguais.

- Para montar um ato antes, use **Preparar Sessão → Entrar na arena para montar → Atos → Montar este ato**. A sessão sempre abre no ato marcado com ★.
- Durante o combate não dá para trocar de ato.
- A lista de atos fica no estado do Mestre. Cada ato fica em `mesas/{id}/arenaV21/ato-{ato}` (mapa e inimigos) e `atomapa-{ato}` (imagem), que só o Mestre lê. As regras atuais já cobrem os dois. O limite é de 20 atos por mesa.
- Excluir a mesa apaga os atos. Com backup, eles vão para `users/{uid}/campanhasAtos` e voltam na restauração; o arquivo exportado também leva os atos e a imagem do mapa.

## Ponto de respawn

No painel de ações, o Mestre toca em **Ponto de respawn** e escolhe a casa onde as fichas surgem. Se ela estiver ocupada, a próxima ficha surge na casa livre mais próxima, sem atravessar barreiras. Vale na grade hexagonal e na quadrada.

- Cada ato guarda o seu ponto, e o grupo chega em volta dele ao trocar de ato. Sem ponto, tudo segue como antes.
- Só o Mestre vê a marca no mapa. Quem já está no mapa não sai do lugar.
- Trocar o mapa do ato por outro retira o ponto.

## Encerrar o turno na arena

Na vez de quem joga, o botão grande é sempre **Encerrar turno**. Ele só muda quando há um movimento, um ataque ou dados escolhidos esperando; aí o **Encerrar turno** aparece logo abaixo.

- Se ainda sobra ação, o site pergunta uma vez antes de encerrar.
- O Mestre pode **Passar a vez** de um jogador parado ou ausente.
- No combate, as casas aonde dá para andar têm borda verde, sem cobrir o mapa. Fora do combate nada fica marcado: pode andar para qualquer casa livre.

## De quem é a vez

No combate, quem está na vez tem uma moldura dourada com uma seta em cima, para o Mestre e para os jogadores. Cada participante mostra no mapa e no alto da tela o seu número na ordem da iniciativa.

- Na fila de bolhas, quem está na vez fica sempre na ponta direita, e o próximo logo à esquerda. A fila gira a cada turno; a ordem da iniciativa não muda. Se a vez é de alguém que o jogador não vê, a ponta mostra **?**.
- Com nomes repetidos, as mensagens dizem o número: "Vez de Goblin (nº 3)".
- Quem está oculto não tem número, e a moldura dele só aparece para o Mestre.
- No computador, a câmera vai até quem está na vez só se ele estiver fora da tela.

## Balões de fala

O que um jogador escreve no chat aparece também num balão em cima do personagem dele, na tela de todos, mesmo com o chat fechado.

- O balão acompanha o token e some sozinho: de 5 a 14 segundos, conforme o tamanho do texto. Cada personagem mostra até três; a conversa inteira continua no chat.
- Quem fala fora da parte do mapa que está na tela aparece na beirada, com o nome.
- As mensagens do Mestre e as particulares ficam só no chat. Quem abre a arena no meio da sessão não vê balões das mensagens antigas.

## Editar pelo token

O Mestre toca num token do mapa e aparece um botão em cima dele: **Editar**, nos inimigos e NPCs, abre o painel de edição; **Perfil**, nos personagens dos jogadores, abre o perfil, porque só o dono muda a própria ficha. Outro toque no mapa, ou no mesmo token, tira o botão. Os jogadores não veem.

## Curar e descanso na arena

No painel de ações, o Mestre tem **Curar** (escolhe o herói e quantos PV voltam, também em combate) e **Descanso** (curto ou longo, para o grupo todo, fora de combate).

- O descanso usa os percentuais de **Configurar cura da mesa ativa**. Sem essa configuração, o curto devolve 50% da vida que falta e o longo, 100%. Os dois tiram as condições.
- Quem tem magia de cura na ficha também cura, sem o Mestre digitar nada: veja **Magias de cura**, logo abaixo.
- Quem caiu com 0 PV se levanta ao ser curado. Quem morreu não volta.
- Vale para o personagem na arena; a vida escrita na ficha não muda.

### Magias de cura

As magias marcadas como cura na ficha aparecem no painel de ações, embaixo dos ataques, e na aba Magias. O código fica em `cura.js`, que precisa ir junto na raiz do `main`.

- A pessoa escolhe o espaço de magia e quem recebe. Na mesa online, a tela do Mestre confere, rola os dados e devolve a vida.
- A Arena confere alcance, barreira, ação ou ação bônus e quantas pessoas a magia cura. Magia que leva minutos só funciona fora do combate.
- Quem está com 0 PV se levanta. Quem morreu, morto-vivo e constructo não são curados.
- A Arena conta só os espaços gastos em **cura**. O **Descanso longo** devolve todos; o curto, só os do pacto do Bruxo. Espaço gasto em outra magia continua por conta da mesa.
- Vitalidade falsa dá vida extra, que a Arena ainda não tem: ela fica só na ficha.

## Raças

A lista de raças, com bônus e deslocamento, fica em `regras.js`. Os traços de cada raça ficam em `racas.js`, que precisa ir junto na raiz do `main`. As frases são curtas de propósito.

### Mordida do Dhampir

O Dhampir entra na Arena com a **Mordida de vampiro** (1d4 + CON). Se a ficha já tem um ataque com "mordida" ou "presas" no nome, vale o dele.

- No campo de ataques, o jogador escolhe antes de morder: **Curar** o dano causado, **Somar no próximo ataque ou teste** ou **Não sugar**. A escolha vai junto com a jogada.
- Os usos são iguais à proficiência e voltam no **Descanso longo** da Arena. Com a vida cheia, curar não gasta uso.
- Morto-vivo e constructo não têm sangue: a mordida só causa dano. A Arena sabe pelo tipo da criatura (bestiário) ou pelo que está escrito na raça ou classe do token.
- O bônus guardado soma no próximo ataque ou teste pedido pelo Mestre, não em resistência, e some depois.
- Com metade da vida ou menos, a mordida tem vantagem.

## Multiclasse

Em `fichas.html`, o campo **+ Outra classe** (opcional) soma uma segunda classe (ou mais). A ficha segue o Livro do Jogador de 2014: proficiência pelo nível total, PV e dados de vida por classe, espaços de magia somados e o pacto do Bruxo à parte. Salvaguardas vêm só da primeira classe. Quem não tem o atributo 13 vê um aviso, mas pode continuar se o Mestre deixar.

Os espaços de magia aparecem embaixo da classe, também para quem tem uma classe só. PV e CA guardados nunca mudam sozinhos: quando diferem da conta, a ficha mostra o número esperado com um botão para usar. A conta da CA supõe a armadura inicial da classe, sem escudo, e soma a raça e a defesa sem armadura de Bárbaro e Monge. Os ataques prontos acompanham nível e atributos; os que a pessoa editou não mudam.

Na ficha gravada, `className` é a primeira classe, `level` é o nível **total** e `multi.list` guarda as outras classes com o nível de cada uma. Os requisitos e o que cada classe dá ficam na lista `classes` de `fichas.html`; os kits liberados pela segunda classe ficam em `multiclasse`, em `ferramentas.js`.

## Subclasses

Em `fichas.html`, o campo **Subclasse** abre no nível em que a classe escolhe a dela, e cada classe da multiclasse tem o seu. Um cartão mostra o que a pessoa já faz, o que vem depois e as magias da subclasse, com um botão para pôr na ficha.

- A lista fica em `subclasses.js`, que precisa ir junto na raiz do `main`. A escolha é gravada em `multi.sub`, pelo código, que não pode mudar.
- São as 40 do Livro do Jogador de 2014 e as 78 dos suplementos, com as 4 do Artífice. O livro de cada uma aparece no título do grupo. As 12 do grupo **Livres** vêm do SRD 5.1: mantenha o crédito. As outras não são conteúdo livre, e o dono do projeto decidiu usar nome e regra com resumo próprio. Não copie frase de livro. Se a Wizards pedir a retirada, apague as entradas do grupo: a ficha que usava uma delas continua abrindo.
- Magia que a subclasse dá e que não está no SRD fica só no nome, em `fora`.
- Cavaleiro Arcano e Trapaceiro Arcano ligam os espaços de magia (`multi.arcane`). A ficha antiga que marcava **Sou Cavaleiro Arcano** já abre com a subclasse escolhida.
- A ficha e a Arena já contam o crítico do Campeão, a vida e a CA da Linhagem Dracônica, a cura a mais do Domínio da Vida, as curas da Mão Aberta e do Círculo dos Sonhos, as curas do Patrono Celestial, a Cura completa do Alquimista, o Ataque Extra da Bravura, das Espadas, da Lâmina Cantante, do Armeiro e do Ferreiro de Batalha, a iniciativa de quem soma outro atributo nela, e as armas marciais de Bravura, Guerra, Tempestade, Morte, Crepúsculo, Lâmina Maldita e Ferreiro de Batalha. O resto é texto, para combinar com o Mestre.

## Homebrews oficiais

Em `fichas.html`, o campo **Homebrew** fica separado do campo **Classe** e lista as classes criadas pelo MesArcana. Escolher um homebrew troca a primeira classe; escolher **Nenhum** volta para a classe do livro. Eles também aparecem em **+ Outra classe**, marcados como homebrew. O sorteio de ficha usa só as classes do livro.

A lista fica em `homebrew.js`, que precisa ir junto na raiz do `main`. Cada homebrew é uma entrada só, com contas, armas, buffs, curas e o texto de cada nível. Só entra conteúdo próprio do MesArcana.

O **Artífice** também é uma entrada de `homebrew.js`, com `livro: true`: aparece no campo **Classe**, junto das outras classes de livro. Ele não está no SRD 5.1, então os textos são resumos próprios, e as magias dele são só as que já existem em `magias.js` (letra `a`).

O **Cozinheiro** é o primeiro: cura com Petisco e Panelada (usos por descanso longo, contados na Arena), dá buffs com os pratos e tem Ataque Extra no nível 5. O que a Arena não faz sozinha diz "Avise o Mestre" ou "Anote na ficha".

## Ataques, habilidades e talentos

Em `fichas.html`, a aba **Ataques** tem ataques prontos: primeiro os da classe, depois todas as armas e magias em que se rola ataque. Um toque põe o ataque na ficha e nas ações da Arena. A pessoa também pode criar o dela, e **Rolar ataque** mostra o número para acertar e o dano. As armas, as contas e a leitura do texto antigo ficam em `ataques.js`, que precisa ir junto na raiz do `main`.

- Na ficha gravada, os ataques ficam em `attackList`. Ficha antiga não tem esse campo: os ataques saem do texto livre (`attacks`), que continua guardado.
- O dano pode ser escrito como `1d8+3` ou `1d8 cortante`. Nome comum também vale no texto: "Faca" vira Adaga, "Espadão" vira Espada grande (`APELIDOS`).
- Ataque escrito em Habilidades, Talentos ou Inventário não vira ataque sozinho. A ficha reconhece e oferece um botão para pôr na lista. Cura, bônus e magia com salvaguarda ficam de fora.
- **Habilidades** é o campo `features` de sempre; **Talentos** é o campo `feats` e **Magias** é o campo `spells`. Ficha antiga não tem os dois últimos: abre com eles vazios. Os três são texto livre.
- Na Arena, os ataques entram com o personagem. Se a ficha mudar depois, o personagem recebe a mudança sozinho quando o jogador e o Mestre estão com a mesa aberta. No personagem de um jogador, o Mestre não cria nem muda ataque, magia ou habilidade: muda só a vida, os buffs e as condições. O ataque que ele tinha criado antes continua, e ele pode tirar; com nome igual, vale a ficha. Nos personagens do Mestre e nos inimigos ele muda tudo.
- Os jogadores veem o total para acertar e o dano. A CA e a vida do inimigo ficam só com o Mestre.

## Magias

A aba **Magias** da ficha funciona como a de ataques: a pessoa escolhe magias prontas ou cria a dela, com tempo de conjuração, alcance, duração, concentração, ritual, componentes, teste, dano e o que ela faz. As prontas ficam em `magias.js`, que precisa ir junto na raiz do `main`.

- Na ficha, as magias ficam em `spellList`. A magia pronta grava só o código (`key`) e o que o jogador mudou nela. Pode mudar nome e frase em `magias.js`, mas não o código.
- O texto livre de antes (`spells`) continua guardado, como anotações. A ficha reconhece as magias escritas nele e oferece botões para pôr na lista.
- Na Arena, a aba Magias mostra tudo de cada magia. A magia em que se rola ataque aparece também no campo de ações. A que pede salvaguarda mostra o número que o alvo precisa tirar; a Arena não rola essa salvaguarda sozinha.
- Os números vêm do System Reference Document 5.1 (SRD 5.1), de Wizards of the Coast LLC, disponível em https://dnd.wizards.com/resources/systems-reference-document, com a licença Creative Commons Attribution 4.0 (https://creativecommons.org/licenses/by/4.0/legalcode), traduzidos e resumidos. O crédito aparece nas abas Magias e Buffs e precisa continuar lá. É a 5ª edição de 2014, a mesma do resto do site.
- Cinco magias do Livro do Jogador não estão no SRD: chicote de espinhos, orbe cromático, raio adoecente, raio de bruxa e bruxaria. As outras magias do livro que não estão no SRD ficaram de fora; o jogador pode criar a dele.

## Buffs

A aba **Buffs** da ficha segue o mesmo jeito: buffs prontos da classe, **Criar o meu buff** e um guia curto. Os prontos ficam em `buffs.js`, que também precisa ir na raiz do `main`.

- Na ficha, ficam em `buffList`. O texto livre de antes (`buffs`) continua guardado, como anotações.
- O buff pronto segue a regra do livro, com dado, vantagem e o que mais ele muda. As regras ficam em `condicoes.js`, com a mesma chave de `buffs.js`. O buff que o jogador cria muda uma coisa só: acerto, CA ou dano, por até 20 turnos.
- As condições do livro (Caído, Envenenado, Paralisado e as outras) também ficam em `condicoes.js` e valem no ataque, na resistência, no movimento e nas ações. Na Arena, o Mestre põe uma em **Ficha**, aba **Buffs**, e um aviso com o nome da condição também vale.
- Na Arena, o jogador usa os buffs dele na aba Buffs, na vez dele. Cada um gasta ação, ação bônus, reação ou nada, e a reação vale fora da vez. Quem aplica é a tela do Mestre, como nos ataques.

## Editar o que já vem pronto

O botão **✎ Editar** de um ataque, magia ou buff pronto cria outro, com "(meu)" ou "(minha)" no nome, para o jogador mudar. O pronto fica como estava. Só o dono muda a própria ficha: vida, buffs e o que o Mestre mexe durante o jogo ficam no personagem da Arena e não voltam para a ficha.

## A ficha dentro da Arena

O personagem da Arena é ligado à ficha do jogador. As abas **Classe**, **Raça**, **Talentos**, **Habilidades**, **Magias**, **Ataques**, **Buffs** e **Mochila** mostram o que está na ficha, sem escrever de novo.

- Toda conta do jogo fica em `calculadora.js`: painel, ficha, Arena e bestiário mandam os números e recebem o resultado. Ela carrega antes dos outros arquivos e também precisa ir na raiz do `main`. Os arquivos de regras dizem qual conta cada classe, magia ou condição usa. Conta nova entra na calculadora, com um caso em `.github/check-contas.mjs`, que avisa quando uma conta conhecida do jogo é escrita em outro arquivo.
- As classes, raças, perícias, kits e contas ficam em `regras.js`, usado por `fichas.html` e por `arena.html`, para os números serem sempre os mesmos.
- A Especialização fica em `sheet.expertise` (chaves das perícias e `thieves` para as Ferramentas de Ladrão). As perícias que cada classe pode escolher ficam em `PERICIAS`, em `regras.js`, e as armas que cada classe treina em `TREINO`, em `ataques.js`.
- O jogador lê da própria ficha. **Escrever** ou **Mudar**, dentro da Arena, grava na ficha dele.
- O Mestre lê a cópia que veio com o personagem (`ficha32`, só em `arenaV21/private`). Ela muda sozinha quando o jogador e o Mestre estão com a mesa aberta. Os outros jogadores não recebem os textos.
- Da ficha também vêm nome, raça, classe, nível, atributos, CA, vida máxima, deslocamento e proficiências, que valem nos testes da Arena. A vida atual e o XP da Arena não são trocados.
- A Arena recebe até 18 mil letras por ficha; se passar, o fim do inventário é cortado primeiro. A ficha guardada continua inteira.

## Kits e ferramentas

A lista de kits e ferramentas, com as frases, e o que cada raça dá ficam em `ferramentas.js`, que também precisa ir junto na raiz do `main`. O código de cada item é gravado nas fichas dos jogadores: mude o nome ou a frase, mas não o código.

Cada kit só entra na ficha de quem pode ter: pela classe, pela raça, pelo antecedente ou por uma perícia que combina. As listas ficam no fim de `ferramentas.js`. O antecedente é reconhecido pelo nome digitado (as sugestões aparecem no campo). O resto fica em "Ver kits bloqueados", com quem pode usar e o botão **O Mestre liberou**, para talentos, treino, subclasse ou antecedentes de outros livros.
