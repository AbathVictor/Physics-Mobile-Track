// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * @file Gestos no vídeo: pinça para aproximar, arrastar a imagem ou as pontas da escala e dos eixos, toque para pôr a
 * mira.
 *
 * Dois dedos: pinça para aproximar e mover. Um dedo: arrasta a imagem, ou a ponta da escala e os eixos quando começa
 * sobre eles. Um toque curto, na ferramenta Marcar, põe a mira exatamente onde o dedo tocou. Em Navegar, a pinça e o
 * arrasto mexem só na vista e não interrompem o play. No computador, a roda do mouse com Ctrl aproxima.
 *
 * Na etapa Marcar com "marcar a massa" desligado (etapa C dos vetores, 29/11/2026), um dedo que começa numa seta do
 * quadro atual seleciona a seta (toque curto) ou a arrasta para qualquer região do vídeo (soltarSeta).
 */

import { axisHandle, persist } from "./analise.js";
import { agendarRender, clampView, cv, maxZoom, mostrarAlvo, render, resetView, setasNoQuadro, viewK, zoomAt } from "./desenho.js";
import { renderTrR } from "./entradas.js";
import { S } from "./estado.js";
import { abrirFita, tocouNoRotulo } from "./fita.js";
import { moverPonta, pontaPerto, renderMedidas } from "./medidas.js";
import { stopPlay } from "./navegacao.js";
import { renderPanels, renderScaleInfo } from "./paineis.js";
import { autoSizeAt, stopTrack } from "./rastreio/rastreador.js";
import { $, clampF, dist, fmt, toast } from "./util.js";
import { grudar, setaEm } from "./vetores.js";
import { pump } from "./video/decodificador.js";

// Dois dedos: pinça para aproximar e mover. Um dedo: arrasta a imagem, ou a ponta da escala e os eixos quando
// começa sobre eles. Um toque curto, na ferramenta Marcar, põe a mira exatamente onde o dedo tocou.
// Em Navegar, a pinça e o arrasto mexem só na vista e não interrompem o play.
const ptrs = new Map();
let gest = null;
/**
 * Converte uma posição da tela para o canvas do vídeo.
 * @param {number} cx x na tela (clientX).
 * @param {number} cy y na tela (clientY).
 * @returns {{x: number, y: number}} Posição em px do canvas.
 */
function canvasXY(cx, cy) { const r = cv.getBoundingClientRect(); return { x: cx - r.left, y: cy - r.top }; }
/**
 * Converte uma posição da tela para pixels do vídeo, levando em conta o zoom e a vista.
 * @param {number} cx x na tela (clientX).
 * @param {number} cy y na tela (clientY).
 * @returns {{x: number, y: number}} Posição em pixels do vídeo.
 */
function toImg(cx, cy) { const q = canvasXY(cx, cy), k = viewK(); return { x: S.view.vx + q.x / k, y: S.view.vy + q.y / k }; }
/**
 * Começa a pinça com os dois dedos na tela: guarda a distância inicial, o zoom e o ponto da imagem entre os dedos
 * (e encerra o arrasto de uma ponta, se havia).
 */
function startPinch() {
  const [a, b] = [...ptrs.values()];
  const m = canvasXY((a.x + b.x) / 2, (a.y + b.y) / 2), k = viewK();
  if (gest && gest.type === "handle") { persist(); renderPanels(); }
  S.grab = null; S.lupa = null;
  gest = { type: "pinch", d0: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), z0: S.view.z, ix: S.view.vx + m.x / k, iy: S.view.vy + m.y / k };
}
/**
 * Atualiza o zoom e a vista com a pinça: o ponto da imagem entre os dedos continua entre eles.
 */
