// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * @file Desenho: vista com zoom (S.view), imagem do quadro (exata, prévia ou a última mostrada) e sobreposições (eixos,
 * escala, trilhas e pontos de cada objeto, mira, alvo do rastreamento, etiqueta "prévia" e lupa).
 *
 * Vista com zoom: S.view.z é o aumento; (vx, vy) é o canto superior esquerdo da região visível, em pixels do vídeo.
 */

import { axisHandle, escalaReal, handleLen, inInterval } from "./analise.js";
import { drawPlot } from "./dados.js";
import { S } from "./estado.js";
import { desenharLupa, esconderLupa } from "./lupa.js";
import { pontoDaChave, textoMedida, valoresTransf } from "./medidas.js";
import { ativoEhMassa, objAtivo, pontosDe } from "./objetos.js";
import { updateReadout } from "./paineis.js";
import { $, clampF, fmt, parseNum } from "./util.js";
import { fatoresMassa, somar, vetorNoQuadro } from "./vetores.js";
import { filtrada } from "./video/filtrogl.js";
import { estrobo, estroboLendo, estroboPronto, prepararEstrobo, rastroDe } from "./video/estrobo.js";

// Vista com zoom: S.view.z é o aumento; (vx, vy) é o canto superior esquerdo da região visível, em pixels do vídeo.
export const cv = $("cv"), ctx = cv.getContext("2d");
let cssW = 0, cssH = 0, dpr = 1, OV = null;
/**
 * Lê do CSS as cores das sobreposições (escala, eixos, contorno escuro, contorno das marcas no tema, borda, âmbar
 * da mira e fonte); chamada ao iniciar e a cada troca de tema.
 */
export function readOV() {
  const cs = getComputedStyle(document.documentElement), g = (n) => cs.getPropertyValue(n).trim();
  // edge: contorno fino das marcas e pontos (escuro no tema claro, claro no escuro); line: cor de borda do tema,
  // usada nos pontos fora do intervalo ou futuros; amber: a mira
  OV = { scale: g("--ov-scale"), axis: g("--ov-axis"), medida: g("--ov-medida"), dark: g("--ov-dark"), edge: g("--ov-edge"), line: g("--line"), amber: g("--amber"), mono: g("--font-mono") };
}
/**
 * Calcula o tamanho do vídeo na tela: deitado, a altura toda da área dele; em pé, até 60% da altura da tela; ajusta
 * o canvas à densidade de pixels da tela e redesenha. Antes, avisa a diagramação deitada (evento va:antes-layout).
 */
export function layout() {
  // a diagramação deitada (paisagem.js) se ajusta antes de o vídeo ser medido
  document.dispatchEvent(new Event("va:antes-layout"));
  const box = $("viewer"), deitado = document.body.classList.contains("paisagem");
  const aspect = (S.dispW || 16) / (S.dispH || 9);
  const availW = box.clientWidth;
  // deitado, o vídeo ocupa a altura toda da área dele; em pé, até 60% da altura da tela
  const maxH = deitado ? box.clientHeight : Math.min(window.innerHeight * 0.6, 760);
  const h = Math.min(availW / aspect, maxH), w = h * aspect;
  cssW = Math.max(1, Math.floor(w)); cssH = Math.max(1, Math.floor(h));
  dpr = Math.min(3, window.devicePixelRatio || 1);
  cv.style.width = cssW + "px"; cv.style.height = cssH + "px";
  cv.width = Math.round(cssW * dpr); cv.height = Math.round(cssH * dpr);
  box.style.minHeight = S.frames.length && !deitado ? cssH + "px" : "";
  clampView();
  render();
}
/**
 * Aumento máximo: até 12 px de tela por pixel do vídeo.
 * @returns {number} O aumento máximo (de 1 a 40).
 */
export const maxZoom = () => Math.max(1, Math.min(40, 12 * S.dispW / Math.max(1, cssW)));
/**
 * Pixels de tela (CSS) por pixel do vídeo na vista atual.
 * @returns {number} A escala da vista.
 */
export const viewK = () => S.view.z * cssW / S.dispW;
/**
 * Na tela cheia, quanto os controles flutuantes cobrem de cada borda do vídeo, em px de tela: a coluna de etapas à
 * esquerda, a barra de play e quadros embaixo e os botões do canto de cima (com 8 px de folga). Fora dela, nada.
 * @returns {{esq: number, topo: number, base: number}} O quanto cada borda fica coberta.
 */
function cobertoNaTelaCheia() {
  const zero = { esq: 0, topo: 0, base: 0 };
  if (!document.body.classList.contains("pais-c") || !cv.isConnected) return zero;
  const c = cv.getBoundingClientRect(), r = (sel) => document.querySelector(sel)?.getBoundingClientRect();
  const et = r(".etapas"), ba = r(".pbarra"), to = r(".ptopo");
  // só conta o controle que fica por cima do vídeo (na mesma faixa)
  const sobre = (b, horiz) => b && b.width > 0 && (horiz ? b.right > c.left && b.left < c.right : b.bottom > c.top && b.top < c.bottom);
  return {
    esq: sobre(et, false) ? Math.max(0, et.right + 8 - c.left) : 0,
    topo: sobre(to, true) ? Math.max(0, to.bottom + 8 - c.top) : 0,
    base: sobre(ba, true) ? Math.max(0, c.bottom - (ba.top - 8)) : 0,
  };
}
/**
 * Mantém a vista dentro do vídeo: aumento entre 1 e o máximo, região visível sem passar das bordas. Na tela cheia, a
 * vista pode passar das bordas o quanto os controles flutuantes cobrem (pedido do autor, 06/12/2026: o que fica sob a
 * barra de play e quadros não dava para marcar); o arrasto de um dedo tira o vídeo de baixo deles, também sem zoom.
 */
