# Como trabalhar no MesArcana

Este guia é para quem mexe no código. O mapa dos arquivos está em [docs/CODIGO.md](docs/CODIGO.md), e o funcionamento de cada parte do site, no [README](README.md).

## Antes de tudo

**A `main` é o site no ar.** O GitHub Pages publica cada mudança que chega nela, sem etapa intermediária. Por isso ninguém envia direto para a `main`: toda mudança passa por um pull request (PR).

O repositório é público. Não coloque nele senha, chave privada, endereço de webhook do Discord nem dado de jogador. A `apiKey` do Firebase que aparece em `index.html` e `fichas.html` é a configuração pública do site: quem protege os dados são as regras em `firestore.rules`.

## Uma mudança, do começo ao fim

1. Escolha uma tarefa em [Issues](https://github.com/MesArcana/MesArcana/issues) e avise nela que vai fazer.
2. Crie uma branch a partir da `main` atualizada:
   ```
   git switch main
   git pull
   git switch -c arena/corrige-regua
   ```
3. Faça a mudança e teste (veja abaixo).
4. Envie a branch e abra o PR. Escreva `Closes #12` na descrição para a tarefa 12 fechar no merge.
5. Espere a verificação **check** ficar verde e a revisão ser aprovada.
6. Depois do merge, confira o site no ar e apague a branch.

### Nome da branch

`parte/o-que-muda`, em letras minúsculas e sem acento. As partes são `arena`, `fichas`, `mesas`, `loja`, `mapas`, `launcher`, `regras` (Firestore) e `docs`. As branches `claude/...` são criadas pelo Claude e seguem o mesmo caminho.

Uma branch cuida de um assunto só e dura poucos dias. `arena.html` e `index.html` são arquivos muito grandes: se dois devs vão mexer no mesmo deles, combinem antes na issue.

### Mensagem do commit

A parte do site, dois-pontos e o que muda para quem usa. Exemplo: `Arena: o aviso de vitória não cai mais em cima dos dados`.

## Rodar no computador

O site não tem etapa de build. Precisa só de um servidor de arquivos, porque abrir o HTML com dois cliques não funciona direito:

```
python3 -m http.server 8000
```

Depois abra `http://localhost:8000`.

**Atenção:** o site aberto no seu computador usa o mesmo banco de dados do site no ar. Uma mesa criada ali aparece para todo mundo. Teste com mesas suas e apague no fim, ou use os testes automáticos, que têm um Firebase de mentira.

## Testes

Use Node 22. Na primeira vez:

```
npm install --no-save --no-package-lock playwright@1
npx playwright install chromium
```

| Comando | O que confere |
|---|---|
| `node .github/check-contas.mjs` | As contas da ficha: CA, PV, iniciativa, magia e ataques de personagens de exemplo. Não precisa de navegador |
| `node .github/check-pages.mjs` | As páginas abrem sem erro de script |
| `node .github/check-sessao.mjs` | Um Mestre e um jogador jogam uma sessão curta |
| `node .github/check-regras.mjs caminho/do/emulador.jar` | As regras do Firestore; precisa de Java. O endereço do emulador está em `.github/workflows/check-pages.yml` |
| `cd launcher && npm ci && npm test` | O launcher |

Os três primeiros rodam sozinhos em todo PR. O do launcher roda quando o PR mexe nele. Se um teste falhar, corrija a causa; não apague nem pule o teste.

## Cuidados que evitam quebrar o site

- **Mudou um `.js` ou `.css` carregado com `?v=`?** Aumente o número em todas as páginas que carregam o arquivo. O `magias.js` também é carregado por `consulta.js`. Sem isso, o navegador de quem já visitou o site pode usar a versão antiga.
- **Mudou `firestore.rules`?** O merge não publica as regras. Avise no PR: o dono do projeto precisa colar o arquivo no console do Firebase.
- **Não mude os códigos gravados nas fichas** (`key` das magias e buffs, código dos kits). Nome e frase podem mudar.
- **Ficha e mesa antigas precisam continuar abrindo.** Um campo novo tem de funcionar quando não existe.
- **O que é segredo do Mestre não vai para os jogadores.** Vida e CA dos inimigos, por exemplo, ficam só em `arenaV21/private`.
- **Passou a guardar um dado novo do jogador?** Atualize `privacidade.html`.
- **Conteúdo de livros:** o que está no SRD 5.1 entra com o crédito mantido. A exceção são as subclasses dos outros livros oficiais (`subclasses.js`), por decisão do dono do projeto: só nome e regra, resumidos com palavras próprias. Nunca copie texto de livro.
- **Mudou algo que se vê na tela?** Teste no computador e no celular, como Mestre e como jogador.

## Problema de segurança

Não abra uma issue pública nem use o botão **Reportar bug**, que também é aberto. Fale direto com o dono do projeto.
