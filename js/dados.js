// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * @file Dados: tabela t, x, y e gráfico do objeto ativo (como no Tracker, uma tabela por objeto); copiar tabela e
 * exportar CSV com todos os objetos, no formato do Tracker (formatos Excel e internacional), com as linhas de massas,
 * unidades e calibração antes dos dados.
 */

import { dtMedio, inInterval, persist, phys, tempo, unidade, unitPerPx } from "./analise.js";
import { ANGULARES, COM_MASSA, DESCRICAO, FAMILIAS, GRANDEZAS, cinematica, familia, nomeHtml, nomeTexto, nomeTracker, pontosPrecisos, unidadeDe } from "./cinematica.js";
import { IC } from "./icones.js";
import { criarPopup } from "./popup.js";
import { decOf } from "./desenho.js";
import { S } from "./estado.js";
import { show, stopPlay } from "./navegacao.js";
import { situacaoCm } from "./massas.js";
import { avisoFaltam, massasDe, objAtivo, pontosDe, sistemaCm } from "./objetos.js";
import { renderPanels } from "./paineis.js";
import { $, esc, fmt, parseNum, toast } from "./util.js";
import { massasVetor } from "./vetores.js";

// aviso da tabela e do gráfico sem objeto nenhum (a última massa pode ser excluída desde 22/11/2026)
const SEM_OBJETOS = "Não há massas. Crie uma em + massa.";
/**
 * Linhas de um objeto dentro do intervalo de análise: quadro, tempo (como no Tracker, analise.js) e as grandezas
 * cinemáticas em unidades físicas (lineares e angulares, cinematica.js; NaN onde falta um vizinho), com os ângulos na
 * unidade escolhida (S.angUnit: graus, o padrão, ou radianos). O passo das derivadas é o "a cada" da marcação, como o
 * step size do clipe do Tracker. A massa das grandezas da massa (momento, força, energia) é a do "× massa" dos vetores
 * (massasVetor: a informada; sem nenhuma informada, 1 u.a. para cada; num centro de massa, a total).
 * @param {object|null} o O objeto.
 * @returns {Array<Object<string, number>>} As linhas (i, t e as grandezas de GRANDEZAS), em ordem de quadro.
 */
export function rows(o) {
  if (!o) return [];
  const pts = pontosDe(o), pos = new Map();
  for (const i of [...pts.keys()].sort((a, b) => a - b)) {
    if (!inInterval(i)) continue;
    const pp = pts.get(i), p = phys(pp); if (p) pos.set(i, { ...p, ix: pp.x, iy: pp.y });
  }
  // tempo como no Tracker: Δt médio do intervalo (analise.js)
  const graus = S.angUnit !== "rad";
  return [...cinematica(pos, S.every, dtMedio(), massasVetor(S.objs).get(o))].map(([i, q]) => {
    if (graus) for (const g of ANGULARES) q[g] *= 180 / Math.PI;
    return { i, t: tempo(i), ...q };
  });
}
const MAX_COLUNAS = 4;
/**
 * Grandezas visíveis na tabela, além das colunas fixas n (o quadro) e t (pedidos do autor, 23/11/2026): até 4 das 15.
 * A grandeza do gráfico sempre entra; as escolhidas pelo usuário (S.colunas; por padrão x e y) completam até 4.
 * @returns {string[]} As grandezas, na ordem da tabela.
 */
export function colunasVisiveis() {
  const g = S.plotVar, escolhidas = S.colunas.filter((c) => c !== g && GRANDEZAS.includes(c));
  const vis = [g, ...escolhidas].slice(0, MAX_COLUNAS);
  return GRANDEZAS.filter((c) => vis.includes(c));
}
/**
 * Casas decimais das posições conforme a escala (mais casas para escalas finas).
 * @param {number} extra Casas a mais.
 * @returns {number} Casas decimais (de 0 a 8).
 */
function posDec(extra) { const k = unitPerPx(); return k > 0 ? Math.max(0, Math.min(8, Math.ceil(-Math.log10(k)) + extra)) : 3; }
/**
 * Casas decimais de uma grandeza: as das posições para os comprimentos (x, y, r e L), conforme a escala; 1 para os
 * pixels; nas outras, as que dão `sig` algarismos significativos ao maior valor (em módulo) da lista.
 * @param {string} g A grandeza.
 * @param {Array<object>} R As linhas que entram na conta.
 * @param {number} extra Casas a mais (1 na tabela e no gráfico, 2 no CSV).
 * @returns {number} Casas decimais.
 */
function casasDe(g, R, extra) {
  if (familia(g) === "pos" || g === "L") return posDec(extra);
  if (familia(g) === "pix") return extra;
  const m = Math.max(0, ...R.map((q) => Math.abs(q[g])).filter(Number.isFinite));
  return m > 0 ? Math.max(0, Math.min(4 + 2 * extra, 2 + extra - Math.floor(Math.log10(m)))) : 1 + extra;
}
/**
 * Unidade das massas nas grandezas da massa: a escolhida (g ou kg) ou "u.a." quando nenhuma massa foi informada (cada
 * uma vale 1 u.a., como no "× massa" dos vetores).
 * @returns {string} A unidade.
 */
export const unidadeMassa = () => massasDe(S.objs).every((m) => String(m.massa.val).trim() === "") ? "u.a." : S.massUnit;
/**
 * Unidade de uma grandeza com as escolhas atuais (comprimento, ângulos e massa).
 * @param {string} g A grandeza.
 * @returns {string} A unidade.
 */
export const unidadeGr = (g) => unidadeDe(g, unidade(), unidadeAng(), unidadeMassa());
/**
 * Atualiza a tabela e o gráfico do objeto ativo, o aviso de pontos fora do intervalo, a situação do centro de
 * massa, os botões de copiar e exportar e a dica do Python (skiprows); avisa a coluna das etapas (evento va:paineis).
 */
