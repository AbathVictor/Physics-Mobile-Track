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
 * - ω e α: as mesmas derivadas da velocidade e da aceleração, aplicadas a θ.
 * Um passo é o "a cada" da marcação (como o step size do clipe do Tracker): n ± 1 é o quadro ± h, e Δt é o tempo de
 * um passo, h vezes o Δt por quadro (o mesmo para todos os quadros, como no Tracker; analise.js). Sem um dos
 * vizinhos (pontas da trilha, ponto faltando, fora do intervalo), a grandeza não existe (NaN), como as células vazias
 * do Tracker: v, θv e ω faltam no primeiro e no último ponto; a, θa e α, nos dois primeiros e nos dois últimos.
 * Os ângulos saem em radianos; a conversão para graus, quando escolhida, é feita na hora de mostrar (dados.js).
 */

/**
 * As grandezas, na ordem das colunas do Tracker (a da tabela e a do CSV): cada direção logo depois do seu módulo
 * (θr depois de r, θv depois de v, θa depois de a) e a rotação (θ, ω, α) no fim.
 */
export const GRANDEZAS = ["x", "y", "r", "tr", "vx", "vy", "v", "tv", "ax", "ay", "a", "ta", "th", "om", "al"];
/** Famílias do seletor do gráfico e as três grandezas de cada uma. */
export const FAMILIAS = {
  pos: ["x", "y", "r"], vel: ["vx", "vy", "v"], acel: ["ax", "ay", "a"],
  ang: ["tr", "tv", "ta"], rot: ["th", "om", "al"],
};
/** As grandezas angulares (calculadas em radianos; mostradas em graus ou radianos). */
export const ANGULARES = new Set(["tr", "tv", "ta", "th", "om", "al"]);
// nome de cada grandeza: em HTML (índice abaixo da linha), no CSV (como o Tracker escreve) e em texto simples (eixo do
// gráfico, desenhado num canvas)
const NOMES = {
  x: ["x", "x", "x"], y: ["y", "y", "y"], r: ["r", "r", "r"],
  vx: ["v<sub>x</sub>", "v_{x}", "vx"], vy: ["v<sub>y</sub>", "v_{y}", "vy"], v: ["v", "v", "v"],
  ax: ["a<sub>x</sub>", "a_{x}", "ax"], ay: ["a<sub>y</sub>", "a_{y}", "ay"], a: ["a", "a", "a"],
  tr: ["θ<sub>r</sub>", "θ_{r}", "θr"], tv: ["θ<sub>v</sub>", "θ_{v}", "θv"], ta: ["θ<sub>a</sub>", "θ_{a}", "θa"],
  th: ["θ", "θ", "θ"], om: ["ω", "ω", "ω"], al: ["α", "α", "α"],
};
/** Descrição de cada grandeza (as do Tracker, em português), para leitores de tela e avisos. */
export const DESCRICAO = {
  x: "posição, componente x", y: "posição, componente y", r: "módulo da posição",
  vx: "velocidade, componente x", vy: "velocidade, componente y", v: "módulo da velocidade",
  ax: "aceleração, componente x", ay: "aceleração, componente y", a: "módulo da aceleração",
  tr: "ângulo da posição", tv: "ângulo da velocidade", ta: "ângulo da aceleração",
  th: "ângulo de rotação", om: "velocidade angular", al: "aceleração angular",
};
const FAM_DE = Object.fromEntries(Object.entries(FAMILIAS).flatMap(([f, gs]) => gs.map((g) => [g, f])));

/**
 * Família de uma grandeza.
 * @param {string} g A grandeza ("x", "vx", "om"…).
 * @returns {"pos"|"vel"|"acel"|"ang"|"rot"} A família.
 */
export const familia = (g) => FAM_DE[g] || "pos";
/**
 * Quantos pontos seguidos a grandeza precisa para existir: 1 (posição, θr, θ), 3 (derivada primeira: v, θv, ω) ou 5
 * (derivada segunda: a, θa, α).
 * @param {string} g A grandeza.
 * @returns {number} Pontos seguidos.
 */
export const pontosPrecisos = (g) => ["vx", "vy", "v", "tv", "om"].includes(g) ? 3 : ["ax", "ay", "a", "ta", "al"].includes(g) ? 5 : 1;
/**
 * Unidade de uma grandeza: a das posições (cm, cm/s, cm/s²; u.a. sem escala) ou a dos ângulos (° ou rad, °/s, °/s²).
 * @param {string} g A grandeza.
 * @param {string} u Unidade das posições.
 * @param {string} [ua="°"] Unidade dos ângulos ("°" ou "rad").
 * @returns {string} A unidade.
 */
export function unidadeDe(g, u, ua = "°") {
  if (g === "om") return `${ua}/s`;
  if (g === "al") return `${ua}/s²`;
  if (ANGULARES.has(g)) return ua;
  const f = familia(g);
  return f === "vel" ? `${u}/s` : f === "acel" ? `${u}/s²` : u;
}
/**
 * Nome da grandeza em HTML, com o índice abaixo da linha: v<sub>x</sub>, θ<sub>r</sub>.
 * @param {string} g A grandeza.
 * @returns {string} O HTML.
 */
export const nomeHtml = (g) => NOMES[g][0];
/**
 * Nome da grandeza no CSV, como no Tracker: v_{x}, θ_{r}, ω.
 * @param {string} g A grandeza.
 * @returns {string} O nome.
 */
export const nomeTracker = (g) => NOMES[g][1];
/**
 * Nome da grandeza em texto simples, para o eixo do gráfico (canvas): vx, θr, ω.
 * @param {string} g A grandeza.
 * @returns {string} O nome.
 */
export const nomeTexto = (g) => NOMES[g][2];

/**
 * Calcula as grandezas de cada ponto de uma trilha.
 * @param {Map<number, {x: number, y: number}>} pos Quadro → posição em unidades físicas, em ordem de quadro (só os
 * pontos válidos: dentro do intervalo de análise).
 * @param {number} h Passo em quadros (o "a cada" da marcação), como o step size do clipe do Tracker.
 * @param {number} dt Tempo de um quadro, em segundos.
 * @returns {Map<number, Object<string, number>>} Quadro → grandezas (as de GRANDEZAS; ângulos em radianos); NaN onde
 * falta um vizinho.
 */
export function cinematica(pos, h, dt) {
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
  const out = new Map();
  for (const [i, q] of pos) {
    const vx = d1(xs, i), vy = d1(ys, i), ax = d2(xs, i), ay = d2(ys, i);
    out.set(i, {
      x: q.x, y: q.y, r: Math.hypot(q.x, q.y),
      vx, vy, v: Math.hypot(vx, vy), ax, ay, a: Math.hypot(ax, ay),
      tr: Math.atan2(q.y, q.x),
      tv: Number.isFinite(vx) ? Math.atan2(vy, vx) : NaN,
      ta: Number.isFinite(ax) ? Math.atan2(ay, ax) : NaN,
      th: th.get(i), om: d1(th, i), al: d2(th, i),
    });
  }
  return out;
}
