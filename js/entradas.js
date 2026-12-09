// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * @file Entradas dos passos: liga ao estado os campos e botões de intervalo, escala, eixos, passo da marcação,
 * trilha, rastreamento e "Apagar as marcações" da massa ativa (as massas ficam em massas.js).
 */

import { persist, tempo } from "./analise.js";
import { renderData } from "./dados.js";
import { mostrarAlvo, render } from "./desenho.js";
import { S } from "./estado.js";
import { marcaMassaPadrao, renderHint } from "./ferramentas.js";
import { ativoEhMassa, objAtivo } from "./objetos.js";
import { renderPanels, renderScaleInfo } from "./paineis.js";
import { autoSizeAt, stopTrack } from "./rastreio/rastreador.js";
import { $, fmt, parseNum, toast } from "./util.js";
import { pump } from "./video/decodificador.js";

$("setStart").addEventListener("click", () => { if (!S.frames.length) return; S.start = S.cur; if (S.end < S.start) S.end = S.frames.length - 1; persist(); renderPanels(); render(); toast(`Início no quadro ${S.cur}: t = ${S.tempo.t0 === null ? "0" : fmt(tempo(S.cur), 3) + " s"} aqui`); });
$("setEnd").addEventListener("click", () => { if (!S.frames.length) return; if (S.cur < S.start) { toast("O fim precisa vir depois do início."); return; } S.end = S.cur; persist(); renderPanels(); render(); toast(`Fim no quadro ${S.cur}`); });
$("allRange").addEventListener("click", () => { if (!S.frames.length) return; S.start = 0; S.end = S.frames.length - 1; persist(); renderPanels(); render(); });
$("scaleLen").addEventListener("input", (e) => { if (!S.scale) return; S.scale.len = e.target.value; $("scaleLen").classList.toggle("bad", e.target.value !== "" && !(parseNum(e.target.value) > 0)); persist(); renderScaleInfo(); renderData(); render(); });
$("scaleUnit").addEventListener("change", (e) => { if (!S.scale) return; S.scale.unit = e.target.value; persist(); renderPanels(); render(); });
$("axAng").addEventListener("change", (e) => { if (!S.axes) return; const v = parseNum(e.target.value); if (Number.isFinite(v)) { S.axes.ang = v * Math.PI / 180; persist(); } renderPanels(); render(); });
// taxa de gravação (câmera lenta) e tempo no quadro de início, como no Clip Settings do Tracker (fase 1, 08/12/2026)
/**
 * Muda a taxa de gravação; um tempo inicial do usuário continua valendo no quadro de início, como no Tracker.
 * @param {number} fps Quadros por segundo da gravação (0: o tempo do arquivo).
 */
function mudarTaxa(fps) {
  if (S.tempo.t0 !== null) { S.tempo.t0 = tempo(S.start); S.tempo.q0 = S.start; }
  S.tempo.fps = fps;
  persist(); renderPanels(); render();
}
/**
 * Marca um campo do tempo como inválido (com o aviso embaixo) ou válido.
 * @param {HTMLInputElement} inp O campo.
 * @param {string} aviso O aviso ("" se o campo vale).
 */
function avisoTempo(inp, aviso) { inp.classList.toggle("bad", !!aviso); $("tempoMsg").className = aviso ? "status bad" : "status"; $("tempoMsg").textContent = aviso; }
$("fpsIn").addEventListener("input", (e) => {
  if (!S.frames.length) return;
  const s = e.target.value.trim(), v = parseNum(s), ok = s === "" || (v > 0 && v < 1e7);
  avisoTempo(e.target, ok ? "" : "escreva a taxa em quadros por segundo (por exemplo, 240)");
  if (ok) mudarTaxa(s === "" ? 0 : v);
});
$("t0In").addEventListener("input", (e) => {
  if (!S.frames.length) return;
  const s = e.target.value.trim();
  // só o sinal (do botão ±): o número ainda vem
  if (/^[-−–]$/.test(s)) { avisoTempo(e.target, ""); return; }
  const v = parseNum(s), ok = s === "" || Number.isFinite(v);
  avisoTempo(e.target, ok ? "" : "escreva o tempo em segundos (por exemplo, 0 ou 1,5)");
  if (!ok) return;
  S.tempo.t0 = s === "" ? null : v; S.tempo.q0 = S.start;
  persist(); renderPanels(); render();
});
// ao sair de um campo com texto que não vale (ou só o sinal), volta o que está em uso
for (const id of ["fpsIn", "t0In"]) $(id).addEventListener("blur", (e) => { avisoTempo(e.target, ""); renderPanels(); });
$("tempoArq").addEventListener("click", () => {
  if (!S.frames.length) return;
  S.tempo = { fps: 0, t0: null, q0: 0 };
  for (const id of ["fpsIn", "t0In"]) avisoTempo($(id), "");
  persist(); renderPanels(); render();
});
// aviso de câmera lenta (a taxa de captura que o Android grava no arquivo): só com o toque do usuário
$("camLentaUsar").addEventListener("click", () => { if (S.frames.length && S.capFps > 0) mudarTaxa(S.capFps); });
$("axZero").addEventListener("click", () => { if (!S.axes) return; S.axes.ang = 0; persist(); renderPanels(); render(); });
// o passo da marcação também é o passo das derivadas (velocidade e aceleração) e do rastro curto: tabela, gráfico e
// vídeo se atualizam
$("every").addEventListener("change", (e) => { S.every = Number(e.target.value); persist(); renderPanels(); render(); pump(); });
// unidade dos ângulos (θr, θv, θa, θ, ω, α): graus ou radianos, em tela, tabela e CSV (o cálculo é sempre em radianos)
$("angSeg").addEventListener("click", (e) => { const b = e.target.closest("[data-ang]"); if (!b) return; S.angUnit = b.dataset.ang; persist(); renderPanels(); });
// "marcar a massa": ligado, o toque no vídeo põe a mira; desligado, fica livre e os botões de marcar se desativam.
// Desligar para o rastreamento (senão ele continuaria gravando pontos); ligar tira a seleção da seta (que não se
// arrasta mais)
$("marcaMassa").addEventListener("change", (e) => {
  S.marcaMassa = e.target.checked;
  if (!S.marcaMassa) stopTrack(); else S.vetSel = null;
  renderHint(); render();
});
// vetores no vídeo (r⃗, v⃗, a⃗; × massa; esticar), como os do Tracker (desenho.js)
$("vetSeg").addEventListener("click", (e) => { const b = e.target.closest("[data-vet]"); if (!b) return; S.vet = { ...S.vet, [b.dataset.vet]: !S.vet[b.dataset.vet] }; persist(); renderPanels(); render(); });
/**
 * Devolve todas as setas soltas ao lugar delas e tira a seleção (botões "Repor os vetores", no Parâmetros da Marcar e
 * sobre o vídeo; etapa C dos vetores).
 */
