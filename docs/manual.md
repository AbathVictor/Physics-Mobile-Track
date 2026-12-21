<!-- SPDX-License-Identifier: CC-BY-SA-4.0 -->

![Videoanálise Móvel: manual do usuário](img/manual/capa.svg)

# Manual do usuário

O **Videoanálise Móvel** é um aplicativo de vídeo-análise quadro a quadro para o celular inspirado no [Tracker](https://physlets.org/tracker/), de Douglas Brown, Wolfgang Christian e Robert M. Hanson (Open Source
Physics). Você grava um experimento
com a câmera do celular, por exemplo um sistema massa-mola, um pêndulo ou um lançamento, e mede no vídeo a posição de
cada objeto, quadro a quadro. O aplicativo calcula a velocidade, a aceleração e outras grandezas, faz o gráfico e a
tabela, e exporta os dados em csv.

Este manual tem duas partes. O **tutorial** faz uma análise completa com o vídeo de exemplo, que já vem dentro do
aplicativo. A **referência** descreve cada etapa e cada ferramenta. No fim, há a lista das grandezas com as fórmulas,
a estrutura do arquivo CSV e as perguntas frequentes.

**Abrir o aplicativo:** [abathvictor.github.io/Physics-Mobile-Track](https://abathvictor.github.io/Physics-Mobile-Track/)

## Sumário

1. [Antes de começar](#1-antes-de-começar)
2. [A tela](#2-a-tela)
3. [Tutorial: a primeira análise](#3-tutorial-a-primeira-análise)
4. [Etapa Vídeo](#4-etapa-vídeo)
5. [Etapa Medidas](#5-etapa-medidas)
6. [Etapa Eixos](#6-etapa-eixos)
7. [Etapa Definir](#7-etapa-definir)
8. [Etapa Marcar](#8-etapa-marcar)
9. [Etapa Dados](#9-etapa-dados)
10. [Tela cheia](#10-tela-cheia)
11. [Menu, desfazer, salvamento e tema](#11-menu-desfazer-salvamento-e-tema)
12. [As grandezas e como são calculadas](#12-as-grandezas-e-como-são-calculadas)
13. [O arquivo CSV](#13-o-arquivo-csv)
14. [Perguntas frequentes](#14-perguntas-frequentes)

---

## 1. Antes de começar

### O que é preciso

- **Um celular Android com o Chrome atualizado.** O aplicativo lê o vídeo quadro a quadro com o WebCodecs, uma
  interface do navegador que o Chrome do Android tem (o aplicativo ainda não possui um versão dedicada ao iPhone, embora possa funcionar de forma adequada em alguns modelos).
- **O celular deitado.** O aplicativo foi pensado para a tela na horizontal. Com o celular em pé, ele mostra o aviso
  *Gire o celular*.
- **Internet só na primeira vez.** Depois da primeira visita, o aplicativo funciona sem internet, até no modo avião.

Não há versão para computador. No computador, use o [Tracker](https://physlets.org/tracker/), que inspirou este
aplicativo.

### Instalar na tela inicial

No Chrome, toque em **⋮** e depois em **Instalar app** (ou **Adicionar à tela inicial**). O aplicativo ganha um ícone
próprio e abre em orientação paisagem, em tela cheia, como os outros aplicativos do celular.

### Privacidade

O vídeo é processado no próprio celular e nunca sai dele: não há servidor, conta nem coleta de dados. As marcações
ficam guardadas no próprio navegador do celular.

### Como gravar um bom vídeo

A qualidade da análise depende muito da gravação:

- **Celular parado.** Apoie o celular num suporte, numa pilha de livros ou mesmo uma bancada. O importante é a câmera não se mexer
  durante a gravação.
- **De frente para o movimento.** A câmera deve olhar perpendicularmente ao plano em que o objeto se move.
- **Uma régua ou objeto de tamanho conhecido no mesmo plano do objeto.** Serve para a escala: sem isso, o aplicativo mede em pixels. A referência métrica deve estar à mesma distância da câmera que o objeto.
- **Boa iluminação e fundo liso.** Um objeto que contrasta com o fundo é mais fácil de marcar e de rastrear.
- **H.264, se a câmera oferecer HEVC.** Muitos celulares têm uma opção de vídeo "HEVC" ou "alta eficiência". Desligue
  essa opção: nem todo celular decodifica HEVC no navegador.

---

## 2. A tela

![Visão geral da tela, na etapa Marcar](img/manual/visao-geral.png)

*Figura 1.* A tela do aplicativo com o vídeo de exemplo, na etapa Marcar.

1. **Etapas:** Vídeo, Medidas, Eixos, Definir, Marcar e Dados. Siga de cima para baixo. Cada etapa escolhe a
   ferramenta do vídeo e abre as opções dela no painel da direita.
2. **O vídeo**, com as marcações, a escala (régua amarela) e os eixos (linhas azuis). Pince com dois dedos para
   aproximar e arraste com um dedo para mover a imagem; **Ver tudo**, na barra de controles, volta à imagem
   inteira.
3. **O gráfico** do objeto ativo. No alto, o valor no quadro atual. Num vídeo gravado em pé, o gráfico fica ao lado do
   vídeo; num vídeo deitado, ele fica na aba **Gráfico** do painel.
4. **Play.** Toca o vídeo. Ao lado, **⏮** volta ao início do intervalo de análise.
5. **Barra de quadros.** Arraste a bolinha para escolher o quadro. As duas alças laranja nas pontas marcam o
   intervalo de análise. Acima da barra, o número do quadro e o tempo.
6. **Desfazer e refazer.**
7. **−1 e +1:** voltam ou avançam um quadro. Segure para andar sem parar.
8. **Alça dos objetos:** mostra o objeto ativo. Toque nela para trocar de objeto ou criar outro.
9. **Abas do painel:** Parâmetros (as opções da etapa), Gráfico (quando ele não está ao lado do vídeo) e Tabela.
10. **Tela cheia** (veja a [seção 10](#10-tela-cheia)).
11. **Menu ≡** (veja a [seção 11](#11-menu-desfazer-salvamento-e-tema)).

Em cada etapa, o botão redondo **?** ao lado do título abre as instruções daquela etapa. O menu ≡ tem uma página
**Ajuda** com todas elas juntas.

O aplicativo abre em tela cheia. As figuras deste manual, exceto a Figura 13, mostram a tela fora dela, que tem a
mesma organização com os elementos lado a lado.

---

## 3. Tutorial: a primeira análise

O vídeo de exemplo mostra uma massa oscilando presa a um fio, com uma régua de 30 cm ao lado. Ele foi
gerado sinteticamente, por computador, com uma trajetória conhecida, e serve para aprender a usar o aplicativo. Ele abre sozinho na
primeira vez; depois, fica no menu ≡ → **Vídeo de exemplo**.

### Passo 1: o vídeo e o intervalo

Toque em **Vídeo**, na coluna das etapas. Toque no play e veja o movimento inteiro.

O **intervalo de análise** é o trecho do vídeo que você vai medir. No exemplo, ele é o vídeo inteiro. Num vídeo
seu, ache o quadro em que a massa é solta e toque em **Início no quadro atual**; depois, ache o último quadro útil e
toque em **Fim no quadro atual**. Você também pode arrastar as alças laranja da barra de quadros. O tempo t = 0 fica
no quadro de início.

### Passo 2: a escala

Toque em **Medidas**. A régua amarela no vídeo é a **escala**: ela diz ao aplicativo quantos pixels valem um
centímetro. No exemplo, ela já vem pronta, com as pontas nas marcas de 0 e 30 cm da régua do vídeo.

Num vídeo seu, arraste as duas pontas amarelas até duas marcas da régua filmada, o mais distantes possível. Enquanto
o dedo arrasta, uma lupa mostra a região em volta da ponta (Figura 4). Depois, toque no número da fita e digite a
distância real entre as pontas, por exemplo 30, com a unidade (cm, por exemplo).

### Passo 3: os eixos

Toque em **Eixos**. As linhas azuis são os eixos x e y. No exemplo, a origem já está na posição de equilíbrio da
massa. Num vídeo seu, arraste o círculo da origem até o ponto de referência e, se a câmera estiver inclinada, gire o
eixo x pelo círculo na ponta dele. O eixo y aponta sempre para cima.

### Passo 4: a(s) massa(s)

Toque em **Definir**. Em **Massas**, a massa A do exemplo vem com 250 g ± 1 g. Num vídeo seu, digite o valor medido
na balança e a incerteza dela. A massa é necessária para momento, força e energia; sem ela, essas grandezas
ficam em branco. Definas quantas forem necessárias.

### Passo 5: marcar/rastrear a massa

Toque em **Marcar** e vá ao quadro de início com o botão **⏮**. Há duas formas de marcar.

**Rastreamento automático (o mais rápido).** Toque no centro da massa: a mira vai para onde você tocou, e o
aplicativo mede o tamanho da massa sozinho. Toque em **Rastrear**. O aplicativo procura a massa em cada quadro
seguinte e marca a posição dela. Se ficar em dúvida em algum quadro, ele para ali: corrija a mira e toque em
**Rastrear** de novo.

**À mão.** Pince o vídeo para aproximar, toque no centro da massa e toque em **Marcar ponto**. O ponto é gravado e o
vídeo avança um quadro, com a mira já no lugar previsto. Corrija a mira se precisar e marque de novo, até o fim do
intervalo.

Os pontos aparecem no vídeo e no gráfico ao mesmo tempo (Figura 1).

### Passo 6: os dados

Toque em **Dados**. O gráfico mostra a posição y em função do tempo: uma oscilação. No botão **pos**, escolha
**velocidade** ou **aceleração**; ao lado, escolha a componente. Na aba **Tabela**, veja os números. Toque num ponto
do gráfico, ou numa linha da tabela, para ir àquele quadro do vídeo.

### Passo 7: exportar

Na etapa Dados, aba **Parâmetros**, desça até **Exportar e copiar**. Escolha as grandezas e o formato e toque em
**Exportar CSV**. O arquivo vai para a pasta de downloads do celular. Pelo menu ≡ você também pode exportar o
gráfico como imagem, a imagem do quadro e o vídeo com as marcas.

Pronto: essa é a análise completa. Ela fica salva no celular. Se você fechar o aplicativo e abrir o mesmo vídeo de
novo, o aplicativo recupera os pontos e as configurações.

---

## 4. Etapa Vídeo

### Abrir um vídeo

No menu ≡, em **Vídeo**:

- **Gravar com a câmera:** abre a câmera do celular; o vídeo gravado abre direto no aplicativo.
- **Abrir da galeria:** escolhe um vídeo que já está no celular.
- **Vídeo de exemplo:** o vídeo da massa oscilando, usado no tutorial.

No painel da etapa Vídeo, **Escolher vídeo** faz o mesmo que as duas primeiras opções. Ao abrir, o aplicativo lê o
vídeo inteiro uma vez, o que leva alguns segundos.

### Intervalo de análise

![O intervalo de análise](img/manual/intervalo.png)

*Figura 2.* O intervalo de análise.

1. **Alça do início**, na ponta esquerda da barra de quadros.
2. **Alça do fim**, na ponta direita.
3. **Início no quadro atual**, **Fim no quadro atual** e **Vídeo inteiro**.

Os pontos fora do intervalo não entram no gráfico, na tabela nem na exportação, mas não são apagados: ao aumentar o
intervalo de novo, eles voltam.

### Taxa de gravação e tempo inicial

O aplicativo lê o tempo de cada quadro no arquivo e usa o mesmo intervalo Δt entre todos os quadros do intervalo de
análise, a média do intervalo. Assim, um tempo errado num quadro do arquivo não distorce a velocidade.

- **Taxa de gravação (quadros/s):** vazio, vale a taxa do arquivo. Preencha só se a taxa real da gravação for outra,
  como na câmera lenta.
- **Tempo no quadro de início (s):** vazio, t = 0 no quadro de início. O botão **±** troca o sinal.
- **Usar o tempo do arquivo:** apaga os dois campos e volta ao tempo do arquivo.

**Câmera lenta.** Muitos celulares gravam a 120 ou 240 quadros/s e salvam o vídeo para tocar a 30. Sem correção, o
tempo sairia 4 ou 8 vezes maior e a velocidade, 4 ou 8 vezes menor. Quando o arquivo indica uma gravação em câmera
lenta, o aplicativo avisa (*Este vídeo parece gravado em câmera lenta…*) e oferece o botão **Usar … quadros/s**. Se o
aviso não aparecer, digite a taxa da gravação no campo. O play não muda.

### Filtros

![O filtro estroboscópico](img/manual/filtros.png)

*Figura 3.* O filtro **Estrobo**, no modo estroboscópico.

1. **Os filtros:** Brilho, Contraste, Realce, Cinza, Negativo e Estrobo. Toque num filtro e ajuste na barra logo
   abaixo; o vídeo muda na hora.
2. **Os modos do estrobo** e o esmaecimento do rastro.

Os filtros valem juntos, cada um uma vez, nesta ordem: brilho e contraste, realce, cinza, negativo, estrobo. Eles
servem para ver melhor e para ajudar o rastreamento automático: mais contraste ajuda quando a massa se parece com o
fundo. Os pontos já marcados não mudam. **Desligar todos** volta ao vídeo original.

- **Cinza:** *vídeo* usa os pesos de cor do próprio vídeo; *plana*, pesos iguais; *pesos*, os que você escolher para
  o vermelho (R), o verde (G) e o azul (B).
- **Estrobo:** mostra no quadro atual o rastro dos quadros anteriores do intervalo, do início até ele, com o passo
  **Marcar a cada** da marcação. *Fantasma* e *fantasma escuro* sobrepõem as imagens anteriores. *Estroboscópico*
  sobrepõe as partes que se moveram; com esmaecimento zero, é a foto estroboscópica do movimento. Ao ligar, o vídeo é
  lido uma vez (alguns segundos). O rastreamento automático não usa o estrobo.

---

## 5. Etapa Medidas

### Escala

A escala converte pixels em centímetros, metros ou milímetros. Na etapa Medidas, a escala aparece no vídeo como uma
fita amarela com duas pontas.

1. Pince o vídeo para aproximar a régua filmada.
2. Arraste cada ponta amarela até uma marca da régua. Enquanto o dedo arrasta, a **lupa** mostra a região em volta da
   ponta, com uma cruz no ponto exato, para o dedo não esconder a marca.
3. Toque no número da fita, ou use o campo **Distância entre as pontas**, e digite a distância real. Escolha a
   unidade: m, cm ou mm.

![A lupa ao arrastar a ponta da escala](img/manual/escala-lupa.png)

*Figura 4.* A lupa aparece enquanto o dedo arrasta uma ponta da escala.

Quanto mais longe uma ponta da outra, menor o erro relativo da escala. Sem escala, as posições ficam em pixels
(1 px = 1 unidade arbitrária).

### Fita métrica e transferidor

![Fita métrica e transferidor](img/manual/medidas.png)

*Figura 5.* Uma fita métrica e um transferidor sobre o vídeo.

1. **+ fita métrica** e **+ transferidor:** criam uma ferramenta nova (até 5 de cada).
2. **A lista** das ferramentas criadas, com o valor medido e o botão de apagar.

Elas medem no vídeo sem mudar a escala.

- A **fita métrica** (laranja) mostra o comprimento entre as pontas e o ângulo com o eixo x.
- O **transferidor** mostra o ângulo da base (o braço mais grosso) até o outro braço, de −180° a 180°, positivo no
  sentido anti-horário. Arrastar o vértice leva o transferidor inteiro.

Arraste as pontas no vídeo, com a lupa. As ferramentas ficam na mesma posição em todos os quadros.

---

## 6. Etapa Eixos

![Os eixos](img/manual/eixos.png)

*Figura 6.* As opções dos eixos.

1. **Ângulo do eixo x (graus).** Digite o ângulo, ou gire o eixo pelo círculo na ponta do eixo x, no vídeo. **Eixo x
   na horizontal** volta o ângulo a zero.
2. **Graus ou radianos:** a unidade dos ângulos, da velocidade angular e da aceleração angular.

No vídeo, arraste o círculo da origem até o ponto de referência, por exemplo a posição de equilíbrio. Enquanto o dedo
arrasta, a lupa mostra a região em volta da origem. O eixo y aponta sempre para cima, a 90° do eixo x. As posições
x e y são medidas a partir da origem, nas direções desses eixos.

---

## 7. Etapa Definir

### Massas

Cada objeto marcado é uma **massa**: massa A, massa B e assim por diante, até 10. Em **Massas**, digite o valor e a
incerteza de cada uma e escolha a unidade (g ou kg). Sem valor, cada massa vale 1 u.a. (unidade arbitrária). Os
valores vão no cabeçalho da tabela copiada e do arquivo CSV.

Para criar outra massa, toque na **alça dos objetos** (o nome do objeto ativo, no alto do painel) e, na fileira que
desce, em **+ massa**. Toque na bolinha de uma massa para trocar a cor dela.

### Centro de massa

Com duas massas ou mais, **+ centro de massa** cria um centro de massa vazio. Escolha logo abaixo as massas que o
formam. A posição dele é a média das posições das massas, ponderada pelos valores delas; sem nenhum valor
preenchido, as massas pesam igual. Preencha o valor de todas as massas do centro de massa ou de nenhuma: com só uma
parte preenchida, ele fica sem posição, e o aplicativo avisa quais faltam. Pode haver vários centros de massa, cada um
com as suas massas. Ele tem gráfico, tabela e exportação como qualquer objeto, mas não é marcado: ele existe nos
quadros em que todas as suas massas estão marcadas.

### Grandezas definidas

![Grandezas definidas](img/manual/definir.png)

*Figura 7.* Um parâmetro e uma função definidos pelo usuário.

1. **Parâmetros:** constantes com nome e valor, por exemplo g = 980 (cm/s²).
2. **Funções:** grandezas novas, calculadas a partir das que o aplicativo já tem.

Exemplo, a energia mecânica: em **+ parâmetro**, chame-o de **g** e dê o valor 980; em **+ função**, chame-a de
**E** e escreva **K + m\*g\*y**. A função vale para todos os objetos, com a massa **m** e as grandezas de cada um, e
aparece no gráfico, na tabela e no CSV, no grupo **definidas**. Logo abaixo de cada função aparece o valor dela no
quadro atual do objeto ativo.

Ao editar uma expressão, os botões que aparecem embaixo inserem grandezas, operadores e funções. As regras:

- **\*** multiplica, **/** divide e **^** é potência; os decimais usam ponto (9.8).
- Os ângulos entram sempre em radianos.
- **log** é o logaritmo na base 10; **ln**, o natural.
- A unidade é opcional e só aparece no nome da coluna.
- As grandezas que podem entrar numa expressão são as da [seção 12](#12-as-grandezas-e-como-são-calculadas), com os
  nomes **t x y r θr vx vy v θv ax ay a θa θ ω α px py p θp max may ma θma K L pixelx pixely step frame m**, além
  dos parâmetros.

---

## 8. Etapa Marcar

### Marcar à mão

![A marcação](img/manual/marcar.png)

*Figura 8.* A marcação, com a mira no quadro seguinte ao último ponto.

1. **Marcar a massa:** ligado, o toque no vídeo põe a mira. Ele vem ligado quando a massa ativa ainda não tem
   pontos.
2. **Marcar ponto:** grava a posição da mira e avança o vídeo.
3. **Rastrear:** começa o rastreamento automático.
4. **Apagar:** apaga o ponto do quadro atual.

Pince o vídeo para aproximar e toque no centro da massa: a mira vai exatamente para onde você tocou. Toque em
**Marcar ponto**. A mira já aparece onde a massa deve estar no quadro seguinte. Com zoom, a imagem fica parada ao
trocar de quadro: quando a massa chegar perto da borda, arraste a imagem com um dedo.

Mais opções da etapa:

- **Marcar a cada:** 1, 2, 3, 5 ou 10 quadros. Com 2, por exemplo, você marca um quadro sim, um não. A velocidade e a
  aceleração usam esse passo.
- **Rastro no vídeo:** *nenhum*, *curto* (os últimos pontos) ou *completo* (todos os pontos da massa).
- **Apagar as marcações da massa A:** apaga todos os pontos do objeto ativo (pode ser desfeito).

### Vetores

![Vetores no vídeo](img/manual/vetores.png)

*Figura 9.* Os vetores velocidade e aceleração desenhados no vídeo.

Em **Vetores no vídeo**, ligue **r** (posição), **v** (velocidade) e **a** (aceleração). Com **× massa**, o
aplicativo mostra o momento **p** = m·**v** e a força resultante **F** = m·**a** no lugar de **v** e **a**. Os campos
**Esticar v** e **Esticar a** aumentam as setas, de ×1 a ×32, quando elas ficam pequenas demais para ver.

Para explorar os vetores, desligue **Marcar a massa** e toque numa seta do quadro atual: ela fica selecionada.
Arraste-a para qualquer lugar da tela. Ao soltar perto do próprio ponto, da origem dos eixos ou da ponta de outra
seta solta, ela gruda ali. A seta solta continua mostrando o vetor do quadro atual. **Repor os vetores** devolve
todas ao lugar.

**Soma de vetores.** Escolha a grandeza (posição, velocidade ou aceleração) e os objetos. As parcelas saem da origem
dos eixos, encadeadas ponta com cauda, e a resultante **Σ**, mais grossa, vai da origem até a ponta da última. Ela se
arrasta como as outras setas, levando as parcelas junto.

### Rastreamento automático

![O rastreamento automático](img/manual/rastreamento.png)

*Figura 10.* As opções do rastreamento automático.

1. **Tamanho do alvo:** o raio do círculo tracejado que o aplicativo procura em cada quadro.
2. **Exigência do rastreamento:** baixa, média ou alta.

No quadro de início, toque no centro da massa. Com **Medir a massa sozinho quando eu tocar nela** ligado, o
aplicativo mede a massa e ajusta o círculo tracejado para cobri-la com um pouco de fundo em volta. O círculo aparece
por um instante sobre a mira, e de novo enquanto você muda o tamanho do alvo: confira no vídeo e corrija se precisar.
O círculo não deve ser muito maior que a massa: com mais fundo que massa, o rastreamento acaba seguindo o fundo.

Toque em **Rastrear**. O aplicativo procura a massa nos quadros seguintes e marca cada um. Se não tiver certeza em
algum quadro, ele para ali para você corrigir a mira e continuar. Com exigência alta, ele para antes, ao menor sinal
de dúvida. **Parar o rastreamento** interrompe a qualquer momento. O rastreamento inteiro conta como um passo só no
desfazer.

### Várias massas

Para marcar outra massa, crie-a na alça dos objetos (**+ massa**) e marque-a do mesmo jeito. Cada massa tem a sua
cor, os seus pontos e o seu rastro. A alça dos objetos troca o objeto ativo, que é o que se marca, o que aparece no
gráfico e o que aparece na tabela.

---

## 9. Etapa Dados

![A etapa Dados](img/manual/dados.png)

*Figura 11.* O gráfico da velocidade vy e a tabela.

1. **A grandeza do gráfico** (o botão **pos**, aqui **vel**).
2. **A componente:** x, y ou o módulo.
3. **Comparar:** põe outros objetos no mesmo gráfico, cada um na sua cor.
4. **O nome do eixo:** toque para escolher a grandeza de cada eixo.
5. **Colunas** da tabela.

### O gráfico

O gráfico e a tabela mostram o objeto ativo. No botão da grandeza, escolha o grupo: posição, velocidade, aceleração,
ângulos, rotação, momento, força resultante (m·a), energia e caminho, pixels e, se houver, definidas. Ao lado,
escolha a componente.

Toque no nome de um eixo, dentro do gráfico, para escolher a grandeza dele entre todas. No eixo horizontal, escolha o
tempo ou qualquer outra grandeza: y em função de x mostra a trajetória.

Toque num ponto do gráfico para ir ao quadro dele. O ponto do quadro atual fica destacado com um anel laranja, e o
valor dele aparece no alto do gráfico.

### A tabela

Na aba **Tabela**, cada linha é um ponto: n (o número do passo), t e as grandezas escolhidas em **colunas** (até 4,
além de n e t). A linha do quadro atual fica destacada; toque numa linha para ir àquele quadro.

**Algarismos significativos (tabela e gráfico):** no *automático*, os comprimentos seguem a precisão da escala. Ao
escolher um número, de 2 a 6, ele vale para o maior valor de cada coluna, e os outros valores da coluna ficam com as
mesmas casas decimais. O CSV e o Copiar levam sempre todas as casas do automático.

### Exportar e copiar

![As opções de exportação](img/manual/exportar.png)

*Figura 12.* As opções de exportação.

1. **As grandezas** a exportar (o tempo vai sempre).
2. **Os objetos** a exportar.
3. **Algarismos significativos** da tabela e do gráfico.

Escolha também o formato:

- **Excel e Planilhas Google:** ponto e vírgula entre as colunas e vírgula decimal, como as planilhas em português
  esperam.
- **Internacional (Python, Origin):** vírgula entre as colunas e ponto decimal.

**Exportar CSV** salva o arquivo na pasta de downloads. **Copiar tabela** copia os mesmos dados para colar numa
planilha. A estrutura do arquivo está na [seção 13](#13-o-arquivo-csv).

### Imagem do gráfico

**Exportar gráfico** salva uma imagem PNG do gráfico, no tema claro. Por padrão, ela é igual ao gráfico da tela. Em
**Imagem do gráfico**, escolha outras grandezas para o eixo vertical (várias vão empilhadas numa imagem ou num arquivo
cada), o eixo horizontal e os objetos.

### Imagem do quadro e vídeo com as marcas

- **Imagem do quadro:** gera uma imagem PNG do quadro atual com as marcas, os vetores e os filtros, na resolução do
  vídeo, e abre o compartilhar do celular.
- **Exportar vídeo:** gera um vídeo MP4 do intervalo de análise com as marcas, um quadro a cada **Marcar a cada**, na
  velocidade do vídeo original. Serve para apresentações e para enviar por mensagem.

---

## 10. Tela cheia

![A tela cheia](img/manual/tela-cheia.png)

*Figura 13.* A tela cheia: o vídeo ocupa a tela toda.

1. **A janela do gráfico.** Arraste-a por qualquer ponto e redimensione-a pelas bordas e pelos cantos. O botão
   **⤢** maximiza (o toque duplo também); **⌄** recolhe.
2. **A alça dos objetos.**
3. **O painel:** abre as opções da etapa como uma gaveta. Escolher uma etapa também abre o painel.
4. **Sair da tela cheia.**
5. **O menu ≡.**
6. **As etapas**, flutuando sobre o vídeo.

O aplicativo abre em tela cheia. O play, a barra de quadros, o desfazer e o ±1 continuam embaixo, flutuando sobre o
vídeo. O lugar e o tamanho da janela do gráfico ficam guardados para a próxima vez.

---

## 11. Menu, desfazer, salvamento e tema

### O menu ≡

![O menu](img/manual/menu.png)

*Figura 14.* O menu ≡.

- **Vídeo:** gravar com a câmera, abrir da galeria, vídeo de exemplo.
- **Dados:** exportar o CSV para Excel e Planilhas, exportar o CSV internacional, exportar o gráfico como imagem, a
  imagem do quadro com as marcas, o vídeo com as marcas e copiar a tabela.
- **Ferramentas:**
  - **Diagnóstico do aparelho:** informações do celular e do vídeo. **Medir este vídeo** mede o desempenho (uns
    20 s, sem tocar na tela). **Copiar diagnóstico** copia tudo, para enviar ao relatar um problema.
  - **Tema:** automático (o do celular), claro ou escuro.
  - **Ajuda:** as instruções de todas as etapas.
  - **Sobre:** autor, licença, código-fonte, créditos e o link para este manual.

O botão **Voltar** do Android fecha o menu.

### Desfazer e refazer

Os botões **↶** e **↷**, na barra de controles, desfazem e refazem as mudanças nos dados da análise: os pontos, as
massas e os centros de massa, a escala, os eixos, o intervalo, o passo, a taxa de gravação, o tempo inicial e as
grandezas definidas. Guardam até 50 passos. As escolhas de exibição (gráfico, tabela, rastro, vetores) não entram. O
histórico zera ao abrir outro vídeo.

### Salvamento automático

Tudo é salvo sozinho, no navegador do celular, a cada mudança: os pontos, a escala, os eixos, as massas, as
grandezas definidas e as escolhas de exibição. Ao abrir o mesmo vídeo de novo, o aplicativo avisa: *Recuperei N
pontos marcados e as configurações deste vídeo.*

O salvamento fica no navegador, não no vídeo. Ele se perde se você limpar os dados do Chrome; para guardar uma
análise, exporte o CSV.

### Tema escuro

![O tema escuro](img/manual/tema-escuro.png)

*Figura 15.* O tema escuro.

No menu ≡ → **Tema**, escolha **Automático** (segue o celular), **Claro** ou **Escuro**. As imagens exportadas do
gráfico saem sempre no tema claro.

---

## 12. As grandezas e como são calculadas

Na tabela abaixo, Δt é o tempo de um passo (o intervalo
entre quadros vezes **Marcar a cada**), e o índice n indica o ponto: n − 1 é o ponto anterior, n + 1 o seguinte.

| Grupo | Grandeza | Nome no CSV | Como é calculada |
|---|---|---|---|
| posição | x, y | `x`, `y` | posição em relação à origem, nos eixos escolhidos |
| | r | `r` | r = √(x² + y²) |
| ângulos | θr | `θ_{r}` | direção da posição, a partir do eixo +x, anti-horário, de −180° a 180° |
| velocidade | vx, vy | `v_{x}`, `v_{y}` | vx(n) = [x(n+1) − x(n−1)] / (2 Δt) |
| | v | `v` | módulo: √(vx² + vy²) |
| | θv | `θ_{v}` | direção da velocidade |
| aceleração | ax, ay | `a_{x}`, `a_{y}` | ax(n) = [2x(n−2) − x(n−1) − 2x(n) − x(n+1) + 2x(n+2)] / (7 Δt²) |
| | a | `a` | módulo: √(ax² + ay²) |
| | θa | `θ_{a}` | direção da aceleração |
| rotação | θ | `θ` | ângulo de rotação: θr tornado contínuo, sem o salto de 360° |
| | ω | `ω` | velocidade angular: a derivada de θ, como a velocidade |
| | α | `α` | aceleração angular: a derivada segunda de θ, como a aceleração |
| momento | px, py, p | `p_{x}`, `p_{y}`, `p` | p = m·v |
| | θp | `θ_{p}` | direção do momento (a da velocidade) |
| força resultante | max, may, ma | `ma_{x}`, `ma_{y}`, `ma` | m·a |
| | θma | `θ_{ma}` | direção da força (a da aceleração) |
| energia e caminho | K | `K` | energia cinética: K = ½·m·v² |
| | L | `L` | comprimento do caminho: soma das distâncias entre pontos seguidos, a partir de 0 |
| pixels | pixelx, pixely | `pixel_{x}`, `pixel_{y}` | posição na imagem, em pixels, sem calibração (origem no canto de cima à esquerda, y para baixo) |

Observações:

- A velocidade usa a **diferença centrada**: precisa do ponto anterior e do seguinte. Por isso, v, θv e ω ficam em
  branco no primeiro e no último ponto.
- A aceleração usa um **ajuste de 5 pontos**: é exata para um movimento uniformemente acelerado e sofre menos com o
  ruído da marcação que a diferença simples. Por isso, a, θa e α ficam em branco nos dois primeiros e nos dois
  últimos pontos.
- Um ponto faltando no meio da marcação deixa em branco as grandezas dos pontos vizinhos que dependem dele.
- Momento, força e energia cinética dependem da massa: sem ela, ficam em branco.
- Os ângulos aparecem em graus ou radianos, conforme a escolha na etapa Eixos. Nas grandezas definidas, entram
  sempre em radianos.

---

## 13. O arquivo CSV

O arquivo CSV exportado possui algumas linhas de cabeçalho antes dos dados.

**Um objeto só:**

```text
massa: (250 ± 1) g
unidades: t em s · x e y em cm
calibração: origem x0 = 216,00 px · y0 = 320,00 px · ângulo 0,00° (0,000000 rad) · escala 12,8000 px por cm
;massa A
t;x;y
0,000000;0,0000;0,0000
0,033333;0,0000;-2,4993
0,066667;0,0000;-4,8423
…
```

1. **A massa** do objeto, com a incerteza e a unidade.
2. **As unidades** das colunas.
3. **A calibração:** a origem e o ângulo dos eixos e a escala, são guardados. Com ela, dá para voltar das
   posições aos pixels da imagem.
4. **O nome do objeto.**
5. **Os nomes das colunas**, e depois os dados.

Esse é o começo do arquivo do vídeo de exemplo, no formato Excel. No formato internacional, o separador é a
vírgula e o decimal é o ponto.

**Vários objetos:** o cabeçalho tem uma linha de massa por objeto (e uma por centro de massa, com as massas que o
formam), as unidades, a calibração, a linha `#multi:` e o nome de cada objeto sobre as colunas dele. A coluna t é
uma só; as colunas de cada objeto repetem os nomes, na ordem dos objetos.

### No Excel e nas Planilhas Google

Exporte no formato **Excel e Planilhas Google** e abra o arquivo direto. Ou use **Copiar tabela** e cole na
planilha.

### No Python

Exporte no formato **Internacional** e pule o cabeçalho:

```python
import pandas as pd

dados = pd.read_csv("arquivo.csv", skiprows=4)   # um objeto: pula massa, unidades, calibração e nome
print(dados[["t", "y"]])
```

Com vários objetos, o número de linhas a pular muda. O painel de Dados mostra, logo abaixo dos botões de exportar, o
comando certo para os objetos escolhidos.

---

## 14. Perguntas frequentes

**O aplicativo funciona no iPhone?**
Sim, mas com limitações. Como depende do WebCodecs para ler o vídeo quadro a quadro, o navegador do iPhone ainda não oferece o que
é preciso. Use um celular Android com o Chrome instalado.

**Apareceu uma mensagem dizendo que o celular não decodifica HEVC.**
O vídeo foi gravado em HEVC (H.265). Na câmera, desligue a opção de vídeo HEVC ou de alta eficiência e grave de novo:
o vídeo sai em H.264, que todo celular lê.

**Gravei em câmera lenta e a velocidade saiu errada.**
Na etapa Vídeo, use o botão **Usar … quadros/s** do aviso de câmera lenta, ou digite a taxa real da gravação em
**Taxa de gravação**. Veja a [seção 4](#taxa-de-gravação-e-tempo-inicial).

**O rastreamento automático para o tempo inteiro.**
Confira o tamanho do alvo: o círculo tracejado deve cobrir a massa com só um pouco de fundo em volta. Experimente a
exigência *baixa*. Se a massa se parece com o fundo, aumente o contraste nos filtros. Movimento muito rápido, que
borra a massa, também atrapalha: grave com mais luz ou com mais quadros por segundo.

**Por que a velocidade e a aceleração ficam em branco no começo e no fim?**
Porque elas usam os pontos vizinhos: a velocidade precisa de um ponto antes e um depois, e a aceleração, de dois
antes e dois depois. Veja a [seção 12](#12-as-grandezas-e-como-são-calculadas).

**O gráfico da aceleração está muito ruidoso.**
A aceleração amplifica os pequenos erros da marcação. Marque com mais zoom, use o rastreamento automático ou aumente
o **Marcar a cada**: com passos maiores, o ruído pesa menos.

**Perdi a minha análise?**
O aplicativo salva tudo no navegador do celular. Abra o mesmo arquivo de vídeo de novo: a análise volta. Ela se
perde se você limpar os dados do Chrome ou abrir o vídeo em outro celular. Para guardar, exporte o CSV.

**As posições estão em pixels.**
A escala não foi definida: na etapa Medidas, digite a distância entre as pontas da fita amarela.

**O aplicativo funciona sem internet?**
Sim, depois da primeira visita. Ele funciona até no modo avião e pode ser instalado na tela inicial.

**Como relato um problema?**
Abra o menu ≡ → **Diagnóstico do aparelho**, toque em **Copiar diagnóstico** e envie o texto junto com a descrição do
problema, pelas [issues do repositório](https://github.com/AbathVictor/Physics-Mobile-Track/issues).

---

*Videoanálise Móvel: vídeo-análise quadro a quadro no celular. Autor: Victor Abath da Silva. Inspirado no
[Tracker](https://physlets.org/tracker/), de Douglas Brown, Wolfgang Christian e Robert M. Hanson (Open Source
Physics), sem vínculo com o projeto Tracker.*

*Manual do usuário, versão 1.0, 2026.*

*Este manual está sob a licença [CC BY-SA 4.0](../LICENSE-docs.md). As figuras foram geradas pelo script
`tests/gerar_capturas.py`.*
