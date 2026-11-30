// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * @file Vetores desenhados no vídeo (pedido do autor, 28/11/2026, como os do Tracker): a conta de cada seta, em
 * pixels da imagem. Sem DOM: testado no Node.
 *
 * Como o PointMass e o VectorStep do Tracker: a seta da velocidade é o deslocamento num passo (a diferença centrada,
 * (P(n+1) − P(n−1)) / 2) e a da aceleração é a variação num passo² (o ajuste de 5 pontos do Tracker), ambas em
 * pixels da imagem e multiplicadas pelo "esticar" (1 a 32); a cauda fica no ponto marcado. Um passo é o "a cada" da
 * marcação. Sem um dos vizinhos, não há seta. A posição r⃗ vai da origem dos eixos até o ponto, no tamanho real.
 *
 * "× massa" (p⃗ = m·v⃗ e F⃗ = m·a⃗): diferente do Tracker, que só troca o rótulo, a seta também é multiplicada por
 * m / (maior massa do vídeo), para que p⃗ e F⃗ de massas diferentes se comparem a olho (aprovado pelo autor). Massas
 * sem valor contam 1 cada (como no centro de massa); com só parte das massas informada, as que faltam ficam sem p⃗ e F⃗.
 * O centro de massa usa a massa total do sistema dele.
 *
 * Arrastar (etapa C, 29/11/2026): as setas do quadro atual podem ser soltas do ponto e levadas para qualquer região
 * do vídeo (setaEm acha a seta tocada; grudar decide onde ela fica ao soltar o dedo).
 *
 * Soma de vetores (etapa D, 29/11/2026, como o Vector Sum do Tracker): uma grandeza (r⃗, v⃗ ou a⃗; p⃗ e F⃗ com o
 * "× massa") e os objetos escolhidos; no quadro atual, as parcelas saem da origem dos eixos encadeadas ponta com
 * cauda (somar), e a resultante vai da origem até a ponta da última.
 */

import { massasDe, sistemaCm } from "./objetos.js";
import { parseNum } from "./util.js";

/** Valores do "esticar", como no Tracker. */
export const ESTICAR = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32];

/**
 * Setas da velocidade e da aceleração num ponto, em pixels da imagem (sem o esticar).
 * @param {Map<number, {x: number, y: number}>} pts Quadro → posição em pixels da imagem (só os pontos válidos).
 * @param {number} i O quadro.
 * @param {number} h Passo em quadros (o "a cada" da marcação).
 * @returns {{v: {dx: number, dy: number}|null, a: {dx: number, dy: number}|null}} As setas (null sem os vizinhos).
 */
export function setas(pts, i, h) {
  const c = pts.get(i), m1 = pts.get(i - h), p1 = pts.get(i + h);
  if (!c || !m1 || !p1) return { v: null, a: null };
  const v = { dx: (p1.x - m1.x) / 2, dy: (p1.y - m1.y) / 2 };
  const m2 = pts.get(i - 2 * h), p2 = pts.get(i + 2 * h);
  const a = m2 && p2 ? {
    dx: (2 * m2.x - m1.x - 2 * c.x - p1.x + 2 * p2.x) / 7,
    dy: (2 * m2.y - m1.y - 2 * c.y - p1.y + 2 * p2.y) / 7,
  } : null;
  return { v, a };
}

/**
 * Massa de cada objeto para o "× massa": o valor informado; sem nenhum valor, 1 para cada massa; com só parte
 * informada, null nas que faltam. Para o centro de massa, a massa total do sistema (null se falta alguma ou se não tem
 * massas).
 * @param {Array<object>} objs Os objetos.
 * @returns {Map<object, number|null>} Objeto → massa.
 */
export function massasVetor(objs) {
  const ms = massasDe(objs), out = new Map();
  const nenhuma = ms.every((m) => String(m.massa.val).trim() === "");
  for (const m of ms) { const v = parseNum(m.massa.val); out.set(m, nenhuma ? 1 : v > 0 ? v : null); }
  for (const o of objs) {
    if (o.tipo !== "cm") continue;
    const s = sistemaCm(o, objs);
    out.set(o, s.membros.length && s.pesos ? s.total : null);
  }
  return out;
}

/**
 * Acha a seta do quadro atual sob o dedo (etapa C dos vetores, 29/11/2026): a mais próxima da haste, até o limite;
 * em empate, a desenhada por último (por cima).
 * @param {Array<{cauda: {x: number, y: number}, vec: {dx: number, dy: number}}>} lista As setas do quadro atual, na
 * ordem de desenho (pixels da imagem).
 * @param {{x: number, y: number}} p O ponto tocado (pixels da imagem).
 * @param {number} lim Distância máxima da haste (pixels da imagem).
 * @returns {object|null} A seta tocada, ou null.
 */
