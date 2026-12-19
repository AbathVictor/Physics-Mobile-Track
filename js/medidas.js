// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * @file Fita métrica e transferidor (fase 3 das ferramentas do Tracker que faltam; decisões do autor em 19/12/2026),
 * como o Tape Measure e o Protractor do Tracker, no passo Medidas (id "escala"), ao lado da fita de calibração. Ficam
 * fixas: a mesma posição em todos os quadros. Até 5 de cada.
 *
 * Fita métrica: duas pontas; mede o comprimento (na unidade da escala, ou u.a. sem escala) e o ângulo com o eixo x dos
 * eixos do usuário, sem mudar a escala (a fita de calibração é a outra). Transferidor: vértice, base (o braço de
 * referência) e braço; mede o ângulo da base até o braço, de −180° a 180°, positivo no sentido anti-horário, como o
 * Tracker (ProtractorStep: theta = line2Angle − line1Angle), e o comprimento dos braços (L₁ da base, L₂ do braço). O
 * ângulo segue a unidade escolhida (graus ou radianos).
 *
 * Pontas em pixels da imagem, como no Tracker (framedata x1, y1, x2, y2 da fita; vértice, base e braço do
 * transferidor), para o .trk, quando voltar. Vão no salvamento do vídeo (campo opcional "medidas") e no desfazer.
 */

import { MAX_MEDIDAS, persist, phys, unidade } from "./analise.js";
import { cv, render, viewK } from "./desenho.js";
import { S } from "./estado.js";
import { $, clampF, esc, fmt, toast } from "./util.js";

/**
 * Comprimento e ângulo de uma fita métrica, nos eixos e na unidade do usuário.
 * @param {{p1: object, p2: object}} f A fita.
 * @returns {{L: number, th: number}} Comprimento e ângulo com o eixo x (rad, de −π a π).
 */
export function valoresFita(f) {
  const a = phys(f.p1), b = phys(f.p2);
  return { L: Math.hypot(b.x - a.x, b.y - a.y), th: Math.atan2(b.y - a.y, b.x - a.x) };
}
/**
 * Ângulo e braços de um transferidor: o ângulo da base até o braço, em (−π, π], positivo no sentido anti-horário
 * (como no Tracker), e o comprimento de cada braço.
 * @param {{v: object, b: object, a: object}} t O transferidor.
 * @returns {{th: number, L1: number, L2: number}} Ângulo (rad) e comprimentos da base (L1) e do braço (L2).
 */
export function valoresTransf(t) {
  const v = phys(t.v), b = phys(t.b), a = phys(t.a);
  let th = Math.atan2(a.y - v.y, a.x - v.x) - Math.atan2(b.y - v.y, b.x - v.x);
  // a folga de 1e-9 evita que o arredondamento mostre −180° no lugar de 180°
  if (th > Math.PI + 1e-9) th -= 2 * Math.PI; else if (th <= -Math.PI + 1e-9) th += 2 * Math.PI;
  return { th, L1: Math.hypot(b.x - v.x, b.y - v.y), L2: Math.hypot(a.x - v.x, a.y - v.y) };
}
/**
 * Um comprimento com 4 algarismos significativos e a unidade.
 * @param {number} L O comprimento.
 * @returns {string} O texto ("12,34 cm").
 */
export const fmtComp = (L) => `${fmt(L, L > 0 ? Math.max(0, Math.min(6, 3 - Math.floor(Math.log10(L)))) : 0)} ${unidade()}`;
/**
 * Um ângulo na unidade escolhida: graus com uma casa ou radianos com três.
 * @param {number} th O ângulo em radianos.
 * @returns {string} O texto ("−35,2°" ou "−0,614 rad").
 */
export const fmtAng = (th) => S.angUnit === "rad" ? `${fmt(th, 3)} rad` : `${fmt(th * 180 / Math.PI, 1)}°`;
/**
 * O texto de uma medida: a fita com comprimento e ângulo; o transferidor com o ângulo (e, completo, os braços).
 * @param {"f"|"t"} tipo Fita ou transferidor.
 * @param {object} m A medida.
 * @param {boolean} completo Com os braços do transferidor (a lista do painel).
 * @returns {string} O texto.
 */
export function textoMedida(tipo, m, completo) {
  if (tipo === "f") { const { L, th } = valoresFita(m); return `${fmtComp(L)} · ${fmtAng(th)}`; }
  const { th, L1, L2 } = valoresTransf(m);
  return completo ? `θ = ${fmtAng(th)} · L₁ = ${fmtComp(L1)} · L₂ = ${fmtComp(L2)}` : `θ = ${fmtAng(th)}`;
}
/**
 * O ponto de uma chave de arrasto ("f:1:p1", "t:2:v"…), ou null.
 * @param {string} chave A chave.
 * @returns {{x: number, y: number}|null} O ponto (o próprio objeto do estado).
 */
