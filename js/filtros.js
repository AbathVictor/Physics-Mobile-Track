// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * @file Filtros de vídeo (fase 9a, como os do Tracker): brilho e contraste, realce de claros e escuros, escala de
 * cinza e negativo, sem empilhar (cada um no máximo uma vez, nesta ordem). As contas são as do Tracker (classes
 * BrightnessFilter, LogFilter, GrayScaleFilter e NegativeFilter da biblioteca osp, GPL: só as fórmulas, nenhum código
 * copiado). Sem DOM: testado no Node; a tela usa a mesma conta num shader (video/filtrogl.js).
 */

/** Pesos da escala de cinza: "vídeo" (os do Tracker, 0,30/0,59/0,11) e "plana" (um terço cada). */
export const PESOS = { video: [0.3, 0.59, 0.11], plana: [1 / 3, 1 / 3, 1 / 3] };

/**
 * Filtros desligados (a imagem como foi gravada).
 * @returns {{brilho: number, contraste: number, realce: number, cinza: string, pesos: number[], negativo: boolean}}
 *   Brilho de −128 a 128 (0), contraste de 0 a 100 (50), realce de −100 a 100 (0, negativo realça os escuros),
 *   cinza "nao", "video", "plana" ou "pers" (com os pesos R, G, B de 0 a 1) e negativo.
 */
export const filtrosIniciais = () => ({ brilho: 0, contraste: 50, realce: 0, cinza: "nao", pesos: [0.3, 0.59, 0.11], negativo: false });

/**
 * Um número inteiro dentro de um intervalo, ou o padrão.
 * @param {*} v O valor.
 * @param {number} a Mínimo.
 * @param {number} b Máximo.
 * @param {number} p Padrão.
 * @returns {number} O número.
 */
const inteiro = (v, a, b, p) => Number.isFinite(v) ? Math.max(a, Math.min(b, Math.round(v))) : p;

/**
 * Confere os filtros lidos do salvamento: o que não for válido volta ao padrão.
 * @param {*} f O que foi lido.
 * @returns {ReturnType<typeof filtrosIniciais>} Os filtros.
 */
export function conferirFiltros(f) {
  const r = filtrosIniciais();
  if (!f || typeof f !== "object") return r;
  r.brilho = inteiro(f.brilho, -128, 128, 0);
  r.contraste = inteiro(f.contraste, 0, 100, 50);
  r.realce = inteiro(f.realce, -100, 100, 0);
  if (["nao", "video", "plana", "pers"].includes(f.cinza)) r.cinza = f.cinza;
  if (Array.isArray(f.pesos) && f.pesos.length === 3 && f.pesos.every((p) => Number.isFinite(p) && p >= 0 && p <= 1) && f.pesos.some((p) => p > 0))
    r.pesos = f.pesos.map((p) => Math.round(p * 100) / 100);
  r.negativo = f.negativo === true;
  return r;
}

/**
 * Quais filtros estão ligados (diferentes do neutro).
 * @param {ReturnType<typeof filtrosIniciais>} f Os filtros.
 * @returns {{bc: boolean, realce: boolean, cinza: boolean, negativo: boolean, algum: boolean, n: number}} Cada um,
 *   se algum está e quantos (brilho e contraste contam separados, como os controles).
 */
export function ligados(f) {
  const bc = f.brilho !== 0 || f.contraste !== 50, realce = f.realce !== 0, cinza = f.cinza !== "nao", negativo = f.negativo;
  const n = (f.brilho !== 0) + (f.contraste !== 50) + realce + cinza + negativo;
  return { bc, realce, cinza, negativo, algum: n > 0, n };
}

/**
 * Os coeficientes do brilho e contraste do Tracker: saída = inclinação·(cor + d1) + d2, com o contraste como um
 * ângulo (50 = 45°, inclinação 1).
 * @param {number} brilho De −128 a 128.
 * @param {number} contraste De 0 a 100.
 * @returns {{k: number, d1: number, d2: number}} Inclinação e deslocamentos.
 */