export function renderData() {
  const o = objAtivo(), n = S.marks.size, R = S.frames.length ? rows(o) : [], out = n - R.length;
  $("stMarks").textContent = `${R.length} ponto${R.length === 1 ? "" : "s"}`;
  $("stMarks").className = R.length ? "st ok" : "st def";
  $("outsideNote").hidden = !out;
  $("outsideNote").textContent = out ? `${out} ponto${out > 1 ? "s" : ""} marcado${out > 1 ? "s" : ""} fora do intervalo de análise não entra${out > 1 ? "m" : ""} na tabela.` : "";
  // a tabela e o gráfico são do objeto ativo, como no Tracker (uma tabela por objeto)
  $("dataObj").innerHTML = o ? `<i class="dot" style="background:${o.cor}"></i>${esc(o.nome)}` : "";
  const sc = o && o.tipo === "cm" ? situacaoCm(o) : null, note = $("objNote");
  note.hidden = !sc; note.textContent = sc ? sc.txt : ""; note.className = "status" + (sc && sc.bad ? " bad" : "");
  // (celular deitado: o objeto ativo e o aviso do centro de massa ficam na alça da gaveta dos objetos, paisagem.js)
  // o aviso do centro de massa aparece uma vez só, acima do gráfico
  const vazio = !o ? SEM_OBJETOS : sc && sc.bad ? "O centro de massa ainda não tem posições." : sc ? "Nenhum quadro com todas as massas do sistema marcadas." : "Nenhum ponto marcado ainda.";
  // colunas: n (o quadro, com nome curto para ocupar menos espaço) e t sempre, e até 4 grandezas, com a do gráfico
  // sempre entre elas (colunasVisiveis); cada célula leva o nome da coluna (data-c), que os testes usam
  const gr = colunasVisiveis();
  // casas: as da escala nos comprimentos; nas outras, 4 algarismos significativos do maior valor da coluna
  const casas = Object.fromEntries(gr.map((c) => [c, casasDe(c, R, 1)]));
  const head = `<thead><tr><th data-c="n" title="quadro">n</th><th data-c="t">t (s)</th>`
    + gr.map((c) => `<th data-c="${c}">${nomeHtml(c)} (${esc(unidadeGr(c))})</th>`).join("") + "</tr></thead>";
  const cel = (q, c) => `<td data-c="${c}">${Number.isFinite(q[c]) ? fmt(q[c], casas[c]) : ""}</td>`;
  const body = R.map((r) => `<tr data-i="${r.i}"${r.i === S.cur ? ' class="cur"' : ""}><td data-c="n">${r.i}</td><td data-c="t">${fmt(r.t, 4)}</td>${gr.map((c) => cel(r, c)).join("")}</tr>`).join("");
  $("table").innerHTML = head + `<tbody>${body || `<tr><td colspan="${gr.length + 2}" style="text-align:center;cursor:default">${esc(vazio)}</td></tr>`}</tbody>`;
  renderColunas();
  // copiar e exportar levam os objetos e as grandezas escolhidos (renderExport), com o t sempre
  renderExport();
  const exp = S.frames.length ? exportaveis() : [];
  $("copyTable").disabled = !exp.length;
  $("exportCsv").disabled = !exp.length || !S.dl;
  $("exportGraf").disabled = !S.dl || !S.frames.length || !temGrafico();
  const ex = nomeTracker(grandezasExp()[0]);
  $("exportNote").innerHTML = !exp.length && S.frames.length && S.objs.some((o) => rows(o).length) ? "Escolha ao menos um objeto com pontos para exportar."
    : exp.length > 1
      ? `No Python: <code>pd.read_csv(arquivo, skiprows=${cabecalho(exp).length - 1})</code> pula as linhas das massas, das unidades, da calibração e dos nomes; as colunas de cada objeto repetem os nomes (${ex}, ${ex}.1…) na ordem dos objetos.`
      : "No Python: <code>pd.read_csv(arquivo, skiprows=4)</code> pula as linhas da massa, das unidades, da calibração e do nome do objeto.";
  drawPlot();
  // a coluna das etapas (celular deitado) atualiza os selos: renderData roda depois de toda mudança de dados
  document.dispatchEvent(new Event("va:paineis"));
}
/**
 * Destaca a linha do quadro atual e a mantém à vista: a tabela rola dentro do quadro dela (nunca a página), só o
 * necessário para a linha aparecer abaixo do cabeçalho fixo; também durante o play. Redesenha o gráfico.
 */
export function renderTableCursor() {
  const tb = $("table");
  tb.querySelectorAll("tr.cur").forEach((r) => r.classList.remove("cur"));
  const tr = tb.querySelector(`tr[data-i="${S.cur}"]`);
  if (tr) {
    tr.classList.add("cur");
    const w = $("tblWrap");
    if (w.clientHeight) {
      const rw = w.getBoundingClientRect(), rr = tr.getBoundingClientRect(), th = tb.querySelector("thead");
      const topo = rw.top + (th ? th.getBoundingClientRect().height : 0);
      if (rr.top < topo) w.scrollTop -= topo - rr.top;
      else if (rr.bottom > rw.bottom) w.scrollTop += rr.bottom - rw.bottom;
    }
  }
  drawPlot();
}
$("table").addEventListener("click", (e) => { const tr = e.target.closest("tr[data-i]"); if (tr) { stopPlay(); show(Number(tr.dataset.i)); } });
/**
 * Passo "redondo" (1, 2, 5 ou 10 vezes uma potência de 10) para as marcas dos eixos do gráfico.
 * @param {number} raw Passo aproximado.
 * @returns {number} O passo redondo.
 */
function niceStep(raw) { const p = 10 ** Math.floor(Math.log10(raw)), r = raw / p; return (r < 1.5 ? 1 : r < 3.5 ? 2 : r < 7.5 ? 5 : 10) * p; }
let plotMap = null;
/**
 * Curvas do gráfico: o objeto ativo e os objetos comparados com ele (S.comparar, comparar.js), na ordem da lista
 * dos objetos, com o ativo por último (desenhado por cima).
 * @returns {Array<{o: object, R: Array<object>, ativo: boolean, n: number}>} Cada objeto com as linhas que têm a
 * grandeza do gráfico e quantos pontos ele tem (com ou sem a grandeza).
 */
function curvas() {
  if (!S.frames.length) return [];
  const a = objAtivo(), key = S.plotVar;
  const outros = S.objs.filter((o) => o !== a && S.comparar.has(o.nome));
  return [...outros, ...(a ? [a] : [])].map((o) => { const T = rows(o); return { o, R: T.filter((q) => Number.isFinite(q[key])), ativo: o === a, n: T.length }; });
}
/**
 * Desenha o gráfico y(t) ou x(t) do objeto ativo e dos objetos comparados com ele (como o "Comparar com" do
 * Tracker; pedido do autor, 22/11/2026): grade e números dos eixos (cobrindo todas as curvas), linha e pontos de cada
 * curva na cor do objeto e o anel âmbar no ponto do quadro atual do ativo; guarda a escala para o toque no gráfico.
 *
 * Com uma curva só, os pontos futuros (depois do quadro atual) ficam na cor de borda, como antes. Com várias, o
 * futuro de cada curva fica na cor do próprio objeto, apagado (decisão do autor: em cinza, as curvas não se
 * distinguiriam), e cada curva leva o nome na ponta direita ("A", "cm A": os cm têm todos o verde do Tracker).
 */
