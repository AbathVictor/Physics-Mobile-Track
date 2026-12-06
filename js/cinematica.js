// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * @file Grandezas cinemáticas de um objeto, como no Tracker: lineares (pedido do autor, 23/11/2026) — módulo da
 * posição r, velocidade (vx, vy, v) e aceleração (ax, ay, a) — e angulares (pedido do autor, 28/11/2026) — ângulos dos
 * vetores posição, velocidade e aceleração (θr, θv, θa), ângulo de rotação θ, velocidade angular ω e aceleração
 * angular α. Sem DOM: testado no Node.
 *
 * Mesmo cálculo do Tracker (PointMass com o algoritmo padrão FINITE_DIFF; FirstDerivative, SecondDerivative e
 * getRotationData):
 * - r = √(x² + y²), a partir da origem dos eixos;
 * - velocidade por diferença centrada nos passos vizinhos: vx(n) = (x(n+1) − x(n−1)) / (2 Δt);
 * - aceleração pelo ajuste de 5 pontos por mínimos quadrados do Tracker (vDerivSpill = 1, aDerivSpill = 2):
 *   ax(n) = (2 x(n−2) − x(n−1) − 2 x(n) − x(n+1) + 2 x(n+2)) / (7 Δt²), exato para um movimento uniformemente
 *   acelerado e menos sensível ao ruído da marcação que a diferença de 3 pontos;
 * - v e a são os módulos dos vetores;
 * - θr, θv e θa: direção de cada vetor, atan2(y, x), a partir do eixo +x dos eixos do usuário, no sentido
 *   anti-horário, entre −π e π;
 * - θ: o θr tornado contínuo (a cada passo, a diferença para o anterior é trazida para entre −π e π e somada), começando
 *   do ângulo 0, como no Tracker: o primeiro θ é o θr do primeiro ponto, e um ponto faltando não recomeça a soma;
 * - ω e α: as mesmas derivadas da velocidade e da aceleração, aplicadas a θ;
 * - grandezas da massa (pedido do autor, 05/12/2026, como as do PointMass do Tracker): momento p = m·v (pₓ, p_y, o
 *   módulo p e a direção θp), energia cinética K = ½·m·v² e a força resultante m·a (maₓ, ma_y, ma e θma; no Tracker,
 *   ela só aparece no vetor, não na tabela); sem a massa (m não informada), não existem (NaN);
 * - L, o comprimento do caminho, como no Tracker: começa em 0 no primeiro ponto e soma a distância de cada ponto ao
 *   anterior (num ponto faltando, a corda entre os dois vizinhos marcados);
 * - pixelₓ e pixel_y: a posição na imagem, em pixels, sem calibração (origem no canto de cima à esquerda, y para
 *   baixo), como as coordenadas pixel_{x} e pixel_{y} do Tracker.
 * Um passo é o "a cada" da marcação (como o step size do clipe do Tracker): n ± 1 é o quadro ± h, e Δt é o tempo de
 * um passo, h vezes o Δt por quadro (o mesmo para todos os quadros, como no Tracker; analise.js). Sem um dos
 * vizinhos (pontas da trilha, ponto faltando, fora do intervalo), a grandeza não existe (NaN), como as células vazias
 * do Tracker: v, θv e ω faltam no primeiro e no último ponto; a, θa e α, nos dois primeiros e nos dois últimos.
 * Os ângulos saem em radianos; a conversão para graus, quando escolhida, é feita na hora de mostrar (dados.js).
 */

/**
 * As grandezas, na ordem das colunas do Tracker (a da tabela e a do CSV; dataVariables do PointMass): cada direção
 * logo depois do seu módulo (θr depois de r, θv depois de v, θa depois de a), a rotação (θ, ω, α), o momento, os
 * pixels, L e K; a força resultante m·a, que o Tracker não tem na tabela, no fim. Depois delas, as grandezas definidas
 * pelo usuário que estão sem erro (definirGrandezas; chave "d_" + nome), como as funções do Data Builder do Tracker, que
 * entram depois das colunas da trilha.
 */
export const GRANDEZAS = ["x", "y", "r", "tr", "vx", "vy", "v", "tv", "ax", "ay", "a", "ta", "th", "om", "al",
  "px", "py", "p", "tp", "pix", "piy", "L", "K", "max", "may", "ma", "tma"];
