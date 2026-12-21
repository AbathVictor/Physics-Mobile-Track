# Videoanálise Móvel (Physics-Mobile-Track)

Contexto para o Claude Code. Leia antes de mexer neste repositório.

## O que é

Um aplicativo web (`index.html` com módulos JavaScript em `js/`) de vídeo-análise quadro a quadro no celular, inspirado no
[Tracker](https://github.com/OpenSourcePhysics/tracker) do Open Source Physics, para as atividades experimentais
de Física Básica (sistema massa-mola, pêndulo). O usuário grava o vídeo no próprio celular, define o intervalo,
calibra a escala e os eixos, informa as massas, marca a posição de cada objeto (à mão ou com rastreamento
automático; até 10 massas e centros de massa formados pelas massas que ele escolher) e exporta t, x, y para analisar no [Laboratório de Oscilações](https://abathvictor.github.io/Physics_artifacts/laboratorio-oscilacoes/OscLab.html), numa planilha ou em Python.

- Público: usuários com celular **Android e Chrome**. iOS ainda não é alvo.
- Tudo roda no navegador; o vídeo nunca sai do aparelho. Nada para instalar (instalar como app pelo Chrome é
  opcional; o app instalado abre sempre deitado e em tela cheia). Por hora, só com o celular deitado.
- Funciona **sem internet** depois de aberto: o usuário abre o link uma vez com conexão e o aplicativo continua
  funcionando em modo avião, e até recarrega sem conexão (service worker, `sw.js`).
- Repositório `AbathVictor/Physics-Mobile-Track`, publicado pelo GitHub Pages em
  `https://abathvictor.github.io/Physics-Mobile-Track/`. Até 22/11/2026 era a pasta `Tracker-mobile/` do repositório
  `Physics_artifacts` (ver **Publicação e licença**).

## Como trabalhar com o autor

- Converse em **português do Brasil**. Na interface, números com **vírgula decimal** (`Intl.NumberFormat("pt-BR")`);
  comentários do código também em português.
- **Funcionalidades grandes: proponha o plano e espere o autor decidir antes de escrever código.** É assim que ele
  prefere trabalhar. Correções e ajustes pequenos podem ir direto.
- O autor testa no próprio celular Android. Diga claramente o que você conseguiu verificar no computador e o que
  só dá para confirmar no aparelho (sensação do toque, desempenho, janela de download).
- Rode os testes (seção **Testes**) antes de cada commit que mexa no aplicativo (`index.html`, `js/`, `css/`).
- Textos da interface: curtos, diretos, escritos para o usuário; mensagens de erro dizem o que aconteceu e como resolver.
- Nomes (decisão do autor em 22/11/2026): para o usuário e na interface, **aplicativo**; no texto técnico, **aplicação
  web** ou **aplicativo web**. Nunca "página" para o produto; "página" só para o documento HTML (rolar a página)
  e para as páginas dentro da gaveta ≡ (Diagnóstico, Ajuda, Sobre). Quem usa o aplicativo é o **usuário** (pode ser
  qualquer um), nunca "aluno", em todo texto: interface, comentários, HandOff, testes (em inglês, *user*, nunca
  *student*). Decisão do autor em 22/11/2026.
- Comentários do código (base do manual técnico): cada arquivo de `js/` começa com um bloco `/** @file … */` que
  diz o que o módulo faz, e cada função do módulo tem um bloco JSDoc em português logo acima: a primeira frase, com
  o verbo no presente, diz o que a função faz; depois vêm os detalhes, as decisões e a data dos pedidos do autor;
  um `@param {tipo} nome Descrição.` para cada parâmetro (opcional entre colchetes, com o padrão: `[nome=1]`) e
  `@returns {tipo} …` quando o valor é usado. Comentários de linha (`//`) ficam para trechos dentro das funções.
  O `tests/test_comentarios.mjs` confere o padrão; rode-o junto com os outros testes. Ele confere só a forma (bloco
  presente, um `@param` por parâmetro), não se o texto ainda está certo: ao mudar o que uma função faz, atualize o
  bloco dela no mesmo commit.

## Publicação e licença

Decidido pelo autor em 22/11/2026, ao tornar o aplicativo público (antes, era só para as turmas do autor):
- **Repositório próprio**: `AbathVictor/Physics-Mobile-Track`, na conta pessoal do autor, criado com o histórico da
  pasta `Tracker-mobile/` do `Physics_artifacts` (`git subtree split`). "Tracker" não entra no nome (o projeto não
  tem vínculo com o Tracker). O produto continua **Videoanálise Móvel** (o autor pode rebatizá-lo depois).
- **Endereço**: `https://abathvictor.github.io/Physics-Mobile-Track/` (o caminho distingue maiúsculas: em
  minúsculas dá 404; divulgue o link, não peça para digitar), a mesma origem do endereço antigo: as
  marcações salvas no navegador continuam valendo (armadilha 26). O endereço antigo só redireciona para o novo.
- **Licenças**: código em **AGPL-3.0-or-later** (`LICENSE`; linha `SPDX-License-Identifier` no começo de cada
  arquivo de código, conferida pelo `test_comentarios.mjs`); documentação (README, CHANGELOG, este HandOff e os
  manuais) em **CC BY-SA 4.0** (`LICENSE-docs.md`). A tela **Sobre** (gaveta ≡) mostra a licença e um link visível
  para o código-fonte.
- **Terceiros**: o `NOTICE` lista o mp4box.js 0.5.4 (BSD-3-Clause, aviso em `vendor/mp4box.LICENSE.txt`) e as IBM
  Plex (OFL, `fonts/OFL.txt`). Um componente de terceiros novo entra no `NOTICE`, com o aviso de licença junto do
  arquivo, e na tela Sobre.
- **Autoria**: Victor Abath da Silva, único autor e titular, sem afiliação institucional (as cores da UFRRJ, quando
  vierem, são homenagem, não vínculo). Citação "Silva, V. A." (`CITATION.cff` e `.zenodo.json`; ORCID 0000-0001-9818-0748). O Claude não entra
  nos metadados; o README tem a seção "AI-assisted development": concepção, modelagem física, equações, decisões e
  validação são do autor, que dirige o desenvolvimento.
- **Idiomas**: README, CHANGELOG, NOTICE e CITATION em inglês; interface, comentários e este HandOff em português.
  Toda mudança notável entra no `CHANGELOG.md` (seção Unreleased).
- **Zenodo e DOI** (decisão do autor em 09/12/2026, antes era só na v1.0): primeira release **v0.1.0**, com DOI, como
  registro datado de autoria. O `.zenodo.json` manda no Zenodo (ele ignora o `CITATION.cff` quando os dois existem):
  mudou um, mude o outro. v0.1.0 publicada em 09/12/2026: DOI da versão 10.5281/zenodo.25021218, DOI conceitual (todas
  as versões, no selo do README e no `doi` do `CITATION.cff`) 10.5281/zenodo.25021217. A cada release: `version`,
  `date-released` e o DOI da versão no `CITATION.cff`, e a seção nova no CHANGELOG.
- **V1 (1.0.0) publicada em 21/12/2026**, com a confirmação do autor: tag `v1.0.0`, release "V1.0.0" no GitHub
  (notas tiradas do CHANGELOG) e DOI da versão **10.5281/zenodo.25492442**, gerado pela integração do Zenodo com o
  GitHub (a release publicada dispara o arquivamento; o DOI só existe depois, por isso entra no `CITATION.cff` num
  commit seguinte). Textos do aplicativo mantidos como estavam (decisão do autor). O teste da câmera lenta no celular
  (fase 1) continua pendente.
- **Manual do usuário** (decisões do autor em 21/12/2026): `docs/manual.md`, em pt-BR, para qualquer usuário (sem
  supor que conheça o Tracker): tutorial com o vídeo de exemplo, referência de cada etapa e ferramenta, grandezas com
  as fórmulas, estrutura do CSV e perguntas frequentes. Licença CC BY-SA (LICENSE-docs.md). A página Sobre do
  aplicativo tem o link para ele no GitHub. Identidade editorial com as cores da UFRRJ, homenagem do autor à
  universidade, sem logotipo nem sugestão de vínculo: como o GitHub não aceita CSS no Markdown, ela fica na capa
  (`docs/img/manual/capa.svg`) e nos selos numerados das figuras (azul #284b8c com borda amarela #ffcc29). As figuras
  são geradas por `tests/gerar_capturas.py` (o autor pode trocá-las depois por fotos "mais orgânicas"); legenda
  "*Figura N.*" e lista numerada com os mesmos números dos selos. Ao mudar a tela ou os textos do aplicativo, gere as
  figuras de novo e confira o manual. Outros idiomas só depois de o pt-BR estar fechado.
- **Fora por ora**: manual técnico, CONTRIBUTING e código de conduta. Divulgação só para usuários próximos e colegas,
  sem artigo.

## Especificação decidida (não mude sem combinar)

| Tema | Decisão |
| --- | --- |
| Plataforma | Android + Chrome primeiro; iOS fica para depois |
| Forma | Página nesta pasta em **módulos JavaScript nativos, sem passo de montagem** (sem Node/npm para publicar): edita e publica. Decidido em 14/11/2026, substituiu o arquivo único (que existia só por causa do artefato do claude.ai, hoje obsoleto) |
| Sem internet | uma vez aberto, o aplicativo **não pode perder nenhuma função sem conexão** (modo avião). Nada é carregado de fora: `mp4box.js` e as fontes são cópias locais; todos os módulos são importados no início (sem `import()` tardio); o `sw.js` guarda tudo para recarregar sem conexão |
| Compatibilidade com o Tracker | princípio permanente: a versão móvel e o Tracker de computador **devem conversar sempre**. Os formatos e o modelo de dados seguem os do Tracker (objetos como os *point mass* dele, coordenadas em pixels da imagem, eixos, fita de calibração, intervalo do clipe), para que no futuro um trabalho feito no celular abra no Tracker e vice-versa (arquivo `.trk`) |
| Várias massas | até **10 massas** no mesmo vídeo (massa A a massa J, cores do Tracker em A a D) e **centros de massa** (cm A a cm J), como o `CenterOfMass` do Tracker: cada um **nasce vazio** e é formado pelas massas que o usuário escolher (nunca entram sozinhas; pedido do autor), e pode haver vários, cada um com as suas massas. Posição: média das posições ponderada pelas massas, calculada em pixels, só nos quadros em que todas as massas do sistema têm ponto. A escolha das massas fica logo abaixo dos botões dos objetos, quando o cm está ativo (no Tracker é a janela `CenterOfMassInspector`). Todos na cor verde do Tracker; o nome os distingue. Feito em 14/11/2026. Falta rastrear todas numa passada só de decodificação. Desde 22/11/2026 (pedido do autor), **a última massa também pode ser excluída** (✕ do passo 5): sem massas, Marcar ponto e Rastrear ficam sem efeito e os avisos mandam criar uma em "+ massa"; os cm ficam, vazios; sem objeto nenhum, `objAtivo()` é `null`. O salvamento guarda e reabre a lista vazia como está (só um vídeo novo começa com a massa A) |
| Cores das massas | A a D com as cores do Tracker; E a J escolhidas para não confundir (E azul `#1791cf` e J framboesa `#c2185b`, longe do âmbar da mira). O usuário pode **trocar a cor de cada massa** tocando na bolinha dela no passo 5 (pedido do autor); a cor trocada vai no salvamento |
| Cores e temas | tokens combinados com o autor em 14/11/2026 (tabela em `css/app.css`): fundo `#F5F6F8`/`#121619`, cartões `#FFFFFF`/`#1A1F24`, texto `#1F2933`/`#E6EAEE`, texto secundário `#52606D`/`#9AA5B1`, bordas `#DDE1E6`/`#2E363E`, botão principal `#0F766E` (texto branco) / `#2DD4BF` (texto `#06201D`), botão suave `#E6F2F1`/`#0F766E` e `#17302E`/`#5EEAD4`, âmbar `#D97706`/`#F59E0B`, área do vídeo `#1E2228`/`#0B0D10`. Tema automático (segue o sistema) ou escolhido à mão, guardado em `localStorage` (`va-tema`) fora do salvamento por vídeo. **Âmbar só** na mira (anel com contorno escuro), no indicador do quadro atual e nas alças do intervalo, nunca em botão de texto. Cor de objeto só em bolinha ou borda (o botão Marcar ponto é verde-petróleo, com a bolinha da massa ativa); objeto ativo com fundo suave e borda. Marcas e pontos com contorno fino (escuro no claro, claro no escuro); pontos fora do intervalo ou futuros (depois do quadro atual) na cor de borda, no vídeo e no gráfico. Todo texto com contraste ≥ 4,5:1 (conferido pelo `test_tema.py`) |
| Sem escala | como no Tracker, **1 px = 1 u.a.** (unidade arbitrária), a partir da origem dos eixos. A tabela, o gráfico e o CSV funcionam sem escala; digitar a distância real converte tudo na hora (os pontos ficam sempre em pixels) |
| Massas sem valor | **nenhuma** informada: massas iguais, 1 u.a. cada (a massa padrão do Tracker é 1). **Todas**: valores reais, numa unidade só para todas (g ou kg), como no Tracker. **Só parte**: o centro de massa fica sem posição, com o aviso **"massa B faltante"** (texto pedido pelo autor) |
| Tabela e gráfico | de **um objeto por vez**, o ativo, como no Tracker (uma tabela por trilha). Copiar e CSV levam todos os objetos com pontos. **Colunas da tabela** (decisões do autor em 23/11/2026): **n** (o quadro, com nome curto para ocupar menos espaço) e **t sempre**, fora da conta, e **até 4** das 9 grandezas. A **grandeza do gráfico sempre entra**, e as escolhidas pelo usuário (`S.colunas`, por padrão x e y, no salvamento do vídeo) completam até 4. O botão **colunas ▾**, acima da tabela, abre uma lista com grupos e caixas de marcar (Posição, Velocidade, Aceleração; desde 28/11/2026, antes uma grade de botões), com a do gráfico marcada e travada ("no gráfico") e as outras sem efeito quando já há 4. Células sem valor (v e a nas pontas) ficam vazias, como no Tracker. Posições com as casas da escala; velocidade e aceleração com 4 algarismos significativos do maior valor da coluna. **Números longos** (decisão do autor em 06/12/2026): um valor com **mais de 6 algarismos, contando as casas decimais**, vai para a forma curta, com até 6 algarismos na mantissa (`4,12346·10⁶`, `1,23·10⁻⁵`; `fmtCurto` em `util.js`), cada célula por si; vale na tabela, nas coordenadas do ponto atual e no valor abaixo de cada função do passo Definir. O tempo t fica sempre com 4 casas, e o CSV, o copiar e a calibração ficam com o número inteiro. As casas das grandezas sem escala vão **até 20** (antes, 6 na tabela e 8 no CSV): um valor muito pequeno (1·10⁻⁹, de uma grandeza definida) virava zero. Na **escala do gráfico**, se algum número passa de 6 algarismos, todos (menos o zero) usam a mesma potência de 10, a do maior, com as casas que o passo pede (`0 · 0,5·10⁶ · 1,0·10⁶`; `rotulosEscala`); a margem da esquerda cresce com a largura desses números (no mínimo 58 px), para não ficarem sob o botão do nome do eixo, e na imagem empilhada é a maior de todos os gráficos. As marcas da escala são contadas pelo índice (no máximo 100), e uma faixa abaixo da precisão dos números (1e−9 do maior) conta como constante: valores grandes que só diferem no último algarismo travavam o aplicativo num laço sem fim (revisão de 06/12/2026). Cada célula leva o nome da coluna (`data-c`), que os testes usam |
| Gráfico como imagem | pedido do autor em 05/12/2026, no menu de exportação: **Exportar gráfico** no passo 7 (ao lado de Exportar CSV) e **"Exportar o gráfico como imagem"** no grupo Dados da gaveta ≡ (`exportarGrafico` em `dados.js`). PNG de 1920 × 1200 px (640 × 400 de desenho em escala 3), com as mesmas curvas da tela (a grandeza e os objetos comparados, `desenharCurvas`, que também desenha o gráfico da tela), um título com os objetos (o ativo primeiro) e a grandeza, **todos os pontos como passados e sem o anel do quadro atual**, sempre **no tema claro** (para relatórios e impressão; o tema da tela não muda). Nome `<vídeo>_grafico_<grandeza>.png`. O salvamento do GitHub Pages (`S.dl`, `main.js`) aceita um Blob além de texto. **Personalizada** (etapa E3, decisões do autor em 05/12/2026): a área **Imagem do gráfico** do passo 7 (acima do botão Exportar gráfico) escolhe as **grandezas do eixo vertical** (uma ou várias, até 6, em caixas, como o "o que exportar" do CSV), o **eixo horizontal** (t ou qualquer grandeza) e os **objetos**; cada lista começa por **"como na tela"**, o padrão (`S.gf`: `ys` vazio, `x` "" e `objs` null seguem o gráfico da tela; vai no salvamento, campo opcional `gf`). Com várias grandezas, **empilhadas** (o padrão: uma imagem, um gráfico de 230 px de desenho por grandeza, com a mesma faixa do eixo horizontal e as mesmas margens, e o nome do eixo horizontal só no de baixo; 1920 × (26 + 230·n)·3 px) ou **um arquivo cada** (1920 × 1200 cada, salvos um depois do outro). Grandezas sem pontos ficam de fora, com aviso. Nome `<vídeo>_grafico_<grandezas separadas por ->[_<horizontal>].png`. A gaveta ≡ exporta com a mesma escolha. Mudar a escolha não muda o gráfico da tela |
| Eixos do gráfico | pedido do autor em 05/12/2026 (etapa E2 do plano dos dados): **qualquer grandeza no eixo horizontal** (`S.plotX`: "t", o padrão, ou uma de `GRANDEZAS`; vai no salvamento, campo opcional `plotX`). Os **nomes dos eixos são botões** por cima do desenho (`#eixoX` no canto de baixo à direita da área das curvas, `#eixoY` de pé no meio da margem esquerda, onde a imagem exportada desenha os nomes; `posicionarEixos` em `dados.js`): o toque abre a lista do eixo, uma linha por família com as grandezas em botões (o horizontal começa pelo tempo; o vertical não tem o tempo), como o clique no rótulo do eixo do Tracker. A linha de cada curva liga os pontos **na ordem dos quadros** (y × x mostra a trajetória, mesmo quando volta); **sem forçar a mesma escala** nos dois eixos (decisão do autor, como o Tracker); com uma grandeza no eixo horizontal, ele ganha folga de 6 % de cada lado. O toque no gráfico vai ao ponto mais perto **no plano** (com o tempo, na horizontal, como antes). As coordenadas do ponto atual mostram t, a grandeza horizontal e a vertical. Sem a grandeza de um dos eixos, o aviso é o da mais exigente (pontos seguidos ou massa). A imagem exportada leva "× grandeza" no título e `_<horizontal>` no nome do arquivo. **Seletor que encolhe** (decisão do autor): deitado, a família e os botões das grandezas encolhem juntos com o espaço da linha (`ajustarSeletor`, variável CSS `--sel-k` de 1 a 1/3: texto e espaçamento na proporção, área de toque nunca abaixo de 24 px); abaixo de 1/3, somem juntos (classe `sem-espaco`; o comparar fica) e o nome do eixo vertical continua escolhendo. Na janela da tela cheia, o seletor ainda desce para a segunda linha do cabeçalho antes de encolher. Antes disso, numa tela de 640 px, as famílias de 4 botões empurravam o comparar para fora da linha |
| Coordenadas do ponto atual | pedido do autor em 05/12/2026 (facilita a tomada de dados): **t e a grandeza do gráfico** no quadro atual do objeto ativo ("t = 0,6667 s · y = 4,006 cm"), com as casas da tabela (`mostrarLeitura` em `dados.js`); num quadro sem ponto (ou sem a grandeza nele), nada. **Na tela cheia**, no espaço livre do cabeçalho da janela do gráfico, entre os botões e o seletor; **fora dela**, numa linha logo acima do gráfico (a linha da alça, onde fica o seletor, já vem cheia com o objeto ativo). A fonte tem 14 px e **diminui com o espaço livre**, na proporção, **até 1/3 disso**; abaixo, as coordenadas somem (`ajustarLeitura`, com um ResizeObserver só na largura). Com a janela no tamanho padrão (~300 px), não sobra espaço e elas não aparecem; aumentando a janela, aparecem |
| Comparar no gráfico | pedido do autor em 22/11/2026, como o "Comparar com" do gráfico do Tracker: o botão **comparar** (ícone de duas curvas, com "+2" quando há comparados) fica ao lado de y(t)/x(t) e vai com eles para a linha da alça e para o cabeçalho da janela do gráfico. Ele abre uma lista com uma caixa por objeto; o ativo vem marcado e não se desmarca. Cada curva na cor do objeto, o ativo por cima (linha mais grossa, anel âmbar no quadro atual), eixos cobrindo todas as curvas e o **nome na ponta direita** de cada curva ("A", "cm A"; etiquetas escuras como as do vídeo, empurradas para não se sobrepor), porque os cm têm todos o mesmo verde. Com uma curva só, nada muda (futuros na cor de borda). **Com várias, o futuro de cada curva fica na cor do próprio objeto, apagado** (decisão do autor). A tabela continua só com o ativo. A escolha vai no salvamento do vídeo (armadilha 14) e continua ao trocar o objeto ativo. A lista fecha num toque fora, no botão, com Esc e com o Voltar (entra no histórico) |
| Fluxo | vídeo (câmera ou galeria) → intervalo → escala → eixos → massa → marcação → tabela e gráfico |
| Dados | apenas **t, x, y** por quadro de cada objeto, mais a **massa** de cada um (valor ± incerteza, g ou kg). Velocidade e aceleração ficaram de fora por decisão (**revisto em 22/11/2026**: ver a linha "Grandezas") |
| Grandezas definidas | etapa E4 do plano dos dados (decisões do autor em 06/12/2026), como o **Define…** do Tracker (Data Builder; `js/definidas.js` calcula, `js/definir.js` edita). No **passo 5, Definir** (antes "Massas"; o id da etapa continua `massas`), abaixo das massas: **parâmetros** (nome e valor, com vírgula ou ponto; novos: c, c1…) e **funções** (nome, expressão e **unidade opcional**, um texto livre sem conversão; novas: f, f1…). Cada função vale para **todos os objetos do vídeo**, com as grandezas e a massa `m` de cada um (no Tracker, por trilha). Variáveis: os nomes do Tracker sem os índices (`t x y r θr vx vy v θv ax ay a θa θ ω α step frame px py p θp pixelx pixely L K m`, mais `max may ma θma`); parâmetros e outras funções. Regras do leitor do Tracker (`SuryonoParser`; ver o plano E4 em "PLANO DOS DADOS"), **ângulos sempre em radianos**. Nomes iguais a grandezas, funções, constantes ou a outra definição são **recusados**, com aviso; mudar um nome muda as expressões e as escolhas que o usam. Ao editar uma expressão, uma **fileira de botões** logo abaixo dela insere grandezas, definidas, operadores e funções (o teclado do celular não tem θ, ω, α); abaixo da fileira, o **erro** em vermelho ou o **valor no quadro atual** do objeto ativo, e depois a unidade. **Com o teclado do celular aberto** (problema relatado pelo autor em 06/12/2026: deitado, o teclado cobria o campo novo do + parâmetro), o painel ganha embaixo o espaço do teclado e rola até o campo em edição ficar logo acima dele (`js/teclado.js`, vale para qualquer campo dos passos; o espaço só entra quando é preciso rolar, e a página ampliada pela pinça conta como sem teclado), e a fileira encolhe para **uma linha**: um botão com o nome do grupo (começa em grandezas; cada toque passa ao próximo grupo) e os botões desse grupo; deitado, sobram uns 120 px de painel acima do teclado, onde não cabiam a expressão e as quatro linhas. Ao lado do valor de cada parâmetro, um botão **±** troca o sinal (o teclado numérico do celular do autor não tem o menos, necessário para um g = −980); o mesmo botão está no ângulo do eixo x (passo 4), o outro campo que aceita número negativo. O toque no ± não fecha o teclado; num campo vazio ou com zero, fica só o "-", sem aviso, à espera do número (`trocarSinal` em `teclado.js`). As funções entram no fim das grandezas (chave `d_` + nome, `definirGrandezas` em `cinematica.js`), na família **definidas** ("def" no seletor), nas listas dos eixos (que terminam com **Definir…**, que leva ao passo 5), na tabela, no CSV (nome da função, como o Tracker; "sem unidade" se não tiver) e na imagem do gráfico. Com erro, a função continua escolhida e o gráfico mostra a mensagem. O valor abaixo de cada função acompanha o quadro (também no play: `definirNoQuadro`, chamada por `quadroMudou` em `navegacao.js`). Uma **condição sem valor** (vx no primeiro quadro) deixa `if`, `&` e `|` sem valor, a não ser que o primeiro lado já decida (0 & … é 0); no Tracker, a comparação com NaN dá falso e o if escolhe o segundo ramo, um valor inventado que não foi copiado (**decisão do autor em 06/12/2026: fica sem valor**). Nomes que os objetos do JavaScript já têm (`constructor`, `toString`, `__proto__`) valem como qualquer outro (revisão de 06/12/2026). Excluir pede dois toques; uma escolha que deixa de existir volta ao padrão (gráfico em y, eixo horizontal em t). As definições vão no salvamento do vídeo (`defs`) e **somem ao abrir outro vídeo** (decisão do autor) |
| Grandezas | pedido do autor em 22/11/2026, feito em 23/11/2026 como no Tracker (`PointMass` com o algoritmo padrão `FINITE_DIFF`, `FirstDerivative` e `SecondDerivative`; `js/cinematica.js`): **r** = √(x² + y²) a partir da origem dos eixos; **velocidade** por diferença centrada, vx(n) = (x(n+1) − x(n−1)) / (2Δt); **aceleração** pelo ajuste de 5 pontos por mínimos quadrados do Tracker, ax(n) = (2x(n−2) − x(n−1) − 2x(n) − x(n+1) + 2x(n+2)) / (7Δt²), exato para movimento uniformemente acelerado e menos sensível ao ruído da marcação; v e a são os módulos. Um **passo** é o "a cada" da marcação (o step size do clipe do Tracker): n ± 1 é o quadro ± (a cada), e Δt é o tempo de um passo, (a cada) × o Δt do Tracker (armadilha 2). Sem um vizinho (pontas, ponto faltando, fora do intervalo), a grandeza não existe, como as células vazias do Tracker: **v falta no primeiro e no último ponto; a, nos dois primeiros e nos dois últimos**. O cm usa o mesmo cálculo sobre as posições dele. Unidades cm/s e cm/s² (u.a./s e u.a./s² sem escala). **Gráfico**: dois seletores (decisão do autor), a **família** num botão com menu ("pos ▾": posição, velocidade, aceleração; os dois seletores lado a lado não cabiam numa linha) e a **componente** em três botões que mudam com a família (x y r, vx vy v, ax ay a, com índice abaixo da linha); trocar a família mantém a componente. Sem a grandeza em nenhum ponto, o gráfico avisa quantos pontos seguidos ela precisa (3 para v, 5 para a). O cabeçalho da janela do gráfico deixa o seletor descer para uma segunda linha só quando a janela é estreita demais (tamanho mínimo). **Angulares** (pedido do autor, feito em 28/11/2026, como o `getRotationData` e o `refreshData` do Tracker): **θr, θv e θa**, direção dos vetores posição, velocidade e aceleração (atan2(y, x), a partir do eixo +x, no sentido anti-horário, entre −180° e 180°); **θ**, o ângulo de rotação: o θr tornado contínuo, somando a diferença para o anterior trazida para entre −π e π, a partir de 0 (o primeiro θ é o θr do primeiro ponto; ponto faltando não recomeça a soma); **ω** e **α**, as mesmas derivadas de v e a aplicadas a θ (ω falta no primeiro e no último ponto; α, nos dois primeiros e nos dois últimos). Com a origem dos eixos no ponto de suspensão de um pêndulo, θ, ω e α são as do pêndulo (com o eixo x na horizontal, o pêndulo parado fica em θr = −90°). No gráfico, duas famílias novas (decisão do autor): **âng** (θr θv θa) e **rot** (θ ω α). **Unidade dos ângulos** (decisão do autor): seletor **graus · radianos** no passo 4 (Eixos), padrão graus, no salvamento do vídeo (`angUnit`); o cálculo é em radianos e a conversão é feita em `rows()` (`dados.js`), então tela, tabela, gráfico e CSV usam a mesma unidade (°, °/s, °/s² ou rad, rad/s, rad/s²). Nomes no CSV como no Tracker: θ_{r}, θ_{v}, θ_{a}, θ, ω, α; a linha `unidades` agrupa as grandezas pela unidade. Ficaram de fora, por não serem angulares: momento linear (p, θp; no código do Tracker, o θp é massa × ângulo da velocidade, o que parece um erro dele), o "L" do Tracker (comprimento do caminho, não momento angular; o Tracker não calcula momento angular) e a energia cinética K. **Da massa pontual** (pedido do autor em 05/12/2026, etapa E1 do plano dos dados; nomes e ordem conferidos no `dataVariables` do `PointMass.java`): **momento** pₓ, p_y, p = m·v e **θp** (a direção de p⃗, igual a θv; o Tracker grava massa × ângulo, o erro anotado acima, que não copiamos), **pixelₓ e pixel_y** (o ponto na imagem, sem calibração: origem no canto de cima à esquerda, y para baixo), **L** (comprimento do caminho: começa em 0 e soma a distância de cada ponto ao anterior; num ponto faltando, a corda entre os vizinhos marcados, como no Tracker), **K** = ½·m·v² e, no fim (o Tracker só tem no vetor, não na tabela), a **força resultante** maₓ, ma_y, ma e θma (= θa). A massa é a do "× massa" dos vetores (`massasVetor`): a informada; nenhuma informada, 1 u.a. cada; no cm, a total; só parte informada, as grandezas da massa não existem na que falta (nem no cm dela), e o gráfico avisa "precisa do valor da massa B (passo 5)". p, θp e K faltam onde falta v; m·a e θma, onde falta a. Unidades compostas, sem trocar por N ou J (o Tracker também não troca): g·cm/s, g·cm/s², g·cm²/s² (u.a.·cm/s sem massa informada), px nos pixels. Casas: L com as das posições; pixels com 1 (2 no CSV); as outras com 4 algarismos significativos (5 no CSV), como v e a. No seletor do gráfico, 4 famílias novas com 2 a 4 botões (decisão do autor em 05/12/2026): **mom** (pₓ p_y p θp), **m·a** (maₓ ma_y ma θma), **K, L** e **pix** (pixelₓ pixel_y); trocar para uma família menor leva à última grandeza dela. Na tabela, no "o que exportar" e no CSV entram como grupos novos (Momento, Força resultante, Energia e caminho, Pixels). A coluna m e o step do Tracker ficaram de fora (a massa vai na primeira linha do CSV; o n é o quadro) |
| Taxa de gravação e tempo inicial | fase 1 das ferramentas do Tracker que faltam (decisões do autor em 08/12/2026), como o **Clip Settings** do Tracker. No passo Vídeo, bloco do intervalo: **taxa de gravação (quadros/s)**, só a taxa (o Δt aparece no "tempo por quadro" do resumo; o Tracker tem os dois campos, um igual a 1/outro), vazia = o tempo do arquivo (a sugestão mostra a taxa do arquivo); com ela, **todos os quadros têm Δt = 1/taxa**, como no Tracker, e o tempo, a velocidade, a aceleração, o `t` das definidas, a previsão do rastreamento, a duração do intervalo e o selo ("· 240 quadros/s") mudam juntos; **o play não muda** (o Tracker separa a velocidade de reprodução). **Tempo no quadro de início (s)**, vazio = 0, com o botão ±; mudar o início depois não muda o tempo de nenhum quadro, e mudar a taxa mantém o tempo no quadro de início, como no Tracker (`S.tempo` = {fps, t0, q0}: t0 é o tempo no quadro q0, o início quando o usuário o deu). "Usar o tempo do arquivo" volta ao padrão. Vai no salvamento do vídeo (campo opcional `tempo`); **o CSV não muda** (decisão do autor: compatibilidade dos arquivos). **Aviso de câmera lenta** (além do Tracker, que não detecta): o Android grava a taxa da captura nos metadados (`com.android.capture.fps`, lida por `js/video/metadados.js`, porque o mp4box.js não lê as caixas keys e ilst); se ela passa de 1,5 × a taxa do arquivo, o bloco diz "Este vídeo parece gravado em câmera lenta a 240 quadros/s e salvo para tocar a 30" com o botão **"Usar 240 quadros/s"**; nada é aplicado sozinho (decisão do autor). O diagnóstico mostra a linha "gravação". No `.trk` (fase 2½): `delta_t` = 1000/taxa e `starttime` = tempo no início × 1000, em ms |
| Desfazer e refazer | fase 2 das ferramentas do Tracker que faltam (decisões do autor em 08/12/2026; `js/historico.js`). Botões **↶ ↷ na barra de quadros**, à esquerda do −1 +1 (sempre à vista, dentro e fora da tela cheia). Cada ação que muda os **dados da análise** é um passo: pontos (marcar, apagar, um **rastreamento inteiro** num passo só), massas (valor, cor, criar, excluir, que volta com os pontos), centros de massa, escala, eixos, intervalo e passo, unidade das massas, taxa de gravação e tempo inicial, grandezas definidas. **As escolhas de exibição ficam de fora** (gráfico, tabela, exportar, formato do CSV, rastro, vetores, graus ou radianos, tema), como no Tracker, que desfaz edições. Como funciona: a cada `persist()` (gancho `aoPersistir` em `analise.js`), se os dados mudaram, a cópia anterior (o formato do salvamento) vai para o desfazer e o refazer se perde; **digitar num campo é um passo só**, fechado na saída do campo; durante o rastreamento, espera o fim, e os botões ficam desativados. Aviso curto do que mudou, pela comparação das cópias ("Desfeito: ponto da massa A no quadro 12", "Desfeito: escala", "Refeito: 25 pontos da massa A"); quando é **um ponto num quadro só, o vídeo vai àquele quadro**. **Até 50 passos** (decisão do autor), com um teto de memória de 20 milhões de caracteres; o histórico **zera ao abrir outro vídeo e ao recarregar** (não vai no salvamento, como no Tracker). O objeto ativo continua o mesmo, a não ser que deixe de existir. As confirmações de dois toques (excluir uma massa, apagar as marcações) continuam |
| Filtros de vídeo | fase 9a das ferramentas do Tracker que faltam (decisões do autor em 20/12/2026; `js/filtros.js`, `js/filtrospainel.js`, `js/video/filtrogl.js`). Os filtros do Tracker conferidos no código dele (biblioteca osp, 15 filtros); entram **Brilho e contraste, Realce (Highlight/Shadow), Escala de cinza e Negativo** (9a, completos) e, na 9b, **Fantasma, Fantasma escuro e Estroboscópico** (decisão do autor). Fora: Soma e Linha de base (decisão do autor); Deinterlace e Resize (servem a filmadoras antigas, não a celular); Rotate (o aplicativo já gira pela orientação do arquivo); Perspective, Radial Distortion e Barrel/Pincushion (fora desde a ordem aprovada). **Sem empilhar, com barra de controle como nos celulares** (decisão do autor): no passo Vídeo, bloco "Filtros" (decisão do autor) com uma fileira de botões (Brilho, Contraste, Realce, Cinza, Negativo; um ponto no botão de cada filtro ligado) e embaixo a barra do escolhido, com o número e "zerar"; Cinza tem nenhuma, vídeo (0,30/0,59/0,11), plana (⅓) e pesos (barras R, G, B de 0 a 1; os três não zeram juntos); Negativo, desligado ou ligado. Valem juntos, cada um uma vez, nesta ordem: brilho e contraste, realce, cinza, negativo. "Desligar todos" volta ao vídeo como foi gravado. **As contas são as do Tracker**: brilho de −128 a 128 e contraste de 0 a 100 (50 neutro; inclinação tan(π·c/200), saída = inclinação·(cor + sin²θ·b − 127) + 127 + cos²θ·b, truncada); realce de −100 a 100 pela tabela logarítmica do LogFilter, aplicada só ao brilho (o maior canal), mantendo matiz e saturação (a opção de cinza do LogFilter fica com o filtro Cinza); cinza (w·cor)/Σw truncado; negativo 255 − cor. **A tela usa um shader WebGL 2** (rápido no arrasto, na pinça e no play; a lupa também mostra a imagem filtrada), com a mesma conta do módulo de cálculo (o teste compara: no máximo 1 de diferença, no realce); sem WebGL 2, a conta em JavaScript. **O rastreamento automático procura na imagem filtrada**, como no Tracker (conferido no AutoTracker: `video.getImage()` devolve a imagem filtrada; decisão do autor): os recortes do modelo e da medida do alvo passam pela mesma conta. Os pontos já marcados não mudam. Vão no salvamento do vídeo (campo opcional `filtros`, conferido ao abrir) e **ficam fora do desfazer**, como as escolhas de exibição. **O CSV não muda**. **Estrobo** (fase 9b, `js/video/estrobo.js`; decisões do autor em 20/12/2026: os três num botão só, chamado "Estrobo"): nenhum, fantasma, fantasma escuro ou estroboscópico, um de cada vez, com a barra de esmaecimento (0 a 0,50; ao escolher o tipo, o padrão do Tracker: 0,05 nos fantasmas, 0 no estroboscópico) e, no estroboscópico, rastro escuro ou claro. Contas do Tracker (GhostFilter, DarkGhostFilter, StrobeFilter; `passoEstrobo` em `filtros.js`), depois dos outros filtros. **O rastro de um quadro junta os quadros do intervalo de análise, do início até ele, com o passo "a cada" da marcação** (decisão do autor): a imagem é a mesma por qualquer caminho, e o estroboscópico com esmaecimento 0 é a foto estroboscópica do movimento. Como a baixa resolução guarda só uma janela (armadilha 6), ao ligar o estrobo **uma passada própria pelo vídeo** (um decodificador só: `S.passada` faz o do aplicativo esperar, como no rastreamento; aviso "Lendo o vídeo para o estrobo: 40%" no painel e "preparando o estrobo" no vídeo) guarda uma **cópia pequena de cada quadro da grade** (lado maior até 480 px, num teto de 48 MB; abaixo de 120 px, avisa que o intervalo é longo demais), refeita quando mudam o intervalo ou o passo. O rastro é calculado nessa resolução e **desenhado por cima do quadro atual**, que continua nítido; andar para a frente soma um quadro ao acúmulo, voltar recomeça. **O rastreamento automático não usa o estrobo** (decisão do autor, melhor que o Tracker: as imagens antigas da própria massa enganariam o rastreador) e para a passada antes de começar. A lupa mostra o quadro sem o rastro. No `.trk` (fase 2½, suspensa): BrightnessFilter (brightness, contrast), LogFilter (level), GrayScaleFilter (weights), NegativeFilter, GhostFilter e DarkGhostFilter (fade), StrobeFilter (fade, bright_trails) |
| Fita métrica e transferidor | fase 3 das ferramentas do Tracker que faltam (decisões do autor em 19/12/2026; `js/medidas.js`), o **Tape Measure** e o **Protractor** do Tracker. Ficam na etapa da escala, que deitado passou a se chamar **Medidas** (pedido do autor: um nome mais sugestivo que "Escala"; em pé, o botão da ferramenta também; o id continua `escala`), num bloco próprio depois do da escala: **"+ fita métrica"** e **"+ transferidor"**, **até 5 de cada** (decisão do autor; no limite o botão desativa), uma lista com o valor de cada uma e o ✕ de excluir em dois toques. **Fixas** (decisão do autor: não mudam de quadro a quadro, nem se prendem a uma massa; o Tracker permite as duas coisas). Desenhadas em laranja (`--ov-medida`, #ff6f00), com a etiqueta do valor; as alças só na ferramenta Escala/Medidas (fora dela, mais apagadas, sem alças), onde o dedo pega a ponta mais perto, entre as da fita da escala e as das medidas, **com a lupa**; o vértice do transferidor leva o transferidor inteiro. **Valores como no Tracker** (decisão do autor): a fita dá o comprimento (4 algarismos significativos, na unidade da escala, ou u.a. sem escala) e o ângulo com o eixo x dos eixos do usuário; o transferidor dá o **ângulo da base até o braço, de −180° a 180°, positivo no sentido anti-horário** (180° exato fica 180°, não −180°), que não depende dos eixos, e o comprimento dos dois braços (L₁ da base, L₂ do braço). Graus ou radianos, como a escolha da tabela. Uma ferramenta nova nasce no lugar mais livre da parte do vídeo à vista (entre 35 lugares, o mais longe da fita da escala, da origem e das outras medidas). Vão no salvamento do vídeo (campo opcional `medidas`, conferido ao abrir: números de 1 a 99 sem repetir, pontos dentro do vídeo) e no desfazer ("Desfeito: transferidor 2"). **O CSV não muda**. No `.trk` (fase 2½, suspensa): TapeMeasure (x1, y1, x2, y2) e Protractor (6 valores), fixos |
| Saída | **Copiar tabela** (tabulação) e **Exportar CSV** em dois formatos que o usuário escolhe: *Excel/Planilhas Google* (`;` entre colunas, vírgula decimal, com marca UTF-8 no início) e *Internacional/Python* (`,` entre colunas, ponto decimal). **O que exportar e copiar** (decisões do autor em 23/11/2026, como o diálogo de exportação do Tracker): no passo 7, acima do formato, o usuário escolhe as **grandezas** e os **objetos**. Desde 28/11/2026 (decisão do autor: botões em grade deixariam de caber com as grandezas novas), cada escolha é uma frase ("Selecione as grandezas a serem exportadas", "Selecione os objetos a serem exportados") com um botão logo abaixo, que mostra o resumo ("t, x, y", "t + 5 grandezas"; "todos os objetos", "3 de 4 objetos") e abre uma **lista suspensa com grupos e caixas de marcar** (`popup.js`): grandezas em grupos Tempo, Posição, Velocidade e Aceleração, cada uma com a unidade, com o **t sempre marcado e travado** (sem ele a tabela perde sentido e rastreabilidade) e ao menos uma grandeza além dele (a última fica travada; `S.expGr`); objetos um por linha, com a bolinha, os sem pontos sem efeito (`S.expFora` guarda os deixados de fora, então um objeto novo entra sozinho; por padrão, todos). O menu **colunas ▾** da tabela usa a mesma lista com grupos (`listaGrandezas` em `dados.js`, pronta para grupos novos). Por padrão, todos os objetos com pontos e x, y: o CSV é idêntico ao de antes, que o Laboratório de Oscilações e a dica do Python esperam. A escolha vale para o CSV, para o Copiar tabela e para os itens da gaveta ≡, e vai no salvamento do vídeo. Posições com as casas da escala (mais 2); velocidade e aceleração com 5 algarismos significativos. **Algarismos significativos** (fase 11, decisão do autor em 20/12/2026: basta escolher o número, sem formato por grandeza como no Tracker): no passo 7, "Algarismos significativos (tabela e gráfico)", automático (o de antes) ou de 2 a 6; com um número, **o maior valor de cada coluna fica com esse número de algarismos e os outros valores da coluna com as mesmas casas decimais** (a coluna fica alinhada e com a mesma precisão absoluta, como pede uma medida), na tabela e na leitura do gráfico (`casasPara` em `util.js`; um valor que arredonda para a potência de 10 seguinte fica com uma casa a menos). O tempo t continua com as casas de antes. Vai no salvamento do vídeo (campo opcional `algs`), fora do desfazer. **Imagem e vídeo com as marcas** (fase 11, `js/saida.js`; decisões do autor em 20/12/2026): no passo 7, "Imagem do quadro" e "Exportar vídeo" (também na gaveta ≡). Os dois desenham **como em Navegar**, em qualquer ferramenta: pontos, rastros (o escolhido), vetores, eixos, fita da escala, medidas, com os filtros e o estrobo; sem a mira, as alças, o destaque da seta selecionada e o zoom (`desenharSaida` em `desenho.js`, com `drawOverlays` no modo limpo); as marcas do tamanho que têm na tela do celular, em proporção à imagem. Leem o vídeo numa **passada própria** (`js/video/passada.js`, a mesma do estrobo: um decodificador só, `S.passada`), na resolução cheia. **A imagem** é o quadro atual em PNG na resolução do vídeo e vai para o **compartilhar do celular** (decisão do autor; Web Share com arquivo); sem ele, é salva; se o sistema recusar (toque antigo), o véu oferece Compartilhar e Salvar. **O vídeo** é um MP4 H.264 sem som do **intervalo de análise com o passo "a cada"** (decisão do autor), cada quadro com a duração que tem no arquivo original (toca na mesma velocidade dele), lado maior até 1920 px, um quadro-chave a cada 30. Em vez do gravador de tela (MediaRecorder), que grava em tempo real, o vídeo é **codificado pelo próprio Chrome (WebCodecs, VideoEncoder)**, com o tempo exato de cada quadro e mais rápido que o tempo real; o arquivo é montado por `js/video/mp4saida.js` (MP4 comum, não fragmentado, com o índice antes dos dados: o mp4box.js só gera MP4 fragmentado, sem duração no cabeçalho). Um véu cobre o aplicativo durante a saída (progresso, Cancelar); no fim, Compartilhar e Salvar (o compartilhar exige um toque recente, que o vídeo já perdeu). Com o estrobo ligado, a saída espera a leitura dele. Sem H.264 no codificador, avisa |
| Estrutura do CSV | igual à do Tracker, com metadados antes: `massa: (0,250 ± 0,001) kg`, `unidades: t em s · x e y em cm`, `calibração: origem x0 = 946,37 px · y0 = 668,52 px · ângulo 0,80° (0,013963 rad) · escala 12,8000 px por cm` (desde 21/11/2026, pedido do autor, para ficar em conformidade com o .trk do Tracker, que guarda a calibração: os mesmos xorigin, yorigin, angle e xscale do sistema de coordenadas da imagem; origem em pixels da imagem, x para a direita e y para baixo; ângulo do eixo x no sentido anti-horário; escala em pixels por unidade, 1 px por u.a. sem escala; a linha não tem o separador de colunas), linha do objeto (`;massa A`), cabeçalho `t;x;y`, dados. **Ordem das colunas** (decisão do autor em 28/11/2026, depois de comparar com um CSV do Tracker): a do Tracker, `t, x, y, r, θ_{r}, v_{x}, v_{y}, v, θ_{v}, a_{x}, a_{y}, a, θ_{a}, θ, ω, α` (cada direção logo depois do seu módulo; `GRANDEZAS` em `cinematica.js`, que vale também para a tabela); as listas de escolha continuam agrupadas por família. No Python: `pd.read_csv(arquivo, skiprows=4)`. O Laboratório de Oscilações lê os dois formatos (testado; a linha de calibração é texto de uma célula, como as outras de metadados) | Com vários objetos, o formato de várias trilhas do Tracker (`ExportDataDialog`): uma linha por massa (`massa A: …`), uma linha por centro de massa (`cm A: massa A + massa B · …`), `unidades`, `calibração`, `#multi:`, a linha dos nomes `;massa A;;massa B;;cm A;;`, o cabeçalho `t;x;y;x;y;x;y;` e os dados (célula vazia no quadro em que o objeto não tem ponto). Com um objeto só, o formato continua o de antes. **Com outras grandezas** (23/11/2026): nomes das colunas como no Tracker (`r`, `v_{x}`, `v_{y}`, `v`, `a_{x}`, `a_{y}`, `a`); a linha `unidades` ganha as das escolhidas, por família (`unidades: t em s · x e y em cm · v_{x} e v em cm/s`); com vários objetos, cada nome é seguido de um separador por coluna do objeto (`;massa A;;;;massa B;;;;` com 4 colunas); células vazias onde a grandeza não existe (v e a nas pontas), como no Tracker |
| Descartado | botão "Enviar para o Laboratório de Oscilações" |
| Reprodução | play em **velocidade real** (sem câmera lenta) e botão **Reproduzir do início ao fim**, com opção **Repetir**. Desde 21/11/2026 (fase 1 do plano de memória e decodificação, decisão do autor): o play **mostra todos os quadros**, um de cada vez, **no máximo em velocidade real**; quando o celular não dá conta, **desacelera** em vez de pular quadros (o intuito é avaliar o movimento, não precisa ser em tempo real). Consequência: vídeo com mais quadros por segundo que a tela (câmera lenta de 120 ou 240 q/s) toca mais devagar que o real, um quadro por quadro de tela |
| Arrastar na barra (prévia) | decidido em 21/11/2026 (fase 1): enquanto o dedo arrasta a barra de quadros ou uma alça do intervalo, a imagem é a **prévia** do quadro-chave mais próximo (imagem pequena, com a etiqueta "prévia" no alto do vídeo), que sai rápido mesmo em vídeos pesados; quando o dedo **para** (0,25 s) ou **solta**, aparece o **quadro exato**. O número do quadro é sempre o exato, e o início e o fim do intervalo ficam no quadro certo. Um toque sem arrastar vai direto ao quadro exato |
| Marcação | **zoom de pinça** no próprio vídeo + **toque posiciona a mira** (substituiu uma lupa lateral, que o autor achou pior). **A vista não se move ao trocar de quadro** (−1, +1, barra, teclado, play e Marcar ponto; pedido do autor em 02/12/2026: antes, com zoom, ela se recentralizava sobre a mira quando esta chegava a 20% da borda, o que atrapalhava): só o usuário a move, arrastando ou pinçando. A mira continua indo para o ponto marcado de cada quadro. A vista ainda se ajusta sozinha (`ensureVisible`) ao entrar na etapa Marcar, ao escolher uma massa e no rastreamento automático, em que tocar no vídeo o interromperia (e ao parar num quadro duvidoso, para mostrá-lo) |
| Lupa | **para a escala e a origem dos eixos** (pedido do autor, 14/11/2026, só a escala; desde 29/11/2026, a pedido do autor, também ao arrastar a origem dos eixos na ferramenta Eixos, não a ponta do eixo x que gira os eixos): ao arrastar uma ponta da fita de calibração ou a origem, um círculo ampliado (124 px, 2,5× a vista, de 3 a 12 px de tela por pixel do vídeo) com cruz fina no centro, 70 px acima do dedo; perto do topo da tela vai para baixo do dedo, perto de uma borda lateral vai para o outro lado; some ao soltar. Sem lupa para marcar nem para a mira. Usa o quadro já guardado (`S.full`), sem cache novo |
| Número da fita | pedido do autor em 22/11/2026, como no Tracker: **só na ferramenta Escala** (em Marcar, o toque põe a mira), um toque na etiqueta da fita (a distância, ou "digite a distância") abre ali mesmo um campo numérico com a unidade ao lado, já selecionado. **Enter** (o "concluído" do teclado) ou um **toque fora** confirmam; **Esc** ou o **Voltar** do Android cancelam (a abertura entra no histórico, como as gavetas). Valor que não é número maior que zero não entra (com Enter, o campo fica aberto para corrigir); vazio apaga a distância. É o mesmo valor do campo "Distância entre as pontas" do passo 3 (`fita.js` escreve nele e dispara o `input` dele). A unidade continua só no passo 3. Se o teclado cobriria o campo, ele sobe para o alto da área do vídeo (`visualViewport`; só dá para confirmar no celular). Na tela cheia, a janela do gráfico pode cobrir a etiqueta: arraste ou recolha a janela |
| Gráfico na tela cheia | decidido em 15/11/2026: o gráfico fica numa **janela móvel** sobre o vídeo, que se arrasta por **qualquer ponto** (o dedo precisa andar 8 px para virar arrasto; antes disso é toque) e nunca sai da tela, e se **redimensiona pelas quatro bordas e pelos quatro cantos** (18 px de toque nas bordas, que passam 12 px para fora da janela; mínimo de 220 × 140 px; marca no canto de baixo à direita). Redimensionando, as bordas **não passam dos controles** (desde 06/12/2026, pedido do autor; conferido por ele no celular no mesmo dia): param na área da janela maximizada, da coluna de etapas à borda direita, do topo até 8 px acima da barra de play e quadros; arrastada, a janela pode passar por cima deles, e uma borda que já estava além só volta. **Toque duplo** maximiza na área do vídeo livre dos controles flutuantes (da coluna de etapas à borda direita, do topo até a barra de quadros), e outro toque duplo volta ao tamanho e ao lugar de antes. Maximizada, não se move; play, ±1 e a barra de quadros continuam funcionando, e Marcar ponto, Rastrear e Parar continuam no painel (desde 28/11/2026; antes flutuavam sobre o vídeo e sumiam com ele). **Botão de maximizar** no cabeçalho, ao lado do recolher (desde 05/12/2026, pedido do autor: só o toque duplo não era intuitivo para os usuários; antes, a pedido dele, não havia botão); o toque duplo continua. Um toque simples no gráfico espera 0,25 s antes de ir ao quadro, para não confundir com o toque duplo. O cabeçalho tem recolher, maximizar, as **coordenadas do ponto atual** e y(t)/x(t) (o objeto ativo fica na alça dos objetos, no canto de cima). A janela fica acima do vídeo e abaixo dos controles flutuantes. Lugar, tamanho e se está recolhida ficam em `localStorage` (`va-grafico`, em frações da tela), fora do salvamento por vídeo; ao entrar na tela cheia, a janela nunca vem maximizada |
| Objetos deitado (gaveta) | decidido em 15/11/2026, para tirar a poluição visual em volta do gráfico (o autor escolheu **gaveta** em vez de menu flutuante): no alto do painel fica **uma linha só**, a alça (bolinha, nome do objeto ativo, seta e, num centro de massa sem posição, um aviso curto em vermelho: "escolha as massas" ou "massa B faltante") e, **na mesma linha, y(t)/x(t)** (em A, só com a aba Gráfico; em B, sempre). Tocar na alça faz descer, por cima do conteúdo, a fileira dos objetos de sempre (+ massa, + cm) e a escolha das massas do cm ativo, com rolagem se não couber. Fecha ao tocar de novo na alça, ao tocar fora (o toque segue: tocar no vídeo também põe a mira), com Esc, com o Voltar do Android e ao criar uma massa; ao escolher ou criar um cm, ela fica aberta para a escolha das massas dele. Desde 22/11/2026 (decisão do autor), **escolher uma massa também deixa a gaveta aberta**, com **"Excluir a massa A"** embaixo (dois toques, como o "Excluir o cm A"; em pé, o botão fica abaixo da fileira dos objetos); um toque no vídeo fecha e já põe a mira. Acima do Excluir, **valor ± incerteza e unidade da massa ativa** (pedido do autor, 22/11/2026: definir o valor ao escolher a massa), os mesmos campos do passo 5 (`renderMassas` preenche os dois lugares, sem mexer no campo em edição); o "próximo" do teclado passa do valor para a incerteza, e o "concluído" fecha o teclado. Deitado, sem o nome repetido da massa. A confirmação dos dois botões vale só para o objeto em que foi armada (trocar de objeto entre os toques arma de novo). A linha repetida com o nome do objeto acima do gráfico e da tabela saiu. Na **tela cheia**, a alça sobe para o canto de cima (no lugar do antigo indicador do objeto ativo) e abre a gaveta ali mesmo; o painel (Parâmetros e Tabela) abre por um **botão do painel** ao lado dela e começa logo abaixo dessa linha, que fica por cima dele (com o painel aberto ainda dá para trocar de objeto, sair da tela cheia e abrir o ≡). **Em pé, nada mudou** (a fileira continua abaixo dos controles do vídeo; desde 21/11/2026, por hora, a diagramação em pé fica coberta pelo aviso "Gire o celular") |
| Abrir deitado | pedido do autor em 16/11/2026, **por hora**: o app abre deitado. Um aplicativo web numa aba do Chrome não consegue girar a tela (o Chrome só deixa travar a orientação em tela cheia ou no app instalado), então o aplicativo virou **app instalável** (`manifest.webmanifest`: `"orientation": "landscape"`, `"display": "fullscreen"` desde 21/11/2026, ícones em `img/`). Instalado pelo Chrome (⋮ → Instalar app), abre sempre deitado e sem as barras do sistema, mesmo com a rotação automática desligada; em pé fica inalcançável no app. Numa aba comum quem gira a tela é o celular. Para voltar atrás, basta trocar `"orientation"` para `"any"` (e `"display"` para `"standalone"`) |
| Só deitado | pedido do autor em 21/11/2026, **por hora**: as funções em pé ficam desativadas. Com o celular em pé, o aviso **"Gire o celular"** cobre a tela, com o botão **"Deitar em tela cheia"** (pede a tela cheia e trava a orientação deitada; numa aba, o Chrome só trava a orientação em tela cheia, e a tela cheia exige um toque). A diagramação em pé continua no código, intacta e montada por baixo do aviso (girar não perde nada); `SO_DEITADO = false` em `paisagem.js` a devolve. Computador e tablet (deitados, com mais de 500 px de altura) continuam com a diagramação de sempre |
| Abrir em tela cheia | pedido do autor em 21/11/2026: o aplicativo **abre na tela cheia (C)** (`S.telaCheia` começa `true`), e sair dela é escolha do usuário, no botão do canto de cima; nada fica guardado, a próxima abertura volta à tela cheia. No app instalado, o manifesto já tira as barras do sistema; numa aba comum, é a diagramação de tela cheia com as barras do navegador (a tela cheia do sistema exige um toque: o botão do aviso em pé ou sair e entrar de novo no botão do canto). Girar em pé na tela cheia não sai dela: o aviso cobre a tela e, ao deitar de novo, a tela cheia continua |
| Etapas deitado | sem marca nas etapas concluídas (o ✓ saiu a pedido do autor em 16/11/2026: informação demais). Fica só o selo neutro "u.a." em Escala e Massas sem valor. A primeira etapa se chama **Vídeo** (pedido do autor em 22/11/2026; antes "Intervalo"), com o ícone de uma tela com o triângulo de play (o antigo lembrava um halter); o id continua `intervalo`. A etapa da escala se chama **Medidas** desde 19/12/2026 (fase 3, com a fita métrica e o transferidor; o id continua `escala`) |
| Rastreamento | automático no estilo do autotracker do Tracker (ver abaixo) |
| Vetores | pedido do autor em 28/11/2026, como os do Tracker (`PointMass`, `VectorStep`; conta em `js/vetores.js`, desenho em `desenharVetores` de `desenho.js`): no Parâmetros da etapa Marcar, abaixo do rastro, **"Vetores no vídeo"** (liga/desliga r⃗, v⃗ e a⃗; todos desligados por padrão), **"× massa"** (mostrar p⃗ = m·v⃗ e F⃗ = m·a⃗) e o **"esticar"** de v⃗ e de a⃗ (×1, 2, 3, 4, 6, 8, 12, 16, 24, 32; padrão ×1), para todos os objetos, no salvamento do vídeo (`vet`). **r⃗** da origem dos eixos até o ponto, na cor da massa; **v⃗** branco com contorno escuro; **a⃗** preto com contorno claro e tracejado (decisão do autor: diferentes entre si e da massa). Rótulo só nas setas do quadro atual ("v", "a", ou "p", "F"; com mais de um objeto, com a letra: "vA", "vcmA"). **Tamanho como no Tracker**: v⃗ = deslocamento num passo em pixels do vídeo ((P(n+1) − P(n−1)) / 2) × esticar; a⃗ = variação num passo² (o ajuste de 5 pontos) × esticar; por isso a⃗ sai curta sem esticar. Sem seta onde v ou a não existem. **× massa**: rótulos p e F e tamanho × m / (maior massa do vídeo, contando os cm) (diferente do Tracker, que só troca o rótulo; aprovado pelo autor); massas sem valor 1 cada; com só parte informada, sem p⃗ e F⃗ nas que faltam (aviso "massa B faltante" abaixo da caixa); o cm usa a massa total do sistema. **Quantas setas**: seguem o rastro (nenhum: só o ponto atual; curto: também os 5 passos anteriores; completo: todos), só dentro do intervalo de análise; marcando, a massa ativa só no ponto atual. A setinha de vetor nas letras da interface é desenhada em CSS (`.vec`), porque a seta combinante U+20D7 não existe nas fontes IBM Plex locais. `S.vetN` conta as setas desenhadas (testes). **Arrastar** (etapa C, plano aprovado pelo autor, feito em 29/11/2026): na etapa Marcar com **"marcar a massa" desligado**, um toque numa seta do quadro atual (até 16 px da haste; em setas sobrepostas, a de cima) a **seleciona** (destaque verde-petróleo translúcido; o âmbar é só da mira) e mostra o aviso "Arraste para qualquer região da tela para explorar" (texto do autor); arrastar **solta** a seta, que vai junto com o dedo e fica onde foi deixada (`S.vetSoltos`: chave "massa A:v" → cauda em pixels da imagem; `setaEm` e `grudar` em `vetores.js`, as setas do quadro atual em `setasNoQuadro()` de `desenho.js`). A seta solta **continua mostrando o vetor do quadro atual** (em outro quadro, mesmo lugar, outro vetor); as do rastro continuam nos pontos. Ao soltar o dedo, **gruda** (a menos de 12 px da tela) no próprio ponto (volta a ficar presa; para r⃗, a origem dos eixos), na origem dos eixos ou na cauda ou na ponta de outra seta solta; a ponta também gruda (encadear ponta com cauda). Fica solta até **"Repor os vetores"**: um botão no Parâmetros da Marcar (desativado sem seta solta) e outro sobre o vídeo enquanto houver seta solta (na tela cheia, logo depois da coluna das etapas). As setas soltas não vão no salvamento e zeram ao abrir outro vídeo. Com "marcar a massa" ligado, o toque continua pondo a mira. **Soma de vetores** (etapa D, plano aprovado pelo autor, feito em 29/11/2026, como o Vector Sum do Tracker): no Parâmetros da Marcar, abaixo do esticar, **"Soma de vetores"** (nenhuma, posição, velocidade, aceleração; com o "× massa", momento linear e força) e, com uma grandeza escolhida, os **objetos somados** (uma caixa por objeto, com a bolinha; aviso "Escolha os objetos a somar" sem nenhum). No salvamento do vídeo (`soma`: `q` e os nomes; objeto excluído sai). Só no **quadro atual**: as **parcelas** (as mesmas setas desenhadas, com o esticar e o fator da massa: `vetorNoQuadro` em `vetores.js`) saem da **origem dos eixos encadeadas ponta com cauda** (`somar`), finas e no estilo da grandeza (r⃗ na cor de cada objeto, v⃗ branco, a⃗ preto tracejado), e a **resultante** vai da origem até a ponta da última, mais grossa (r⃗ em branco), com o rótulo **"Σv"** (Σr, Σa, Σp, ΣF). Sem soma se falta alguma parcela no quadro (ponta do intervalo, sem os vizinhos) ou, com o "× massa", se um objeto somado não tem massa (aviso "massa B faltante: sem soma"). A resultante **se arrasta como um vetor só** (chave "soma" em `S.vetSoltos`; as parcelas vão junto), gruda como as outras setas (perto da origem, volta ao lugar), é desenhada por cima (ganha nos empates do toque), e trocar a grandeza a devolve ao lugar. `S.somaN` conta as parcelas desenhadas (testes) |
| Painel na tela cheia | pedido do autor em 05/12/2026 (o espaço não estava bem aproveitado e o painel cobria os controles do vídeo): com o painel aberto, a **alça dos objetos, ⤢ e ≡ entram no cabeçalho dele**, na linha das abas Parâmetros/Tabela e do ✕ (`botoesDoTopo` em `paisagem.js`; na alça, só a bolinha e a letra), e o canto de cima fica vazio; com ele fechado, voltam ao canto de cima, com o botão do painel. Numa linha quando cabem (painel a partir de 350 px); num painel mais estreito, as abas descem para uma segunda linha (*container query* `painel`). O painel vai **do alto da tela até logo acima da barra de controles**, que fica sempre livre (play, barra de quadros, −1, +1); a altura real da barra vem do JavaScript (`--pbarra-h`). A gaveta dos objetos desce do cabeçalho, por cima do painel |
| Vídeo sob os controles | pedido do autor em 06/12/2026 (na tela cheia, o que ficava sob a barra de play e quadros não dava para marcar; o autor escolheu a **folga para arrastar** entre três caminhos, em vez de encolher o vídeo para a área livre ou esconder os controles): na tela cheia, a vista pode **passar das bordas do vídeo** o quanto os controles flutuantes as cobrem (`clampView` e `cobertoNaTelaCheia` em `desenho.js`): embaixo, até a borda do vídeo ficar 8 px acima da barra; à esquerda, a coluna de etapas; em cima, os botões do canto (alça dos objetos, painel, ⤢, ≡); cada um só conta se fica por cima do vídeo. O **arrasto de um dedo**, o mesmo da vista com zoom, passa a mover o vídeo **também sem zoom**. Fora do vídeo, a vista é preta (`drawMain` desenha só a parte que existe), e um toque ali põe a mira na borda do vídeo, como antes. A vista inicial não muda. Fora da tela cheia, nada muda. **Conferido pelo autor no celular em 06/12/2026** |
| Ferramentas no painel | decisões do autor em 28/11/2026: (1) **escolher uma etapa abre sempre o painel** no Parâmetros dela, também na tela cheia (`irEtapa` em `paisagem.js`); na tela cheia, o painel fecha no ✕ ou com um toque no vídeo, **menos na etapa Marcar com "marcar a massa" ligado** (ali o toque põe a mira e o painel continua aberto). (2) **"Marcar a massa"** (`S.marcaMassa`, caixa no alto do Parâmetros da Marcar): ligado, o toque no vídeo põe a mira; desligado, o toque fica livre (para os vetores, etapa C), Marcar ponto, Apagar e Rastrear ficam desativados e **a mira some** (pedido do autor, 29/11/2026), e desligá-lo durante o rastreamento o para; ao entrar na etapa Marcar **e ao trocar a massa ativa dentro dela** (`marcaMassaPadrao` em `ferramentas.js`), **vem ligado só se a massa ativa ainda não tem pontos**; com pontos, vem desligado (decisão do autor em 29/11/2026, depois de testar a C no celular: vir sempre ligado não era funcional; antes, ligava sempre); não vai no salvamento. (3) **Apagar, Marcar ponto e Rastrear saem do rodapé** (fora da tela cheia, ao lado da barra de controles, geravam toques acidentais em Marcar ponto ao avançar quadro a quadro) e deixam de flutuar na tela cheia: ficam numa **faixa no alto do Parâmetros da Marcar** (`#marcarAcoes`; desde 29/11/2026, a pedido do autor, ela **rola com o resto**, sem `position: sticky`, para sobrar espaço às outras opções), com "marcar a massa"; num painel estreito, Marcar ponto ocupa a linha inteira. O rodapé (`#pRodape`) deixou de ser usado, e o painel ocupa a altura toda. A etapa Marcar abre no Parâmetros (antes, no Gráfico) |
| Instruções dos passos | pedido do autor em 28/11/2026, primeiro só na etapa Marcar; aprovado pelo autor em 29/11/2026 ("funciona bem") e, no mesmo dia, a pedido dele, **em todos os passos** (1 Vídeo, 2 Intervalo, 3 Escala, 4 Eixos, 5 Massas, 6 Marcação, 7 Dados; deitado, a etapa Vídeo mostra dois, um por bloco): o texto instrucional vira um botão **"?"** redondo no título do passo, em laranja-avermelhado (`--ajuda`: #C2410C com "?" branco no tema claro, #FB923C com "?" escuro no escuro; não é o âmbar, que é só da mira e dos indicadores), fonte um pouco maior que a do menu. O toque abre as instruções numa lista suspensa (`popup.js`), que fecha num toque fora, Esc ou Voltar. Para outro passo, basta o atributo `data-ajuda` no `section.block` (`js/ajudapasso.js`): as notas dele (`p.note` sem id) ficam escondidas ali, e a Ajuda da gaveta ≡ continua a lê-las. Notas com id (`exportNote`, a dica do Python; `outsideNote`; `cmSelT`) são informação e ficam à vista. O passo Dados ganhou uma nota de instrução própria (grandeza do gráfico, comparar, colunas, exportar e copiar); as da Escala e dos Eixos falam da lupa. O "?" fica logo depois do nome do passo, antes da situação (`.st`) ou do objeto (`.objtag`) |
| Rastro | decidido pelo autor em 23/11/2026, como o rastro do Tracker (opções nenhum, curto, longo e completo; o curto conta passos do clipe, só o passado): seletor **nenhum · curto · completo** no passo 6 (sem o "longo"), padrão **curto**, no salvamento do vídeo (`rastro`; um salvamento antigo com a caixa "Mostrar a trajetória" desligada fica com nenhum). **Curto**: os pontos dos **5 passos** antes do quadro atual (`RASTRO_CURTO` em `desenho.js`; um passo é o "a cada" da marcação: a janela é de 5 × (a cada) quadros, com todos os pontos marcados nela; ponto faltando não é trocado por um mais antigo) e **nenhum futuro**. **Completo**: todos, com os futuros e os fora do intervalo na cor de borda, como antes. **Marcando** (ferramenta Marcar), a massa ativa mostra **só o ponto atual**, como no Tracker; os outros objetos seguem o seletor. Vale para todos os objetos. Trocar o "a cada" redesenha o vídeo, a tabela e o gráfico (o passo das derivadas é o mesmo) |
| Toque | sensibilidade "aceitável"; otimizar no futuro |

## Estado atual

Validado no celular do autor (Android 10, Chrome 156, 8 GB de memória, decodificação por hardware):
abertura de vídeo da câmera ou da galeria, navegação, play, reprodução do intervalo, zoom de pinça, marcação,
janela de download do CSV, fluidez. O rastreamento automático foi testado num vídeo real de pêndulo
(1080p, massa de 28 px): funciona depois da medição automática do tamanho do alvo (ver armadilha 9).

**Rastreamento comparado com o Tracker de computador** (21/11/2026, rastreamento automático nos dois programas, no
mesmo vídeo; arquivos em `Physics_artifacts/Test_videos/`, fora dos repositórios):
- `Pendulum_test.mp4` (1080p, 254 quadros; `Pendulum_test_desktop_version.trk/.txt` × `Pendulum_test_mobile_version.csv`
  já com a linha de calibração): levando o CSV do celular a pixels da imagem pela própria calibração (eixos em
  (948,50; 775,45) px, inclinados −0,86°; 1 px por u.a.), **sem ajuste nenhum**, a diferença para os pixels do .trk é
  quase toda constante, (−1,2; −1,7) px desde o primeiro quadro (o ponto onde a mira foi posta em cada programa), com
  0,24 px de variação em x e 0,22 px em y; descontada a constante, 0,29 px em média (máximo 0,82 px). Período por
  cruzamentos: 2,1241 s no Tracker e 2,1235 s no celular.
- `de_money.mp4` (640 × 480, 667 quadros; `de_money_desktop_version.txt`, só massa A, em m, sem .trk ×
  `de_money_trajetoria_mobile_version.csv`, massa A, massa B e cm A): descontadas a escala, a rotação e a origem
  (ajuste), a massa A difere 0,12 px em média (RMS 0,15 px, máximo 0,54 px; 0,2 mm). As calibrações diferem: escala
  do Tracker ~570,6 px/m (estimada) × 586,5 px/m no celular (2,7 %), por isso a amplitude difere 3,4 %. A oscilação
  rápida (sobre uma deriva lenta) tem o mesmo período nos dois: **0,4424 s**. O cm A do celular é a média de A e B
  (massas iguais) até 0,005 mm.
- **Carimbo de tempo errado no `de_money.mp4`**: o arquivo tem um intervalo de 66,7 ms antes do quadro 256 (t = 8,567 s),
  mas a imagem não pula (a velocidade muda suave quadro a quadro, e o ciclo que contém o salto mede 0,475 s contra
  0,440–0,446 s dos outros): nenhum quadro foi perdido, o carimbo é que está errado. O aplicativo usa os carimbos (decisão
  da especificação, para vídeos de taxa variável), então herda o erro ali: um ciclo 33 ms mais longo e a velocidade
  daquele intervalo pela metade. O Tracker espalha o tempo por igual (33,383 ms por quadro, 0,15 % a mais em todo o
  vídeo, até 20 ms fora de lugar perto do salto). Com o salto tirado, os dois dão 0,4424 s. **Decidido pelo autor:
  fazer como o Tracker** (armadilha 2): desde então, os tempos do aplicativo no `de_money.mp4` coincidem com os do
  Tracker até 5 µs.
- Observações: um arquivo do celular chegou como planilha (.xlsx com nome .csv) com o CSV "Internacional/Python" numa
  coluna só, por ter sido aberto numa planilha em português (para planilha, o formato certo é "Excel/Planilhas Google").

## Arquitetura

```
index.html                 marcação do aplicativo; carrega vendor/mp4box.all.min.js e js/main.js (type="module")
sw.js                      service worker: cópia local de todos os arquivos (lista ARQUIVOS, conferida por teste),
                           com o prefixo "vam-" no nome das cópias (armadilha 26)
manifest.webmanifest, img/ app instalável: abre deitado (orientation landscape), ícones de 192 e 512 px e um para o
                           recorte do Android (maskable), desenhados por tests/gerar_icones.py (Pillow: fundo
                           #0F766E, eixos, trajetória de pontos e a mira)
css/app.css                estilos e tokens de cor (temas claro e escuro)
css/fontes.css, fonts/     IBM Plex (cópia local, SIL OFL em fonts/OFL.txt)
vendor/mp4box.all.min.js   mp4box.js 0.5.4 (BSD-3), globais MP4Box e DataStream
vendor/mp4box.LICENSE.txt  aviso da licença do mp4box.js, junto do arquivo (a tela Sobre o abre)
LICENSE, LICENSE-docs.md   AGPL-3.0-or-later (código) e CC BY-SA 4.0 (documentação)
NOTICE                     componentes de terceiros (mp4box.js, IBM Plex) e o crédito ao Tracker
README.md, CHANGELOG.md    em inglês, para o público; CITATION.cff: metadados de citação
.zenodo.json               metadados do Zenodo (DOI de cada release; tem precedência sobre o CITATION.cff)
js/main.js                 entrada: importa todos os módulos (vários só registram eventos), registra o sw.js e inicia
js/util.js                 $, fmt, parseNum, LS, toast, clampF, dist (sem estado)
js/estado.js               estado S, exposto em globalThis.__va (os testes dependem disso; não remova); orçamento de memória
js/video/conteiner.js      MP4/MOV: topBoxes, openFile, buildIndex, computeDims
js/video/decodificador.js  pump → nextJob → decodeGop; caches S.low e S.full; prévias dos quadros-chave (S.previa);
                           onFrame, copyFrame, putCache
js/video/leitor.js         leitura do arquivo em blocos de 8 MB guardados na memória (lerBytes), com o resto do arquivo
                           lido em segundo plano quando cabe no limite
js/historico.js            desfazer e refazer: cópia dos dados a cada persist() que os muda, passos ao sair do campo e no
                           fim do rastreamento, descrever (o aviso e o quadro), botões ↶ ↷ da barra de quadros
js/video/filtrogl.js       filtros na imagem da tela e da lupa: shader WebGL 2 com a conta de filtros.js (sem WebGL 2, a
                           conta em JavaScript); preparoAtual, para os recortes do rastreamento
js/video/estrobo.js        estrobo (fantasma, fantasma escuro, estroboscópico): cópias pequenas da grade (pela passada),
                           acúmulo, rastroDe (desenhado por cima do quadro), esperarEstrobo (para a saída)
js/video/passada.js        passada própria pelo vídeo (um decodificador à parte, S.passada; estrobo e saída): passada,
                           pararPassada (o rastreamento chama), desenharGirado
js/video/mp4saida.js       montador de MP4 (H.264, não fragmentado, índice antes dos dados) para o vídeo da saída. Sem
                           DOM (testado no Node)
js/saida.js                saída (fase 11): imagem do quadro (PNG, compartilhar) e vídeo com as marcas (MP4 pelo
                           VideoEncoder), véu com progresso, Cancelar, Compartilhar e Salvar
js/video/exemplo.js        vídeo de exemplo em base64 (SAMPLE_B64)
js/video/metadados.js      metadados mdta da moov (caixas keys e ilst, que o mp4box.js não lê): taxaDeCaptura, a da
                           câmera lenta do Android. Sem DOM (testado no Node)
js/objetos.js              objetos no molde do Tracker: massas (nome, cor, valor, pontos) e centros de massa (nomes das
                           massas do sistema); pesos, pontos do cm, salvar e reabrir. Sem DOM (testado no Node)
js/massas.js               interface dos objetos: fileira de botões (ativo, + massa, + centro de massa), escolha das
                           massas do cm ativo e passo 5 (cor, valor e incerteza de cada massa; situação de cada cm)
js/tema.js                 tema automático, claro ou escuro (data-theme no <html>) e meta theme-color; um script curto
                           no <head> do index.html aplica a escolha antes de o aplicativo aparecer
js/gaveta.js               gaveta ≡ montada da lista MENU (grupo → itens com rótulo, ícone e ação); as ações chamam as
                           funções exportadas por arquivos.js, dados.js, diagnostico.js e tema.js (sem lógica copiada)
js/icones.js               ícones em SVG embutido (IC.menu, IC.camera…)
js/paisagem.js             celular deitado: move os elementos do aplicativo para os contêineres de #pais (e os devolve
                           ao girar); etapas, gaveta dos objetos, abas do painel, variações B (vídeo em pé) e C (tela cheia)
js/barra.js                barra de quadros deitada: trilho, trecho do intervalo, alças do início e do fim, quadro atual
js/janela.js               janela do gráfico na tela cheia (C): arrastar, redimensionar pelas bordas, toque duplo
                           maximiza, recolher; posicionarJanela() é chamada por prepararLayout (paisagem.js)
css/paisagem.css           estilos da diagramação deitada (só valem com a classe "paisagem" no body)
js/lupa.js                 lupa da escala e da origem dos eixos: canvas fixo na tela, desenhado por render() ao
                           arrastar uma ponta da fita ou a origem
js/fita.js                 número da fita: campo da distância sobre a etiqueta da fita (o desenho guarda o retângulo da
                           etiqueta, rotuloDaFita(); gestos.js abre o campo num toque curto nela). Controla o próprio
                           histórico (não importa a gaveta.js); um toque no ≡ ou na alça dos objetos com o campo aberto
                           não volta no histórico (replaceState), para não fechar a gaveta que o mesmo toque abre
js/analise.js              escala (real ou genérica, 1 px = 1 u.a.), eixos, phys(), predict(), salvamento por vídeo (persist)
js/desenho.js              vista com zoom (S.view), drawMain, drawOverlays; vetores no vídeo (desenharVetores), soma
                           de vetores (desenharSoma), setas do quadro atual para o toque (setasNoQuadro), círculo do
                           alvo só ao configurar a região (mostrarAlvo)
js/gestos.js               pinça, arrastar, toque; pegar, arrastar e grudar as setas dos vetores (soltarSeta)
js/vetores.js              conta das setas dos vetores (setas, vetorNoQuadro, × massa), toque numa seta (setaEm),
                           grudar ao soltar (grudar) e soma de vetores (somar). Sem DOM (testado no Node)
js/ajudapasso.js           botão "?" no título de cada passo com data-ajuda: mostra as notas do passo numa lista
                           suspensa (popup.js)
js/rastreio/modelo.js      cálculo do rastreamento: recorte, máscara, correlação, subpixel, evolução com âncora
js/rastreio/previsao.js    predictNext (pura: recebe as dimensões da imagem)
js/rastreio/rastreador.js  TR, autoSizeAt, initTemplate, trackFrame, runTrack
js/filtros.js              filtros de vídeo (contas do Tracker: brilho e contraste, realce, cinza, negativo), conferir o
                           salvamento, preparar e aplicarPixels. Sem DOM (testado no Node)
js/filtrospainel.js        painel dos filtros (passo Vídeo): botões, barra do escolhido, cinza, negativo, desligar todos
js/medidas.js              fita métrica e transferidor (Tape Measure e Protractor do Tracker): valores, texto, arrasto
                           das pontas (o vértice leva o transferidor), lugar das novas, lista do painel e excluir
js/medicao.js              "Medir este vídeo" (≡ → Diagnóstico): salto, arrasto, play e decodificador à parte, no
                           próprio celular; o resultado (S.medicao) entra no diagnóstico
js/cinematica.js           grandezas de uma trilha, como no Tracker: r, velocidade, aceleração e as angulares (θr, θv,
                           θa, θ, ω, α) (sem DOM: testado no Node); nomes, famílias e unidades das grandezas
js/definidas.js            grandezas definidas pelo usuário (o "Define…" do Tracker): leitor de expressões com as regras
                           do Tracker, ordem de cálculo, erros, atualizarDefinidas (registra em cinematica.js). Sem DOM
js/definir.js              editor das grandezas definidas no passo 5, Definir: parâmetros, funções, botões que inserem
js/teclado.js              o teclado do celular sem cobrir o campo em edição: espaço do teclado no fim do painel que
                           rola e rolagem até o campo (visualViewport); registrarJunto (o que aparece junto do campo)
js/popup.js                lista suspensa presa a um botão (comparar, família da grandeza do gráfico, colunas, o que
                           exportar, "?" de cada passo): abre abaixo dele,
                           fecha num toque fora, Esc ou Voltar (entra no histórico, como as gavetas)
js/comparar.js             botão "comparar" e lista dos objetos comparados no gráfico (S.comparar); o desenho das curvas
                           fica em dados.js (drawPlot). Controla o próprio histórico, como o fita.js
js/navegacao.js · ferramentas.js · paineis.js · dados.js · entradas.js · arquivos.js · diagnostico.js
```

Regras da estrutura:
- Os módulos foram separados das antigas seções do arquivo único movendo o código **sem alterá-lo** (só `import` e
  `export`); nenhum módulo altera variáveis de outro (só lê), e o estado compartilhado fica em `S`.
- Código de cálculo (sem DOM ao carregar) fica em módulos que o Node consegue importar, para ter testes rápidos
  (`tests/test_calculo.mjs`). `estado.js` usa `globalThis` por isso.
- Arquivo novo no aplicativo: inclua em `ARQUIVOS` no `sw.js` e mude `VERSAO` (o `test_offline.py` confere a lista).
  Todo arquivo de código novo começa com a linha da licença (`SPDX-License-Identifier: AGPL-3.0-or-later`).
- Objetos: `S.objs` (massas e cm) e `S.ativo` (índice do objeto ativo). `S.marks` é um *getter* definido em
  `objetos.js`: os pontos do objeto ativo (para o cm, os calculados). Escreva pontos só em `objeto.marks` de uma
  massa. Toda alteração de pontos, massas ou sistema passa por `persist()`, que aumenta `S.ver`; é o `S.ver` que
  manda recalcular o centro de massa (o rastreamento também aumenta `S.ver` a cada ponto).
- Abrir o `index.html` direto do disco não funciona mais (módulos exigem http). Para ver no computador:
  `python -m http.server` dentro desta pasta e abra `http://localhost:8000/`.

Coordenadas: toda posição (mira, marcas, escala, eixos) fica em **pixels da imagem exibida**, já girada e na
resolução nativa (`S.dispW × S.dispH`). `phys()` converte para unidades físicas com o eixo y para cima e o ângulo
do eixo x medido no sentido anti-horário.

## Decisões técnicas e armadilhas (todas encontradas em testes)

1. **WebCodecs + mp4box.js 0.5.4** (build UMD, globais `MP4Box` e `DataStream`, cópia local em `vendor/`).
   Só `ftyp` + `moov` vão para o mp4box; os dados (`mdat`) são lidos sob demanda com `File.slice`, por grupo de
   quadros. O `onReady` do mp4box exige `ftyp`; se o arquivo não tiver, um `ftyp` falso é usado.
2. **Tempo de cada quadro**: o carimbo do arquivo (`cts`) é lido e guardado em `S.frames[i].t` (play, diagnóstico,
   "taxa variável"). Na análise (tabela, gráfico, CSV, tempo na tela, previsão dos pontos e do rastreamento), desde
   21/11/2026 o tempo é **como no Tracker** (decisão do autor): `tempo(i)` (`analise.js`) usa o mesmo Δt para todos
   os quadros, a média do intervalo de análise (tempo do arquivo no quadro de fim − no de início, ÷ número de
   passos), com t = 0 no quadro de início. Conferido no `de_money.mp4`: o Tracker dá 33,38338 ms por quadro (a média
   do intervalo analisado; a do vídeo inteiro seria 33,3505 ms), e os tempos do aplicativo coincidem com os do .txt do
   Tracker até 5 µs. Mudar o início ou o fim do intervalo muda um pouco o Δt, como no Tracker; o bloco do intervalo
   mostra o "tempo por quadro". Desde 08/12/2026, a taxa de gravação informada pelo usuário (câmera lenta) troca esse
   Δt por 1/taxa, e o tempo inicial dele desloca t (linha "Taxa de gravação e tempo inicial" da especificação). Antes, a análise usava o carimbo de cada quadro, e um carimbo errado no arquivo virava
   um ciclo mais longo e uma velocidade pela metade. Teste: `salto_carimbo.mp4` (`gerar_videos.py`).
3. O quadro que sai do decodificador é identificado pela **ordem dentro do grupo** (de um quadro-chave ao próximo),
   não pelo carimbo de tempo: o decodificador do Chrome às vezes altera o carimbo de saída em vídeos com quadros B.
   O diagnóstico conta as divergências (`S.tsMismatch`). O rastreamento também identifica pela ordem e conta as
   divergências em `S.trackStats.desordem` (o test_rastreamento.py mostra o número quando falha). **Falha rara em
   aberto** (20/12/2026): o test_rastreamento falhou algumas vezes no computador (num vídeo diferente a cada vez, também
   na versão anterior aos filtros), com a massa rastreada sob o número de outro quadro (a posição batia, a 0,3 px, com a
   de um quadro uns 6 antes). Não se repetiu em mais de 100 rastreamentos seguidos, nem com a máquina sobrecarregada;
   trocar a ordem pelo carimbo seria arriscado (o Chrome às vezes o altera). Se voltar, o contador diz se o
   decodificador entregou os quadros fora da ordem. Na revisão para a V1 (21/12/2026): mais 15 rodadas inteiras do
   test_rastreamento sem falha, e a passada própria (`passada.js`, a mesma identificação pela ordem) conferida pelo
   código binário de cada quadro em 72 leituras com interrupções aleatórias, em 6 vídeos (quadros B, grupos longos,
   taxa variável, 1080p), sem nenhum quadro trocado.
4. **Cada `VideoFrame` é copiado na hora e fechado** (`OffscreenCanvas` + `transferToImageBitmap`). Decodificadores
   por hardware do Android têm poucos quadros de saída; a versão que usava `createImageBitmap` assíncrono travou no
   celular do autor depois de arrastar a barra. Há também um vigia de 8 s que recria o decodificador e tenta de novo.
5. A **rotação** guardada nos metadados (vídeos gravados em pé) é aplicada na cópia: os quadros em cache já estão girados.
6. **Caches**: baixa resolução (lado maior ≤ 960 px) numa janela de até 61 quadros (15 atrás, 45 à frente), e
   resolução cheia (lado maior ≤ 2560 px) para o zoom, só o quadro atual e o próximo da marcação. Desde a fase 2
   (21/11/2026): a baixa guarda só a janela, com no máximo `BAIXA` bytes (`estado.js`: 96 MB num aparelho de 8 GB,
   64 MB com 4 GB, 40 MB com 2 GB ou menos); num vídeo de até 960 px a resolução cheia **é** a baixa (`cheiaIgual()`,
   `conteiner.js`) e não há segunda cópia (desenho, lupa e rastreador já usam a baixa quando a cheia falta; a fila de
   trabalhos e o aviso de "carregando a resolução cheia" do zoom sabem disso). O orçamento vem de
   `navigator.deviceMemory`. O grupo seguinte é decodificado em segundo plano para
   não haver pausa ao avançar.
7. **Salvamento** em `localStorage` por vídeo (nome + tamanho + número de quadros), 0,3 s depois da última mudança,
   e na hora quando a aba é escondida ou fechada (`visibilitychange`/`pagehide`).
8. **Rastreamento**: correlação normalizada nas cores (RGB) em dois níveis: grosso (modelo com ~25 px de lado,
   busca ampla) e fino (resolução cheia até raio 60 px; acima disso, versão reduzida com no máximo 121 px de lado),
   com subpixel por parábola. O modelo tem **máscara circular** (os cantos do quadrado, quase sempre fundo, ficam
   fora da correlação), como a elipse do autotracker do Tracker. **Previsão** como a do Tracker (`predictNext`): com
   os até 4 últimos pontos e o tempo real de cada quadro, em cada eixo usa aceleração constante quando a aceleração
   é consistente, senão velocidade constante, senão fica parado (num pêndulo sintético a 30 quadros/s, o erro médio
   da previsão caiu de 2,5 px para 0,4 px em relação à velocidade constante). Se a semelhança
   ficar abaixo da exigência (0,55 / 0,7 / 0,85), uma segunda busca 2,5× maior; se ainda falhar, para no quadro e
   deixa a mira na posição prevista. O modelo evolui 20% por quadro, **recortado na posição exata com fração de
   pixel** (recortar no pixel inteiro acumulava deriva: erro de 15 px num vídeo 1080p), e é **ancorado 5% no modelo
   original** a cada quadro, como no Tracker, para não virar fundo num rastreamento longo. Durante o rastreamento,
   ele usa um decodificador próprio e o `pump` fica parado. **A tabela e o gráfico acompanham em tempo real**
   (pedido do autor em 02/12/2026; antes só eram refeitos no fim, e o gráfico aberto durante o rastreamento ficava
   parado): só o que está à vista (a tabela, refeita com o gráfico e a linha do quadro atual; sem ela, só o gráfico;
   aba inativa ou janela do gráfico recolhida, nada), com intervalo de no mínimo 150 ms que cresce com o custo de
   refazê-los (no máximo 1/10 do tempo). Refazer os dois sempre deixava o rastreamento de 5% a 11% mais lento no
   computador; deitado, com o gráfico recolhido, a velocidade não muda. Referência: `TemplateMatcher` (biblioteca osp) e
   `AutoTracker` (repositório tracker), GPL: só ideias, nenhum código copiado. Os dois recortes lidos a cada quadro
   (`cropRGBA` em `modelo.js` e o do tamanho do alvo em `rastreador.js`) ficam **sem `willReadFrequently`**, apesar do
   aviso do Chrome no console: com ele, o canvas sai da GPU e o rastreamento ficou mais lento (medido em 21/12/2026:
   no vídeo 1080p, de 52 para 28 quadros/s).
9. **Tamanho do alvo**: medido sozinho ao tocar na massa (`autoSizeAt`). Se o quadrado tiver mais fundo que objeto,
   o rastreador segue o fundo parado com semelhança alta **e termina como se tivesse dado certo**. Foi o que
   aconteceu no vídeo real do pêndulo (massa de 28 px, quadrado padrão de 109 px). Mexer no tamanho à mão desliga
   a medição automática.
10. **Artefato do claude.ai: obsoleto** (decisão do autor, 14/11/2026); só o GitHub Pages importa. Ainda resta no
    código o caminho da capacidade `downloads` (`window.claude.use("downloads")`); fora do claude.ai, o CSV é baixado
    por um `Blob`. Não remova esse caminho sem combinar.
11. O **vídeo de exemplo** está embutido como base64 (`SAMPLE_B64`, em `js/video/exemplo.js`); é o
    `tests/videos/exemplo.mp4` gerado por `tests/gerar_videos.py`.
12. **Service worker com rede primeiro**: com conexão, cada arquivo vem da rede (o usuário recebe a versão publicada
    sem precisar limpar cache) e a cópia é atualizada; sem conexão, ou sem resposta em 4 s, usa a cópia. O
    `clients.claim()` faz o service worker atender o aplicativo já na primeira visita (inclui as fontes, que o navegador
    só busca quando um caractere de cada subconjunto aparece).
13. **Fileira de objetos abaixo de Marcar ponto e Rastrear**: posta logo abaixo das ferramentas, ela empurrava
    *Marcar ponto* para fora da tela num celular de 412 × 915, e o usuário teria de rolar a página entre tocar no
    vídeo e marcar. Cuidado ao pôr qualquer coisa entre o vídeo e a barra de marcação. Os botões quebram linha:
    com rolagem para o lado, alguns ficavam escondidos.
14. **Salvamento no formato 2** (`v: 2`, com `objs`, `ativo` e `massUnit`). O formato 1 (uma massa, `marks` e `mass`)
    ainda é lido e vira a massa A; não remova essa leitura enquanto houver usuários com dados antigos. A cor de uma
    massa só é guardada (campo opcional `cor`) quando o usuário a trocou; sem o campo, vale a cor padrão da letra.
    O campo opcional `comparar` (22/11/2026) guarda os nomes dos objetos comparados no gráfico; ao reabrir, só os que
    ainda existem entram. Excluir um objeto tira o nome dele de `S.comparar` (um objeto novo com a mesma letra não
    entra sozinho).
15. **Cores lidas do CSS pelo JavaScript**: o desenho sobre o vídeo e o gráfico leem os tokens (`--amber`, `--line`,
    `--ov-edge`…) com `getComputedStyle` (`readOV` em `desenho.js`, `drawPlot` em `dados.js`) e redesenham quando o
    tema muda (`main.js` observa `data-theme` e `prefers-color-scheme`). Token novo usado no canvas: leia-o ali.
16. **Gaveta e histórico**: cada nível da gaveta (menu, página) faz `history.pushState`; fechar volta com
    `history.go(-nível)` e o `popstate` atualiza a tela. Assim o Voltar do Android fecha a gaveta em vez de sair do
    aplicativo. Com a gaveta aberta, `header`, `main` e `footer` ficam `inert`; antes de uma ação que abre o seletor de
    arquivo, o resto do aplicativo deixa de ser inerte (o campo `fileIn` está dentro do `main`).
17. **Celular deitado: mover, não recriar**. `paisagem.js` move os elementos que já existem (mesmos ids e
    eventos) para os contêineres de `#pais` e deixa um comentário no lugar de origem de cada um; ao girar para em pé,
    cada elemento volta para o comentário dele. Só move quando a diagramação muda (A, B, C ou em pé), porque mover
    tira o foco de um campo em edição. A condição é `(orientation: landscape) and (max-height: 500px)`; o Chrome
    a partir da versão 108 não muda o tamanho da página quando o teclado abre, então digitar não troca a diagramação.
    Os outros módulos avisam a paisagem por eventos (`va:antes-layout` em `layout()`, `va:paineis` em `renderData()`,
    `va:modo` em `setMode()`), sem importá-la, para evitar importações circulares no carregamento. Um vídeo 16:9 na
    coluna do centro bate na largura antes de ocupar a altura toda (limite da geometria com o painel a 37%).
18. **Desenho juntado num quadro de tela**: os gestos (pinça, arrastar a imagem, as pontas da escala e os eixos)
    chamam `agendarRender()`, que redesenha uma vez por `requestAnimationFrame`; `render()` direto cancela o
    pedido pendente. A lupa é desenhada dentro de `render()`, no mesmo ciclo do vídeo.
19. **Janela do gráfico (tela cheia)**: a captura do ponteiro (`setPointerCapture`) só começa quando o dedo anda
    8 px. Capturar já no `pointerdown` mudaria o alvo do clique e os botões do cabeçalho (recolher, y(t)/x(t))
    deixariam de funcionar. Na tela cheia, o `click` do gráfico em `dados.js` é ignorado: quem decide entre toque e
    toque duplo é a `janela.js`, que chama `irAoPontoDoGrafico()` depois da espera. `posicionarJanela()` é chamada
    no fim de `prepararLayout()`, depois de a classe `pais-c` ir para o `body` (se a `janela.js` ouvisse o
    `va:antes-layout` sozinha, rodaria antes, porque é importada antes da `paisagem.js`). Um `ResizeObserver` no
    `plotBox` redesenha o gráfico uma vez por quadro de tela enquanto a janela muda de tamanho.
20. **Gaveta dos objetos (deitado)**: a fileira `#objs` e o `#cmSel` são movidos para dentro da gaveta (`#pObjsCorpo`);
    na tela cheia, a gaveta inteira (`#pObjs`) vai para o `#pTopo` com o painel fechado e para o cabeçalho do painel
    (`#pAbas`) com ele aberto (`botoesDoTopo` em `paisagem.js`, desde 05/12/2026). Abrir faz `history.pushState({ va: "objs" })`
    e todo fechamento passa por `history.back()`; o `popstate` atualiza a tela (como na gaveta ≡). O toque fora é
    ouvido no `pointerdown` em fase de captura, sem consumir o toque, e ignora o ≡ e a gaveta ≡ aberta: um
    `history.back()` da gaveta dos objetos ao mesmo tempo que o `pushState` da gaveta ≡ fecharia o menu na hora.
    O clique nos botões dos objetos é tratado primeiro por `massas.js` (importado antes); `paisagem.js` só decide
    se a gaveta fecha. `reorganizar()` fecha a gaveta antes de qualquer mudança de diagramação; sem vídeo (um
    arquivo que não abriu), ela também fecha. Com o painel estreito (até 280 px de largura na linha da alça, numa
    *container query*), a alça mostra só a letra da massa ("● A"); na tela cheia não há contenção, porque lá a linha
    da alça tem a largura do conteúdo e a contenção a encolheria a zero.
    **Voltar uma vez só**: as duas gavetas fecham por `voltarHistorico()` (`gaveta.js`), que volta no histórico uma
    vez só até o `popstate` chegar (ou até 1 s). O `popstate` é assíncrono; sem a trava, dois pedidos seguidos (os
    dois dedos de uma pinça pousam juntos e dão dois `pointerdown` no mesmo quadro, ou Esc repetido) voltavam duas
    vezes, e o segundo Voltar **saía do aplicativo** (achado no debug de 16/11/2026, com teste em `test_paisagem.py`).
21. **Orientação**: o `"orientation"` do manifesto só vale no app instalado (numa aba, o Chrome ignora). No app,
    sair da tela cheia chama `screen.orientation.unlock()`, que volta à orientação do manifesto (deitado), e não à
    livre. `start_url`, `scope` e `id` são `"./"`, relativos ao manifesto, para funcionar dentro da subpasta do
    GitHub Pages. O `test_offline.py` pergunta ao próprio Chrome (`Page.getAppManifest` e
    `Page.getInstallabilityErrors`) se o manifesto é lido sem erros e se o aplicativo é instalável; o motivo
    "in-incognito" é descontado, porque a janela do Playwright é anônima. **Só deitado** (21/11/2026): o aviso
    `#gire` aparece com `(orientation: portrait)`, não com o contrário da condição da paisagem, para que computador
    e tablet deitados (mais de 500 px de altura) continuem com a diagramação de sempre. Ele cobre a tela (z 60,
    acima da gaveta ≡), mas a diagramação em pé continua montada por baixo: girar não mexe em S nem nos elementos.
    `localStorage` "va-retrato" = "1" libera a diagramação em pé; `helpers.abrir()` põe essa chave antes de o aplicativo
    carregar (`retrato=True`, o padrão), porque a maior parte dos testes roda em pé; o `test_paisagem.py` abre sem
    ela. Com o em pé liberado, girar em pé sai da tela cheia, como antes; sem ele, a tela cheia fica guardada.

22. **Leitura do arquivo e decodificação aos poucos** (fase 1, 21/11/2026). No celular do autor, cada leitura do
    arquivo custa ~0,9 s, qualquer que seja o tamanho (com `File.slice().arrayBuffer()`; no computador, 3 ms), e
    abrir um decodificador custa ~0,25 s. Por isso: (a) tudo o que lê o arquivo passa por `lerBytes()` (`leitor.js`),
    em blocos de 8 MB que ficam na memória (até 128 MB num aparelho de 8 GB), e um arquivo que cabe no limite é lido
    inteiro em segundo plano depois da primeira leitura (o índice, `conteiner.js`, também: um vídeo pequeno é uma
    leitura só); (b) `decodeGop` alimenta o grupo aos poucos (fila de até 4, evento `dequeue`) e para se o quadro
    atual sair do grupo (`serve()`), **sem recriar o decodificador** (nada de `reset()`/`configure()` de novo); um
    grupo abandonado não entra em `S.failed`; (c) ao parar no meio, os quadros que ainda vão sair são os que
    entraram e não saíram, na ordem de apresentação: com quadros B, **não** são os seguintes da ordem do grupo
    inteiro, e a lista `keep.P` é refeita (sem isso, quadros seriam guardados com o número errado); (d) o quadro
    pedido aparece assim que sai do decodificador (`onFrame` chama `agendarRender()`), sem esperar o grupo todo;
    (e) prévias: imagem de até 400 px do quadro-chave de cada grupo (`S.previa`, limite de 32 MB, saem as mais longe
    do quadro atual), feitas ao decodificar um grupo, em segundo plano quando não há mais nada a fazer (espaçadas por
    igual se não couberem todas) e, com o dedo arrastando (`S.arrasto`, `barra.js`), na hora, para o grupo debaixo
    do dedo; com o dedo arrastando, `nextJob` só faz prévias. `S.semFundo` para as prévias de fundo durante a
    medição; o `pump` para quando o rastreamento começa. **Há esperas no meio da alimentação** (leitura, fila): a cada
    passo, `decodeGop` confere se outro vídeo foi aberto (`S.gen`), e o `pump` não tenta de novo nem mostra erro de
    um vídeo já trocado (sem isso, abrir um vídeo durante as prévias de fundo do anterior mostrava por um instante
    "Não consegui decodificar este trecho").
23. **Memória** (fase 2, 21/11/2026). Limites da baixa e da cheia na armadilha 6. O rastreamento fecha o decodificador
    do aplicativo antes de abrir o seu (um só aberto por vez; o `pump` cria outro depois, ~0,25 s no celular) e lê o
    vídeo amostra por amostra pelo leitor (`lerAmostra`), não mais o grupo inteiro de uma vez. Com o aplicativo em
    segundo plano (`visibilitychange`, `S.oculta`), os quadros guardados, menos o atual, e o decodificador são
    devolvidos (o arquivo e as prévias ficam); ao voltar, o `pump` refaz a janela. Durante o rastreamento e a
    medição, nada é devolvido. Teto de tudo num aparelho de 8 GB: ~96 MB de baixa + 2 quadros em cheia + 32 MB de
    prévias + até 128 MB do arquivo.
24. **Sessão do decodificador e grupos longos** (21/11/2026, depois do teste da fase 2 no celular: engasgos no play
    do `Test_videos/Pendulum_test.mp4`, 1080p com só 2 grupos de até 158 quadros). Cada pedido decodificava do
    quadro-chave até o fim do grupo e esvaziava o decodificador (`flush`, que exige um quadro-chave depois): no play,
    cada reposição da janela recomeçava do quadro-chave (127 recomeços em 300 quadros no `gop150.mp4` de teste).
    Agora `keep` é uma **sessão**: o grupo, até onde foi alimentado (`fed`) e quantos quadros já saíram (`k`). Um
    pedido no mesmo grupo cujo menor quadro que falta ainda não saiu **continua** de onde a sessão parou; o pedido
    alimenta só até o último quadro que quer, mais `MARGEM` (3) amostras que empurram os quadros para fora do
    decodificador; a reposição não passa do fim da janela. A sessão só termina (`terminarSessao`, com o `flush` e a
    lista de saída refeita) ao trocar de grupo, voltar para trás no grupo, fazer uma prévia, chegar ao fim do grupo
    ou quando o quadro atual pedido não sai logo. Cuidados que apareceram nos testes: (a) guardar tudo o que sai
    dentro da janela **atual** (um quadro preso no decodificador sai durante um pedido seguinte, que começa mais à
    frente); (b) o descarte da baixa resolução tira primeiro os quadros fora da janela, depois os de trás, e os da
    frente por último (o descarte pelos usados há mais tempo tirava justamente os quadros à frente no play, guardados
    antes e ainda não mostrados); (c) um quadro que já entrou e não saiu (`pendente()`) não conta como faltando; (d)
    resultado "pendente" (com quadros B, um quadro P fica preso até entrarem os B anteriores a ele) e "abandonado"
    não são falha, e um grupo só é marcado como falho se o quadro ainda era o que se queria (sem isso, um salto no
    meio de um pedido marcava o grupo e o aplicativo nunca mais o decodificava). `S.sessoes` conta as sessões.
25. **Tudo acompanha o quadro atual** (21/11/2026, pedido do autor): `quadroMudou()` (`navegacao.js`) redesenha o
    vídeo com as marcas, destaca a linha da tabela e a rola para a vista dentro do `#tblWrap` (nunca a página; só o
    necessário para ficar abaixo do cabeçalho fixo), redesenha o gráfico (anel âmbar no ponto do quadro atual;
    `S.graficoNoQuadro`) e move o indicador da barra de quadros. `show()`, o avanço do play (`tick`) e o começo do
    play passam por ela: antes o play só redesenhava o vídeo, e o gráfico, a tabela e a barra ficavam parados até
    o play parar. O play (`tick`, `navegacao.js`) só avança para o próximo
    quadro quando chega a hora dele e ele já está decodificado; atrasado, o relógio recomeça desse quadro.

26. **Cópias offline num endereço de origem dividido** (22/11/2026, na mudança para o repositório próprio): as
    cópias do service worker (Cache Storage), como o `localStorage`, pertencem ao endereço de origem
    (`abathvictor.github.io`), que o aplicativo divide com o endereço antigo (`Physics_artifacts/Tracker-mobile/`)
    e com o Laboratório de Oscilações. O `sw.js` apagava, ao ativar, todas as cópias com nome diferente do seu: com
    dois aplicativos na mesma origem, um apagaria as do outro. Agora o nome tem o prefixo `vam-`, e cada um só apaga
    as cópias com o seu prefixo; o service worker de despedida do endereço antigo só apaga as `videoanalise-N`. O
    `localStorage` dividido é o que leva as marcações dos usuários para o endereço novo sem nada a fazer (mesmas
    chaves). Mudar de conta do GitHub ou usar um domínio próprio mudaria a origem, e as marcações ficariam para trás.

## Testes

Os testes abrem o aplicativo, servido por um servidor local que o próprio `helpers.py` sobe, num **Google Chrome de verdade** (o Chromium do Playwright não decodifica H.264),
com tela de celular e toque simulado, e comparam o que o aplicativo mede com vídeos sintéticos cuja trajetória é
conhecida (a equação está em `tests/gerar_videos.py`; o número de cada quadro está codificado em 12 quadradinhos
no topo da imagem).

```bash
pip install -r tests/requirements.txt      # Playwright e Pillow; não precisa de "playwright install"
python tests/gerar_videos.py               # uma vez; precisa do ffmpeg no PATH (libx265 é opcional)
python tests/test_decodificacao.py         # quadro certo, tempo de cada quadro, taxa variável, quadros B, rotação, tempo como no Tracker (salto_carimbo.mp4), HEVC
python tests/test_marcacao.py              # play, intervalo, pinça, marcação, velocidade e aceleração contra as derivadas da equação e o seletor da grandeza, grandezas angulares e graus/radianos, rastro, vetores (contagem, × massa, esticar), arrastar e grudar as setas, Repor, soma de vetores, "marcar a massa" (ligado só sem pontos, ao entrar, ao trocar a massa e ao apagar), mira acompanhando o play, círculo do alvo só ao configurar, CSV nos dois formatos (com a calibração, colunas na ordem do Tracker), play sincronizado com o gráfico, a tabela e a barra, recuperação
python tests/test_rastreamento.py          # medição do alvo, precisão, um decodificador só, perda do alvo, botão Parar, desligar "marcar a massa" para o rastreamento
python tests/test_definidas.py             # grandezas definidas (passo 5, Definir): parâmetro, função com os botões que inserem, nomes recusados, E = K + m*g*y, erros, gráfico, tabela, CSV, recarregar, excluir
python tests/test_tempo.py                 # taxa de gravação (Δt, velocidade, resumo, selo, texto inválido), tempo inicial (mudar o início e a taxa), ±, recarregar, voltar ao tempo do arquivo, aviso de câmera lenta (camlenta.mp4) e diagnóstico
python tests/test_historico.py             # desfazer e refazer: pontos (ir ao quadro), refazer limpo por uma ação nova, campo como um passo, eixos, criar e excluir massa, definidas, taxa, rastreamento como um passo, exibição fora, limite de 50, outro vídeo zera, botões na barra deitado
python tests/test_filtros.py               # filtros de vídeo: a tela (WebGL) igual à conta em 9 combinações, recortes do rastreamento e lupa filtrados, painel (barras, zerar, cinza com pesos, negativo), fora do desfazer, recarregar, desligar todos, bloco no passo Vídeo deitado (dentro e fora da tela cheia); estrobo: rastro nas posições da grade e com a cor da massa, mesma imagem por qualquer caminho, rastreamento sem estrobo, passada interrompida e refeita, recarregar
python tests/test_saida.py                 # saída: algarismos significativos (tabela, salvamento; o CSV sempre no automático), imagem do quadro (PNG pelo compartilhar, marca no lugar, igual em Marcar, filtros, sem compartilhar salva, compartilhar recusado), vídeo (reaberto no aplicativo: quadros certos e na ordem, já girado, duração do original; MP4 comum com o índice antes; marca no lugar), Cancelar, com o estrobo, gaveta
python tests/test_medidas.py               # fita métrica e transferidor: valores conferidos com a conta (eixos girados, sem escala, radianos), sinal do ângulo nos quatro quadrantes e 180°, arrasto com a lupa (o vértice leva tudo), nenhum ponto marcado, lugar das novas, limite de 5, excluir em dois toques, desfazer, recarregar, dados estragados, etapa Medidas deitado (dentro e fora da tela cheia)
python tests/test_massas.py                # escala genérica, duas massas, cm vazio e escolha das massas, dois cm, CSV com vários objetos, escolher o que exportar, comparar no gráfico, excluir (inclusive a última massa), migração
python tests/test_tema.py                  # cores dos dois temas, contraste de todo texto, theme-color, tema manual, mira, pontos futuros, cor da massa
python tests/test_gaveta.py                # gaveta ≡: abrir, fechar (✕, toque fora, Esc, Voltar), páginas (Diagnóstico com "Medir este vídeo"; Sobre com a licença e o link para o código-fonte), tema, cada ação, botão "?" em todos os passos
python tests/test_paisagem.py              # deitado (915 × 412), sem liberar o em pé: aviso "Gire o celular", abre em tela cheia, etapas, barra e alças, pinça, gaveta dos objetos, pior caso 10 massas + 2 cm, girar, B, C, janela do gráfico (arrastar, bordas, mínimo, toque duplo, lugar lembrado), gaveta ≡, Voltar uma vez só (pinça e Esc duplo), alça a 640 × 360, temas, arquivo que não é vídeo
python tests/test_lupa.py                  # lupa da escala e da origem dos eixos: só nas pontas da fita e na origem (não ao girar os eixos), lado certo perto das bordas, pixel do centro, some ao soltar; número da fita (abrir, Enter, valor errado, Esc, Voltar, toque fora, ≡, não abre em Marcar)
python tests/test_desempenho.py            # fases 1 e 2, com a leitura lenta do celular simulada (0,9 s) e decodificação por software: arquivo em poucas leituras, abrir vídeo durante a decodificação do anterior, arrasto na barra e na alça com prévia, quadro exato e certo ao soltar, quadros B com trabalho abandonado, play sem pular quadros, play com grupos longos sem recomeçar do quadro-chave (gop150.mp4), memória dentro dos limites, segundo plano, vídeo de até 960 px sem cópia repetida
python tests/test_offline.py               # modo avião com o aplicativo aberto, recarregar sem conexão, lista do sw.js, nada externo, app instalável e deitado
node tests/test_calculo.mjs                # previsão, máscara, correlação, modelo de objetos e grandezas cinemáticas (exatas no movimento uniformemente acelerado, pontas, ponto faltando; angulares no movimento circular uniforme e num pêndulo), direto no Node (sem navegador)
node tests/test_comentarios.mjs            # padrão dos comentários: bloco @file em cada arquivo e JSDoc em cada função do módulo, com um @param por parâmetro, e a linha da licença em cada arquivo de código
python tests/medir_desempenho.py [--software] [--leitura-lenta] v.mp4   # não é teste: a mesma medição do "Medir este vídeo" do celular, para comparar antes e depois
python tests/gerar_capturas.py            # não é teste: gera as figuras do manual (docs/img/manual/*.png) com o vídeo de exemplo analisado, deitado (915 × 412), com os selos numerados; rode de novo quando a tela ou os textos mudarem
```

Cada teste imprime `ok`/`FALHA` por item e sai com código 1 se algo falhar. Variáveis opcionais: `CHROME_PATH`
(outro executável do Chrome). Por hora o aplicativo só funciona deitado; `helpers.abrir()` libera a diagramação em pé
(chave "va-retrato"), onde roda a maior parte dos testes, e o `test_paisagem.py` abre sem ela, como o usuário. Os vídeos ficam em `tests/videos/`, fora do git.

Resultados de referência (computador, decodificação por software): tempo de cada quadro igual ao do arquivo
(erro ≤ 6 µs, resolução do próprio arquivo); rastreamento com erro máximo de 0,4 px nos vídeos de 360 a
720 px e 0,64 px no 1080p com massa de 230 px (antes da âncora, da máscara circular e da previsão por aceleração
eram 3,0 px nesse vídeo); de 69 a 119 quadros/s (medido em 14/11/2026).

No Windows, rode os testes com `PYTHONIOENCODING=utf-8`: sem isso, o console não imprime caracteres como "₁" e
o teste para com `UnicodeEncodeError`.

## Desempenho medido no celular do autor

Vídeo 1080p a 30 quadros/s, H.264: decodificação por hardware; cerca de 10 ms por quadro e 320 ms por grupo de
30 quadros; varredura do vídeo inteiro a 108 quadros/s. A velocidade do rastreamento no celular ainda não foi medida.

## Pendências

- ~~Grandezas cinemáticas~~ (plano aprovado pelo autor em 23/11/2026, feito no mesmo dia em três etapas: cálculo e
  gráfico, tabela, exportar e copiar; especificação nas linhas "Grandezas", "Tabela e gráfico", "Saída" e "Estrutura
  do CSV").
- ~~Rastro curto no vídeo~~ (pedido do autor em 22/11/2026, feito em 23/11/2026; especificação na linha "Rastro").
- ~~Vetores no vídeo~~ (feito; a D, soma de vetores, conferido pelo autor no celular em 06/12/2026) (plano aprovado pelo autor em 28/11/2026; pesquisado no `PointMass`, `VectorStep`
  e `TToolBar` do Tracker). Etapas, um commit cada, com teste do autor no celular depois da B e da C:
  - ~~A. botão "?" nas instruções da etapa Marcar~~ (feito; linha "Instruções dos passos");
  - ~~B. vetores~~ (feito em 28/11/2026; linha "Vetores");
  - ~~Ferramentas no painel~~, antes da C (decisões do autor em 28/11/2026, depois de testar a B no celular: o toque
    no vídeo não podia mais mover sempre a mira, senão é impossível tocar num vetor; linha "Ferramentas no painel").
    Feito no branch `ferramentas-no-painel` (commit `077054a`) e juntado ao `main` em 28/11/2026, com a bateria
    inteira passando depois do merge. Testado pelo autor no celular (29/11/2026): pediu que a faixa de Marcar
    ponto, Apagar e Rastrear deixasse de ficar fixa ao rolar o Parâmetros (falta espaço na tela do celular); feito
    no mesmo dia, junto com a C.
  - ~~C. arrastar~~ (feito em 29/11/2026, na própria etapa Marcar com "marcar a massa" desligado; linha "Vetores").
    Testada pelo autor no celular em 29/11/2026: aprovada, com o pedido de "marcar a massa" vir ligado só quando a
    massa ativa não tem pontos (feito junto com a D; linha "Ferramentas no painel").
  - ~~D. soma de vetores~~ (feito em 29/11/2026, como o Vector Sum do Tracker; linha "Vetores"). Conferida e validada pelo
    autor no celular em 06/12/2026 (parcelas finas e resultante grossa, e o toque na resultante quando ela cruza outra
    seta).
  - Correções depois do teste do autor (29/11/2026): a regra do "marcar a massa" não valia ao trocar a massa ativa
    dentro da Marcar (só ao entrar nela); no play, a mira ficava parada no quadro onde o play começou (só os saltos
    passavam por `show`; agora `miraNoPonto` em `navegacao.js` vale para os dois); e, a pedido do autor, o **círculo
    tracejado do alvo do rastreamento** só aparece enquanto se configura a região (mexer no tamanho do alvo, ligar a
    medição automática, a medição ao tocar na massa) e some 1,5 s depois (`mostrarAlvo` em `desenho.js`); a mira
    continua.
  - Inspeção pedida pelo autor (29/11/2026, depois das últimas rodadas). Defeitos corrigidos: deitado, a página Ajuda
    da gaveta ≡ saía vazia (procurava os passos em `.panel`, de onde a diagramação deitada os tira para `#pParam`;
    defeito antigo); desligar "marcar a massa" durante o rastreamento não o parava (agora para); "Repor os vetores"
    aparecia com uma seta solta só de um tipo desligado; a seta selecionada mantinha o destaque depois de religar
    "marcar a massa". Incoerências: o aviso de "marcar a massa" desligado deixou de ser alerta (é o estado normal de
    uma massa já marcada) e só fala de setas com vetores ligados; as instruções da Marcar dizem que "marcar a massa"
    precisa estar ligado e que o círculo do alvo aparece por um instante. Obsoletos: o rodapé `#pRodape` (sem uso
    desde 28/11/2026), comentários de "faixa fixa", "liga ao entrar" e "até 4 das 9", comentários fora do lugar em
    `entradas.js` e `analise.js`, a lista de arquivos (faltavam `vetores.js` e `ajudapasso.js`). "Página" trocado
    por "aplicativo" nos textos que o usuário vê (rodapé dos créditos, erro do mp4box, diagnóstico); comentários
    internos com "página" no sentido do navegador (rolar, recarregar) ficaram.
  - Busca profunda pedida pelo autor (02/12/2026), no código inteiro (leitura dos módulos de estado, dados, objetos,
    massas, painéis, gestos, navegação, barra, diagramação deitada, janela do gráfico, listas suspensas, fita, lupa,
    rastreamento e service worker, e varreduras automáticas de ids, classes, importações e exportações sem uso).
    Defeitos corrigidos: **exportar ou copiar só um centro de massa dava erro** (`massaTxt` lia o valor de massa, que o
    cm não tem; agora a primeira linha diz "massa: cm A = massa A + massa B · massa total …"); no CSV com vários
    objetos, os centros de massa deixados de fora ainda ganhavam linha no cabeçalho; excluir a massa ativa deixava a
    seguinte ativa sem as regras de escolher um objeto ("marcar a massa" e a mira continuavam os da excluída); sem
    nenhuma massa, o selo do passo 5 dizia "informada" (agora "nenhuma massa"); o formato do CSV recuperado do
    salvamento não era conferido. Obsoletos retirados: campos do estado sem uso (`zoom`, `lastGrab`, `brands`,
    `nKey`), exportações sem uso (`fitaAberta`, `emPaisagem`, `temaEfetivo`, `esquecerArquivo`; `MQ` ficou local), a
    regra CSS `.meas-row` (da linha única de massa, fora do HTML desde 14/11/2026), a importação `tick` do rastreador.
    Textos corrigidos: o cabeçalho do rastreador dava a entender que o Tracker usa correlação normalizada (usa SSD); a
    janela do gráfico e este HandOff diziam que Marcar ponto e Rastrear somem com o gráfico maximizado; abas e gaveta dos
    objetos em `paisagem.js`; seletor do gráfico (5 famílias); `popup.js`; parâmetro da lupa; "; A distribuição" na
    página Sobre; JSDoc que faltava em `sw.js` (o teste de comentários só confere `js/`). Investigado e descartado:
    abrir uma lista suspensa com outra aberta falhava só com os cliques instantâneos do Playwright (com o tempo de um
    toque de verdade, a volta do histórico termina antes do clique).
- **PLANEJADO: etapa "Análise"** (pedido do autor em 28/11/2026: "uma parte dedicada à análise dos dados", como o
  Data Tool do Tracker; plano montado em 28/11/2026, **ainda não aprovado: decisões em aberto no fim**; nada de código
  ainda). Pesquisado no Data Tool (biblioteca OSP: `DataToolTab`, `DatasetCurveFitter`, `DataToolStatsTable`,
  `tools.properties`; dois arquivos lidos só em parte).
  - **O que o Data Tool do Tracker tem**:
    - ajuste de curva ("Curve Fitter") com as funções reta, parábola e cúbica, seno `A*sin(B*x+C)+D`, seno amortecido
      `A*exp(E*x)*sin(B*x+C)+D`, gaussiana `A*exp(-(x-B)^2/(2*C^2))`, exponencial `A*exp(B*x)+C`, potência `A*x^B` e
      logaritmo `A*ln(x)+B`. Faz o ajuste automático ("Autofit": HessianMinimize e, se piorar, Levenberg–Marquardt) e
      mostra o desvio RMS, a incerteza de cada parâmetro ("valor ± σ", só com o ajuste automático) e o R² de uma
      regressão linear dos dados. Cada parâmetro pode ser fixado, e editar um valor desliga o ajuste automático;
    - funções do usuário ("Fit Builder");
    - estatísticas: máx, mín, média, dp (n−1), ep = dp/√n e n, só nas linhas selecionadas se houver;
    - medidas no gráfico: coordenadas, inclinação (tangente), área entre dois limites, "medir o ajuste" e deslocar a
      origem;
    - espectro de Fourier, em janela própria;
    - colunas novas por expressão ("Data Builder");
    - qualquer coluna em qualquer eixo; selecionar pontos com uma caixa; copiar imagem, dados e parâmetros.
    - Não confirmado: a sintaxe das expressões e a lista de funções, as opções do Fourier, barras de erro, escala
      log e ajuste só nos pontos selecionados.
  - **Por que não copiar a tela do Data Tool** (resposta ao autor): a conta é barata no celular. O problema é a
    interface. Ela mostra seis painéis ao mesmo tempo e usa clique direito, passar o mouse, Ctrl+clique, atalhos de
    teclado, arrastar colunas até os eixos e digitar fórmulas. Todas as funções podem existir, cada uma pensada para o
    toque (o aplicativo é só para celular: sem teclado nem mouse).
  - **Onde e como**: etapa nova **"Análise"**, a 7ª, depois de Dados, com ícone próprio (decisão do autor). Na área
    central, no lugar do vídeo, um **gráfico de análise grande**; um toque num ponto leva o vídeo àquele quadro. No
    painel da direita, as abas **Ajuste · Estatística · Medidas · Colunas**. O objeto é o ativo (alça dos objetos).
  - **Peças**:
    1. gráfico com **eixos escolhíveis**: botões "x: t ▾" e "y: x ▾", com a lista com grupos (`listaGrandezas`); dá v × x
       (espaço de fase) e y × x (trajetória);
    2. **seleção do trecho** por duas alças no eixo horizontal (como as do intervalo), no lugar da caixa do mouse; por
       padrão, todos os pontos;
    3. **estatísticas** como as do Tracker, de x e de y, no trecho;
    4. **ajuste de curva**:
       - as funções prontas do Tracker, num menu;
       - polinômios por mínimos quadrados exatos e as outras por Levenberg–Marquardt;
       - valores iniciais calculados dos dados (no seno, a frequência pelos cruzamentos do zero);
       - parâmetros ± incerteza, desvio RMS e R², e a curva desenhada sobre os pontos;
       - fixar um parâmetro e editar um valor (desliga o automático; botão "ajustar de novo");
       - "copiar resultado" em texto para o relatório;
    5. **medidas** com uma alça que percorre a curva e o valor acima do dedo (como a lupa da escala): coordenadas,
       inclinação (tangente, com unidade), área entre duas alças (unidade y·x) e "medir o ajuste";
    6. **colunas do usuário** (Data Builder): nome e expressão montada num **teclado de botões**:
       - grandezas, funções (sen, cos, exp, ln, √, |x|, ^), π e números; nada de teclado do sistema;
       - interpretador próprio, sem executar código; expressão inválida em vermelho, com o motivo;
       - as colunas entram na tabela, nos gráficos, na análise e no CSV, e vão no salvamento do vídeo;
    7. **ajuste personalizado** (Fit Builder): função do usuário com parâmetros A, B, C…, no mesmo teclado;
    8. **espectro de Fourier** de y(t) no trecho, com o pico destacado (frequência e período).
  - **Módulos novos**: `ajuste.js`, `estatistica.js`, `expressao.js` e `fourier.js` (matemática, sem DOM, testados no
    Node) e um módulo da interface da Análise com gráfico próprio. Eles só leem os dados por `rows()`. Com o outro
    agente trabalhando em paralelo (vetores, etapas C e D), as ligações em arquivos comuns (`index.html`,
    `paisagem.js` para a etapa nova, `sw.js`, `main.js`, CSS, HandOff, CHANGELOG) devem ser feitas fora dos commits
    dele.
  - **Testes**:
    - ajuste com dados sintéticos de parâmetros conhecidos e ruído: recuperar os parâmetros dentro da incerteza;
      conferir as incertezas da reta contra as fórmulas exatas;
    - estatística e Fourier contra valores calculados à mão;
    - interpretador: precedência dos operadores, funções e erros;
    - interface no navegador, com capturas de tela deitado.
  - **Fases propostas**, um commit cada, com teste no celular entre elas:
    1. etapa, gráfico com eixos escolhíveis, seleção do trecho e estatísticas;
    2. ajuste com as funções prontas;
    3. medidas;
    4. colunas do usuário;
    5. ajuste personalizado;
    6. Fourier.
  - **Decisões em aberto, para o autor**:
    1. gráfico no lugar do vídeo na etapa Análise (proposta), ou o vídeo pequeno num canto?
    2. grandezas derivadas do ajuste do seno e do seno amortecido (período T = 2π/B, frequência, amortecimento) junto
       dos parâmetros? O Tracker não tem, mas é o que as atividades de massa-mola e pêndulo pedem;
    3. incerteza dos parâmetros: a padrão de laboratório (matriz de covariância, como o `curve_fit` do Python;
       proposta) ou a do Tracker (curvatura do χ²)?
    4. parâmetros e curva ajustada também no CSV exportado, ou só no "copiar resultado"?
    5. a ordem das fases está boa?
- ~~Botão "?" em todos os menus~~ (pedido do autor em 29/11/2026; feito no mesmo dia, linha "Instruções dos
  passos"); conferido pelo autor no celular em 06/12/2026.
- Decididas para depois: **suporte a iOS** e **otimizar a sensibilidade do toque**.
- **LEVANTAMENTO: ferramentas do Tracker que ainda faltam** (pedido do autor em 02/12/2026, fora o Data Tool, que é a
  etapa Análise acima; nada decidido nem planejado ainda). Conferido na documentação do Tracker espelhada em
  `opensourcephysics.github.io/tracker-website` (páginas tracks, coords, videos, video_filters, plotview; a ajuda em
  physlets.org recusa leitura automática) e no código-fonte (`PointMass.java`, `tracker.properties`).
  - **Já existem** (às vezes adaptadas): massa pontual, centro de massa, vetores r⃗ v⃗ a⃗ (p⃗ e F⃗) com esticar e
    arrastar, soma de vetores, fita de calibração (Calibration Stick/Tape), eixos fixos, unidades (comprimento, massa,
    graus/radianos), intervalo e passo do clipe, rastreamento automático, rastro, gráfico com "comparar", tabela com
    colunas escolhidas, exportar e copiar dados.
  - **Medição e calibração**: Tape Measure (fita métrica: distância e ângulo entre dois pontos, sem calibrar),
    Protractor (transferidor), Circle Fitter (círculo pelos pontos: centro e raio), Calibration Points (dois pontos de
    coordenadas conhecidas, também só x ou só y) e Offset Origin (um ponto de coordenadas conhecidas).
  - **Trilhas**: Vector (vetor livre, por exemplo uma força aplicada, que entra na soma), Line Profile (brilho ao longo
    de uma linha) e RGB Region (cor e brilho numa região, quadro a quadro), Clone (copiar uma trilha).
  - **Modelos**: Kinematic Model (partícula com x(t) e y(t) dados), Dynamic Model (cartesiano e polar, a partir das
    forças), Two-Body System e External Model (dados de fora como trilha), para comparar o modelo com o vídeo.
  - **Sistema de coordenadas**: origem, ângulo e escala que variam de quadro em quadro ("Fixed Origin/Angle/Scale"
    desligados; câmera que se move) e Reference Frame (ver tudo a partir de uma massa ou do centro de massa; útil em
    colisões); "Locked".
  - **Clipe e vídeo**: taxa de quadros (dt) verdadeira e tempo inicial no Clip Settings (vídeos em câmera lenta cujo
    arquivo guarda a taxa de reprodução, não a de gravação); filtros de vídeo (brilho/contraste, deinterlace,
    estroboscópico, fantasma e fantasma escuro, tons de cinza, negativo, linha de base, soma/média, perspectiva,
    redimensionar, girar, distorção radial).
  - **Dados** (fora do Data Tool; **plano decidido em 05/12/2026**, ver "PLANO DOS DADOS" abaixo; E1 a E4 feitas): grandezas da massa pontual do Tracker que faltam na tabela, no gráfico e no CSV:
    p_{x}, p_{y}, p, θ_{p} (momento linear), K (energia cinética), L (comprimento do caminho), m, a força resultante
    (ma_{x}, ma_{y}, ma, θ_{ma}), pixel_{x} e pixel_{y} e o passo (step); gráfico com qualquer grandeza no eixo
    horizontal (y × x, v × x) e vários gráficos empilhados; "Define…" (Data Builder: funções e parâmetros do usuário
    como colunas, por exemplo a energia mecânica); formato dos números por grandeza.
  - **Arquivo e edição**: salvar e abrir `.trk` (já no roteiro como futuro; princípio de compatibilidade), desfazer e
    refazer em vários passos, exportar o vídeo com as marcas (vídeo, GIF animado ou imagens) e copiar a imagem.
  - Menos importantes no celular: World View (as trilhas sem o vídeo, em coordenadas do mundo) e Page View (notas e
    instruções por aba).
  - **ORDEM APROVADA pelo autor em 08/12/2026** (cada fase com plano detalhado antes do código e teste do autor no
    celular entre elas): (1) taxa de quadros verdadeira e tempo inicial (**feita em 08/12/2026**, linha "Taxa de
    gravação e tempo inicial" da especificação; falta o teste do autor no celular, em especial se o celular dele grava
    a marca da câmera lenta: abrir um vídeo em câmera lenta e ver a linha "gravação" do diagnóstico); (2) desfazer e refazer (**feita em 08/12/2026**, linha "Desfazer e refazer" da especificação; conferida pelo
    autor no celular em 21/12/2026); **(2½) salvar e abrir
    `.trk`** (decisão do autor: depois da fase 2, para cada ferramenta seguinte já nascer no formato do Tracker;
    **suspensa pelo autor em 19/12/2026**, até ele decidir retomá-la); (3) fita
    métrica e transferidor (**feita em 19/12/2026**, linha "Fita métrica e transferidor" da especificação; a etapa
    passou a se chamar Medidas; conferida pelo autor no celular em 21/12/2026); **fases 4 a 8 e 10 suspensas pelo autor em 21/12/2026**, até ele decidir retomá-las: (4) origem por um ponto conhecido e pontos de calibração; (5) círculo pelos pontos; (6)
    modelos: 6a cinemático, 6b dinâmico (cartesiano e polar), 6c dois corpos; (7) vetor livre e copiar trilha; (8)
    referencial de uma massa ou do centro de massa; (9) filtros de vídeo: 9a brilho, contraste, realce, cinza e negativo (**feita em 20/12/2026**, linha "Filtros de
    vídeo" da especificação; o autor pulou para as fases 9 e 11 em 20/12/2026; aprovada pelo autor no celular em 21/12/2026), 9b
    estroboscópico, fantasma e fantasma escuro (**feita em 20/12/2026**, no botão "Estrobo"; conferida no celular em 21/12/2026: leitura em tempo aceitável e rastro nítido); (10) câmera em movimento (origem, ângulo e escala por quadro); (11) saída (**feita em 20/12/2026**, na linha "Saída"
    da especificação; decisões do autor: algarismos significativos em vez do formato por grandeza, imagem em PNG pelo
    compartilhar, vídeo MP4 do intervalo com o passo "a cada"; GIF depois, se fizer falta; conferida no celular em 21/12/2026: o compartilhar abre direto, o tempo de exportação é adequado, o vídeo toca na galeria e no WhatsApp e as marcas seguem o padrão do aplicativo; em 21/12/2026, o CSV e o Copiar voltaram ao formato automático de antes da fase 11, e as incertezas ficaram para o Data Tool: ver "PLANO DAS INCERTEZAS"). **Fora por ora** (proposto junto
    com a ordem): perfil de brilho, região RGB, perspectiva, distorção radial, modelo externo, World View e Page View.
- **PLANO DOS DADOS** (decisões do autor em 05/12/2026; E1 a E3 feitas e conferidas no celular; vários gráficos ao mesmo tempo ficam para o futuro, a tela é
  pequena demais):
  - **E1, grandezas da massa pontual**: feita em 05/12/2026 (linha "Grandezas" da especificação); conferida pelo autor no
    celular em 06/12/2026.
  - **E2, qualquer grandeza no eixo horizontal**: feita em 05/12/2026 (linha "Eixos do gráfico" da especificação);
    conferida pelo autor no celular em 06/12/2026. O combinado: `S.plotX`, t por padrão; a escolha vai no salvamento; o toque no
    **nome de cada eixo**, dentro do gráfico, abre a lista agrupada de todas as grandezas (como o clique no rótulo do
    eixo no Tracker); o seletor família + botões continua como caminho rápido do eixo vertical. Os botões das grandezas
    e o da família **encolhem juntos** com o espaço (o texto até 1/3, a área de toque nunca abaixo de ~24 px) e, sem
    espaço, **somem juntos**; o toque no nome do eixo continua. A linha liga os pontos na ordem dos quadros (a trajetória y × x sai certa, mesmo voltando);
    **sem forçar a mesma escala** nos dois eixos (como o Tracker); o toque no gráfico vai ao ponto mais perto em 2D
    quando o eixo horizontal não é t; as coordenadas do ponto atual mostram t e as duas grandezas.
  - **E3, exportar o gráfico personalizado**: feita em 05/12/2026 (linha "Gráfico como imagem" da especificação);
    conferida pelo autor no celular em 06/12/2026, também com vários arquivos seguidos no Android. O combinado: escolher as grandezas do eixo vertical (uma ou
    várias), a do horizontal e os objetos (padrão: o que está na tela). Com várias grandezas, o usuário escolhe entre
    **um arquivo por grandeza** e **todas empilhadas** numa imagem, com o mesmo eixo horizontal.
  - **E4, "Define…" (funções do usuário)**: plano aprovado pelo autor em 06/12/2026, pesquisado no código do Tracker
    (`DataFunction`, `FunctionPanel`, `FunctionEditor` e o leitor `SuryonoParser` do OSP). Decisões: (1) cada função vale
    para **todos os objetos do vídeo**, cada um com as suas grandezas e a sua massa `m` (no Tracker, cada trilha tem as
    suas; no `.trk`, quando existir, a função vai em cada trilha); (2) digitação com o **teclado do celular mais uma fileira
    de botões que inserem** grandezas, parâmetros, operadores e funções; nomes como os do Tracker sem os índices (`vx`,
    `θr`, `pixelx`); (3) **unidade opcional**, um texto do usuário, sem conversão (o Tracker não tem); (4) o "Definir…"
    fica **na etapa Massas**, que muda de nome (a combinar), e as listas dos eixos terminam com "Definir…", que abre o
    mesmo editor; (5) ângulos nas expressões **sempre em radianos**, como no Tracker; nomes iguais a grandezas, funções,
    constantes ou a outra definição são **recusados**. Parâmetros com nome e valor (vírgula ou ponto). Definições no
    salvamento por vídeo (campo opcional `defs`).
    - **E4a, o cálculo**: feita em 06/12/2026 (`js/definidas.js`, testes em `tests/test_calculo.mjs`): leitor de
      expressões com as regras do Tracker (^ à direita, −2^2 = −4, comparações abaixo da aritmética, `if` verdadeiro se
      não for 0, `log` na base 10, `int` com o meio para o par, `mod` como o resto de Java, `random(p)`), mensagens de
      erro em português (vírgula decimal, 2x, parênteses, função desconhecida), ordem de cálculo entre funções, ciclos e
      nomes desconhecidos. Diferenças conscientes: 2^−1 = 0,5 (o Tracker dá −2, erro do leitor); divisão por zero não
      dá resultado (o Tracker divide por 1e−128); (x>1)&(y>2) não precisa de parênteses. Sem tela nova ainda.
    - **E4b, a tela**: feita em 06/12/2026 (linha "Grandezas definidas" da especificação; teste `tests/test_definidas.py`).
      A etapa Massas passou a se chamar **Definir** (sugestão aceita pelo autor). **Conferida pelo autor no celular em
      08/12/2026**: o teclado deitado com o + parâmetro e a fileira de botões numa linha, e o botão ± (o teclado fica aberto).
- **PLANO DAS INCERTEZAS** (decisões do autor em 21/12/2026; **não implementar ainda**: entra quando for desenvolvida
  a ferramenta Data Tool). Pedido do autor: os algarismos dos dados devem respeitar as convenções de propagação de erros
  e incertezas. O combinado:
  - **Onde vale**: só na ferramenta de dados (Data Tool) do aplicativo. **O CSV e o Copiar não mudam** (ficam no
    formato automático, com todas as casas; voltaram a ele em 21/12/2026). A tabela e o gráfico do passo Dados também
    **não mudam** (nem coluna δ, nem barras de erro). O seletor de **N algarismos manual continua** como opção.
  - **Posição**: incerteza da marcação de **meio pixel** do vídeo, convertida pela escala.
  - **Escala e massa**: a massa já tem o campo ± (passo 5, `sig` de cada massa); a escala ainda não tem: decidir no
    Data Tool se ganha um campo ± ou usa o último algarismo digitado.
  - **Tempo**: o Δt não é truncado nas contas (`dtMedio` em `analise.js`, em dupla precisão; só a tela arredonda), e um
    erro constante em todos os t não muda v nem a; o que pesa é a irregularidade entre quadros. Por isso (proposta
    aceita pelo autor, que tinha sugerido 1/fps), δ(Δt) = **desvio padrão dos intervalos entre quadros** do próprio
    arquivo (`S.timing.sd`, `conteiner.js`); num vídeo de taxa constante, a resolução do relógio do arquivo (em geral
    1/90 000 s). Exemplos: 30 fps constantes → 0,03333 ± 0,00001 s; taxa variável com desvio de 0,4 ms → 0,0333 ±
    0,0004 s.
  - **Propagação** pelas fórmulas do aplicativo: diferença centrada, vₓ = (x₊ − x₋)/(2Δt): pelas posições,
    δvₓ = δx/(√2 Δt), mais o termo de δ(Δt); ajuste de 5 pontos do Tracker, aₓ = (2x₋₂ − x₋₁ − 2x₀ − x₁ + 2x₂)/(7Δt²)
    (só pelas posições: δaₓ = √14 δx/(7Δt²)), mais o termo de Δt; módulos, ângulos, p, K, m·a, θ, ω e α pela
    propagação linear (derivadas parciais); grandezas definidas pela propagação numérica (derivada parcial de cada
    entrada pela própria expressão).
  - **Arredondamento**: a incerteza com **1 algarismo significativo, ou 2 quando começa por 1**; o valor na mesma
    casa decimal da incerteza, valor a valor.
- **Lembrete, não é tarefa** (23/11/2026, a pedido do autor: algo a explorar só se o caso voltar a aparecer, para lembrar
  que não é inédito). **Vídeo HEVC 1080p da câmera, lento no Android.** O autor mandou dois diagnósticos do mesmo
  pêndulo (855 quadros, 29,97 q/s), mas cada aparelho abriu uma versão diferente:
  - **Android 10 / Chrome 157 (8 GB):** o original da câmera, `769058.mp4`. HEVC (hvc1.1.6.L123.b0), 1920 × 1080,
    girado 180°, 56,4 MB, 15,4 Mbit/s, grupos de 30 quadros, decodificação por hardware. Ficou lento:
    - saltos de 2,7 a 4,5 s, play a 13 % da velocidade real (17 quadros em 4,2 s), 2,5 s por grupo;
    - a leitura do arquivo foi rápida (7 leituras, grupo lido em 0,9 ms);
    - bancada do decodificador: 19,6 ms por quadro só decodificando, mas 47,1 ms decodificando e copiando, com a cópia
      em si custando só 3,2 ms. A cópia segura o decodificador por hardware, o que sozinho já limitaria o play a ~70 %;
    - quadro-chave: 97 ms com o decodificador aberto e 387 ms com um novo. No mesmo celular, H.264 1080p dava ~10 ms
      por quadro.
  - **iPhone (iOS 18.7, Safari 26.4):** uma cópia recomprimida (.mov, H.264, 848 × 478, 6,9 MB, 1,6 Mbit/s, grupos
    de até 300 quadros). Tudo bem: saltos de 0,1 s e play a 98 %. Isso mostrou que o aplicativo já funciona no Safari
    do iPhone. O arquivo em `Test_videos/teste_pendulo.mp4` é uma terceira versão, recomprimida pelo WhatsApp (H.264
    Baseline, 816 × 464, 3,4 MB); não serve para reproduzir o caso.
  - **Suspeita (não confirmada):** de ~70 % para 13 %, o decodificador HEVC desse celular seguraria mais quadros do
    que as `MARGEM` (3) amostras que `decodeGop` alimenta além do quadro pedido. O quadro não sai na espera (~0,1 s),
    a sessão termina (flush) e o pedido seguinte recomeça do quadro-chave, desfazendo a armadilha 24. O diagnóstico
    não mostra `S.sessoes`, que confirmaria isso.
  - **Ideias, se voltar:**
    - mostrar `S.sessoes` (recomeços) no diagnóstico;
    - aprender com o próprio vídeo quantos quadros o decodificador segura, em vez da `MARGEM` fixa;
    - ver se a cópia pode atrapalhar menos o decodificador;
    - em último caso, a "cópia leve para navegar" (fase 3 do plano de memória, dispensada em 21/11/2026).

    Para os usuários, por ora, gravar em H.264 ("Alta compatibilidade" / "Mais compatível" na câmera) ou usar uma
    cópia recomprimida.
  - **Detalhes do diagnóstico vistos no iPhone:** a linha "navegador" mostra o começo do user agent em vez de
    "Safari 26.4", e a memória aparece como "não informada" (o Safari não tem `navigator.deviceMemory`; o limite
    caiu para 63 MB).
- **Achado, não é tarefa** (28/11/2026, a pedido do autor). **O rastreamento automático tem um viés de 2 a 4 px em
  objetos que giram, e o do Tracker também.** Visto ao comparar o aplicativo com o Tracker no
  `Test_videos/Phet_pendulum.mp4` (pêndulo do PhET; o peso é um bloco com degradê que gira ±10° junto com o fio).
  - **Sintoma:** o ponto rastreado escorrega no bloco conforme a inclinação. Medido como a variação de r (distância
    ao pivô, que deveria ser constante) de θ = −10° a +10°: aplicativo −2,8 px nas duas marcações do autor (alvo
    automático, R≈70, e reduzido, R=47); Tracker +0,65 px. Como o desvio é radial, mexe pouco em x, θ, ω e α (1 a 9 %
    da amplitude contra o Tracker) e muito em y, r, v_y e a_y, que no pêndulo têm amplitude de milímetros (y com
    correlação 0,77 contra o Tracker; 0,99 descontado o viés). Fora isso, as grandezas do aplicativo batem com as do
    Tracker, e o `cinematica.js` reproduz as colunas do Tracker a partir das mesmas posições.
  - **Como foi verificado** (scripts no rascunho da sessão, não guardados):
    - referência independente: o centroide dos pixels azuis do bloco tem viés de 0,12 px, então o vídeo e o pivô
      estão certos;
    - o rastreador do aplicativo, reproduzido no Node com as funções de `modelo.js` e `previsao.js` sobre quadros do
      ffmpeg, refaz os arquivos do autor a 0,1–0,3 px;
    - o desvio depende só de θ (o mesmo indo e voltando, no começo e no fim do vídeo): não é deriva acumulada;
    - o tamanho do alvo muda o sinal: R = 20–35 dá +2,5 a +4,6 px; R ≥ 47 dá −2,7 px;
    - a taxa de evolução, a âncora, o recorte em pixel inteiro, o subpixel e o núcleo de reamostragem mudam o viés
      (−1,7 a −3,8 px), mas nenhum o elimina; modelo fixo perde o bloco ou erra 16 px;
    - **a causa é o giro:** procurar o modelo do quadro inicial girado em vários ângulos (passo de 0,5°, ±3° em
      torno do anterior) reduz o viés a 0,06 px (R=47) e 0,18 px (R=25).
  - **No Tracker** (`AutoTracker.java` e `TemplateMatcher.java`, lidos no repositório): também não há giro do modelo
    (o `theta` de `getMatchLocation` é a direção do modo "seguir uma linha"). Diferenças do aplicativo: compara pela
    soma dos quadrados das diferenças RGB (SSD) em todas as posições da região, em vez de correlação normalizada;
    máscara elíptica em que o pixel entra só com os 4 cantos dentro; evolução (20 % e 5 %, `getAlphaFromPercent`)
    com o recorte na posição arredondada para pixel inteiro; alvo padrão de 18 px de largura (`defaultMaskSize`).
    Reproduzido no mesmo vídeo, dá o mesmo padrão: +2,9 a +4,4 px com alvos de 50 a 80 px de largura e −1,5 a
    −2,0 px com 94 a 110 px, com ruído de 0,34 a 0,84 px (o aplicativo tem 0,06 a 0,18 px). Os +0,65 px do arquivo
    do autor vêm de um alvo perto da inversão de sinal, não de um método melhor.
  - **Se voltar:** a correção seria uma opção além do Tracker ("o objeto gira"), procurando o modelo girado em alguns
    ângulos em torno do anterior; custa cerca de 13× a busca fina, e uma versão para o aplicativo precisaria de um
    modelo que gira e também evolui (luz e forma mudam em vídeos reais). Decisão do autor.
- **Roteiro combinado em 14/11/2026** (fases em ordem):
  0. ~~Dividir em módulos e usar cópias locais do mp4box e das fontes~~ (feito).
  1. ~~Funcionamento sem internet (service worker)~~ (feito).
  2. **Memória e decodificação** (plano aprovado pelo autor em 21/11/2026; fases em ordem, commit e push ao fim de
     cada uma e teste do autor no celular antes da seguinte). Problema relatado: com vídeos grandes, o play trava e
     a escolha do início e do fim fica comprometida. Medido no computador (`tests/medir_desempenho.py --software`,
     decodificação por software, mais perto do celular; vídeos sintéticos com um quadro-chave por segundo, 4K a
     30 q/s e 1080p a 60 q/s): arrastando na barra, o quadro pedido fica na tela só 0 a 2 % do tempo; depois de
     soltar, 0,3 a 0,8 s até aparecer; salto de 0,1 a 0,7 s; play com 81 a 85 % dos quadros na hora; decodificar só
     o quadro-chave custa 0,02 s (1080p) e 0,09 s (4K). Com o hardware do computador (~9× mais rápido que o do
     celular do autor) tudo passa. Causas no código: para mostrar um quadro, o grupo inteiro é decodificado antes;
     o trabalho não é cancelado quando o dedo muda de lugar; o play espera o decodificador esvaziar a cada grupo;
     até 192 MB de quadros guardados na mesma memória de vídeo do decodificador por hardware, e dois
     decodificadores abertos no rastreamento; o grupo é lido do arquivo de uma vez (151 MB no vídeo com um só
     quadro-chave).
     0. ~~Medir no celular~~ (feito em 21/11/2026; falta o autor medir um vídeo que trava): o diagnóstico mostra
        quadros por grupo, taxa de bits, tempo por quadro e limite de memória, e ganhou **"Medir este vídeo"**
        (`js/medicao.js`), que roda no celular os mesmos testes do computador.
     1. ~~A imagem acompanha o dedo~~ (feito em 21/11/2026; **testado pelo autor no celular**: "não há travamentos
        perceptíveis", a etiqueta "prévia" não atrapalha; medido no celular, antes → depois: uma leitura só do arquivo
        (0,51 s), tempo por grupo 762 → 123 ms, salto 0,82–1,13 s → 0,05–0,16 s, arrasto com imagem do lugar 8 % →
        98 %, quadro exato depois de soltar 1,44 s → 0,16 s, play 54 de 120 quadros → todos em velocidade real;
        quadro-chave com o decodificador aberto 47 ms, com um novo 272 ms). A medição do autor
        (vídeo `Test_videos/de_sei_lá.mp4`, 848 × 480, 4,1 MB, grupos de 30) mostrou que o principal culpado era a
        **leitura do arquivo** (0,96 s para 0,2 MB no celular, 3 ms no computador), e não a memória; a leitura em
        blocos entrou como primeiro item. Feito: leitura em blocos (`leitor.js`), grupo alimentado aos poucos e
        abandonado quando o dedo sai dele, quadro na tela assim que sai do decodificador, prévias no arrasto, play
        que desacelera e mostra todos os quadros (armadilha 22). Com a leitura lenta simulada (0,9 s por leitura, o
        que reproduz os números do celular), antes → depois: vídeo do autor, salto 0,92 s → 0,03 s, arrasto com
        imagem do lugar 5 % → 98 % do tempo, quadro exato depois de soltar 1,39 s → 0,03 s, play 66 de 121 quadros →
        todos em velocidade real; 4K 30 q/s com decodificação por software, arrasto 5 % → 100 %, depois de soltar
        2,89 s → 0,68 s, play 11 de 121 quadros → todos a 86 % da velocidade real.
     2. ~~Memória~~ (feito em 21/11/2026; armadilhas 6 e 23): a baixa resolução
        só guarda a janela, num limite pela memória do aparelho; a cheia, só o quadro atual e o próximo da marcação;
        num vídeo de até 960 px, sem a segunda cópia idêntica; um decodificador só no rastreamento, lendo amostra por
        amostra; memória devolvida com o aplicativo em segundo plano. No vídeo do autor, com a leitura lenta simulada:
        quadros guardados 161 MB (190 MB antes da fase 1) → 94 MB, com salto, arrasto e play iguais aos da fase 1.
        **Testado pelo autor no celular**: no `de_sei_lá.mp4`, 94 MB e tudo bem; no `Pendulum_test.mp4` (1080p, 2
        grupos de até 158 quadros), engasgos no play (70 % da velocidade). Corrigido no mesmo dia com a sessão do
        decodificador (armadilha 24): com a leitura lenta e a decodificação por software simuladas, o play do
        Pendulum foi de 77 % para 100 % da velocidade real; saltos de 0,14 a 0,73 s e 0,47 s depois de soltar (o
        limite de um vídeo com grupos tão longos: um quadro no meio do grupo exige decodificar desde o quadro-chave; a
        prévia cobre a espera). **Testado pelo autor no celular**: play do Pendulum em 100 % da velocidade real
        (era 70 %), "não há travamentos perceptíveis", e a espera de ~0,5 s depois de soltar não incomoda.
     3. Dispensada por ora (decisão do autor em 21/11/2026, com as fases 1 e 2 testadas no celular sem travamentos):
        cópia leve para navegar (540p com quadros-chave frequentes, feita uma vez ao abrir o vídeo; navegação e play
        nela, marcação, zoom e rastreamento no original). Só ela tiraria a espera de ~0,5 s ao saltar no meio de um
        grupo longo.
     Dica de gravação ("grave em 1080p"): não, por hora; fica para a versão beta (decisão do autor).
  3. ~~Modelo de dados com vários objetos, no molde do Tracker, com migração do que os usuários já salvaram~~ (feito
     em 14/11/2026, antes da fase 2, a pedido do autor; junto vieram a interface para até 10 massas, o centro de
     massa e a escala genérica).
  4. Rastrear todas as massas numa passada só de decodificação (hoje o rastreamento é da massa ativa).
  4a. **Celular deitado e cores** (plano aprovado pelo autor em 14/11/2026, etapas em ordem, uma por vez, testada no
     celular entre elas; o autor pediu commit e push ao fim de cada etapa): 1. ~~cores e temas~~ (feito);
     2. ~~gaveta ≡~~ (feito: Vídeo, Dados, Ferramentas, com Diagnóstico, Tema e Ajuda, também em pé, sem tirar os
     botões de onde estão; Voltar do Android fecha; a Ajuda é montada com as notas de cada passo do aplicativo, até o
     autor escrever o texto próprio);
     3, 5 e 6. ~~paisagem A, variação B e tela cheia C~~ (feitas juntas: as três dividem o mesmo módulo);
     4. ~~lupa da escala e desenho juntado num quadro de tela~~ (feito). Todas as etapas do plano estão feitas e foram
     conferidas pelo autor no celular (06/12/2026).
     Depois: ~~janela do gráfico na tela cheia~~ (feita em 15/11/2026; conferida pelo autor no celular em 06/12/2026). Em seguida, pedido
     pelo autor em 15/11/2026: **limpar a poluição visual**, começando pela escolha das massas perto do gráfico:
     ~~gaveta dos objetos deitado~~ (feita em 15/11/2026; conferida pelo autor no celular em 06/12/2026); ~~sem ✓ nas etapas~~ (feito
     em 16/11/2026). Outros pontos da limpeza: a combinar com o autor. Também em 16/11/2026, por hora: ~~app
     instalável que abre deitado~~ (instalação conferida pelo autor no celular em 06/12/2026). Em 21/11/2026, por hora: ~~só deitado~~ (aviso "Gire o celular" em pé) e ~~abrir em tela cheia~~ (app em `display: fullscreen`); conferidos pelo autor no celular em 06/12/2026. Em aberto, para o autor decidir
     (debug de 16/11/2026): ~~com a janela do gráfico maximizada durante um rastreamento, o botão Parar some junto
     com o rodapé~~ (resolvido em 28/11/2026: Parar fica no painel, que abre pelo botão do canto de cima mesmo com o
     gráfico maximizado).
     3. paisagem A (coluna de etapas, vídeo na altura toda, barra de quadros com duas alças que grudam no quadro,
     painel Parâmetros/Gráfico/Tabela, rodapé fixo Marcar ponto/Rastrear, botões de objeto compactos com bolinha e
     letra, girar sem perder etapa, objeto, quadro, mira, zoom e marcas); "Repetir" no Parâmetros do Intervalo (hoje etapa Vídeo), e
     "do início ao fim" é voltar ao início + play; 4. **lupa só na escala** (pontas da fita), acima do dedo, trocando
     para baixo perto do topo e de lado perto das bordas; sem lupa na mira; desenho juntado em um por quadro de tela
     (requestAnimationFrame); 5. variação B (vídeo em pé); 6. variação C (tela cheia).
  5. Futuro: exportar e importar `.trk` (arquivo de projeto do Tracker).
- **Manuais** (pedido do autor em 22/11/2026: primeiro o técnico, depois o do usuário). Feito: os comentários de
  todas as funções no padrão (ver "Como trabalhar com o autor"), que são a fonte do manual técnico; ele pode ser
  gerado deles a qualquer momento por um script em Node sem dependências, com a introdução tirada deste HandOff
  (arquitetura, coordenadas, decisões técnicas). Antes de escrever o gerador, combinar com o autor: o leitor (quem
  mantém o código, ou também professores), o formato (HTML no GitHub Pages, fora da cópia offline, ou Markdown no
  repositório) e o visual (identidade da UFRRJ sem logotipo, ou neutro). Licença dos manuais: CC BY-SA 4.0.
- **Publicação** (22/11/2026; ver **Publicação e licença**): ~~mudança de endereço~~ (feita: a pasta antiga
  `Physics_artifacts/Tracker-mobile/` só redireciona, direto e sem aviso, porque por ora só o autor tem o app
  instalado; um service worker de despedida apaga as cópias `videoanalise-N` e se remove). ~~ORCID no `CITATION.cff`~~ e
  ~~Zenodo~~ (feitos em 09/12/2026, com a v0.1.0; ver **Publicação e licença**).