function reporVetores() { S.vetSoltos.clear(); S.vetSel = null; render(); }
$("vetRepor").addEventListener("click", reporVetores);
$("vetReporV").addEventListener("click", reporVetores);
// soma de vetores (etapa D): a grandeza e os objetos somados; trocar a grandeza devolve a resultante ao lugar
$("somaQ").addEventListener("change", (e) => {
  S.soma = { ...S.soma, q: e.target.value }; S.vetSoltos.delete("soma"); if (S.vetSel === "soma") S.vetSel = null;
  persist(); renderPanels(); render();
});
$("somaObjs").addEventListener("change", (e) => {
  const n = e.target.dataset.soma; if (n == null) return;
  const objs = S.soma.objs.filter((x) => x !== n);
  if (e.target.checked) objs.push(n);
  // na ordem dos objetos (a ordem das parcelas não muda a resultante)
  S.soma = { ...S.soma, objs: S.objs.map((o) => o.nome).filter((x) => objs.includes(x)) };
  persist(); renderPanels(); render();
});
$("vetXm").addEventListener("change", (e) => { S.vet = { ...S.vet, xm: e.target.checked }; persist(); renderPanels(); render(); });
$("vetEv").addEventListener("change", (e) => { S.vet = { ...S.vet, ev: Number(e.target.value) }; persist(); render(); });
$("vetEa").addEventListener("change", (e) => { S.vet = { ...S.vet, ea: Number(e.target.value) }; persist(); render(); });
// rastro no vídeo: nenhum, curto (os últimos passos antes do quadro atual) ou completo, como no Tracker
$("rastroSeg").addEventListener("click", (e) => { const b = e.target.closest("[data-rastro]"); if (!b) return; S.rastro = b.dataset.rastro; persist(); renderPanels(); render(); });
/**
 * Mostra o tamanho do alvo do rastreamento (círculo, em pixels do vídeo) e, com a medição automática, o tamanho
 * medido da massa; redesenha o vídeo com o círculo.
 */
export function renderTrR() {
  $("trR").value = String(S.trR);
  $("trRv").textContent = `círculo de ${2 * Math.round(S.trR) + 1} px do vídeo` + (S.trAuto && S.objR ? ` · massa com cerca de ${Math.round(2 * S.objR)} px` : "");
  render();
}
// mexer no tamanho à mão desliga a medição automática
// o círculo do alvo aparece enquanto o usuário mexe na região (mostrarAlvo)
$("trR").addEventListener("input", (e) => { S.trR = Number(e.target.value); S.trAuto = false; $("trAuto").checked = false; mostrarAlvo(); renderTrR(); persist(); });
$("trAuto").addEventListener("change", (e) => { S.trAuto = e.target.checked; if (S.trAuto && S.mode === "marcar") autoSizeAt(S.cross); mostrarAlvo(); renderTrR(); persist(); });
$("trThr").addEventListener("change", (e) => { S.trThr = Number(e.target.value); persist(); });
let armTimer = null;
$("clearMarks").addEventListener("click", () => {
  const b = $("clearMarks");
  if (!ativoEhMassa()) return;
  const o = objAtivo();
  if (!o.marks.size) { toast(`Não há pontos marcados na ${o.nome}.`); return; }
  if (!b.classList.contains("arm")) { b.classList.add("arm"); b.textContent = `Toque de novo para apagar ${o.marks.size} pontos`; armTimer = setTimeout(() => { b.classList.remove("arm"); renderPanels(); }, 3500); return; }
  clearTimeout(armTimer); b.classList.remove("arm");
  // sem pontos, "marcar a massa" volta a ligar, como ao entrar na etapa com a massa vazia
  o.marks.clear(); if (S.mode === "marcar") marcaMassaPadrao();
  persist(); renderPanels(); renderHint(); render(); toast(`Marcações da ${o.nome} apagadas`);
});
