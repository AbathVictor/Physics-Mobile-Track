// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * @file Estrobo (fase 9b: fantasma, fantasma escuro e estroboscópico, como no Tracker). O rastro de um quadro junta
 * todos os quadros do intervalo de análise, do início até ele, com o passo "a cada" da marcação (decisão do autor em
 * 20/12/2026: a imagem é a mesma por qualquer caminho, e o estroboscópico vira a foto estroboscópica do movimento).
 *
 * Como a memória guarda só uma janela de quadros (armadilha 6 do HandOff), uma passada própria pelo vídeo (com um
 * decodificador só, como o rastreamento) guarda uma cópia pequena de cada quadro da grade, dentro de um teto de memória;
 * o rastro é calculado nessa resolução e desenhado por cima do quadro atual, que continua nítido. Andar para a frente
 * só soma o quadro seguinte ao acúmulo; voltar recomeça do início. O rastreamento automático não usa o estrobo
 * (decisão do autor: as imagens antigas da própria massa enganariam o rastreador).
 */

import { S } from "../estado.js";
import { aplicarPixels, passoEstrobo } from "../filtros.js";
import { preparoAtual } from "./filtrogl.js";
import { desenharGirado, passada, passadaAtiva } from "./passada.js";

// teto de memória das cópias pequenas, e o lado maior delas (no máximo e no mínimo: abaixo dele, o intervalo é longo
// demais para o estrobo)
const TETO = 48 * 2 ** 20, LADO_MAX = 480, LADO_MIN = 120;

// G: a grade e as cópias (chave: vídeo, intervalo, passo e tamanho); A: o acúmulo até um quadro da grade; O: o rastro
// desenhado por último
let G = null, A = null, O = null, lendo = null;
// progresso e aviso da passada (o painel mostra) e os ganchos que o painel registra: a cada avanço e no fim
export const estrobo = { progresso: 0, msg: "", aoMudar: () => {}, aoTerminar: () => {} };

/**
 * A grade de agora: os quadros do início ao fim do intervalo, com o passo da marcação, e o tamanho das cópias.
 * @returns {{chave: string, q: number[], w: number, h: number, longo: boolean}} A grade (longo: o intervalo não cabe
 *   no teto com o lado mínimo).
 */
function grade() {
  const passo = Math.max(1, Math.round(S.every) || 1), q = [];
  for (let i = S.start; i <= S.end; i += passo) q.push(i);
  const lado = Math.max(S.dispW, S.dispH);
  const k = Math.min(LADO_MAX / lado, Math.sqrt(TETO / (4 * Math.max(1, q.length) * S.dispW * S.dispH)));
  const w = Math.max(2, Math.round(S.dispW * k)), h = Math.max(2, Math.round(S.dispH * k));
  return { chave: [S.gen, S.start, S.end, passo, w, h].join(","), q, w, h, passo, longo: k * lado < LADO_MIN };
}
/**
 * Diz se o estrobo está ligado.
 * @returns {boolean} Ligado.
 */
const ligado = () => !!S.filtros.estrobo && S.filtros.estrobo.tipo !== "nao";
/**
 * Lê os quadros da grade numa passada própria pelo vídeo (passada.js) e guarda a cópia pequena de cada um (já girada);
 * chama estrobo.aoMudar a cada avanço e estrobo.aoTerminar no fim.
 * @param {ReturnType<typeof grade>} gr A grade.
 */
function lerGrade(gr) {
  const copias = new Map(), gen = S.gen;
  const oc = new OffscreenCanvas(gr.w, gr.h), g = oc.getContext("2d", { willReadFrequently: true });
  const p = passada(S.start, S.end, new Set(gr.q), (k, f) => {
    desenharGirado(g, f, gr.w, gr.h);
    copias.set(k, g.getImageData(0, 0, gr.w, gr.h).data);
    estrobo.progresso = copias.size / gr.q.length; estrobo.aoMudar();
  });
  lendo = p;
  p.fim.then(({ ok, erro }) => {
    if (lendo === p) lendo = null;
    if (ok && gen === S.gen && copias.size === gr.q.length) G = { ...gr, copias };
    else if (erro) estrobo.msg = `Não consegui preparar o estrobo (${erro.message || erro}).`;
    estrobo.aoTerminar();
  });
}

/**
 * Espera o estrobo ficar pronto para o intervalo de agora (a saída, fase 11, precisa dele antes da passada dela);
 * começa a leitura, se preciso. Desligado, já está pronto.
 * @returns {Promise<boolean>} Se ficou pronto (false: intervalo longo demais, erro, ou outra passada no caminho).
 */