export function drawPlot() {
  const c = $("plot"), g = c.getContext("2d");
  const r = c.getBoundingClientRect(), k = Math.min(3, window.devicePixelRatio || 1);
  c.width = Math.max(1, Math.round(r.width * k)); c.height = Math.max(1, Math.round(r.height * k));
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, r.width, r.height);
  const o = objAtivo(), todas = curvas(), vis = todas.filter((s) => s.R.length);
  $("plotEmpty").hidden = vis.length >= 1;
  const sc = o && o.tipo === "cm" ? situacaoCm(o) : null;
  // há pontos, mas a grandeza não existe em nenhum (derivada primeira com menos de 3 pontos seguidos; segunda, 5)
  const precisa = pontosPrecisos(S.plotVar), semVizinhos = todas.some((s) => s.n) && precisa > 1;
  const desc = DESCRICAO[S.plotVar];
  // sem a massa do objeto ativo (só parte das massas informada), as grandezas da massa não existem
  const semMassa = o && COM_MASSA.has(S.plotVar) && !(massasVetor(S.objs).get(o) > 0);
  $("plotEmpty").textContent = !o ? SEM_OBJETOS : sc && sc.bad ? "O centro de massa ainda não tem posições."
    : semMassa ? `${cap(desc)}: precisa do valor ${o.tipo === "cm" ? "de todas as massas do sistema" : `da ${o.nome}`} (passo 5).`
    : semVizinhos ? `${cap(desc)}: precisa de ${precisa} pontos seguidos (a cada ${S.every} quadro${S.every > 1 ? "s" : ""}, como na marcação).`
    : "Os pontos marcados aparecem aqui.";
  plotMap = null;
  // quadro que o gráfico mostra como o atual (anel âmbar); os testes conferem que acompanha o vídeo no play
  S.graficoNoQuadro = S.cur;
  S.graficoCurvas = vis.map((s) => s.o.nome);
  const at = vis.find((s) => s.ativo), cq = at && at.R.find((q) => q.i === S.cur);
  mostrarLeitura(at, cq);
  if (!vis.length) return;
  const d = desenharCurvas(g, r.width, r.height, vis, todas.length > 1, S.cur, cq);
  S.graficoEixo = d.eixo;
  plotMap = { R: d.R, X: d.X };
}
/**
 * Desenha as curvas do gráfico num contexto de canvas (o gráfico da tela e a imagem exportada): grade e números dos
 * eixos cobrindo todas as curvas, linha e pontos de cada curva na cor do objeto, o nome de cada curva na ponta direita
 * (com várias) e o anel âmbar no ponto do quadro atual do ativo. As cores vêm do tema em uso.
 * @param {CanvasRenderingContext2D} g O contexto, já na escala (1 unidade = 1 px de CSS).
 * @param {number} largura Largura da área do desenho.
 * @param {number} altura Altura da área do desenho.
 * @param {Array<{o: object, R: Array<object>, ativo: boolean}>} vis As curvas com pontos.
 * @param {boolean} comp Há objetos comparados (os futuros ficam na cor do objeto, apagada, e os nomes vão às pontas).
 * @param {number} atual Quadro tratado como o atual: os pontos depois dele são "futuros" (Infinity: nenhum).
 * @param {object|null|undefined} cq O ponto do anel âmbar (nenhum com null).
 * @returns {{R: Array<object>, X: function(number): number, eixo: string}} Os pontos, a escala do tempo e o rótulo do
 * eixo vertical.
 */