export function pontoDaChave(chave) {
  const [tipo, n, k] = String(chave).split(":"), l = tipo === "f" ? S.medidas.fitas : tipo === "t" ? S.medidas.transf : null;
  const m = l?.find((o) => o.n === +n);
  return m && m[k] ? m[k] : null;
}
/**
 * A ponta de fita ou de transferidor mais perto de um ponto da imagem, a menos de R.
 * @param {{x: number, y: number}} p O ponto, em pixels da imagem.
 * @param {number} R A distância máxima (pixels da imagem).
 * @returns {{chave: string, d: number}|null} A chave da ponta e a distância.
 */
export function pontaPerto(p, R) {
  let melhor = null;
  const ver = (chave, q) => { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < R && (!melhor || d < melhor.d)) melhor = { chave, d }; };
  for (const f of S.medidas.fitas) { ver(`f:${f.n}:p1`, f.p1); ver(`f:${f.n}:p2`, f.p2); }
  for (const t of S.medidas.transf) { ver(`t:${t.n}:v`, t.v); ver(`t:${t.n}:b`, t.b); ver(`t:${t.n}:a`, t.a); }
  return melhor;
}
/**
 * Arrasta uma ponta: a da fita e as pontas dos braços se movem sozinhas; o vértice do transferidor leva o
 * transferidor inteiro (sem sair do vídeo).
 * @param {string} chave A chave da ponta.
 * @param {number} dx Deslocamento em x (pixels da imagem).
 * @param {number} dy Deslocamento em y (pixels da imagem).
 */
export function moverPonta(chave, dx, dy) {
  const [tipo, n, k] = chave.split(":"), W = S.dispW, H = S.dispH;
  if (tipo === "t" && k === "v") {
    const t = S.medidas.transf.find((o) => o.n === +n); if (!t) return;
    const ps = [t.v, t.b, t.a];
    const mx = clampF(dx, -Math.min(...ps.map((q) => q.x)), W - Math.max(...ps.map((q) => q.x)));
    const my = clampF(dy, -Math.min(...ps.map((q) => q.y)), H - Math.max(...ps.map((q) => q.y)));
    for (const q of ps) { q.x += mx; q.y += my; }
    return;
  }
  const q = pontoDaChave(chave); if (!q) return;
  q.x = clampF(q.x + dx, 0, W); q.y = clampF(q.y + dy, 0, H);
}
/**
 * O primeiro número livre numa lista (fita 1, fita 2…).
 * @param {object[]} l A lista.
 * @returns {number} O número.
 */
const livre = (l) => { let n = 1; while (l.some((o) => o.n === n)) n++; return n; };
/**
 * Um ponto limitado ao vídeo.
 * @param {number} x x.
 * @param {number} y y.
 * @returns {{x: number, y: number}} O ponto dentro da imagem.
 */
const dentro = (x, y) => ({ x: clampF(x, 0, S.dispW), y: clampF(y, 0, S.dispH) });
/**
 * Pontos espalhados ao longo de segmentos (as pontas e quatro pontos entre elas), para medir o quanto duas
 * figuras ficam perto uma da outra.
 * @param {Array<[{x: number, y: number}, {x: number, y: number}]>} segs Os segmentos.
 * @returns {Array<{x: number, y: number}>} Os pontos.
 */
function amostras(segs) {
  const r = [];
  for (const [a, b] of segs) for (let j = 0; j <= 5; j++) r.push({ x: a.x + (b.x - a.x) * j / 5, y: a.y + (b.y - a.y) * j / 5 });
  return r;
}
/**
 * O que já está desenhado no vídeo e uma ferramenta nova não deve cobrir: a fita da escala, a origem dos eixos e as
 * fitas métricas e os transferidores que já existem.
 * @returns {Array<{x: number, y: number}>} Pontos ocupados, em pixels da imagem.
 */
function ocupados() {
  const segs = [];
  if (S.scale && S.scale.p1 && S.scale.p2) segs.push([S.scale.p1, S.scale.p2]);
  if (S.axes && S.axes.o) segs.push([S.axes.o, S.axes.o]);
  for (const f of S.medidas.fitas) segs.push([f.p1, f.p2]);
  for (const t of S.medidas.transf) segs.push([t.v, t.b], [t.v, t.a]);
  return amostras(segs);
}
/**
 * Escolhe onde pôr uma ferramenta nova: entre lugares espalhados pela parte do vídeo à vista, o que fica mais longe
 * do que já está desenhado (no empate, o primeiro, de cima para baixo e da esquerda para a direita).
 * @param {function(number, number, number): Array<{x: number, y: number}>} forma Os pontos da ferramenta com
 *   centro (x, y) e tamanho s.
 * @returns {Array<{x: number, y: number}>} Os pontos da ferramenta no lugar escolhido, dentro da imagem.
 */