/** As grandezas calculadas aqui (as de GRANDEZAS sem as definidas pelo usuário). */
export const BASICAS = [...GRANDEZAS];
/** Famílias do seletor do gráfico e as grandezas de cada uma (de 2 a 4). */
export const FAMILIAS = {
  pos: ["x", "y", "r"], vel: ["vx", "vy", "v"], acel: ["ax", "ay", "a"],
  ang: ["tr", "tv", "ta"], rot: ["th", "om", "al"],
  mom: ["px", "py", "p", "tp"], forca: ["max", "may", "ma", "tma"], ener: ["K", "L"], pix: ["pix", "piy"],
};
/** As grandezas angulares (calculadas em radianos; mostradas em graus ou radianos). */
export const ANGULARES = new Set(["tr", "tv", "ta", "th", "om", "al", "tp", "tma"]);
/** As grandezas que dependem da massa (momento, força resultante e energia cinética). */
export const COM_MASSA = new Set(["px", "py", "p", "tp", "max", "may", "ma", "tma", "K"]);
// nome de cada grandeza: em HTML (índice abaixo da linha), no CSV (como o Tracker escreve) e em texto simples (eixo do
// gráfico, desenhado num canvas)
const NOMES = {
  x: ["x", "x", "x"], y: ["y", "y", "y"], r: ["r", "r", "r"],
  vx: ["v<sub>x</sub>", "v_{x}", "vx"], vy: ["v<sub>y</sub>", "v_{y}", "vy"], v: ["v", "v", "v"],
  ax: ["a<sub>x</sub>", "a_{x}", "ax"], ay: ["a<sub>y</sub>", "a_{y}", "ay"], a: ["a", "a", "a"],
  tr: ["θ<sub>r</sub>", "θ_{r}", "θr"], tv: ["θ<sub>v</sub>", "θ_{v}", "θv"], ta: ["θ<sub>a</sub>", "θ_{a}", "θa"],
  th: ["θ", "θ", "θ"], om: ["ω", "ω", "ω"], al: ["α", "α", "α"],
  px: ["p<sub>x</sub>", "p_{x}", "px"], py: ["p<sub>y</sub>", "p_{y}", "py"], p: ["p", "p", "p"], tp: ["θ<sub>p</sub>", "θ_{p}", "θp"],
  pix: ["pixel<sub>x</sub>", "pixel_{x}", "pixel x"], piy: ["pixel<sub>y</sub>", "pixel_{y}", "pixel y"],
  L: ["L", "L", "L"], K: ["K", "K", "K"],
  max: ["ma<sub>x</sub>", "ma_{x}", "max"], may: ["ma<sub>y</sub>", "ma_{y}", "may"], ma: ["ma", "ma", "ma"], tma: ["θ<sub>ma</sub>", "θ_{ma}", "θma"],
};
/** Descrição de cada grandeza (as do Tracker, em português), para leitores de tela e avisos. */
export const DESCRICAO = {
  x: "posição, componente x", y: "posição, componente y", r: "módulo da posição",
  vx: "velocidade, componente x", vy: "velocidade, componente y", v: "módulo da velocidade",
  ax: "aceleração, componente x", ay: "aceleração, componente y", a: "módulo da aceleração",
  tr: "ângulo da posição", tv: "ângulo da velocidade", ta: "ângulo da aceleração",
  th: "ângulo de rotação", om: "velocidade angular", al: "aceleração angular",
  px: "momento, componente x", py: "momento, componente y", p: "módulo do momento", tp: "ângulo do momento",
  pix: "posição na imagem, x em pixels", piy: "posição na imagem, y em pixels",
  L: "comprimento do caminho", K: "energia cinética",
  max: "força resultante (m·a), componente x", may: "força resultante (m·a), componente y",
  ma: "módulo da força resultante (m·a)", tma: "ângulo da força resultante (m·a)",
};
let FAM_DE = Object.fromEntries(Object.entries(FAMILIAS).flatMap(([f, gs]) => gs.map((g) => [g, f])));
// grandezas definidas pelo usuário (definirGrandezas): chave → nome, unidade e o que elas usam
const DEF = new Map();
/**
 * Registra as grandezas definidas pelo usuário (chamada por definidas.js a cada mudança): elas entram no fim de
 * GRANDEZAS, na família "def" (só se houver alguma) e nos nomes, descrições e unidades.
 * @param {{nome: string, unid: string, erro: string, precisa: number, massa: boolean}[]} lista As funções, na ordem do
 * usuário: nome, unidade (texto livre), o erro da expressão ("" se nenhum), quantos pontos seguidos as grandezas usadas
 * precisam e se usam a massa.
 */