function desenharCurvas(g, largura, altura, vis, comp, atual, cq) {
  const r = { width: largura, height: altura };
  const cs = getComputedStyle(document.documentElement), tok = (n) => cs.getPropertyValue(n).trim();
  // pontos na cor do objeto, com contorno fino (escuro no tema claro, claro no escuro); os futuros (depois do
  // quadro atual) na cor de borda (com várias curvas, na cor do objeto, apagada); o ponto do quadro atual do ativo
  // com um anel âmbar (o indicador do quadro atual)
  const ink = tok("--ink-soft"), grid = tok("--grid"), cinza = tok("--line"), edge = tok("--ov-edge"), hi = tok("--amber"), escuro = tok("--ov-dark");
  const key = S.plotVar, R = vis.flatMap((s) => s.R), ys = R.map((q) => q[key]), ts = R.map((q) => q.t);
  let tmin = Math.min(...ts), tmax = Math.max(...ts), ymin = Math.min(...ys), ymax = Math.max(...ys);
  if (tmax - tmin < 1e-9) { tmin -= 0.5; tmax += 0.5; }
  if (ymax - ymin < 1e-12) { const pad = Math.abs(ymin) * 0.1 || 1; ymin -= pad; ymax += pad; }
  const py = (ymax - ymin) * 0.08; ymin -= py; ymax += py;
  // com várias curvas, a margem da direita abre espaço para os nomes nas pontas
  const nomeCurto = (x) => x.tipo === "massa" ? x.letra : x.nome;
  g.font = "500 10px " + tok("--font-mono");
  const Rm = comp ? 14 + Math.max(...vis.map((s) => g.measureText(nomeCurto(s.o)).width)) : 10;
  const L = 52, Tm = 10, B = 26, W = r.width - L - Rm, H = r.height - Tm - B;
  const X = (t) => L + (t - tmin) / (tmax - tmin) * W, Y = (v) => Tm + (1 - (v - ymin) / (ymax - ymin)) * H;
  g.font = "10px " + tok("--font-mono"); g.lineWidth = 1;
  const ys0 = niceStep((ymax - ymin) / 4), ts0 = niceStep((tmax - tmin) / 5);
  g.strokeStyle = grid; g.fillStyle = ink; g.textAlign = "right"; g.textBaseline = "middle";
  const dy = Math.max(0, -Math.floor(Math.log10(ys0) + 1e-9)), dt = Math.max(0, -Math.floor(Math.log10(ts0) + 1e-9));
  for (let v = Math.ceil(ymin / ys0) * ys0; v <= ymax + 1e-12; v += ys0) { g.beginPath(); g.moveTo(L, Y(v)); g.lineTo(L + W, Y(v)); g.stroke(); g.fillText(fmt(Math.abs(v) < ys0 * 1e-6 ? 0 : v, dy), L - 5, Y(v)); }
  g.textAlign = "center"; g.textBaseline = "top";
  for (let v = Math.ceil(tmin / ts0) * ts0; v <= tmax + 1e-12; v += ts0) { g.beginPath(); g.moveTo(X(v), Tm); g.lineTo(X(v), Tm + H); g.stroke(); g.fillText(fmt(Math.abs(v) < ts0 * 1e-6 ? 0 : v, dt), X(v), Tm + H + 4); }
  const eixo = `${nomeTexto(key)} (${unidadeGr(key)})`;
  g.save(); g.translate(11, Tm + H / 2); g.rotate(-Math.PI / 2); g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(eixo, 0, 0); g.restore();
  g.textAlign = "right"; g.textBaseline = "bottom"; g.fillText("t (s)", L + W, Tm + H - 2);
  const linha = (Q, c, a, w) => { if (Q.length < 2) return; g.strokeStyle = c; g.lineWidth = w; g.globalAlpha = a; g.beginPath(); Q.forEach((q, j) => { j ? g.lineTo(X(q.t), Y(q[key])) : g.moveTo(X(q.t), Y(q[key])); }); g.stroke(); g.globalAlpha = 1; };
  // os comparados primeiro; o ativo por cima, com a linha mais grossa
  for (const s of vis) {
    const cor = s.o.cor, w = !comp ? 1.2 : s.ativo ? 1.6 : 1.1, rp = s.ativo ? 2.4 : 2;
    const passados = s.R.filter((q) => q.i <= atual), futuros = s.R.filter((q) => q.i >= atual);
    if (comp) linha(futuros, cor, 0.25, w); else linha(futuros, cinza, 1, w);
    linha(passados, cor, comp ? 0.75 : 0.6, w);
    for (const q of s.R) {
      const futuro = q.i > atual;
      g.globalAlpha = comp && futuro ? 0.3 : 1;
      g.fillStyle = edge; g.beginPath(); g.arc(X(q.t), Y(q[key]), rp + 1, 0, 2 * Math.PI); g.fill();
      g.fillStyle = futuro && !comp ? cinza : cor; g.beginPath(); g.arc(X(q.t), Y(q[key]), rp, 0, 2 * Math.PI); g.fill();
    }
    g.globalAlpha = 1;
  }
  // nome de cada curva na ponta direita, numa etiqueta escura (como as do vídeo), sem sobrepor as outras
  if (comp) {
    const et = vis.map((s) => { const q = s.R[s.R.length - 1]; return { s, x: X(q.t) + 6, y: Y(q[key]) }; }).sort((a, b) => a.y - b.y);
    for (let j = 1; j < et.length; j++) if (et[j].y - et[j - 1].y < 14) et[j].y = et[j - 1].y + 14;
    const sobra = et.length ? et[et.length - 1].y - (Tm + H) : 0;
    if (sobra > 0) et.forEach((e) => { e.y -= sobra; });
    g.font = "500 10px " + tok("--font-mono"); g.textAlign = "left"; g.textBaseline = "middle";
    for (const e of et) {
      const t = nomeCurto(e.s.o), w = g.measureText(t).width + 6;
      const x = Math.min(e.x, r.width - w - 1);
      g.fillStyle = escuro; g.beginPath(); g.roundRect ? g.roundRect(x, e.y - 7, w, 14, 3) : g.rect(x, e.y - 7, w, 14); g.fill();
      g.fillStyle = e.s.o.cor; g.fillText(t, x + 3, e.y + 0.5);
    }
  }
  if (cq) {
    g.lineWidth = 4.5; g.strokeStyle = edge; g.beginPath(); g.arc(X(cq.t), Y(cq[key]), 6, 0, 2 * Math.PI); g.stroke();
    g.lineWidth = 2.5; g.strokeStyle = hi; g.stroke();
  }
  return { R, X, eixo };
}
/**
 * Diz se o gráfico tem pontos para mostrar (o objeto ativo ou um comparado, com a grandeza do gráfico).
 * @returns {boolean} Há pontos.
 */
export const temGrafico = () => curvas().some((s) => s.R.length > 0);
// imagem do gráfico (pedido do autor, 05/12/2026): 640 × 400 de desenho em escala 3 (1920 × 1200 px)
const IMG_W = 640, IMG_H = 400, IMG_K = 3;
/**
 * Exporta o gráfico como imagem PNG (passo 7 e gaveta ≡): as mesmas curvas da tela (a grandeza e os objetos
 * comparados), todos os pontos como passados e sem o anel do quadro atual, com um título (objetos e grandeza), no
 * tema claro (para relatórios e impressão), em 1920 × 1200 px.
 * @returns {Promise<void>}
 */
export async function exportarGrafico() {
  const todas = curvas(), vis = todas.filter((s) => s.R.length);
  if (!S.dl || !vis.length) { if (!vis.length) toast("Não há pontos no gráfico para exportar."); return; }
  const html = document.documentElement, antes = html.dataset.theme;
  html.dataset.theme = "light";
  const c = document.createElement("canvas"), g = c.getContext("2d");
  c.width = IMG_W * IMG_K; c.height = IMG_H * IMG_K;
  try {
    g.setTransform(IMG_K, 0, 0, IMG_K, 0, 0);
    const cs = getComputedStyle(html), tok = (n) => cs.getPropertyValue(n).trim();
    g.fillStyle = tok("--surface"); g.fillRect(0, 0, IMG_W, IMG_H);
    // título: os objetos (o ativo primeiro) e a grandeza
    const titulo = `${[...vis].sort((a, b) => b.ativo - a.ativo).map((s) => s.o.nome).join(", ")} · ${DESCRICAO[S.plotVar]}`;
    g.font = "600 12px " + tok("--font-ui"); g.fillStyle = tok("--ink"); g.textAlign = "left"; g.textBaseline = "middle";
    g.fillText(titulo, 12, 14);
    g.translate(0, 26);
    desenharCurvas(g, IMG_W, IMG_H - 26, vis, todas.length > 1, Infinity, null);
  } finally {
    if (antes === undefined) delete html.dataset.theme; else html.dataset.theme = antes;
  }
  const blob = await new Promise((ok) => c.toBlob(ok, "image/png"));
  if (!blob) { toast("Não foi possível gerar a imagem do gráfico."); return; }
  try {
    await S.dl.save({ filename: `${baseName()}_grafico_${S.plotVar}.png`, data: blob });
    toast("Imagem do gráfico salva");
  } catch (e) {
    const code = e && e.code;
    if (code === "declined") return;
    toast("Não foi possível salvar a imagem aqui.");
  }
}
// coordenadas do ponto atual no cabeçalho do gráfico (pedido do autor, 05/12/2026: facilita a tomada de dados): t e a
// grandeza do gráfico, com as casas da tabela; num quadro sem ponto, nada. A fonte tem LEIT_PX e diminui com o espaço
// livre do cabeçalho até 1/3 disso; abaixo, as coordenadas somem
const LEIT_PX = 14;
let leitW = -1;
/**
 * Mostra as coordenadas do ponto do quadro atual do objeto ativo no cabeçalho do gráfico (t e a grandeza do gráfico,
 * com as casas decimais da tabela); sem ponto nesse quadro (ou sem a grandeza nele), nada.
 * @param {{R: Array<object>}|undefined} at A curva do objeto ativo (só as linhas com a grandeza do gráfico).
 * @param {object|undefined} q A linha do quadro atual, se houver.
 */