export function clampView() {
  const v = S.view;
  v.z = clampF(v.z, 1, maxZoom());
  // (sem o tamanho do vídeo na tela ainda, k é 0: sem folga)
  const k = viewK(), f = cobertoNaTelaCheia(), px = (d) => k > 0 ? d / k : 0;
  v.vx = clampF(v.vx, -px(f.esq), Math.max(0, S.dispW - S.dispW / v.z));
  v.vy = clampF(v.vy, -px(f.topo), Math.max(0, S.dispH - S.dispH / v.z) + px(f.base));
}
/**
 * Volta à vista sem zoom.
 */
export function resetView() { S.view = { z: 1, vx: 0, vy: 0 }; }
/**
 * Aproxima ou afasta mantendo parado o ponto da imagem que está sob (cx, cy).
 * @param {number} cx x em px de tela dentro do vídeo.
 * @param {number} cy y em px de tela dentro do vídeo.
 * @param {number} z Aumento novo.
 */
export function zoomAt(cx, cy, z) {
  const k0 = viewK(), ix = S.view.vx + cx / k0, iy = S.view.vy + cy / k0;
  S.view.z = clampF(z, 1, maxZoom());
  const k1 = viewK();
  S.view.vx = ix - cx / k1; S.view.vy = iy - cy / k1;
  clampView();
}
/**
 * Com zoom, garante que o ponto p (a mira) fique na parte central da vista (move a vista se ele estiver a menos de
 * 20% da borda). Usada ao entrar na etapa Marcar, ao escolher uma massa e no rastreamento automático (em que tocar no
 * vídeo o interromperia); nunca ao trocar de quadro (pedido do autor, 02/12/2026: recentralizar atrapalhava).
 * @param {{x: number, y: number}|null} p Ponto em pixels do vídeo.
 */
export function ensureVisible(p) {
  if (!p || S.view.z <= 1.001) return;
  const vw = S.dispW / S.view.z, vh = S.dispH / S.view.z;
  const rx = (p.x - S.view.vx) / vw, ry = (p.y - S.view.vy) / vh;
  if (rx < 0.2 || rx > 0.8 || ry < 0.2 || ry > 0.8) { S.view.vx = p.x - vw / 2; S.view.vy = p.y - vh / 2; clampView(); }
}
/**
 * Redesenha agora o vídeo com as sobreposições, a leitura do quadro e a linha do zoom (cancela um redesenho já
 * agendado).
 */
export function render() {
  if (rafR) { cancelAnimationFrame(rafR); rafR = 0; }
  if (!S.frames.length) return;
  drawMain(); updateReadout(); updateZoomRow();
}
// redesenho juntado num quadro de tela: os gestos chamam isto a cada movimento do dedo (o celular manda mais
// movimentos por segundo do que a tela mostra); o vídeo e a lupa são desenhados uma vez só, no mesmo ciclo
let rafR = 0;
/**
 * Agenda um redesenho para o próximo quadro de tela: os gestos chamam isto a cada movimento do dedo (o celular
 * manda mais movimentos por segundo do que a tela mostra); o vídeo e a lupa são desenhados uma vez só, no mesmo ciclo.
 */
export function agendarRender() { if (!rafR) rafR = requestAnimationFrame(() => { rafR = 0; render(); }); }
/**
 * Desenha o quadro atual: a imagem reduzida enquanto basta, a resolução cheia com zoom; sem o quadro exato ainda
 * (dedo arrastando a barra, salto), a prévia do quadro-chave do grupo dele, com a etiqueta "prévia"; sem prévia, o último
 * quadro mostrado, com os filtros ligados aplicados. Depois as sobreposições e a lupa (só ao arrastar uma ponta da escala ou a origem dos eixos).
 */