export function definirGrandezas(lista) {
  for (const k of DEF.keys()) delete DESCRICAO[k];
  DEF.clear();
  for (const f of lista) DEF.set("d_" + f.nome, f);
  GRANDEZAS.splice(BASICAS.length, Infinity, ...DEF.keys());
  if (DEF.size) FAMILIAS.def = [...DEF.keys()]; else delete FAMILIAS.def;
  for (const [k, f] of DEF) DESCRICAO[k] = `${f.nome}, grandeza definida`;
  FAM_DE = Object.fromEntries(Object.entries(FAMILIAS).flatMap(([f, gs]) => gs.map((g) => [g, f])));
}
/**
 * Diz se a grandeza foi definida pelo usuário.
 * @param {string} g A grandeza.
 * @returns {boolean} Definida pelo usuário.
 */
export const ehDefinida = (g) => DEF.has(g);
/**
 * O erro da expressão de uma grandeza definida ("" se não tiver ou não for definida).
 * @param {string} g A grandeza.
 * @returns {string} A mensagem.
 */
export const erroDefinida = (g) => DEF.get(g)?.erro || "";

/**
 * Família de uma grandeza.
 * @param {string} g A grandeza ("x", "vx", "om"…).
 * @returns {"pos"|"vel"|"acel"|"ang"|"rot"|"mom"|"forca"|"ener"|"pix"|"def"} A família.
 */
export const familia = (g) => FAM_DE[g] || "pos";
/**
 * Quantos pontos seguidos a grandeza precisa para existir: 1 (posição, θr, θ, L, pixels), 3 (derivada primeira: v,
 * θv, ω, p, θp, K) ou 5 (derivada segunda: a, θa, α, m·a, θma).
 * @param {string} g A grandeza.
 * @returns {number} Pontos seguidos.
 */
export const pontosPrecisos = (g) => DEF.has(g) ? DEF.get(g).precisa : ["vx", "vy", "v", "tv", "om", "px", "py", "p", "tp", "K"].includes(g) ? 3
  : ["ax", "ay", "a", "ta", "al", "max", "may", "ma", "tma"].includes(g) ? 5 : 1;
/**
 * Unidade de uma grandeza: a das posições (cm, cm/s, cm/s²; u.a. sem escala), a dos ângulos (° ou rad, °/s, °/s²),
 * as compostas com a massa (g·cm/s, g·cm/s², g·cm²/s²; como o Tracker, sem trocar por N ou J) ou px; a de uma
 * grandeza definida é o texto escolhido pelo usuário (pode ser vazio).
 * @param {string} g A grandeza.
 * @param {string} u Unidade das posições.
 * @param {string} [ua="°"] Unidade dos ângulos ("°" ou "rad").
 * @param {string} [um="g"] Unidade das massas ("g", "kg" ou "u.a.").
 * @returns {string} A unidade.
 */
export function unidadeDe(g, u, ua = "°", um = "g") {
  if (DEF.has(g)) return DEF.get(g).unid || "";
  if (g === "om") return `${ua}/s`;
  if (g === "al") return `${ua}/s²`;
  if (ANGULARES.has(g)) return ua;
  if (g === "K") return `${um}·${u}²/s²`;
  const f = familia(g);
  return f === "vel" ? `${u}/s` : f === "acel" ? `${u}/s²` : f === "mom" ? `${um}·${u}/s` : f === "forca" ? `${um}·${u}/s²`
    : f === "pix" ? "px" : u;
}
/**
 * Nome da grandeza em HTML, com o índice abaixo da linha: v<sub>x</sub>, θ<sub>r</sub>.
 * @param {string} g A grandeza.
 * @returns {string} O HTML.
 */
export const nomeHtml = (g) => DEF.has(g) ? escHtml(DEF.get(g).nome) : NOMES[g][0];
/**
 * Nome da grandeza no CSV, como no Tracker: v_{x}, θ_{r}, ω.
 * @param {string} g A grandeza.
 * @returns {string} O nome.
 */
export const nomeTracker = (g) => DEF.has(g) ? DEF.get(g).nome : NOMES[g][1];
/**
 * Nome da grandeza em texto simples, para o eixo do gráfico (canvas): vx, θr, ω.
 * @param {string} g A grandeza.
 * @returns {string} O nome.
 */