function updatePinch() {
  const [a, b] = [...ptrs.values()];
  const d = Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), m = canvasXY((a.x + b.x) / 2, (a.y + b.y) / 2);
  S.view.z = clampF(gest.z0 * d / gest.d0, 1, maxZoom());
  const k = viewK();
  S.view.vx = gest.ix - m.x / k; S.view.vy = gest.iy - m.y / k;
  clampView(); agendarRender();
}
cv.addEventListener("pointerdown", (e) => {
  if (!S.frames.length) return;
  e.preventDefault();
  if (S.mode !== "nav") { stopTrack(); stopPlay(); }
  try { cv.setPointerCapture(e.pointerId); } catch {}
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 2) { startPinch(); render(); return; }
  if (ptrs.size > 2) return;
  const p = toImg(e.clientX, e.clientY), R = 34 / viewK();
  let grab = null;
  if (S.mode === "escala") {
    // a ponta mais perto: da fita de calibração ou de uma fita métrica ou transferidor (medidas.js)
    const d1 = dist(p, S.scale.p1), d2 = dist(p, S.scale.p2), m = pontaPerto(p, R);
    if (m && m.d < Math.min(d1, d2)) grab = m.chave;
    else if (Math.min(d1, d2) < R) grab = d1 <= d2 ? "p1" : "p2";
  } else if (S.mode === "eixos") {
    const d0 = dist(p, S.axes.o), da = dist(p, axisHandle());
    if (Math.min(d0, da) < R) grab = d0 <= da ? "o" : "a";
  }
  // na ferramenta Escala, um toque curto na etiqueta da fita (fora das pontas) abre o campo da distância (fita.js)
  const q = canvasXY(e.clientX, e.clientY), rotulo = !grab && S.mode === "escala" && tocouNoRotulo(q.x, q.y);
  // na etapa Marcar com "marcar a massa" desligado, o toque numa seta do quadro atual a pega (etapa C dos vetores)
  const vet = S.mode === "marcar" && !S.marcaMassa ? setaEm(setasNoQuadro(), p, TOQUE_SETA / viewK()) : null;
  gest = { type: grab ? "handle" : vet ? "vetor" : "pending", grab, rotulo, vet, moveu: false, id: e.pointerId, sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), multi: false, start: p, hp: grab === "a" ? axisHandle() : null };
  if (grab) {
    S.grab = grab;
    // a lupa acompanha o dedo ao arrastar uma ponta da escala ou a origem dos eixos (pedido do autor, 29/11/2026)
    // (também nas pontas das fitas métricas e dos transferidores)
    if (grab === "p1" || grab === "p2" || grab === "o" || grab.includes(":")) S.lupa = { x: e.clientX, y: e.clientY };
    render();
  }
});
cv.addEventListener("pointermove", (e) => {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (!gest) return;
  if (gest.type === "pinch") { if (ptrs.size >= 2) updatePinch(); return; }
  if (e.pointerId !== gest.id) return;
  const k = viewK(), dx = (e.clientX - gest.lx) / k, dy = (e.clientY - gest.ly) / k;
  gest.lx = e.clientX; gest.ly = e.clientY;
  if (gest.type === "vetor") {
    // a seta solta acompanha o dedo, com a cauda deslocada tanto quanto ele
    if (!gest.moveu && Math.hypot(e.clientX - gest.sx, e.clientY - gest.sy) > 6) { gest.moveu = true; S.vetSel = null; }
    if (!gest.moveu) return;
    const c = gest.vet.cauda;
    S.vetSoltos.set(gest.vet.chave, { x: c.x + (e.clientX - gest.sx) / k, y: c.y + (e.clientY - gest.sy) / k });
    agendarRender();
    return;
  }
  if (gest.type === "pending" && Math.hypot(e.clientX - gest.sx, e.clientY - gest.sy) > 8) gest.type = "pan";
  const clampP = (q) => { q.x = clampF(q.x, 0, S.dispW); q.y = clampF(q.y, 0, S.dispH); };
  if (gest.type === "pan") { S.view.vx -= dx; S.view.vy -= dy; clampView(); }
  else if (gest.type === "handle") {
    if (gest.grab === "p1" || gest.grab === "p2") { const q = S.scale[gest.grab]; q.x += dx; q.y += dy; clampP(q); renderScaleInfo(); S.lupa = { x: e.clientX, y: e.clientY }; }
    else if (gest.grab.includes(":")) { moverPonta(gest.grab, dx, dy); renderMedidas(); S.lupa = { x: e.clientX, y: e.clientY }; }
    else if (gest.grab === "o") { S.axes.o.x += dx; S.axes.o.y += dy; clampP(S.axes.o); S.lupa = { x: e.clientX, y: e.clientY }; }
    else if (gest.grab === "a") { gest.hp.x += dx; gest.hp.y += dy; S.axes.ang = Math.atan2(-(gest.hp.y - S.axes.o.y), gest.hp.x - S.axes.o.x); $("axAng").value = fmt(S.axes.ang * 180 / Math.PI, 1); }
  } else return;
  agendarRender();
});
/**
 * Termina o toque de um dedo: na pinça, o dedo que ficou passa a arrastar a imagem; um toque curto em Marcar põe
 * a mira (e mede o tamanho do alvo, com a medição automática); um toque curto na etiqueta da fita, em Escala, abre o
 * campo da distância (fita.js); soltar uma ponta guarda a escala ou os eixos.
 * @param {PointerEvent} e Evento pointerup ou pointercancel.
 */