function drawMain() {
  const g = ctx, v = S.view, k = viewK();
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = "#000"; g.fillRect(0, 0, cssW, cssH);
  const c = S.low.get(S.cur), f = S.full.get(S.cur);
  if (c) { c.used = performance.now(); S.lastBmp = c.bmp; }
  if (f) f.used = performance.now();
  // a imagem reduzida basta enquanto não precisa ser ampliada na tela; com zoom, usa a resolução cheia
  const needFull = k * dpr > (S.lw / S.dispW) * 1.05;
  let src = f && (needFull || !c) ? f.bmp : c ? c.bmp : null;
  // sem o quadro exato ainda (dedo arrastando a barra, salto): a prévia do quadro-chave do grupo dele, marcada como
  // prévia; sem prévia, o último quadro mostrado
  const pv = src ? null : S.previa.get(S.gopStart[S.frames[S.cur].d]);
  S.naPrevia = !!pv;
  if (!src) src = pv ? pv.bmp : S.lastBmp;
  // num vídeo de até 960 px a baixa já é a resolução cheia (não há segunda cópia)
  const igual = S.fullW === S.lw && S.fullH === S.lh;
  S.viewFull = igual ? !!(c && src === c.bmp) : !!(f && src === f.bmp);
  S.viewNeedsFull = needFull && !S.viewFull;
  if (src) {
    const sc = src.width / S.dispW;
    g.imageSmoothingEnabled = !(k * dpr / sc > 2.5);
    g.imageSmoothingQuality = "high";
    // a vista pode passar das bordas do vídeo (tela cheia, clampView): desenha só a parte que existe, no lugar dela
    const x0 = Math.max(0, v.vx), y0 = Math.max(0, v.vy), x1 = Math.min(S.dispW, v.vx + S.dispW / v.z), y1 = Math.min(S.dispH, v.vy + S.dispH / v.z);
    if (x1 > x0 && y1 > y0) {
      // com filtros ligados, a imagem filtrada (do mesmo tamanho da fonte)
      try { g.drawImage(filtrada(src), x0 * sc, y0 * sc, (x1 - x0) * sc, (y1 - y0) * sc, (x0 - v.vx) * k, (y0 - v.vy) * k, (x1 - x0) * k, (y1 - y0) * k); }
      catch { if (src === S.lastBmp) S.lastBmp = null; }
      // o estrobo: o rastro dos quadros anteriores (numa resolução menor), por cima do quadro atual
      if (S.filtros.estrobo.tipo !== "nao" && prepararEstrobo()) {
        const rs = rastroDe(S.cur);
        if (rs) {
          const so = rs.width / S.dispW;
          g.imageSmoothingEnabled = true;
          g.drawImage(rs, x0 * so, y0 * so, (x1 - x0) * so, (y1 - y0) * so, (x0 - v.vx) * k, (y0 - v.vy) * k, (x1 - x0) * k, (y1 - y0) * k);
        }
      }
    }
  }
  drawOverlays(g, { k, ox: -v.vx * k, oy: -v.vy * k });
  if (S.naPrevia) label(g, "prévia", cssW / 2, 20, "#fff");
  else if (S.filtros.estrobo.tipo !== "nao" && !estroboPronto() && estroboLendo()) label(g, `preparando o estrobo · ${Math.round(100 * estrobo.progresso)}%`, cssW / 2, 20, "#fff");
  // lupa: só ao arrastar uma ponta da escala ou a origem dos eixos
  const alvoLupa = S.mode === "escala" && (S.grab === "p1" || S.grab === "p2") ? S.scale[S.grab]
    : S.mode === "escala" && S.grab ? pontoDaChave(S.grab) : S.mode === "eixos" && S.grab === "o" ? S.axes.o : null;
  if (S.lupa && alvoLupa) desenharLupa(alvoLupa, S.lupa.x, S.lupa.y, k);
  else esconderLupa();
}
/**
 * Desenha um quadro para a saída (fase 11: imagem e vídeo com as marcas) numa tela do tamanho da imagem: o quadro
 * (já girado, em `base`) com os filtros ligados, o rastro do estrobo e as sobreposições como em Navegar, sem zoom. As
 * marcas ficam do tamanho que têm na tela do celular, em proporção à imagem (a largura de referência é a do vídeo na
 * tela; sem ela, 400 px).
 * @param {OffscreenCanvasRenderingContext2D|CanvasRenderingContext2D} g O contexto da saída.
 * @param {number} i O quadro.
 * @param {OffscreenCanvas|HTMLCanvasElement} base O quadro girado, do tamanho da saída (um objeto novo por quadro ou
 *   o mesmo redesenhado: o filtro é refeito sempre).
 */
export function desenharSaida(g, i, base) {
  const W = base.width, H = base.height;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
  g.drawImage(filtrada(base, true), 0, 0, W, H);
  if (S.filtros.estrobo.tipo !== "nao") { const rs = rastroDe(i); if (rs) g.drawImage(rs, 0, 0, W, H); }
  const ref = cssW > 0 ? cssW : 400, u = W / ref, cur = S.cur;
  g.setTransform(u, 0, 0, u, 0, 0);
  try { S.cur = i; drawOverlays(g, { k: ref / S.dispW, ox: 0, oy: 0, w: ref, h: H / u, limpo: true }); }
  finally { S.cur = cur; g.setTransform(1, 0, 0, 1, 0, 0); }
}
/**
 * Atualiza a linha do zoom (aumento, aviso de "carregando a imagem em resolução cheia", botão de voltar sem zoom)
 * e se um dedo arrasta a imagem (com zoom, também em Navegar).
 */
function updateZoomRow() {
  const row = $("zoomRow");
  row.hidden = !S.frames.length || (S.mode === "nav" && S.view.z <= 1.001);
  $("zoomTxt").textContent = S.view.z <= 1.001
    ? "Pince o vídeo com dois dedos para aproximar."
    : `Zoom ×${fmt(S.view.z, 1)}${S.viewNeedsFull ? " · carregando a imagem em resolução cheia" : ""}`;
  $("zoomReset").disabled = S.view.z <= 1.001;
  // com zoom, um dedo arrasta a imagem também em Navegar; sem zoom, um dedo continua rolando a página
  $("viewer").classList.toggle("zoomed", S.view.z > 1.001);
}
/**
 * Desenha um traço com contorno: escuro e mais grosso (escala, eixos, mira) ou fino na cor do tema (marcas e pontos,
 * edge).
 * @param {CanvasRenderingContext2D} g Contexto do canvas.
 * @param {string} color Cor do traço.
 * @param {number} w Espessura.
 * @param {function(): void} path Monta o caminho.
 * @param {string} [edge] Cor do contorno fino (sem ela, o contorno escuro).
 */
function stroke2(g, color, w, path, edge) {
  g.lineCap = "round"; g.lineJoin = "round";
  g.strokeStyle = edge || OV.dark; g.lineWidth = w + (edge ? 2 : 2.5); path(); g.stroke();
  g.strokeStyle = color; g.lineWidth = w; path(); g.stroke();
}
/**
 * Desenha um círculo cheio ou só o anel, com contorno.
 * @param {CanvasRenderingContext2D} g Contexto do canvas.
 * @param {number} x Centro x (px da tela).
 * @param {number} y Centro y (px da tela).
 * @param {number} r Raio.
 * @param {string} color Cor.
 * @param {boolean} fill Cheio.
 * @param {string} [edge] Cor do contorno fino.
 */