export const nomeTexto = (g) => DEF.has(g) ? DEF.get(g).nome : NOMES[g][2];
/**
 * Diz se a grandeza depende da massa (as do Tracker que usam m e as definidas que usam m ou uma delas).
 * @param {string} g A grandeza.
 * @returns {boolean} Depende da massa.
 */
export const usaMassa = (g) => DEF.has(g) ? DEF.get(g).massa : COM_MASSA.has(g);
/**
 * Troca os caracteres especiais do HTML (o nome de uma grandeza definida é escrito pelo usuário).
 * @param {string} s O texto.
 * @returns {string} O texto seguro para HTML.
 */
const escHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/**
 * Calcula as grandezas de cada ponto de uma trilha.
 * @param {Map<number, {x: number, y: number, ix?: number, iy?: number}>} pos Quadro → posição em unidades físicas (e,
 * opcional, na imagem, em pixels: ix, iy), em ordem de quadro (só os pontos válidos: dentro do intervalo de análise).
 * @param {number} h Passo em quadros (o "a cada" da marcação), como o step size do clipe do Tracker.
 * @param {number} dt Tempo de um quadro, em segundos.
 * @param {number|null} [m=null] Massa do objeto (sem ela, as grandezas da massa não existem).
 * @returns {Map<number, Object<string, number>>} Quadro → grandezas (as de GRANDEZAS; ângulos em radianos); NaN onde
 * falta um vizinho ou a massa.
 */
export function cinematica(pos, h, dt, m = null) {
  const T = h * dt, xs = new Map(), ys = new Map(), th = new Map();
  // θ contínuo, como o getRotationData do Tracker: começa do ângulo 0, e cada diferença vai para entre −π e π
  let ant = 0, rot = 0;
  for (const [i, q] of pos) {
    xs.set(i, q.x); ys.set(i, q.y);
    const ang = Math.atan2(q.y, q.x);
    let d = ang - ant;
    if (d < -Math.PI) d += 2 * Math.PI; else if (d > Math.PI) d -= 2 * Math.PI;
    rot += d; ant = ang; th.set(i, rot);
  }
  // derivada primeira (diferença centrada) e segunda (ajuste de 5 pontos do Tracker) no passo h
  const d1 = (m, i) => {
    const a = m.get(i - h), b = m.get(i + h);
    return a !== undefined && b !== undefined && T > 0 ? (b - a) / (2 * T) : NaN;
  };
  const d2 = (m, i) => {
    const m2 = m.get(i - 2 * h), m1 = m.get(i - h), c = m.get(i), p1 = m.get(i + h), p2 = m.get(i + 2 * h);
    return [m2, m1, p1, p2].every((v) => v !== undefined) && T > 0 ? (2 * m2 - m1 - 2 * c - p1 + 2 * p2) / (7 * T * T) : NaN;
  };
  const out = new Map(), M = m > 0 ? m : NaN;
  // L: soma das distâncias de cada ponto ao anterior, a partir de 0 no primeiro
  let L = 0, prev = null;
  for (const [i, q] of pos) {
    if (prev) L += Math.hypot(q.x - prev.x, q.y - prev.y);
    prev = q;
    const vx = d1(xs, i), vy = d1(ys, i), ax = d2(xs, i), ay = d2(ys, i), v = Math.hypot(vx, vy), a = Math.hypot(ax, ay);
    const tv = Number.isFinite(vx) ? Math.atan2(vy, vx) : NaN, ta = Number.isFinite(ax) ? Math.atan2(ay, ax) : NaN;
    out.set(i, {
      x: q.x, y: q.y, r: Math.hypot(q.x, q.y),
      vx, vy, v, ax, ay, a,
      tr: Math.atan2(q.y, q.x), tv, ta,
      th: th.get(i), om: d1(th, i), al: d2(th, i),
      // a direção do momento e a da força são as da velocidade e da aceleração (a massa é positiva)
      px: M * vx, py: M * vy, p: M * v, tp: Number.isFinite(M) ? tv : NaN,
      pix: q.ix ?? NaN, piy: q.iy ?? NaN, L, K: 0.5 * M * v * v,
      max: M * ax, may: M * ay, ma: M * a, tma: Number.isFinite(M) ? ta : NaN,
    });
  }
  return out;
}