function mostrarLeitura(at, q) {
  const el = $("plotLeit"), key = S.plotVar;
  let html = "";
  // as casas da tabela (nas grandezas sem escala, 4 algarismos significativos do maior valor da curva)
  if (q) html = `t = ${fmt(q.t, 4)} s · ${nomeHtml(key)} = ${fmt(q[key], casasDe(key, at.R, 1))} ${esc(unidadeGr(key))}`;
  if (el.dataset.html === html) return;
  el.innerHTML = html; el.dataset.html = html;
  ajustarLeitura();
}
/**
 * Ajusta a fonte das coordenadas ao espaço livre do cabeçalho: LEIT_PX quando cabem; senão, menor na proporção, até
 * LEIT_PX / 3; abaixo disso, somem.
 */
function ajustarLeitura() {
  const el = $("plotLeit");
  el.style.fontSize = ""; el.style.visibility = "";
  const disp = el.clientWidth;
  if (!el.innerHTML || !disp) return;
  let f = LEIT_PX;
  // a largura do texto acompanha a fonte quase na proporção; uma segunda volta acerta o que sobrar
  for (let i = 0; i < 2 && el.scrollWidth > disp; i++) {
    f *= 0.98 * disp / el.scrollWidth;
    if (f < LEIT_PX / 3) { el.style.visibility = "hidden"; return; }
    el.style.fontSize = f.toFixed(2) + "px";
  }
}
// o espaço livre muda com a janela do gráfico, o painel e a diagramação: só a largura importa
new ResizeObserver((es) => { const w = Math.round(es[0].contentRect.width); if (w !== leitW) { leitW = w; ajustarLeitura(); } }).observe($("plotLeit"));
/**
 * Vai ao quadro do ponto do gráfico mais perto (na horizontal) de um toque.
 * @param {number} clientX x do toque na tela.
 */
export function irAoPontoDoGrafico(clientX) {
  if (!plotMap) return;
  const r = $("plot").getBoundingClientRect(), x = clientX - r.left;
  let best = null, bd = Infinity;
  plotMap.R.forEach((q) => { const d = Math.abs(plotMap.X(q.t) - x); if (d < bd) { bd = d; best = q; } });
  if (best) { stopPlay(); show(best.i); }
}
// na tela cheia, o toque no gráfico é tratado pela janela (janela.js), que espera para distinguir o toque duplo
$("plot").addEventListener("click", (e) => { if (!document.body.classList.contains("pais-c")) irAoPontoDoGrafico(e.clientX); });

/**
 * Objetos escolhidos para copiar e exportar que têm pontos no intervalo, com as linhas de cada um.
 *
 * Como o diálogo de exportação do Tracker (pedido do autor, 23/11/2026), o usuário escolhe os objetos (S.expFora: os
 * que ficam de fora; um objeto novo entra sozinho) e as grandezas (S.expGr; o t vai sempre, sem opção de tirar: sem
 * ele a tabela perde sentido e rastreabilidade). Por padrão, todos os objetos e x, y: o CSV é o de antes.
 *
 * Mesma estrutura do Tracker, com as massas e as unidades antes. Com um objeto só, uma linha com o nome e t e as
 * grandezas. Com vários, como o Tracker exporta várias trilhas: a linha "#multi:", a linha dos nomes (cada nome seguido
 * de um separador por coluna) e t e as grandezas de cada objeto; o quadro em que um objeto não tem ponto fica com as
 * células vazias, como as grandezas que não existem num ponto (v e a nas pontas).
 * @returns {Array<{o: object, R: Array<object>}>} Objetos e linhas.
 */
const exportaveis = () => S.objs.filter((o) => !S.expFora.has(o.nome)).map((o) => ({ o, R: rows(o) })).filter((e) => e.R.length);
/**
 * Grandezas escolhidas para exportar, na ordem das colunas do Tracker (ao menos uma).
 * @returns {string[]} As grandezas.
 */
const grandezasExp = () => { const g = GRANDEZAS.filter((c) => S.expGr.includes(c)); return g.length ? g : ["x", "y"]; };
/**
 * Unidades das grandezas exportadas, agrupadas pela unidade, na ordem das colunas: "t em s · x e y em cm · v_{x} e v
 * em cm/s · θ em ° · ω em °/s".
 * @param {string[]} gs As grandezas.
 * @returns {string} A linha "unidades: …".
 */
function unidadesTxt(gs) {
  const por = new Map();
  const lista = (n) => n.length > 1 ? `${n.slice(0, -1).join(", ")} e ${n[n.length - 1]}` : n[0];
  for (const g of gs) { const un = unidadeGr(g); if (!por.has(un)) por.set(un, []); por.get(un).push(nomeTracker(g)); }
  return "unidades: " + ["t em s", ...[...por].map(([un, n]) => `${lista(n)} em ${un}`)].join(" · ");
}
/**
 * Unidade dos ângulos escolhida (decisão do autor, 28/11/2026: graus por padrão, ou radianos).
 * @returns {"°"|"rad"} A unidade.
 */
export const unidadeAng = () => S.angUnit === "rad" ? "rad" : "°";
/**
 * Casas decimais de cada grandeza exportada: os comprimentos com as da escala (mais 2), os pixels com 2; as outras com
 * 5 algarismos significativos do maior valor entre os objetos exportados.
 * @param {string[]} gs As grandezas.
 * @param {Array<{R: Array<object>}>} exp Objetos exportáveis.
 * @returns {Object<string, number>} Grandeza → casas decimais.
 */
function casasExp(gs, exp) {
  const R = exp.flatMap((e) => e.R);
  return Object.fromEntries(gs.map((g) => [g, casasDe(g, R, 2)]));
}
/**
 * Separador de colunas e formatação dos números de cada formato.
 * @param {"excel"|"intl"|"tsv"} kind Excel e Planilhas (; e vírgula decimal), internacional (, e ponto) ou tabulação.
 * @returns {{delim: string, num: function(number, number): string}} O separador e a função que formata um número.
 */