function circle(g, x, y, r, color, fill, edge) {
  if (fill) { g.fillStyle = edge || OV.dark; g.beginPath(); g.arc(x, y, r + (edge ? 1 : 1.5), 0, 2 * Math.PI); g.fill(); g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); g.fill(); }
  else stroke2(g, color, 2, () => { g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); }, edge);
}
/**
 * Desenha uma etiqueta: texto num retângulo escuro de cantos arredondados.
 * @param {CanvasRenderingContext2D} g Contexto do canvas.
 * @param {string} text Texto.
 * @param {number} x Centro x (px da tela).
 * @param {number} y Centro y (px da tela).
 * @param {string} color Cor do texto.
 * @returns {{x: number, y: number, w: number, h: number}} O retângulo da etiqueta (px do canvas).
 */
function label(g, text, x, y, color) {
  g.font = "500 11px " + OV.mono; g.textAlign = "center"; g.textBaseline = "middle";
  const w = g.measureText(text).width + 10;
  g.fillStyle = OV.dark; g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y - 9, w, 18, 4) : g.rect(x - w / 2, y - 9, w, 18); g.fill();
  g.fillStyle = color; g.fillText(text, x, y + 0.5);
  return { x: x - w / 2, y: y - 9, w, h: 18 };
}
// cores das setas de v⃗ e a⃗ (decisão do autor, 28/11/2026: diferentes entre si e da massa; branco e preto, com o
// contorno do outro, aparecem sobre qualquer vídeo e não se confundem com nenhuma cor de massa)
const VET = {
  v: { cor: "#ffffff", contorno: "rgba(0, 0, 0, 0.85)", traco: null },
  a: { cor: "#111111", contorno: "rgba(255, 255, 255, 0.9)", traco: [7, 5] },
};
/**
 * Desenha uma seta com contorno: haste (tracejada, se pedido) e ponta triangular cheia.
 * @param {CanvasRenderingContext2D} g Contexto do canvas.
 * @param {number} x0 Cauda x (px da tela).
 * @param {number} y0 Cauda y.
 * @param {number} x1 Ponta x.
 * @param {number} y1 Ponta y.
 * @param {string} cor Cor da seta.
 * @param {string} contorno Cor do contorno.
 * @param {number[]|null} traco Tracejado da haste, ou null.
 * @param {number} [esp=1] Espessura relativa (a resultante da soma é mais grossa, as parcelas mais finas).
 */
function seta(g, x0, y0, x1, y1, cor, contorno, traco, esp = 1) {
  const L = Math.hypot(x1 - x0, y1 - y0); if (L < 0.5) return;
  const ux = (x1 - x0) / L, uy = (y1 - y0) / L, cab = Math.min(11 * Math.sqrt(esp), L * 0.6), meia = cab * 0.5;
  // a haste vai até a base da ponta
  const bx = x1 - ux * cab, by = y1 - uy * cab;
  g.lineCap = "round";
  for (const [c, w] of [[contorno, 2.4 + 2.2 * esp], [cor, 2.2 * esp]]) {
    g.strokeStyle = c; g.lineWidth = w; g.setLineDash(traco || []);
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(bx, by); g.stroke();
  }
  g.setLineDash([]);
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(bx - uy * meia, by + ux * meia); g.lineTo(bx + uy * meia, by - ux * meia); g.closePath();
  g.lineJoin = "round"; g.strokeStyle = contorno; g.lineWidth = 2.4; g.stroke();
  g.fillStyle = cor; g.fill();
}
/**
 * Desenha os vetores escolhidos (S.vet) de todos os objetos (pedido do autor, 28/11/2026, como os do Tracker; a
 * conta de cada seta fica em vetores.js): r⃗ da origem dos eixos até o ponto, na cor do objeto; v⃗ (ou p⃗) branco e
 * a⃗ (ou F⃗) preto e tracejado, com a cauda no ponto. As setas seguem o rastro: no ponto atual e nos pontos que o
 * rastro mostra (só dentro do intervalo de análise); marcando, a massa ativa só no ponto atual. Rótulo só nas setas
 * do quadro atual. Conta as setas desenhadas em S.vetN (os testes conferem). Etapa C (29/11/2026): a seta do quadro
 * atual que o usuário soltou (S.vetSoltos) sai de onde ele a deixou, a selecionada (S.vetSel) ganha um destaque, e as
 * setas do quadro atual ficam guardadas para o toque (setasNoQuadro).
 * @param {CanvasRenderingContext2D} g Contexto do canvas.
 * @param {function({x: number, y: number}): number[]} P Pixels da imagem → px da tela.
 * @param {{k: number}} T Escala da vista.
 * @param {Array<object>} ordem Objetos na ordem de desenho (o ativo por último).
 * @param {object|null} ativo O objeto ativo.
 * @param {boolean} varios Há mais de um objeto (os rótulos levam a letra).
 * @param {string} modo A ferramenta (na saída, "nav").
 */
