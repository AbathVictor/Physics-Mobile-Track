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