export function setaEm(lista, p, lim) {
  let melhor = null, dm = Infinity;
  for (const s of lista) {
    const { x, y } = s.cauda, { dx, dy } = s.vec, L2 = dx * dx + dy * dy;
    const t = L2 > 0 ? Math.max(0, Math.min(1, ((p.x - x) * dx + (p.y - y) * dy) / L2)) : 0;
    const d = Math.hypot(p.x - (x + t * dx), p.y - (y + t * dy));
    if (d <= lim && d <= dm) { melhor = s; dm = d; }
  }
  return melhor;
}

/**
 * Gruda a seta solta ao soltar o dedo (etapa C, texto do plano aprovado pelo autor): a cauda no lugar de origem da
 * seta ("proprio": o ponto da massa, ou a origem dos eixos para r⃗; volta a ficar presa), na origem dos eixos ou na
 * cauda ou na ponta de outra seta solta; a ponta também gruda nesses pontos (para encadear setas). Vale o mais
 * próximo, até o limite; sem nenhum, a seta fica onde foi solta.
 * @param {{x: number, y: number}} cauda Onde a cauda foi solta (pixels da imagem).
 * @param {{dx: number, dy: number}} vec A seta (pixels da imagem).
 * @param {Array<{x: number, y: number, tipo: string}>} alvos Pontos onde grudar; tipo "proprio" só para a cauda.
 * @param {number} lim Distância máxima (pixels da imagem).
 * @returns {{x: number, y: number, reatar: boolean}} A cauda final e se a seta voltou a ficar presa.
 */
export function grudar(cauda, vec, alvos, lim) {
  let m = null;
  const testar = (d, x, y, reatar) => { if (d <= lim && (!m || d < m.d)) m = { d, x, y, reatar }; };
  for (const a of alvos) {
    testar(Math.hypot(cauda.x - a.x, cauda.y - a.y), a.x, a.y, a.tipo === "proprio");
    if (a.tipo !== "proprio") testar(Math.hypot(cauda.x + vec.dx - a.x, cauda.y + vec.dy - a.y), a.x - vec.dx, a.y - vec.dy, false);
  }
  return m ? { x: m.x, y: m.y, reatar: m.reatar } : { x: cauda.x, y: cauda.y, reatar: false };
}

/**
 * Uma seta de um objeto num quadro, em pixels da imagem, já com o esticar e o fator da massa (a mesma conta das setas
 * desenhadas): r⃗ da origem dos eixos até o ponto; v⃗ e a⃗ pela função setas.
 * @param {Map<number, {x: number, y: number}>} pts Quadro → posição (só os pontos válidos).
 * @param {number} i O quadro.
 * @param {"r"|"v"|"a"} q Qual seta.
 * @param {number} h Passo em quadros.
 * @param {{x: number, y: number}} origem Origem dos eixos (pixels da imagem).
 * @param {number} esticar O esticar da seta (1 para r⃗).
 * @param {number|null} f Fator da massa (1 sem o "× massa"; null: sem massa, sem seta).
 * @returns {{dx: number, dy: number}|null} A seta, ou null se não existe nesse quadro.
 */
export function vetorNoQuadro(pts, i, q, h, origem, esticar, f) {
  const p = pts.get(i); if (!p) return null;
  if (q === "r") return { dx: p.x - origem.x, dy: p.y - origem.y };
  if (!(f > 0)) return null;
  const s = setas(pts, i, h)[q];
  return s ? { dx: s.dx * esticar * f, dy: s.dy * esticar * f } : null;
}

/**
 * Soma de vetores (etapa D, como o Vector Sum do Tracker): as parcelas encadeadas ponta com cauda a partir de uma
 * cauda, e a resultante. Sem parcela nenhuma, ou se falta alguma (null), não há soma.
 * @param {{x: number, y: number}} cauda De onde sai a primeira parcela (e a resultante).
 * @param {Array<{dx: number, dy: number}|null>} parcelas As setas a somar.
 * @returns {{caudas: Array<{x: number, y: number}>, total: {dx: number, dy: number}}|null} A cauda de cada parcela e a
 * resultante, ou null.
 */
export function somar(cauda, parcelas) {
  if (!parcelas.length || parcelas.some((s) => !s)) return null;
  const caudas = [];
  let x = cauda.x, y = cauda.y;
  for (const s of parcelas) { caudas.push({ x, y }); x += s.dx; y += s.dy; }
  return { caudas, total: { dx: x - cauda.x, dy: y - cauda.y } };
}

/**
 * Fator de tamanho das setas com "× massa": m / (maior massa do vídeo), para que a mais pesada fique com o tamanho
 * das setas de v⃗ e a⃗ e as outras, proporcionais.
 * @param {Array<object>} objs Os objetos.
 * @returns {Map<object, number|null>} Objeto → fator (null sem massa).
 */
export function fatoresMassa(objs) {
  const ms = massasVetor(objs), max = Math.max(0, ...[...ms.values()].filter((v) => v > 0));
  const out = new Map();
  for (const [o, m] of ms) out.set(o, m > 0 && max > 0 ? m / max : null);
  return out;
}