function desenharVetores(g, P, T, ordem, ativo, varios, modo) {
  const V = S.vet; S.vetN = {}; noQuadro = [];
  const fat = V.xm ? fatoresMassa(S.objs) : null;
  if (V.r || V.v || V.a) for (const o of ordem) {
    const n = { r: 0, v: 0, a: 0 }; S.vetN[o.nome] = n;
    const pts = pontosDe(o), val = new Map([...pts].filter(([i]) => inInterval(i)));
    if (!val.has(S.cur) && S.rastro === "nenhum") continue;
    const marcando = o === ativo && o.tipo === "massa" && modo === "marcar";
    const curto = S.rastro === "curto", desde = S.cur - RASTRO_CURTO * S.every;
    const quadros = [...val.keys()].filter((i) => i === S.cur
      || (!marcando && S.rastro !== "nenhum" && (!curto || (i < S.cur && i >= desde))));
    const f = fat ? fat.get(o) : 1, nome = o.tipo === "cm" ? "cm" + o.letra : o.letra, suf = varios ? nome : "";
    for (const i of quadros) {
      const p = val.get(i), atual = i === S.cur;
      // cada seta: [qual, seta em pixels da imagem, de onde ela sai quando presa, rótulo]
      const lista = [];
      for (const q of ["r", "v", "a"]) {
        const vec = V[q] ? vetorNoQuadro(val, i, q, S.every, S.axes.o, q === "v" ? V.ev : V.ea, f) : null;
        if (vec) lista.push([q, vec, q === "r" ? S.axes.o : p, simbolo(q)]);
      }
      for (const [q, vec, base, sym] of lista) {
        n[q]++;
        // no quadro atual, a seta solta (arrastada pelo usuário) sai de onde foi deixada
        const chave = o.nome + ":" + q, solto = atual ? S.vetSoltos.get(chave) : null, cauda = solto || base;
        const [x0, y0] = P(cauda), x1 = x0 + vec.dx * T.k, y1 = y0 + vec.dy * T.k;
        if (atual && !T.limpo && S.vetSel === chave) stroke2(g, SELECAO, 9, () => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); }, SELECAO);
        if (q === "r") seta(g, x0, y0, x1, y1, o.cor, OV.edge, null);
        else seta(g, x0, y0, x1, y1, VET[q].cor, VET[q].contorno, VET[q].traco);
        if (!atual) continue;
        if (q === "r") label(g, sym + suf, (x0 + x1) / 2 + 10, (y0 + y1) / 2 - 10, o.cor);
        else label(g, sym + suf, x1 + (x1 >= x0 ? 12 : -12), y1 + (y1 >= y0 ? 12 : -12), "#ffffff");
        noQuadro.push({ chave, q, cauda: { x: cauda.x, y: cauda.y }, vec, base: { x: base.x, y: base.y }, solto: !!solto });
      }
    }
  }
  // a soma por cima das outras setas (no toque, ganha nos empates)
  desenharSoma(g, P, T, fat);
  if (!T.limpo) mostrarRepor();
}
/**
 * Rótulo de uma seta: r, v, a ou, com o "× massa", p e F.
 * @param {"r"|"v"|"a"} q Qual seta.
 * @returns {string} O rótulo.
 */
const simbolo = (q) => (S.vet.xm ? { r: "r", v: "p", a: "F" } : { r: "r", v: "v", a: "a" })[q];
/**
 * Desenha a soma de vetores no quadro atual (etapa D, 29/11/2026, como o Vector Sum do Tracker; plano aprovado pelo
 * autor): as parcelas (a grandeza S.soma.q dos objetos escolhidos, com o mesmo esticar e "× massa" das setas) saem da
 * origem dos eixos encadeadas ponta com cauda, finas e no estilo da grandeza (r⃗ na cor de cada objeto); a resultante
 * vai da origem até a ponta da última, mais grossa, com o rótulo "Σ" e o símbolo. Só existe se todas as parcelas
 * existem no quadro (dentro do intervalo de análise). Arrasta-se como um vetor só (chave "soma" em S.vetSoltos): as
 * parcelas vão junto. Conta as parcelas desenhadas em S.somaN (os testes conferem).
 * @param {CanvasRenderingContext2D} g Contexto do canvas.
 * @param {function({x: number, y: number}): number[]} P Pixels da imagem → px da tela.
 * @param {{k: number}} T Escala da vista.
 * @param {Map<object, number|null>|null} fat Fatores da massa (com o "× massa"), ou null.
 */
function desenharSoma(g, P, T, fat) {
  S.somaN = 0;
  const q = S.soma.q, objs = S.objs.filter((o) => S.soma.objs.includes(o.nome));
  if (!q || !objs.length) return;
  const V = S.vet, est = q === "v" ? V.ev : q === "a" ? V.ea : 1;
  // como nas outras setas, só os pontos dentro do intervalo de análise
  const parcelas = objs.map((o) => {
    const val = new Map([...pontosDe(o)].filter(([i]) => inInterval(i)));
    return vetorNoQuadro(val, S.cur, q, S.every, S.axes.o, est, fat ? fat.get(o) : 1);
  });
  const solto = S.vetSoltos.get("soma"), cauda = solto || S.axes.o;
  const s = somar(cauda, parcelas); if (!s) return;
  const [x0, y0] = P(cauda), x1 = x0 + s.total.dx * T.k, y1 = y0 + s.total.dy * T.k;
  if (!T.limpo && S.vetSel === "soma") stroke2(g, SELECAO, 12, () => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); }, SELECAO);
  objs.forEach((o, j) => {
    const [a0, b0] = P(s.caudas[j]), d = parcelas[j];
    if (q === "r") seta(g, a0, b0, a0 + d.dx * T.k, b0 + d.dy * T.k, o.cor, OV.edge, null, 0.6);
    else seta(g, a0, b0, a0 + d.dx * T.k, b0 + d.dy * T.k, VET[q].cor, VET[q].contorno, VET[q].traco, 0.6);
    S.somaN++;
  });
  const st = q === "r" ? VET.v : VET[q];
  seta(g, x0, y0, x1, y1, st.cor, st.contorno, st.traco, 1.7);
  label(g, "Σ" + simbolo(q), x1 + (x1 >= x0 ? 14 : -14), y1 + (y1 >= y0 ? 14 : -14), "#ffffff");
  noQuadro.push({ chave: "soma", q, cauda: { x: cauda.x, y: cauda.y }, vec: s.total, base: { x: S.axes.o.x, y: S.axes.o.y }, solto: !!solto });
}
// destaque da seta selecionada (verde-petróleo translúcido: o âmbar é só da mira e dos indicadores)
const SELECAO = "rgba(45, 212, 191, 0.5)";
// setas do quadro atual no último desenho, na ordem de desenho (pixels da imagem), para o toque (gestos.js)
let noQuadro = [];
/**
 * Setas do quadro atual no último desenho (etapa C dos vetores): chave ("massa A:v"), qual (r, v, a), cauda e seta em
 * pixels da imagem, de onde ela sai quando presa (base) e se está solta.
 * @returns {Array<object>} As setas, na ordem de desenho (a última por cima).
 */
