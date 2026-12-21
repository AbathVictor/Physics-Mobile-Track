// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * @file Estado do aplicativo (S), exposto em globalThis.__va para os testes, e o limite de memória dos quadros
 * guardados.
 *
 * Todo o estado compartilhado fica em S (vídeo, quadros, caches, análise, objetos, diagramação); os outros módulos
 * leem S e só o alteram pelas próprias funções. estado.js não usa o DOM, para o Node conseguir importá-lo nos testes
 * de cálculo (tests/test_calculo.mjs).
 */

export const S = {
  gen: 0, file: null, isSample: false, track: null, ts: 1,
  samples: [], frames: [], gopStart: null, gopEnd: null, presOf: null, timing: null,
  cfg: null, hw: null, rot: 0, fw: 0, fh: 0, dispW: 0, dispH: 0, lw: 0, lh: 0, fullW: 0, fullH: 0,
  low: new Map(), lowBytes: 0, lowBudget: 0, full: new Map(), fullBytes: 0, fullBudget: 0, win: [15, 45],
  oc: {}, octx: {}, decoder: null, busy: false, failed: new Set(), failedFull: new Set(),
  cur: 0, lastBmp: null, playing: false, view: { z: 1, vx: 0, vy: 0 }, viewFull: false, viewNeedsFull: false,
  gopMs: [], gopFrames: [], tsMismatch: 0, countErr: 0, restarts: 0, lastErr: "", err: null,
  // prévias dos quadros-chave (decodificador.js): grupo → imagem pequena; S.arrasto: o dedo arrasta a barra (só
  // prévias, o quadro exato vem quando ele para); S.naPrevia: a tela mostra uma prévia; S.semFundo: sem prévias em
  // segundo plano (durante a medição)
  previa: new Map(), previaBytes: 0, previaFalhou: new Set(), fundo: null, pw: 0, ph: 0,
  arrasto: false, naPrevia: false, semFundo: false,
  // sessões do decodificador começadas num quadro-chave (decodificador.js; os testes contam os recomeços)
  sessoes: 0,
  // quadro que o gráfico mostra como o atual (dados.js; os testes conferem que acompanha o vídeo no play)
  graficoNoQuadro: -1,
  // o aplicativo está em segundo plano (decodificador.js devolve a memória dos quadros)
  oculta: false,
  // resultado de "Medir este vídeo" (medicao.js), mostrado no diagnóstico; some ao abrir outro vídeo
  medicao: null,
  // análise
  mode: "nav", start: 0, end: 0, every: 1, rastro: "curto", angUnit: "°",
  // "marcar a massa" (etapa Marcar; decisões do autor, 28/11/2026): ligado, o toque no vídeo põe a mira; desligado, o
  // toque fica livre (vetores, mover a imagem) e Marcar ponto, Apagar e Rastrear ficam desativados. Ao entrar na
  // etapa Marcar ou trocar a massa ativa, liga só se ela não tem pontos (marcaMassaPadrao); não vai no salvamento
  marcaMassa: true,
  // vetores no vídeo (desenho.js, vetores.js; vai no salvamento): r⃗, v⃗, a⃗ ligados, × massa e o esticar de v⃗ e a⃗;
  // S.vetN conta as setas desenhadas (os testes conferem)
  vet: { r: false, v: false, a: false, xm: false, ev: 1, ea: 1 }, vetN: {}, rastroN: {}, plotVar: "y", fmt: "excel",
  // algarismos significativos da tabela e do gráfico (fase 11; decisão do autor, 20/12/2026): 0 é o automático (os
  // comprimentos pela escala, as outras grandezas com 4); de 2 a 6, o maior valor de cada coluna fica com esse número
  // de algarismos, e os outros valores da coluna com as mesmas casas decimais. O CSV e o Copiar ficam sempre no
  // automático (decisão do autor, 21/12/2026)
  algs: 0,
  // grandeza do eixo horizontal do gráfico: "t" ou uma de GRANDEZAS (dados.js; vai no salvamento); graficoEixoX é o
  // rótulo desenhado (os testes conferem)
  plotX: "t", graficoEixoX: "",
  // imagem do gráfico (dados.js; vai no salvamento): grandezas do eixo vertical (vazio: a do gráfico da tela), a do
  // horizontal ("": a da tela), os objetos (null: os da tela) e, com várias grandezas, empilhadas ou um arquivo cada
  gf: { ys: [], x: "", objs: null, modo: "empilhados" },
  // grandezas definidas pelo usuário (definidas.js; etapa E4, 06/12/2026; vai no salvamento): funções (nome, expressão
  // e unidade, um texto livre) e parâmetros (nome e valor), os mesmos para todos os objetos do vídeo
  defs: { funcs: [], params: [] },
  // tempo da análise (fase 1 de 08/12/2026, como o Clip Settings do Tracker; vai no salvamento): fps, a taxa de gravação
  // informada pelo usuário (0: o tempo do arquivo); t0, o tempo no quadro q0 (null: o padrão, t = 0 no quadro de
  // início). capFps é a taxa de captura que o Android grava no arquivo (câmera lenta; 0 se não houver)
  tempo: { fps: 0, t0: null, q0: 0 }, capFps: 0,
  // fitas métricas e transferidores (medidas.js; fase 3 de 19/12/2026; vão no salvamento e no desfazer): pontas em
  // pixels da imagem, fixas em todos os quadros
  medidas: { fitas: [], transf: [] },
  // filtros de vídeo (filtros.js; fase 9a de 20/12/2026; vão no salvamento, fora do desfazer): brilho, contraste,
  // realce, escala de cinza e negativo
  filtros: { brilho: 0, contraste: 50, realce: 0, cinza: "nao", pesos: [0.3, 0.59, 0.11], negativo: false, estrobo: { tipo: "nao", fade: 0.05, claro: false } },
  // passada própria pelo vídeo em andamento (video/passada.js: estrobo, saída): o decodificador do aplicativo espera
  passada: false,
  // a última imagem ou o último vídeo gerados pela saída (saida.js; fase 11): tipo, tamanho e arquivo (os testes conferem)
  saidaUltima: null,
  // setas soltas (etapa C, 29/11/2026): "massa A:v" → cauda em pixels da imagem; a seta continua a do quadro atual.
  // vetSel é a seta selecionada por um toque. Não vão no salvamento; zeram ao abrir outro vídeo
  vetSoltos: new Map(), vetSel: null,
  // soma de vetores (etapa D; vai no salvamento): a grandeza ("" sem soma, "r", "v", "a") e os nomes dos objetos
  // somados; S.somaN conta as parcelas desenhadas (os testes conferem)
  soma: { q: "", objs: [] }, somaN: 0,
  trR: 20, trThr: 0.7, trAuto: true, objR: 0, tracking: false,
  scale: null, axes: null, cross: null, grab: null,
  // posição do dedo (px da tela) enquanto arrasta uma ponta da escala ou a origem dos eixos: a lupa aparece só aí (lupa.js)
  lupa: null,
  // objetos (massas e centro de massa, ver objetos.js), unidade das massas e contador de alterações; S.marks
  // (pontos do objeto ativo) é definido em objetos.js
  objs: [], ativo: 0, massUnit: "g", ver: 0,
  // nomes dos objetos comparados no gráfico além do ativo (comparar.js; vai no salvamento por vídeo) e os nomes das
  // curvas do último desenho do gráfico (dados.js; os testes conferem)
  comparar: new Set(), graficoCurvas: [],
  // texto do eixo vertical do último desenho do gráfico, com a unidade (dados.js; os testes conferem)
  graficoEixo: "",
  // colunas da tabela escolhidas pelo usuário, além do t e da grandeza do gráfico (dados.js; vai no salvamento)
  colunas: ["x", "y"],
  // o que exportar e copiar (dados.js; vai no salvamento): objetos deixados de fora (nomes) e grandezas (o t vai sempre)
  expFora: new Set(), expGr: ["x", "y"],
  // celular deitado (paisagem.js): etapa e aba do painel escolhidas e tela cheia; não vão no salvamento por vídeo.
  // O aplicativo abre em tela cheia (pedido do autor, 21/11/2026); sair dela é escolha do usuário, no botão do canto de cima
  etapa: "intervalo", aba: "param", telaCheia: true,
};
// exposto para os testes (não remova); globalThis é o window no navegador e também existe no Node
globalThis.__va = S;
// escolhas de algarismos significativos (S.algs): 0 é o automático
export const ALGS = [0, 2, 3, 4, 5, 6];
export const support = typeof globalThis.VideoDecoder === "function" && typeof globalThis.EncodedVideoChunk === "function";
const devMem = (globalThis.navigator && navigator.deviceMemory) || 4;
// Quadros guardados (fase 2 do plano de memória e decodificação, 21/11/2026): a baixa resolução guarda só a janela em
// volta do quadro atual, com no máximo BAIXA bytes (8 GB de memória → 96 MB; 4 GB → 64 MB; 2 GB ou menos → 40 MB);
// a resolução cheia, só o quadro atual e o próximo da marcação. Os limites em bytes são ajustados ao tamanho do vídeo
// em computeDims (conteiner.js). Antes: até 192 MB, e um vídeo de 480p chegava a 190 MB com quadros repetidos.
export const BAIXA = Math.min(96, Math.max(40, devMem * 16)) * 1e6;
S.lowBudget = BAIXA; S.fullBudget = 0;