export function coefBrilho(brilho, contraste) {
  const th = Math.PI * contraste / 200, s = Math.sin(th), c = Math.cos(th);
  // contraste 100: inclinação infinita no Tracker; aqui, muito grande (vira preto ou branco)
  return { k: c > 1e-9 ? s / c : 1e9, d1: s * s * brilho - 127, d2: 127 + c * c * brilho };
}

/**
 * A tabela do realce do Tracker (256 valores): nível positivo, curva logarítmica que clareia os escuros (realça as
 * sombras… no Tracker, "Highlight/Shadow"); negativo, a inversa; 0, a identidade.
 * @param {number} nivel De −100 a 100.
 * @returns {Uint8Array} A tabela: brilho de saída para cada brilho de entrada (0 a 255).
 */
export function tabelaRealce(nivel) {
  const t = new Uint8Array(256);
  if (!nivel) { for (let i = 0; i < 256; i++) t[i] = i; return t; }
  let lim = Math.abs(0.01 * nivel);
  lim = Math.min(1, 5 * lim) * Math.exp(6 * lim);
  const c = 255 / lim, bc = 255 / Math.log10(lim + 1);
  for (let i = 0; i < 256; i++) {
    t[i] = nivel > 0 ? Math.round(bc * Math.log10(1 + i / c)) : 255 - Math.round(bc * Math.log10(1 + (255 - i) / c));
  }
  return t;
}

/**
 * Prepara os filtros para aplicar muitas vezes: as tabelas e os coeficientes, uma vez só.
 * @param {ReturnType<typeof filtrosIniciais>} f Os filtros.
 * @returns {{L: ReturnType<typeof ligados>, bc: Uint8Array|null, realce: Uint8Array|null, w: number[]|null, negativo: boolean}}
 *   O preparo (bc: tabela do brilho e contraste por canal).
 */
export function preparar(f) {
  const L = ligados(f);
  let bc = null;
  if (L.bc) {
    const { k, d1, d2 } = coefBrilho(f.brilho, f.contraste);
    bc = new Uint8Array(256);
    for (let i = 0; i < 256; i++) bc[i] = Math.max(0, Math.min(255, Math.trunc(k * (i + d1) + d2)));
  }
  const w = L.cinza ? (f.cinza === "pers" ? f.pesos : PESOS[f.cinza]) : null;
  return { L, bc, realce: L.realce ? tabelaRealce(f.realce) : null, w, negativo: f.negativo };
}

/**
 * Aplica os filtros a pixels RGBA, no lugar, nesta ordem: brilho e contraste, realce, escala de cinza, negativo (o
 * alfa não muda). O realce, como no Tracker, muda só o brilho (o maior canal) e mantém o matiz e a saturação.
 * @param {Uint8ClampedArray|Uint8Array} d Os pixels.
 * @param {ReturnType<typeof preparar>} P O preparo.
 * @returns {Uint8ClampedArray|Uint8Array} Os mesmos pixels, filtrados.
 */
export function aplicarPixels(d, P) {
  if (!P.L.algum) return d;
  const { bc, realce, w, negativo } = P, sw = w ? w[0] + w[1] + w[2] : 1;
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i], g = d[i + 1], b = d[i + 2];
    if (bc) { r = bc[r]; g = bc[g]; b = bc[b]; }
    if (realce) {
      const v = Math.max(r, g, b);
      if (v > 0) { const q = realce[v] / v; r = Math.min(255, Math.round(r * q)); g = Math.min(255, Math.round(g * q)); b = Math.min(255, Math.round(b * q)); }
    }
    if (w) r = g = b = Math.trunc((w[0] * r + w[1] * g + w[2] * b) / sw + 1e-6);
    if (negativo) { r = 255 - r; g = 255 - g; b = 255 - b; }
    d[i] = r; d[i + 1] = g; d[i + 2] = b;
  }
  return d;
}