export const setasNoQuadro = () => noQuadro;
/**
 * Mostra o botão "Repor os vetores" sobre o vídeo e liga o do Parâmetros da Marcar enquanto houver seta solta de um
 * tipo ligado (uma seta solta de um tipo desligado não aparece; ela volta solta se o tipo for religado).
 */
function mostrarRepor() {
  const tem = [...S.vetSoltos.keys()].some((ch) => ch === "soma" ? !!S.soma.q : !!S.vet[ch.slice(ch.lastIndexOf(":") + 1)]);
  if ($("vetReporV").hidden === tem) $("vetReporV").hidden = !tem;
  if ($("vetRepor").disabled === tem) $("vetRepor").disabled = !tem;
}
// passos antes do quadro atual no rastro curto (pedido do autor, 23/11/2026; pode mudar depois)
const RASTRO_CURTO = 5;
// retângulo da etiqueta da fita no último desenho, só na ferramenta Escala (null fora dela)
let fitaRect = null;
/**
 * Retângulo da etiqueta da fita de calibração no último desenho (px do canvas), para o toque que abre o campo da
 * distância (fita.js). Só existe na ferramenta Escala.
 * @returns {{x: number, y: number, w: number, h: number}|null} O retângulo, ou null.
 */
export const rotuloDaFita = () => fitaRect;
/**
 * Desenha as sobreposições: eixos (fortes na ferramenta Eixos), escala com a distância, trajetórias e pontos do
 * quadro atual de todos os objetos (cada um na sua cor, o ativo por cima; com mais de um objeto, a letra da massa ou o
 * nome do centro de massa; pontos fora do intervalo ou futuros na cor de borda do tema) e a mira âmbar com o círculo do
 * alvo do rastreamento (só para marcar uma massa: o anel a distingue das marcas mesmo com uma massa de cor parecida).
 * Na saída (fase 11, T.limpo), desenha como em Navegar: sem a mira, as alças, o destaque da seta selecionada e os
 * eixos fortes; os rastros de todos os objetos.
 * @param {CanvasRenderingContext2D} g Contexto do canvas.
 * @param {{k: number, ox: number, oy: number, w?: number, h?: number, limpo?: boolean}} T Escala da vista e
 *   deslocamento (px da tela); o tamanho da área (sem ele, o do vídeo na tela) e o modo limpo da saída.
 */