function formato(kind) {
  const delim = kind === "intl" ? "," : kind === "tsv" ? "\t" : ";";
  const dec = kind === "intl" ? "." : ",";
  return { delim, num: (v, d) => Number.isFinite(v) ? v.toFixed(d).replace(".", dec) : "" };
}
/**
 * Texto da massa para o cabeçalho: "(0,250 ± 0,001) kg", "250 g" ou "não informada".
 * @param {object} m A massa.
 * @param {function(number, number): string} num Formata um número.
 * @returns {string} O texto.
 */
function massaTxt(m, num) {
  const mv = parseNum(m.massa.val), ms = parseNum(m.massa.sig);
  const md = Math.max(decOf(m.massa.val), Number.isFinite(ms) ? decOf(m.massa.sig) : 0);
  return mv > 0 ? (ms >= 0 ? `(${num(mv, md)} ± ${num(ms, md)}) ${S.massUnit}` : `${num(mv, md)} ${S.massUnit}`) : "não informada";
}
/**
 * Texto de um centro de massa para o cabeçalho: as massas que o formam e a massa total ("massa A + massa B · massa
 * total 0,350 kg"), as massas iguais (todas sem valor) ou o aviso das que faltam.
 * @param {object} cm O centro de massa.
 * @param {function(number, number): string} num Formata um número.
 * @returns {string} O texto.
 */
function cmTxt(cm, num) {
  const s = sistemaCm(cm, S.objs), nomes = s.membros.map((m) => m.nome).join(" + ") || "nenhuma massa escolhida";
  const md = Math.max(0, ...s.membros.map((m) => decOf(m.massa.val)));
  return nomes + (s.faltam.length ? ` · ${avisoFaltam(s.faltam)}` : s.generica ? " · massas iguais (1 u.a. cada)" : s.pesos ? ` · massa total ${num(s.total, md)} ${S.massUnit}` : "");
}
/**
 * Linha de calibração do CSV, com o que o .trk do Tracker guarda no sistema de coordenadas da imagem
 * (ImageCoordSystem: xorigin, yorigin, angle, xscale): origem dos eixos em pixels da imagem (x para a direita e y para
 * baixo, a partir do canto de cima à esquerda), ângulo do eixo x no sentido anti-horário (em graus e em radianos, como
 * no .trk) e escala em pixels por unidade (sem escala, 1 px por u.a.).
 *
 * Pedido do autor em 21/11/2026, depois de comparar uma trajetória com a do Tracker: sem isso, era preciso adivinhar a
 * origem e o ângulo. Sem o separador de colunas na linha (no formato internacional, nenhuma vírgula), para as planilhas
 * e o Laboratório de Oscilações a lerem como texto.
 * @param {function(number, number): string} num Formata um número.
 * @returns {string} A linha "calibração: …".
 */
function calibracaoTxt(num) {
  const a = S.axes.ang || 0;
  return `calibração: origem x0 = ${num(S.axes.o.x, 2)} px · y0 = ${num(S.axes.o.y, 2)} px · ângulo ${num(a * 180 / Math.PI, 2)}° (${num(a, 6)} rad) · escala ${num(1 / unitPerPx(), 4)} px por ${unidade()}`;
}
/**
 * Linhas antes dos dados: massas (e o sistema de cada centro de massa exportado), unidades, calibração, "#multi:"
 * (vários objetos), nomes e, por último, a dos nomes das colunas. Com um objeto só, a primeira linha começa sempre por
 * "massa:" (o skiprows=4 da dica do Python); para um centro de massa, ela diz as massas que o formam e a total (antes
 * de 02/12/2026, exportar só um centro de massa dava erro: ele não tem valor de massa próprio).
 * @param {Array<object>} exp Objetos exportáveis.
 * @param {"excel"|"intl"|"tsv"} [kind="excel"] Formato.
 * @returns {string[]} As linhas.
 */
function cabecalho(exp, kind = "excel") {
  const { delim, num } = formato(kind), gs = grandezasExp(), nomes = gs.map(nomeTracker);
  if (exp.length === 1) {
    const o = exp[0].o;
    return [`massa: ${o.tipo === "cm" ? `${o.nome} = ${cmTxt(o, num)}` : massaTxt(o, num)}`, unidadesTxt(gs), calibracaoTxt(num), delim + o.nome, ["t", ...nomes].join(delim)];
  }
  const L = [];
  for (const { o } of exp) if (o.tipo === "massa") L.push(`${o.nome}: ${massaTxt(o, num)}`);
  // uma linha por centro de massa exportado, com as massas que o formam (só os exportados, como as massas)
  for (const { o } of exp) if (o.tipo === "cm") L.push(`${o.nome}: ${cmTxt(o, num)}`);
  L.push(unidadesTxt(gs), calibracaoTxt(num), "#multi:");
  // como o Tracker: cada nome seguido de um separador por coluna do objeto
  L.push(delim + exp.map((e) => e.o.nome + delim.repeat(gs.length)).join(""));
  L.push("t" + delim + exp.map(() => nomes.map((n) => n + delim).join("")).join(""));
  return L;
}
/**
 * Monta o texto da tabela para copiar ou exportar, com o cabeçalho e uma linha por quadro (tempo como no Tracker).
 * @param {"excel"|"intl"|"tsv"} kind Formato.
 * @returns {string} O texto, com fim de linha CRLF.
 */
function exportText(kind) {
  const exp = exportaveis(), { delim, num } = formato(kind);
  if (!exp.length) return "";
  const gs = grandezasExp(), casas = casasExp(gs, exp), lines = cabecalho(exp, kind);
  // células vazias onde a grandeza não existe (v e a nas pontas) ou o objeto não tem ponto
  const cels = (r) => gs.map((g) => r ? num(r[g], casas[g]) : "");
  if (exp.length === 1) exp[0].R.forEach((r) => lines.push([num(r.t, 6), ...cels(r)].join(delim)));
  else {
    const por = exp.map((e) => new Map(e.R.map((r) => [r.i, r])));
    const quadros = [...new Set(exp.flatMap((e) => e.R.map((r) => r.i)))].sort((a, b) => a - b);
    for (const i of quadros) lines.push([num(tempo(i), 6), ...por.flatMap((m) => cels(m.get(i)))].join(delim));
  }
  return lines.join("\r\n") + "\r\n";
}
/**
 * Nome-base do arquivo exportado: o do vídeo sem extensão e com só letras, números, "_" e "-" (até 60).
 * @returns {string} O nome-base.
 */