function endPointer(e) {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  if (!gest) return;
  if (gest.type === "pinch") {
    // ao tirar um dos dois dedos, o que ficou passa a arrastar a imagem (nunca a marcar)
    if (ptrs.size === 1) { const [id, q] = [...ptrs.entries()][0]; gest = { type: "pan", id, sx: q.x, sy: q.y, lx: q.x, ly: q.y, multi: true }; }
    else if (ptrs.size === 0) gest = null;
    render(); pump();
    return;
  }
  if (e.pointerId !== gest.id) return;
  const g = gest; gest = null;
  if (g.type === "vetor") { soltarSeta(g, e); render(); return; }
  // um toque fora das setas tira a seleção
  if (g.type === "pending" && S.vetSel) S.vetSel = null;
  if (g.type === "pending" && g.rotulo && !g.multi && e.type === "pointerup" && performance.now() - g.t < 700) { render(); abrirFita(); return; }
  if (g.type === "pending" && !g.multi && e.type === "pointerup" && S.mode === "marcar" && S.marcaMassa && performance.now() - g.t < 700) {
    S.cross = { x: clampF(g.start.x, 0, S.dispW), y: clampF(g.start.y, 0, S.dispH) };
    if (S.trAuto && autoSizeAt(S.cross)) { mostrarAlvo(); renderTrR(); persist(); }
  }
  if (g.type === "handle") { S.grab = null; S.lupa = null; persist(); renderPanels(); }
  render();
}
/**
 * Termina o toque numa seta (etapa C dos vetores, plano aprovado pelo autor): sem arrastar, um toque curto seleciona
 * a seta (ou tira a seleção) e mostra "Arraste para qualquer região da tela para explorar"; depois de arrastar, a seta
 * gruda (vetores.js) no próprio ponto (volta a ficar presa), na origem dos eixos ou numa ponta de outra seta solta, a
 * menos de GRUDAR px da tela; longe de todos, fica onde foi solta.
 * @param {object} g O gesto (com a seta tocada em g.vet).
 * @param {PointerEvent} e Evento pointerup ou pointercancel.
 */
function soltarSeta(g, e) {
  const ch = g.vet.chave;
  if (!g.moveu) {
    if (e.type !== "pointerup" || performance.now() - g.t >= 700) return;
    S.vetSel = S.vetSel === ch ? null : ch;
    if (S.vetSel) toast("Arraste para qualquer região da tela para explorar");
    return;
  }
  const cauda = S.vetSoltos.get(ch); if (!cauda) return;
  const alvos = [{ ...g.vet.base, tipo: "proprio" }, { ...S.axes.o, tipo: "origem" }];
  for (const s of setasNoQuadro()) {
    if (s.chave === ch || !s.solto) continue;
    alvos.push({ ...s.cauda, tipo: "solto" }, { x: s.cauda.x + s.vec.dx, y: s.cauda.y + s.vec.dy, tipo: "solto" });
  }
  const r = grudar(cauda, g.vet.vec, alvos, GRUDAR / viewK());
  if (r.reatar) S.vetSoltos.delete(ch); else S.vetSoltos.set(ch, { x: r.x, y: r.y });
}
// distâncias em px da tela: até onde um toque pega uma seta (dedo) e até onde a seta solta gruda (~10 px do plano)
const TOQUE_SETA = 16, GRUDAR = 12;
cv.addEventListener("pointerup", endPointer);
cv.addEventListener("pointercancel", endPointer);
// no computador: roda do mouse aproxima e afasta em torno do cursor
cv.addEventListener("wheel", (e) => {
  // em Navegar, a roda sozinha continua rolando a página; Ctrl + roda (ou pinça no touchpad) aproxima
  if (!S.frames.length || (S.mode === "nav" && !e.ctrlKey)) return;
  e.preventDefault();
  const q = canvasXY(e.clientX, e.clientY);
  zoomAt(q.x, q.y, S.view.z * Math.exp(-e.deltaY * 0.0015));
  render(); pump();
}, { passive: false });
$("zoomReset").addEventListener("click", () => { resetView(); render(); });