function drawOverlays(g, T) {
  const P = (p) => [p.x * T.k + T.ox, p.y * T.k + T.oy];
  const W = S.dispW, H = S.dispH, diag = Math.hypot(W, H);
  const modo = T.limpo ? "nav" : S.mode, aw = T.w ?? cssW, ah = T.h ?? cssH;
  fitaRect = null;
  // eixos
  const a = S.axes.ang, o = S.axes.o, ux = { x: Math.cos(a), y: -Math.sin(a) }, uy = { x: -Math.sin(a), y: -Math.cos(a) };
  const strongAx = modo === "eixos";
  g.globalAlpha = strongAx ? 1 : 0.35;
  const [ox0, oy0] = P(o);
  const xa = P({ x: o.x - ux.x * diag, y: o.y - ux.y * diag }), xb = P({ x: o.x + ux.x * diag, y: o.y + ux.y * diag });
  const ya = P({ x: o.x - uy.x * diag, y: o.y - uy.y * diag }), yb = P({ x: o.x + uy.x * diag, y: o.y + uy.y * diag });
  stroke2(g, OV.axis, strongAx ? 1.8 : 1.2, () => { g.beginPath(); g.moveTo(xa[0], xa[1]); g.lineTo(xb[0], xb[1]); g.moveTo(ya[0], ya[1]); g.lineTo(yb[0], yb[1]); });
  g.globalAlpha = 1;
  if (strongAx) {
    const [hx, hy] = P(axisHandle());
    const hl = handleLen(), yl = P({ x: o.x + uy.x * hl, y: o.y + uy.y * hl });
    label(g, "x", hx + 16, hy - 16, OV.axis);
    label(g, "y", yl[0] + 14, yl[1], OV.axis);
    circle(g, ox0, oy0, 10, OV.axis, false); circle(g, hx, hy, 10, OV.axis, false);
    if (S.grab === "o") circle(g, ox0, oy0, 3, OV.axis, true);
    if (S.grab === "a") circle(g, hx, hy, 3, OV.axis, true);
  }
  // escala
  if (modo === "escala" || escalaReal() > 0) {
    g.globalAlpha = modo === "escala" ? 1 : 0.6;
    const p1 = P(S.scale.p1), p2 = P(S.scale.p2);
    const dx = p2[0] - p1[0], dy = p2[1] - p1[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * 8, ny = dx / L * 8;
    stroke2(g, OV.scale, 2, () => {
      g.beginPath(); g.moveTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]);
      g.moveTo(p1[0] - nx, p1[1] - ny); g.lineTo(p1[0] + nx, p1[1] + ny);
      g.moveTo(p2[0] - nx, p2[1] - ny); g.lineTo(p2[0] + nx, p2[1] + ny);
    });
    if (modo === "escala") {
      circle(g, p1[0], p1[1], 10, OV.scale, false); circle(g, p2[0], p2[1], 10, OV.scale, false);
      if (S.grab === "p1") circle(g, p1[0], p1[1], 3, OV.scale, true);
      if (S.grab === "p2") circle(g, p2[0], p2[1], 3, OV.scale, true);
    }
    const Lv = parseNum(S.scale.len);
    const rr = label(g, Lv > 0 ? `${fmt(Lv, decOf(S.scale.len))} ${S.scale.unit}` : "digite a distância", (p1[0] + p2[0]) / 2 + nx * 2.4, (p1[1] + p2[1]) / 2 + ny * 2.4, OV.scale);
    // na ferramenta Escala, um toque na etiqueta abre o campo para digitar a distância (fita.js, como no Tracker)
    if (modo === "escala") fitaRect = rr;
    g.globalAlpha = 1;
  }
  desenharMedidas(g, P, modo);
  // rastros e pontos do quadro atual de todos os objetos, cada um na sua cor, com o objeto ativo por cima;
  // com mais de um objeto, cada ponto do quadro atual leva a letra da massa (ou o nome do centro de massa, "cm A").
  // Rastro (decisões do autor, 23/11/2026, como o do Tracker): nenhum, curto ou completo. O curto mostra só os
  // pontos dos RASTRO_CURTO passos antes do quadro atual (um passo é o "a cada" da marcação; ponto faltando na janela
  // não é trocado por um mais antigo) e esconde os futuros; o completo mostra todos, com os futuros e os fora do
  // intervalo na cor de borda do tema. Marcando uma massa, ela mostra só o ponto atual, como no Tracker.
  const ativo = objAtivo(), varios = S.objs.length > 1;
  const ordem = S.objs.filter((o) => o !== ativo); if (ativo) ordem.push(ativo);
  S.rastroN = {};
  for (const o of ordem) {
    const pts = pontosDe(o), eh = o === ativo, marcando = eh && o.tipo === "massa" && modo === "marcar";
    let n = 0;
    if (S.rastro !== "nenhum" && !marcando) {
      const r = eh ? 2.4 : 1.8, curto = S.rastro === "curto", desde = S.cur - RASTRO_CURTO * S.every;
      for (const [i, p] of pts) {
        if (i === S.cur || (curto && (i > S.cur || i < desde))) continue;
        n++;
        const [x, y] = P(p);
        if (x < -10 || y < -10 || x > aw + 10 || y > ah + 10) continue;
        const cinza = i > S.cur || !inInterval(i);
        g.globalAlpha = eh ? 0.95 : 0.7;
        circle(g, x, y, r, cinza ? OV.line : o.cor, true, OV.edge);
      }
      g.globalAlpha = 1;
    }
    // pontos do rastro desenhados de cada objeto (os testes conferem)
    S.rastroN[o.nome] = n;
    const m = pts.get(S.cur);
    if (!m) continue;
    const [x, y] = P(m), r = eh ? 7 : 5;
    circle(g, x, y, r, o.cor, false, OV.edge);
    if (o.tipo === "cm") stroke2(g, o.cor, 1.6, () => { g.beginPath(); g.moveTo(x - r - 4, y); g.lineTo(x + r + 4, y); g.moveTo(x, y - r - 4); g.lineTo(x, y + r + 4); }, OV.edge);
    else circle(g, x, y, 1.8, o.cor, true, OV.edge);
    if (varios) label(g, o.tipo === "cm" ? o.nome : o.letra, x + 16, y - 16, o.cor);
  }
  desenharVetores(g, P, T, ordem, ativo, varios, modo);
  // mira (âmbar): um anel com contorno escuro e quatro traços para fora, com o centro vazio e um ponto fino no
  // meio, para ver o alvo por baixo. A forma de anel a distingue das marcas mesmo com uma massa de cor parecida.
  // Só aparece para marcar uma massa (o centro de massa não se marca) e com "marcar a massa" ligado (pedido do autor,
  // 29/11/2026: desligado, o toque não move a mira, e ela só atrapalharia a vista dos vetores).
  miraDesenhada = modo === "marcar" && !!S.cross && ativoEhMassa() && S.marcaMassa;
  if (miraDesenhada) {
    const [x, y] = P(S.cross), r = 9, arm = 12;
    stroke2(g, OV.amber, 2, () => {
      g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI);
      g.moveTo(x - r - arm, y); g.lineTo(x - r - 2, y); g.moveTo(x + r + 2, y); g.lineTo(x + r + arm, y);
      g.moveTo(x, y - r - arm); g.lineTo(x, y - r - 2); g.moveTo(x, y + r + 2); g.lineTo(x, y + r + arm);
    });
    g.fillStyle = OV.dark; g.fillRect(x - 1.5, y - 1.5, 3, 3);
    g.fillStyle = OV.amber; g.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
    // círculo do alvo do rastreamento automático (a parte do modelo que entra na comparação): só enquanto o usuário
    // configura a região (mostrarAlvo; pedido do autor, 29/11/2026: antes aparecia o tempo todo)
    if (performance.now() < alvoAte) {
      const half = (Math.round(S.trR) + 0.5) * T.k;
      g.setLineDash([5, 4]);
      stroke2(g, OV.amber, 1, () => { g.beginPath(); g.arc(x, y, half, 0, 2 * Math.PI); });
      g.setLineDash([]);
    }
  }
}
/**
 * Desenha as fitas métricas e os transferidores (medidas.js), em laranja: fortes e com as alças no passo Medidas,
 * mais claros fora dele. A fita leva traços nas pontas e a etiqueta com o comprimento e o ângulo; o transferidor, a
 * base mais grossa (o braço de referência), o arco da base até o braço e a etiqueta com o ângulo.
 * @param {CanvasRenderingContext2D} g Contexto do canvas.
 * @param {function({x: number, y: number}): number[]} P Converte um ponto da imagem para a tela.
 * @param {string} modo A ferramenta (na saída, "nav").
 */