function baseName() { return S.isSample ? "exemplo" : S.file.name.replace(/\.[^.]+$/, "").replace(/[^\w\-]+/g, "_").slice(0, 60) || "video"; }
/**
 * Diz se há dados para copiar ou exportar (usado também pela gaveta ≡).
 * @returns {boolean} Há dados.
 */
export const temDados = () => S.frames.length > 0 && exportaveis().length > 0;
/**
 * Copia a tabela no formato escolhido no passo 7 (botão Copiar tabela e gaveta ≡); sem acesso à área de
 * transferência, mostra a tabela selecionada para copiar pelo menu do sistema.
 */
export function copiarTabela() {
  if (!temDados()) return;
  const txt = exportText(S.fmt === "intl" ? "intl" : "tsv"), fb = $("copyFallback");
  const fallback = () => { fb.hidden = false; fb.value = txt; fb.scrollIntoView({ block: "center" }); fb.focus(); fb.select(); toast("Selecionei a tabela: copie pelo menu do sistema."); };
  try { navigator.clipboard.writeText(txt).then(() => { fb.hidden = true; toast("Tabela copiada"); }, fallback); } catch { fallback(); }
}
$("copyTable").addEventListener("click", copiarTabela);
/**
 * Exporta o CSV (com a marca UTF-8 no começo no formato Excel, que só reconhece acentos e "±" com ela).
 * @param {"excel"|"intl"} [kind] Formato; sem ele, o escolhido no passo 7.
 * @returns {Promise<void>}
 */
export async function exportarCsv(kind) {
  if (!S.dl || !temDados()) return;
  kind = kind || (S.fmt === "intl" ? "intl" : "excel");
  const txt = exportText(kind);
  // o Excel só reconhece acentos e "±" num CSV com a marca UTF-8 no começo
  const data = kind === "excel" ? "﻿" + txt : txt;
  try {
    await S.dl.save({ filename: `${baseName()}_trajetoria.csv`, data });
    toast("Arquivo salvo");
  } catch (e) {
    const code = e && e.code;
    if (code === "declined") return;
    if (code === "rate_limited") { toast("Já há uma confirmação aberta. Responda a ela e tente de novo."); return; }
    toast("Não foi possível salvar o arquivo aqui. Use Copiar tabela.");
  }
}
$("exportCsv").addEventListener("click", () => exportarCsv());
$("exportGraf").addEventListener("click", () => exportarGrafico());
document.querySelectorAll("input[name=fmt]").forEach((r) => r.addEventListener("change", () => { S.fmt = r.value; persist(); }));
const NOME_FAMILIA = {
  pos: "posição", vel: "velocidade", acel: "aceleração", ang: "ângulos", rot: "rotação",
  mom: "momento", forca: "força resultante", ener: "energia e caminho", pix: "pixels",
};
// rótulo curto de cada família no botão do seletor do gráfico
const ROTULO_FAMILIA = { pos: "pos", vel: "vel", acel: "acel", ang: "âng", rot: "rot", mom: "mom", forca: "m·a", ener: "K, L", pix: "pix" };
/**
 * Primeira letra em maiúscula.
 * @param {string} s O texto.
 * @returns {string} O texto com a primeira letra maiúscula.
 */