function lugarNovo(forma) {
  const k = viewK() || 1, w = Math.min(S.dispW, cv.clientWidth / k), h = Math.min(S.dispH, cv.clientHeight / k);
  const x0 = clampF(S.view.vx, 0, S.dispW - w), y0 = clampF(S.view.vy, 0, S.dispH - h);
  const s = Math.max(10, Math.min(w, h) / 4), occ = ocupados();
  let melhor = null, nota = -1;
  for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) {
    const fx = 0.3 + 0.1 * i, fy = 0.15 + 0.7 * j / 6;
    const ps = forma(x0 + fx * w, y0 + fy * h, s).map((p) => dentro(p.x, p.y));
    const lados = ps.slice(1).map((p) => [ps[0], p]);
    let d = Infinity;
    for (const a of amostras(lados)) for (const b of occ) d = Math.min(d, Math.hypot(a.x - b.x, a.y - b.y));
    if (d > nota + 1e-6) { nota = d; melhor = ps; }
  }
  return melhor;
}
/**
 * Cria uma fita métrica na horizontal, num lugar livre da parte à vista.
 */
function novaFita() {
  const l = S.medidas.fitas;
  if (l.length >= MAX_MEDIDAS) { toast(`O limite é de ${MAX_MEDIDAS} fitas métricas.`); return; }
  const [p1, p2] = lugarNovo((x, y, s) => [{ x: x - s / 2, y }, { x: x + s / 2, y }]);
  l.push({ n: livre(l), p1, p2 });
  l.sort((a, b) => a.n - b.n);
  persist(); renderMedidas(); render();
}
/**
 * Cria um transferidor num lugar livre da parte à vista: a base para a direita e o braço a 60°.
 */
function novoTransf() {
  const l = S.medidas.transf;
  if (l.length >= MAX_MEDIDAS) { toast(`O limite é de ${MAX_MEDIDAS} transferidores.`); return; }
  const c = Math.cos(Math.PI / 3), sn = Math.sin(Math.PI / 3);
  const [v, b, a] = lugarNovo((x, y, s) => {
    const vx = x - s / 2, vy = y + s * sn / 2;
    return [{ x: vx, y: vy }, { x: vx + s, y: vy }, { x: vx + s * c, y: vy - s * sn }];
  });
  l.push({ n: livre(l), v, b, a });
  l.sort((a, b) => a.n - b.n);
  persist(); renderMedidas(); render();
}
let estrutura = "";
/**
 * Lista das fitas métricas e dos transferidores no painel, com o valor de cada um e o ✕ de excluir; refeita só
 * quando muda quem existe (o ✕ armado não se perde ao arrastar), com os valores atualizados sempre. Também o selo do
 * bloco e os botões de criar (desativados no limite).
 */
export function renderMedidas() {
  const M = S.medidas, sig = M.fitas.map((f) => "f" + f.n).concat(M.transf.map((t) => "t" + t.n)).join(",");
  if (sig !== estrutura) {
    estrutura = sig;
    const linha = (tipo, m, nome) => `<div class="med-lin" data-med="${tipo}:${m.n}"><span class="med-nome">${esc(nome)}</span><span class="med-val"></span>
      <button type="button" class="btn ghost small del" data-meddel="${tipo}:${m.n}" aria-label="Excluir ${esc(nome)}">✕</button></div>`;
    $("medList").innerHTML = M.fitas.map((f) => linha("f", f, `fita ${f.n}`)).concat(M.transf.map((t) => linha("t", t, `transferidor ${t.n}`))).join("");
  }
  for (const el of $("medList").querySelectorAll("[data-med]")) {
    const [tipo, n] = el.dataset.med.split(":"), m = (tipo === "f" ? M.fitas : M.transf).find((o) => o.n === +n);
    if (m && S.frames.length) el.querySelector(".med-val").textContent = textoMedida(tipo, m, true);
  }
  const n = M.fitas.length + M.transf.length;
  $("stMed").className = n ? "st ok" : "st def";
  $("stMed").textContent = n ? `${n} ferramenta${n > 1 ? "s" : ""}` : "nenhuma";
  $("addFita").disabled = !S.frames.length || M.fitas.length >= MAX_MEDIDAS;
  $("addTransf").disabled = !S.frames.length || M.transf.length >= MAX_MEDIDAS;
}
$("addFita").addEventListener("click", () => { if (S.frames.length) novaFita(); });
$("addTransf").addEventListener("click", () => { if (S.frames.length) novoTransf(); });
// excluir: dois toques (o primeiro arma o botão por 3 s), como nas grandezas definidas
$("medList").addEventListener("click", (e) => {
  const b = e.target.closest("[data-meddel]"); if (!b) return;
  if (!b.classList.contains("arm")) {
    b.classList.add("arm"); b.textContent = "excluir?";
    setTimeout(() => { if (b.isConnected) { b.classList.remove("arm"); b.textContent = "✕"; } }, 3000);
    return;
  }
  const [tipo, n] = b.dataset.meddel.split(":");
  if (tipo === "f") S.medidas.fitas = S.medidas.fitas.filter((o) => o.n !== +n);
  else S.medidas.transf = S.medidas.transf.filter((o) => o.n !== +n);
  persist(); renderMedidas(); render();
});