function desenharMedidas(g, P, modo) {
  const M = S.medidas; if (!M || (!M.fitas.length && !M.transf.length)) return;
  const forte = modo === "escala", cor = OV.medida;
  g.globalAlpha = forte ? 1 : 0.6;
  const alca = (chave, x, y) => { if (!forte) return; circle(g, x, y, 10, cor, false); if (S.grab === chave) circle(g, x, y, 3, cor, true); };
  for (const f of M.fitas) {
    const p1 = P(f.p1), p2 = P(f.p2), dx = p2[0] - p1[0], dy = p2[1] - p1[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * 7, ny = dx / L * 7;
    stroke2(g, cor, 2, () => {
      g.beginPath(); g.moveTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]);
      g.moveTo(p1[0] - nx, p1[1] - ny); g.lineTo(p1[0] + nx, p1[1] + ny);
      g.moveTo(p2[0] - nx, p2[1] - ny); g.lineTo(p2[0] + nx, p2[1] + ny);
    });
    alca(`f:${f.n}:p1`, p1[0], p1[1]); alca(`f:${f.n}:p2`, p2[0], p2[1]);
    label(g, (M.fitas.length > 1 ? f.n + ": " : "") + textoMedida("f", f, false), (p1[0] + p2[0]) / 2 - nx * 2.6, (p1[1] + p2[1]) / 2 - ny * 2.6, cor);
  }
  for (const t of M.transf) {
    const v = P(t.v), b = P(t.b), a = P(t.a);
    stroke2(g, cor, 3, () => { g.beginPath(); g.moveTo(v[0], v[1]); g.lineTo(b[0], b[1]); });
    stroke2(g, cor, 1.8, () => { g.beginPath(); g.moveTo(v[0], v[1]); g.lineTo(a[0], a[1]); });
    // arco da base até o braço: no sentido anti-horário da tela quando o ângulo é positivo (y da tela para baixo)
    const sb = Math.atan2(b[1] - v[1], b[0] - v[0]), th = valoresTransf(t).th;
    const r = Math.max(12, Math.min(34, 0.4 * Math.min(Math.hypot(b[0] - v[0], b[1] - v[1]), Math.hypot(a[0] - v[0], a[1] - v[1]))));
    stroke2(g, cor, 1.5, () => { g.beginPath(); g.arc(v[0], v[1], r, sb, sb - th, th > 0); });
    alca(`t:${t.n}:v`, v[0], v[1]); alca(`t:${t.n}:b`, b[0], b[1]); alca(`t:${t.n}:a`, a[0], a[1]);
    const meio = sb - th / 2;
    label(g, (M.transf.length > 1 ? t.n + ": " : "") + textoMedida("t", t, false), v[0] + Math.cos(meio) * (r + 30), v[1] + Math.sin(meio) * (r + 14), cor);
  }
  g.globalAlpha = 1;
}
// até quando o círculo do alvo do rastreamento aparece (performance.now(), em ms) e quanto tempo ele fica
let alvoAte = 0, alvoTimer = 0;
const ALVO_MS = 1500;
/**
 * Mostra o círculo do alvo do rastreamento por ALVO_MS depois da última mudança da região (tamanho do alvo, medição
 * automática ao tocar na massa); depois ele some (pedido do autor, 29/11/2026: só tem utilidade enquanto o usuário
 * configura a região a ser rastreada).
 */
export function mostrarAlvo() {
  alvoAte = performance.now() + ALVO_MS;
  clearTimeout(alvoTimer); alvoTimer = setTimeout(agendarRender, ALVO_MS + 30);
  agendarRender();
}
/**
 * Diz se o círculo do alvo do rastreamento está à vista (os testes conferem).
 * @returns {boolean} À vista.
 */
export const alvoVisivel = () => performance.now() < alvoAte;
// a mira foi desenhada no último desenho (os testes conferem)
let miraDesenhada = false;
/**
 * Diz se a mira apareceu no último desenho (os testes conferem).
 * @returns {boolean} Desenhada.
 */
export const miraVisivel = () => miraDesenhada;
/**
 * Casas decimais de um número digitado (no máximo 4), para mostrar valores com a mesma precisão.
 * @param {*} s Texto digitado.
 * @returns {number} Casas decimais.
 */
export const decOf = (s) => { const t = String(s).replace(",", "."); const i = t.indexOf("."); return i < 0 ? 0 : Math.min(4, t.length - i - 1); };
window.addEventListener("resize", () => { if (S.frames.length) layout(); drawPlot(); });
