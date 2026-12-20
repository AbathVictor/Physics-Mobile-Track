// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * @file Filtros de vídeo (fases 9a e 9b, como os do Tracker): brilho e contraste, realce de claros e escuros, escala
 * de cinza e negativo, sem empilhar (cada um no máximo uma vez, nesta ordem), e por último o estrobo (fantasma,
 * fantasma escuro ou estroboscópico, um de cada vez: decisão do autor em 20/12/2026). As contas são as do Tracker
 * (classes BrightnessFilter, LogFilter, GrayScaleFilter, NegativeFilter, GhostFilter, DarkGhostFilter e StrobeFilter da
 * biblioteca osp, GPL: só as fórmulas, nenhum código copiado). Sem DOM: testado no Node; a tela usa a mesma conta num
 * shader (video/filtrogl.js) e o estrobo, video/estrobo.js.
 */

/** Pesos da escala de cinza: "vídeo" (os do Tracker, 0,30/0,59/0,11) e "plana" (um terço cada). */
export const PESOS = { video: [0.3, 0.59, 0.11], plana: [1 / 3, 1 / 3, 1 / 3] };

/** O esmaecimento inicial de cada tipo de estrobo, como no Tracker (fantasmas 0,05; estroboscópico 0, sem sumir). */
export const FADE_ESTROBO = { fantasma: 0.05, escuro: 0.05, estrobo: 0 };
/**
 * Filtros desligados (a imagem como foi gravada).
 * @returns {{brilho: number, contraste: number, realce: number, cinza: string, pesos: number[], negativo: boolean,
 *   estrobo: {tipo: string, fade: number, claro: boolean}}} Brilho de −128 a 128 (0), contraste de 0 a 100 (50), realce
 *   de −100 a 100 (0; positivo realça os escuros), cinza "nao", "video", "plana" ou "pers" (com os pesos R, G, B de 0 a
 *   1), negativo e o estrobo: tipo "nao", "fantasma", "escuro" (fantasma escuro) ou "estrobo" (estroboscópico),
 *   esmaecimento de 0 a 0,5 e, no estroboscópico, rastro claro (senão escuro).
 */
export const filtrosIniciais = () => ({ brilho: 0, contraste: 50, realce: 0, cinza: "nao", pesos: [0.3, 0.59, 0.11], negativo: false, estrobo: { tipo: "nao", fade: 0.05, claro: false } });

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
  const e = f.estrobo;
  if (e && typeof e === "object") {
    if (["nao", "fantasma", "escuro", "estrobo"].includes(e.tipo)) r.estrobo.tipo = e.tipo;
    if (Number.isFinite(e.fade)) r.estrobo.fade = Math.round(Math.max(0, Math.min(0.5, e.fade)) * 100) / 100;
    r.estrobo.claro = e.claro === true;
  }
  return r;
}

/**
 * Quais filtros estão ligados (diferentes do neutro).
 * @param {ReturnType<typeof filtrosIniciais>} f Os filtros.
 * @returns {{bc: boolean, realce: boolean, cinza: boolean, negativo: boolean, estrobo: boolean, pixel: boolean,
 *   algum: boolean, n: number}} Cada um; se algum dos que olham só o quadro atual está (pixel: os da 9a, que o shader e
 *   o rastreamento aplicam); se algum está e quantos (brilho e contraste contam separados, como os controles).
 */
export function ligados(f) {
  const bc = f.brilho !== 0 || f.contraste !== 50, realce = f.realce !== 0, cinza = f.cinza !== "nao", negativo = f.negativo;
  const estrobo = !!f.estrobo && f.estrobo.tipo !== "nao";
  const np = (f.brilho !== 0) + (f.contraste !== 50) + realce + cinza + negativo, n = np + estrobo;
  return { bc, realce, cinza, negativo, estrobo, pixel: np > 0, algum: n > 0, n };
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
  if (!P.L.pixel) return d;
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

/**
 * Um passo do estrobo, pixel a pixel, com as contas do Tracker. O estado guarda o que vem dos quadros anteriores: nos
 * fantasmas, o valor (média das cores) de cada pixel, no canal R; no estroboscópico, a imagem de saída anterior. O
 * fantasma esmaece o valor guardado e o mostra em cinza onde fica mais claro que o quadro (o escuro, onde fica mais
 * escuro); o estroboscópico esmaece a imagem anterior (para o preto no rastro claro, para o branco no escuro) e a mostra
 * onde ela fica mais clara (no escuro, mais escura) que o quadro. No primeiro quadro (sem estado) nada aparece.
 * @param {{tipo: string, fade: number, claro: boolean}} e O estrobo.
 * @param {Uint8ClampedArray|null} est O estado depois do quadro anterior (RGBA), ou null no primeiro.
 * @param {Uint8ClampedArray} cur O quadro (RGBA, já com os outros filtros).
 * @param {Uint8ClampedArray|null} novo Onde pôr o estado depois deste quadro (ou null para não guardar).
 * @param {Uint8ClampedArray|null} out Onde pôr o rastro: a cor dele onde vence o quadro (alfa 255), transparente onde
 *   vale o próprio quadro (ou null).
 */
export function passoEstrobo(e, est, cur, novo, out) {
  const k = 1 - e.fade, fant = e.tipo === "fantasma", esc = e.tipo === "escuro";
  for (let i = 0; i < cur.length; i += 4) {
    const r = cur[i], g = cur[i + 1], b = cur[i + 2], v = Math.trunc((r + g + b) / 3);
    let ganha = false, a = r, c = g, d = b;
    if (est) {
      if (fant || esc) {
        const gh = fant ? Math.trunc(k * est[i]) : Math.trunc(255 - k * (255 - est[i]));
        if (fant ? gh > v : gh < v) { ganha = true; a = c = d = gh; } else a = c = d = v;
      } else {
        const pr = e.claro ? Math.trunc(k * est[i]) : Math.trunc(255 - k * (255 - est[i]));
        const pg = e.claro ? Math.trunc(k * est[i + 1]) : Math.trunc(255 - k * (255 - est[i + 1]));
        const pb = e.claro ? Math.trunc(k * est[i + 2]) : Math.trunc(255 - k * (255 - est[i + 2]));
        const vp = (pr + pg + pb) / 3, vc = (r + g + b) / 3;
        if (e.claro ? vp > vc : vc > vp) { ganha = true; a = pr; c = pg; d = pb; }
      }
    } else if (fant || esc) a = c = d = v;
    if (novo) { novo[i] = a; novo[i + 1] = c; novo[i + 2] = d; novo[i + 3] = 255; }
    if (out) {
      if (ganha) { out[i] = a; out[i + 1] = c; out[i + 2] = d; out[i + 3] = 255; } else out[i + 3] = 0;
    }
  }
}