const cap = (s) => s[0].toUpperCase() + s.slice(1);
// família num botão com menu (decisão do autor, 23/11/2026: os dois seletores lado a lado não cabiam numa linha ao
// lado da alça dos objetos nem no cabeçalho da janela do gráfico)
const famPop = criarPopup($("famBtn"), $("famLista"), "familia", () => {
  const f = familia(S.plotVar);
  $("famLista").querySelectorAll("[data-fam]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.fam === f)));
});
/**
 * Atualiza o seletor da grandeza do gráfico (decisão do autor, 23/11/2026: dois seletores): a família (posição,
 * velocidade, aceleração, ângulos, rotação, momento, força resultante, energia e caminho, pixels), num botão com menu,
 * e a grandeza dentro dela, em 2 a 4 botões que mudam com a família (x y r, vx vy v, px py p θp, K L…).
 */
export function renderSeletor() {
  const f = familia(S.plotVar), gs = FAMILIAS[f];
  const fb = $("famBtn");
  fb.innerHTML = `${ROTULO_FAMILIA[f]}${IC.abaixo}`;
  fb.setAttribute("aria-label", `Grandeza no gráfico: ${NOME_FAMILIA[f]}`);
  fb.disabled = !S.frames.length;
  const comp = $("plotComp");
  if ([...comp.children].map((b) => b.dataset.plot).join() !== gs.join())
    comp.innerHTML = gs.map((g) => `<button type="button" data-plot="${g}" aria-pressed="false">${nomeHtml(g)}</button>`).join("");
  for (const b of comp.children) {
    b.setAttribute("aria-pressed", String(b.dataset.plot === S.plotVar));
    b.setAttribute("aria-label", DESCRICAO[b.dataset.plot]);
  }
}
// listas com grupos e caixas de marcar (decisão do autor, 28/11/2026: botões em grade deixariam de caber à medida
// que entrarem grandezas novas, como as angulares): colunas da tabela, grandezas e objetos a exportar
/**
 * Um grupo da lista, com o título.
 * @param {string} titulo Título do grupo.
 * @param {string} corpo HTML dos itens.
 * @returns {string} HTML do grupo.
 */
const grupoLista = (titulo, corpo) => `<div class="cmp-grupo"><p class="cmp-g">${titulo}</p>${corpo}</div>`;
/**
 * Um item da lista: caixa de marcar, nome e, à direita, um detalhe em letra menor (unidade, "no gráfico"…).
 * @param {string} attr Atributo que identifica o item (data-g="vx", data-exp="2").
 * @param {string} nome HTML do nome.
 * @param {string} detalhe Texto à direita.
 * @param {boolean} marcado Caixa marcada.
 * @param {boolean} travado Caixa sem efeito (desativada).
 * @returns {string} HTML do item.
 */
const itemLista = (attr, nome, detalhe, marcado, travado) =>
  `<label class="cmp-item${travado && !marcado ? " off" : ""}"><input type="checkbox" ${attr}${marcado ? " checked" : ""}${travado ? " disabled" : ""}><span class="nm">${nome}</span>${detalhe ? `<small>${detalhe}</small>` : ""}</label>`;
/**
 * Lista das grandezas em grupos (posição, velocidade, aceleração e, com o tempo, Tempo antes), cada uma com a unidade.
 * @param {{marcada: function(string): boolean, travada: function(string): boolean, nota?: function(string): string, comTempo?: boolean}} op
 * Quais estão marcadas e quais não se mudam; uma nota opcional ao lado da unidade; e se o t entra (marcado e travado).
 * @returns {string} HTML da lista.
 */
function listaGrandezas(op) {
  let h = op.comTempo ? grupoLista("Tempo", itemLista('data-g="t"', "t", "s · vai sempre", true, true)) : "";
  for (const f of Object.keys(FAMILIAS)) {
    h += grupoLista(cap(NOME_FAMILIA[f]), FAMILIAS[f].map((g) => {
      const nota = op.nota ? op.nota(g) : "";
      return itemLista(`data-g="${g}"`, nomeHtml(g), esc(unidadeGr(g)) + (nota ? ` · ${nota}` : ""), op.marcada(g), op.travada(g));
    }).join(""));
  }
  return h;
}
/**
 * Monta a escolha das colunas da tabela: as grandezas em grupos com caixas; a do gráfico vem marcada e não se
 * desmarca; com 4 marcadas, as outras ficam sem efeito até o usuário tirar uma. As colunas n (quadro) e t estão sempre
 * na tabela.
 */
function montarColunas() {
  const vis = colunasVisiveis(), cheio = vis.length >= MAX_COLUNAS;
  $("colLista").innerHTML = `<p class="cmp-t">Colunas da tabela: n e t sempre, e até ${MAX_COLUNAS} destas (a do gráfico sempre entra).</p>`
    + listaGrandezas({ marcada: (g) => vis.includes(g), travada: (g) => g === S.plotVar || (!vis.includes(g) && cheio), nota: (g) => g === S.plotVar ? "no gráfico" : "" });
}
const colPop = criarPopup($("colBtn"), $("colLista"), "colunas", montarColunas);
/**
 * Atualiza o botão "colunas" (ligado só com vídeo) e, aberta, a escolha das colunas.
 */
function renderColunas() {
  $("colBtn").disabled = !S.frames.length;
  if (colPop.aberta()) montarColunas();
}
$("colBtn").innerHTML = `colunas${IC.abaixo}`;
$("colLista").addEventListener("change", (e) => {
  const c = e.target.dataset.g; if (!c) return;
  if (colunasVisiveis().includes(c)) S.colunas = S.colunas.filter((x) => x !== c);
  else S.colunas = [...S.colunas.filter((x) => x !== c), c];
  persist(); renderData();
});
/**
 * Monta a escolha das grandezas a exportar: o t marcado e travado (vai sempre) e as grandezas em grupos.
 */
function montarExpGr() {
  const gs = grandezasExp(), so = gs.length === 1;
  $("expGrLista").innerHTML = `<p class="cmp-t">O t vai sempre; escolha ao menos uma grandeza além dele.</p>`
    + listaGrandezas({ comTempo: true, marcada: (g) => gs.includes(g), travada: (g) => so && gs.includes(g) });
}
/**
 * Objetos com pontos no intervalo (só eles podem ser exportados).
 * @returns {Array<object>} Os objetos.
 */
const comPontos = () => S.frames.length ? S.objs.filter((o) => rows(o).length > 0) : [];
/**
 * Monta a escolha dos objetos a exportar: um por linha, com a bolinha na cor dele; os sem pontos no intervalo ficam
 * sem efeito.
 */
function montarExpObj() {
  const com = new Set(comPontos());
  $("expObjLista").innerHTML = `<p class="cmp-t">Por padrão, todos os objetos com pontos vão para o arquivo.</p>`
    + (S.objs.length ? S.objs.map((o, i) => {
      const tem = com.has(o);
      return itemLista(`data-exp="${i}"`, `<i class="dot" style="background:${o.cor}"></i>${esc(o.nome)}`, tem ? "" : "sem pontos", tem && !S.expFora.has(o.nome), !tem);
    }).join("") : `<p class="cmp-vazio">Não há objetos.</p>`);
}
const expGrPop = criarPopup($("expGrBtn"), $("expGrLista"), "exp-grandezas", montarExpGr);
const expObjPop = criarPopup($("expObjBtn"), $("expObjLista"), "exp-objetos", montarExpObj);
/**
 * Atualiza os dois botões da exportação com o resumo do que está escolhido ("t, x, y"; "todos os objetos") e, abertas,
 * as listas.
 */
function renderExport() {
  const on = S.frames.length > 0, gs = grandezasExp();
  $("expGrBtn").innerHTML = `<span class="rs">${gs.length <= 4 ? ["t", ...gs.map(nomeHtml)].join(", ") : `t + ${gs.length} grandezas`}</span>${IC.abaixo}`;
  const com = comPontos(), vao = com.filter((o) => !S.expFora.has(o.nome));
  const resumo = !com.length ? "nenhum objeto com pontos" : vao.length === com.length ? (com.length === 1 ? esc(com[0].nome) : "todos os objetos")
    : !vao.length ? "nenhum objeto" : vao.length <= 2 ? vao.map((o) => esc(o.nome)).join(", ") : `${vao.length} de ${com.length} objetos`;
  $("expObjBtn").innerHTML = `<span class="rs">${resumo}</span>${IC.abaixo}`;
  $("expGrBtn").disabled = $("expObjBtn").disabled = !on;
  if (expGrPop.aberta()) montarExpGr();
  if (expObjPop.aberta()) montarExpObj();
}
$("expObjLista").addEventListener("change", (e) => {
  const o = S.objs[Number(e.target.dataset.exp)]; if (!o) return;
  if (S.expFora.has(o.nome)) S.expFora.delete(o.nome); else S.expFora.add(o.nome);
  persist(); renderData();
});
$("expGrLista").addEventListener("change", (e) => {
  const g = e.target.dataset.g; if (!g || g === "t") return;
  const gs = grandezasExp();
  // ao menos uma grandeza além do t (a última vem travada; isto é só uma garantia)
  if (gs.includes(g)) { if (gs.length === 1) { renderExport(); return; } S.expGr = gs.filter((x) => x !== g); }
  else S.expGr = [...gs, g];
  persist(); renderData();
});
// a componente escolhe dentro da família
$("plotComp").addEventListener("click", (e) => {
  const b = e.target.closest("[data-plot]"); if (!b) return;
  S.plotVar = b.dataset.plot; persist(); renderPanels();
});
// trocar a família mantém a componente (de vx para ax; numa família menor, a última dela)
$("famLista").addEventListener("click", (e) => {
  const b = e.target.closest("[data-fam]"); if (!b) return;
  const j = Math.max(0, FAMILIAS[familia(S.plotVar)].indexOf(S.plotVar)), gs = FAMILIAS[b.dataset.fam];
  S.plotVar = gs[Math.min(j, gs.length - 1)];
  famPop.fechar(); persist(); renderPanels();
});