export async function esperarEstrobo() {
  if (!ligado()) return true;
  for (;;) {
    if (prepararEstrobo()) return true;
    if (estrobo.msg || (!lendo && passadaAtiva()) || S.tracking || S.oculta) return false;
    if (lendo) await lendo.fim;
    else await new Promise((r) => setTimeout(r, 30));
    if (estrobo.msg) return false;
  }
}

/**
 * Prepara o estrobo para a tela: sem a grade pronta, começa a passada (se não houver uma, nem rastreamento).
 * @returns {boolean} Se a grade está pronta.
 */
export function prepararEstrobo() {
  if (!ligado() || !S.frames.length) return false;
  const gr = grade();
  if (G && G.chave === gr.chave) return true;
  G = null; A = null; O = null;
  if (gr.longo) { estrobo.msg = "O intervalo de análise é longo demais para o estrobo: aumente o \"a cada\" ou encurte o intervalo."; return false; }
  estrobo.msg = "";
  if (!passadaAtiva() && !S.tracking && !S.oculta) { estrobo.progresso = 0; lerGrade(gr); }
  return false;
}

/**
 * Uma cópia pequena com os outros filtros ligados aplicados (os da 9a vêm antes do estrobo, como na pilha do Tracker).
 * @param {Uint8ClampedArray} d Os pixels guardados.
 * @param {ReturnType<typeof preparoAtual>} P O preparo.
 * @returns {Uint8ClampedArray} Os pixels filtrados (cópia, sem mudar o guardado).
 */
const filtrar = (d, P) => P.L.pixel ? aplicarPixels(d.slice(), P) : d;

/**
 * O estado do estrobo depois do quadro da grade de posição j (o acúmulo de 0 a j): continua do acúmulo guardado se ele
 * está antes; senão, recomeça do primeiro quadro.
 * @param {number} j A posição na grade (−1: nenhum quadro ainda).
 * @param {string} chaveF Os filtros (mudou, recomeça).
 * @returns {Uint8ClampedArray|null} O estado (null antes do primeiro quadro).
 */
function acumulado(j, chaveF) {
  if (j < 0) return null;
  if (!A || A.chave !== G.chave || A.chaveF !== chaveF || A.j > j) A = { chave: G.chave, chaveF, j: -1, est: null };
  const e = S.filtros.estrobo, P = preparoAtual();
  for (let t = A.j + 1; t <= j; t++) {
    const novo = new Uint8ClampedArray(G.w * G.h * 4);
    passoEstrobo(e, A.est, filtrar(G.copias.get(G.q[t]), P), novo, null);
    A.est = novo; A.j = t;
  }
  return A.est;
}

/**
 * O rastro do quadro i, numa tela pequena transparente onde vale o próprio quadro, ou null (estrobo desligado, grade
 * não pronta, quadro fora do intervalo ou no primeiro quadro da grade).
 * @param {number} i O quadro.
 * @returns {OffscreenCanvas|null} A tela do rastro (do tamanho das cópias).
 */
export function rastroDe(i) {
  if (!ligado() || !G || G.chave !== grade().chave || i < S.start || i > S.end) return null;
  const passo = G.passo;
  const chaveF = JSON.stringify(S.filtros);
  if (O && O.i === i && O.chaveF === chaveF && O.chave === G.chave) return O.cv;
  // o estado vem do último quadro da grade antes de i; o próprio i é o "quadro atual" do passo
  const naGrade = (i - S.start) % passo === 0, j = Math.floor((i - S.start) / passo) - (naGrade ? 1 : 0);
  const est = acumulado(j, chaveF);
  let cur = naGrade ? G.copias.get(i) : null;
  if (!cur) {
    const c = S.low.get(i); if (!c) return null;
    const oc = new OffscreenCanvas(G.w, G.h), g = oc.getContext("2d", { willReadFrequently: true });
    g.drawImage(c.bmp, 0, 0, G.w, G.h); cur = g.getImageData(0, 0, G.w, G.h).data;
  }
  if (!est) return null;
  const im = new ImageData(G.w, G.h);
  passoEstrobo(S.filtros.estrobo, est, filtrar(cur, preparoAtual()), null, im.data);
  const cv = O && O.cv.width === G.w && O.cv.height === G.h ? O.cv : new OffscreenCanvas(G.w, G.h);
  cv.getContext("2d").putImageData(im, 0, 0);
  O = { i, chaveF, chave: G.chave, cv };
  return cv;
}
/**
 * Diz se as cópias do estrobo estão prontas para o intervalo de agora (para o painel e os testes).
 * @returns {boolean} Prontas.
 */
export const estroboPronto = () => !!G && G.chave === grade().chave;
/**
 * Diz se a leitura do vídeo para o estrobo está em andamento (o aviso com a porcentagem).
 * @returns {boolean} Lendo.
 */
export const estroboLendo = () => !!lendo;
