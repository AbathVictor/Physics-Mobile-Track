// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * @file Dados: tabela t, x, y e gráfico do objeto ativo (como no Tracker, uma tabela por objeto); copiar tabela e
 * exportar CSV com todos os objetos, no formato do Tracker (formatos Excel e internacional), com as linhas de massas,
 * unidades e calibração antes dos dados.
 */

import { dtMedio, inInterval, persist, phys, tempo, unidade, unitPerPx } from "./analise.js";
import { ANGULARES, DESCRICAO, FAMILIAS, GRANDEZAS, cinematica, ehDefinida, erroDefinida, familia, nomeHtml, nomeTexto, nomeTracker, pontosPrecisos, unidadeDe, usaMassa } from "./cinematica.js";
import { atualizarDefinidas, calcular } from "./definidas.js";
import { IC } from "./icones.js";
import { criarPopup } from "./popup.js";
import { decOf } from "./desenho.js";
import { S } from "./estado.js";
import { show, stopPlay } from "./navegacao.js";
import { situacaoCm } from "./massas.js";
import { avisoFaltam, massasDe, objAtivo, pontosDe, sistemaCm } from "./objetos.js";
import { renderPanels } from "./paineis.js";
import { $, casasPara, esc, fmt, fmtCurto, parseNum, rotulosEscala, toast } from "./util.js";
import { massasVetor } from "./vetores.js";

// aviso da tabela e do gráfico sem objeto nenhum (a última massa pode ser excluída desde 22/11/2026)
const SEM_OBJETOS = "Não há massas. Crie uma em + massa.";
/**
 * Linhas de um objeto dentro do intervalo de análise: quadro, tempo (como no Tracker, analise.js) e as grandezas
 * cinemáticas em unidades físicas (lineares e angulares, cinematica.js; NaN onde falta um vizinho), com os ângulos na
 * unidade escolhida (S.angUnit: graus, o padrão, ou radianos). O passo das derivadas é o "a cada" da marcação, como o
 * step size do clipe do Tracker. A massa das grandezas da massa (momento, força, energia) é a do "× massa" dos vetores
 * (massasVetor: a informada; sem nenhuma informada, 1 u.a. para cada; num centro de massa, a total). As grandezas
 * definidas pelo usuário (definidas.js; chave "d_" + nome) são calculadas antes da troca para graus: nas expressões,
 * os ângulos estão sempre em radianos, como no Tracker; step e frame, como no Tracker, são o passo e o quadro.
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
  const graus = S.angUnit !== "rad", prep = atualizarDefinidas(S.defs), M = massasVetor(S.objs).get(o);
  return [...cinematica(pos, S.every, dtMedio(), M)].map(([i, q]) => {
    const t = tempo(i);
    if (prep.ordem.length) {
      const d = calcular(prep, { ...q, t, m: M > 0 ? M : NaN, step: (i - S.start) / S.every, frame: i });
      for (const n in d) q["d_" + n] = d[n];
    }
    if (graus) for (const g of ANGULARES) q[g] *= 180 / Math.PI;
    return { i, t, ...q };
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
 * Casas decimais de uma grandeza. No automático (S.algs 0): as das posições para os comprimentos (x, y, r e L),
 * conforme a escala; `extra` para os pixels; nas outras, as que dão 3 + `extra` algarismos significativos ao maior
 * valor (em módulo) da lista. Com os algarismos escolhidos (fase 11), as que dão esse número ao maior valor, em todas,
 * só na tabela e no gráfico: o CSV e o Copiar ficam sempre no automático (decisão do autor, 21/12/2026).
 * @param {string} g A grandeza.
 * @param {Array<object>} R As linhas que entram na conta.
 * @param {number} extra Casas a mais no automático (1 na tabela e no gráfico, 2 no CSV).
 * @param {boolean} [auto] Sempre o automático, sem os algarismos escolhidos (CSV e Copiar).
 * @returns {number} Casas decimais.
 */
function casasDe(g, R, extra, auto = false) {
  const m = Math.max(0, ...R.map((q) => Math.abs(q[g])).filter(Number.isFinite));
  if (S.algs && !auto) return casasPara(m, S.algs);
  if (familia(g) === "pos" || g === "L") return posDec(extra);
  if (familia(g) === "pix") return extra;
  // até 20 casas: um valor muito pequeno (uma grandeza definida em 1e−9) não vira zero; na tela, ele vai para a forma
  // curta (fmtCurto), e no CSV sai com os algarismos dele (antes, o limite era 6 na tabela e 8 no CSV)
  return m > 0 ? Math.max(0, Math.min(20, 2 + extra - Math.floor(Math.log10(m)))) : 1 + extra;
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
 * Nome com a unidade entre parênteses, "E (J)", ou só o nome, se a grandeza não tiver unidade (uma definida pelo
 * usuário sem unidade).
 * @param {string} nome O nome (texto ou HTML).
 * @param {string} un A unidade (já pronta para onde vai: texto ou HTML).
 * @returns {string} O rótulo.
 */
export const comUnidade = (nome, un) => un ? `${nome} (${un})` : nome;
/**
 * Tira das escolhas (gráfico, tabela, exportar e imagem do gráfico) as grandezas que deixaram de existir (uma
 * grandeza definida excluída): o gráfico volta a y e o eixo horizontal, a t.
 */
export function conferirEscolhas() {
  atualizarDefinidas(S.defs);
  const ok = (g) => GRANDEZAS.includes(g);
  if (!ok(S.plotVar)) S.plotVar = "y";
  if (S.plotX !== "t" && !ok(S.plotX)) S.plotX = "t";
  S.colunas = S.colunas.filter(ok);
  S.expGr = S.expGr.filter(ok); if (!S.expGr.length) S.expGr = ["x", "y"];
  S.gf.ys = S.gf.ys.filter(ok);
  if (S.gf.x && S.gf.x !== "t" && !ok(S.gf.x)) S.gf.x = "";
}
/**
 * Atualiza a tabela e o gráfico do objeto ativo, o aviso de pontos fora do intervalo, a situação do centro de
 * massa, os botões de copiar e exportar e a dica do Python (skiprows); avisa a coluna das etapas (evento va:paineis).
 */
export function renderData() {
  conferirEscolhas();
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
    + gr.map((c) => `<th data-c="${c}">${comUnidade(nomeHtml(c), esc(unidadeGr(c)))}</th>`).join("") + "</tr></thead>";
  const cel = (q, c) => `<td data-c="${c}">${Number.isFinite(q[c]) ? fmtCurto(q[c], casas[c]) : ""}</td>`;
  const body = R.map((r) => `<tr data-i="${r.i}"${r.i === S.cur ? ' class="cur"' : ""}><td data-c="n">${r.i}</td><td data-c="t">${fmt(r.t, 4)}</td>${gr.map((c) => cel(r, c)).join("")}</tr>`).join("");
  $("table").innerHTML = head + `<tbody>${body || `<tr><td colspan="${gr.length + 2}" style="text-align:center;cursor:default">${esc(vazio)}</td></tr>`}</tbody>`;
  renderColunas();
  // copiar e exportar levam os objetos e as grandezas escolhidos (renderExport), com o t sempre
  renderExport();
  renderGf();
  const exp = S.frames.length ? exportaveis() : [];
  $("copyTable").disabled = !exp.length;
  $("exportCsv").disabled = !exp.length || !S.dl;
  $("exportGraf").disabled = !S.dl || !S.frames.length || !temGrafico();
  // saída (fase 11, saida.js): a imagem e o vídeo com as marcas (o vídeo exige o codificador do WebCodecs)
  $("exportImg").disabled = !S.frames.length || S.tracking;
  $("exportVid").disabled = !S.frames.length || S.tracking;
  $("exportVid").hidden = typeof VideoEncoder !== "function";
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
 * Valor de uma grandeza numa linha, com o tempo ("t") entre elas (o eixo horizontal pode ser t ou uma grandeza).
 * @param {object} q A linha (rows).
 * @param {string} g "t" ou uma grandeza de GRANDEZAS.
 * @returns {number} O valor.
 */
export const valor = (q, g) => g === "t" ? q.t : q[g];
/**
 * Nome e unidade de um eixo do gráfico em texto simples: "t (s)", "vx (cm/s)".
 * @param {string} g "t" ou uma grandeza.
 * @returns {string} O rótulo.
 */
const rotuloEixo = (g) => g === "t" ? "t (s)" : comUnidade(nomeTexto(g), unidadeGr(g));
/**
 * Curvas do gráfico: o objeto ativo e os objetos comparados com ele (S.comparar, comparar.js), na ordem da lista
 * dos objetos, com o ativo por último (desenhado por cima).
 * @returns {Array<{o: object, R: Array<object>, ativo: boolean, n: number}>} Cada objeto com as linhas que têm as
 * grandezas dos dois eixos e quantos pontos ele tem (com ou sem elas).
 */
function curvas() {
  return S.frames.length ? curvasDe(objsDoGrafico(), S.plotVar, S.plotX) : [];
}
/**
 * Objetos do gráfico da tela: os comparados, na ordem da lista dos objetos, e o ativo por último.
 * @returns {Array<object>} Os objetos.
 */
function objsDoGrafico() {
  const a = objAtivo();
  return [...S.objs.filter((o) => o !== a && S.comparar.has(o.nome)), ...(a ? [a] : [])];
}
/**
 * Curvas de uma lista de objetos para duas grandezas (o gráfico da tela e as imagens exportadas).
 * @param {Array<object>} objs Os objetos, na ordem de desenho.
 * @param {string} key Grandeza do eixo vertical.
 * @param {string} xk Grandeza do eixo horizontal ("t" ou uma de GRANDEZAS).
 * @returns {Array<{o: object, R: Array<object>, ativo: boolean, n: number}>} Cada objeto com as linhas que têm as
 * duas grandezas e quantos pontos ele tem.
 */
function curvasDe(objs, key, xk) {
  const a = objAtivo();
  return objs.map((o) => {
    const T = rows(o);
    return { o, R: T.filter((q) => Number.isFinite(q[key]) && Number.isFinite(valor(q, xk))), ativo: o === a, n: T.length };
  });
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
  // há pontos, mas a grandeza de um dos eixos não existe em nenhum (derivada primeira com menos de 3 pontos seguidos;
  // segunda, 5); a mais exigente dos dois eixos dá o aviso
  const eixos = S.plotX === "t" ? [S.plotVar] : [S.plotVar, S.plotX];
  const gp = eixos.reduce((a, b) => pontosPrecisos(b) > pontosPrecisos(a) ? b : a);
  const precisa = pontosPrecisos(gp), semVizinhos = todas.some((s) => s.n) && precisa > 1;
  // sem a massa do objeto ativo (só parte das massas informada), as grandezas da massa não existem
  const gm = eixos.find((x) => usaMassa(x));
  const semMassa = o && gm && !(massasVetor(S.objs).get(o) > 0);
  const desc = DESCRICAO[semMassa ? gm : gp];
  // uma grandeza definida com erro na expressão, ou sem valor em nenhum ponto (um parâmetro que não existe mais…)
  const ge = eixos.find((x) => erroDefinida(x)), gd = eixos.find((x) => ehDefinida(x));
  $("plotEmpty").textContent = !o ? SEM_OBJETOS : sc && sc.bad ? "O centro de massa ainda não tem posições."
    : ge ? `${nomeTexto(ge)}: ${erroDefinida(ge)} (passo 5, Definir).`
    : semMassa ? `${cap(desc)}: precisa do valor ${o.tipo === "cm" ? "de todas as massas do sistema" : `da ${o.nome}`} (passo 5).`
    : semVizinhos ? `${cap(desc)}: precisa de ${precisa} pontos seguidos (a cada ${S.every} quadro${S.every > 1 ? "s" : ""}, como na marcação).`
    : gd && todas.some((s) => s.n) ? `${nomeTexto(gd)}: sem valor nos pontos marcados (confira a definição no passo 5, Definir).`
    : "Os pontos marcados aparecem aqui.";
  plotMap = null;
  // quadro que o gráfico mostra como o atual (anel âmbar); os testes conferem que acompanha o vídeo no play
  S.graficoNoQuadro = S.cur;
  S.graficoCurvas = vis.map((s) => s.o.nome);
  const at = vis.find((s) => s.ativo), cq = at && at.R.find((q) => q.i === S.cur);
  mostrarLeitura(at, cq);
  S.graficoEixo = rotuloEixo(S.plotVar); S.graficoEixoX = rotuloEixo(S.plotX);
  if (!vis.length) { posicionarEixos(r.width, r.height, margens(g, vis, false)); return; }
  const d = desenharCurvas(g, r.width, r.height, vis, todas.length > 1, S.cur, cq, { rotulos: false });
  posicionarEixos(r.width, r.height, d.m);
  plotMap = d;
}
/**
 * Margens da área das curvas: à esquerda, os números e o nome do eixo vertical; embaixo, os números do horizontal;
 * à direita, com várias curvas, os nomes nas pontas.
 * @param {CanvasRenderingContext2D} g O contexto (mede os nomes).
 * @param {Array<{o: object}>} vis As curvas com pontos.
 * @param {boolean} comp Há objetos comparados.
 * @returns {{L: number, Tm: number, B: number, Rm: number}} As margens.
 */
function margens(g, vis, comp) {
  const nomeCurto = (x) => x.tipo === "massa" ? x.letra : x.nome;
  g.font = "500 10px " + getComputedStyle(document.documentElement).getPropertyValue("--font-mono").trim();
  return { L: 58, Tm: 10, B: 26, Rm: comp ? 14 + Math.max(...vis.map((s) => g.measureText(nomeCurto(s.o)).width)) : 10 };
}
/**
 * Casas decimais dos números de uma escala com esse passo (0 para passos de 1 ou mais).
 * @param {number} p O passo.
 * @returns {number} Casas decimais.
 */
const casasPasso = (p) => Math.max(0, -Math.floor(Math.log10(p) + 1e-9));
/**
 * Valores das marcas de uma escala, de a até b, no passo p (o zero exato, sem o resto da soma). Cada marca é contada
 * pelo índice, não somando o passo: com números grandes e um passo abaixo da precisão deles, a soma não andaria e o
 * laço não terminaria (o aplicativo travava); no máximo 100 marcas.
 * @param {number} a Início.
 * @param {number} b Fim.
 * @param {number} p O passo.
 * @returns {number[]} Os valores.
 */
function marcas(a, b, p) {
  const v = [], j0 = Math.ceil(a / p);
  if (!Number.isFinite(j0) || !(p > 0)) return v;
  for (let j = j0; j - j0 < 100; j++) { const x = j * p; if (x > b + 1e-12) break; v.push(Math.abs(x) < p * 1e-6 ? 0 : x); }
  return v;
}
/**
 * Diz se uma faixa de valores é estreita demais para virar escala: abaixo de 1e−12, ou abaixo da precisão dos números
 * (1 milionésimo de bilionésimo do maior deles; por exemplo, 1 000 000 com erro só no último algarismo).
 * @param {number} a Mínimo.
 * @param {number} b Máximo.
 * @returns {boolean} Se é estreita demais (a escala abre uma folga em volta).
 */
const faixaNula = (a, b) => b - a < Math.max(1e-12, 1e-9 * Math.max(Math.abs(a), Math.abs(b)));
/**
 * Escala vertical de um gráfico: a faixa dos valores com 8% de folga, as marcas e os números delas (os com mais de 6
 * algarismos na forma curta, 4·10⁶: rotulosEscala).
 * @param {number[]} ys Os valores do eixo vertical.
 * @returns {{ymin: number, ymax: number, marcas: number[], rotulos: string[]}} A escala.
 */
function escalaY(ys) {
  let ymin = Math.min(...ys), ymax = Math.max(...ys);
  if (faixaNula(ymin, ymax)) { const pad = Math.abs(ymin) * 0.1 || 1; ymin -= pad; ymax += pad; }
  const py = (ymax - ymin) * 0.08; ymin -= py; ymax += py;
  const p = niceStep((ymax - ymin) / 4), mv = marcas(ymin, ymax, p);
  return { ymin, ymax, marcas: mv, rotulos: rotulosEscala(mv, p, casasPasso(p)) };
}
/**
 * Margem da esquerda que cabe os números da escala vertical à direita do botão do nome do eixo (24 px de altura, de
 * pé, centrado a 13 px da borda): no mínimo os 58 px de sempre.
 * @param {CanvasRenderingContext2D} g O contexto (mede os números).
 * @param {string[]} rotulos Os números da escala.
 * @returns {number} A margem, em px.
 */
function margemEsq(g, rotulos) {
  g.font = "10px " + getComputedStyle(document.documentElement).getPropertyValue("--font-mono").trim();
  return Math.max(58, Math.ceil(32 + Math.max(0, ...rotulos.map((s) => g.measureText(s).width))));
}
/**
 * Põe os botões dos nomes dos eixos (que escolhem a grandeza de cada eixo) onde o desenho põe os nomes: o vertical
 * de pé, no meio da margem esquerda; o horizontal no canto de baixo à direita da área das curvas.
 * @param {number} largura Largura do gráfico.
 * @param {number} altura Altura do gráfico.
 * @param {{L: number, Tm: number, B: number, Rm: number}} m As margens.
 */
function posicionarEixos(largura, altura, m) {
  const ex = $("eixoX"), ey = $("eixoY"), on = S.frames.length > 0;
  ex.hidden = ey.hidden = !on;
  if (!on) return;
  const H = altura - m.Tm - m.B;
  ex.innerHTML = `<span>${S.plotX === "t" ? "t (s)" : comUnidade(nomeHtml(S.plotX), esc(unidadeGr(S.plotX)))}</span>${IC.abaixo}`;
  ey.innerHTML = `<span>${comUnidade(nomeHtml(S.plotVar), esc(unidadeGr(S.plotVar)))}</span>${IC.abaixo}`;
  ex.setAttribute("aria-label", `Eixo horizontal: ${S.plotX === "t" ? "tempo" : DESCRICAO[S.plotX]}. Tocar para trocar`);
  ey.setAttribute("aria-label", `Eixo vertical: ${DESCRICAO[S.plotVar]}. Tocar para trocar`);
  ex.style.left = (largura - m.Rm) + "px"; ex.style.top = (m.Tm + H - 2) + "px";
  ey.style.left = "13px"; ey.style.top = (m.Tm + H / 2) + "px";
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
 * @param {{key?: string, xk?: string, rotulos?: boolean, rotuloX?: boolean, xr?: number[], mvis?: Array<object>, L?: number}} [op]
 * Grandezas dos eixos (as do gráfico da tela, sem elas); desenhar os nomes dos eixos (rotulos; na tela, são botões
 * por cima: posicionarEixos) e o do horizontal (rotuloX); a faixa do eixo horizontal (xr: a mesma em todos os
 * gráficos empilhados de uma imagem), as curvas que dão a margem da direita (mvis) e a margem da esquerda (L; sem ela,
 * a que os números da escala vertical pedem).
 * @returns {{R: Array<object>, X: function(number): number, Y: function(number): number, xk: string, key: string,
 * m: object}} Os pontos, as escalas dos dois eixos, as grandezas e as margens.
 */
function desenharCurvas(g, largura, altura, vis, comp, atual, cq, op = {}) {
  const r = { width: largura, height: altura };
  const cs = getComputedStyle(document.documentElement), tok = (n) => cs.getPropertyValue(n).trim();
  // pontos na cor do objeto, com contorno fino (escuro no tema claro, claro no escuro); os futuros (depois do
  // quadro atual) na cor de borda (com várias curvas, na cor do objeto, apagada); o ponto do quadro atual do ativo
  // com um anel âmbar (o indicador do quadro atual)
  const ink = tok("--ink-soft"), grid = tok("--grid"), cinza = tok("--line"), edge = tok("--ov-edge"), hi = tok("--amber"), escuro = tok("--ov-dark");
  // eixo horizontal: o tempo ou outra grandeza (pedido do autor, 05/12/2026: y × x, v × x…); a linha de cada curva
  // liga os pontos na ordem dos quadros, e a trajetória sai certa mesmo quando volta
  const key = op.key || S.plotVar, xk = op.xk || S.plotX, rotulos = op.rotulos !== false;
  const R = vis.flatMap((s) => s.R), ys = R.map((q) => q[key]), ts = R.map((q) => valor(q, xk));
  let [tmin, tmax] = op.xr || [Math.min(...ts), Math.max(...ts)];
  if (tmax - tmin < 1e-9 || faixaNula(tmin, tmax)) { const pad = Math.abs(tmin) * 0.1 || 0.5; tmin -= pad; tmax += pad; }
  const ey = escalaY(ys), { ymin, ymax } = ey;
  // uma grandeza (não o tempo) no eixo horizontal ganha a mesma folga do vertical; sem forçar a mesma escala nos dois
  // eixos (decisão do autor, como o Tracker)
  if (xk !== "t") { const px = (tmax - tmin) * 0.06; tmin -= px; tmax += px; }
  const nomeCurto = (x) => x.tipo === "massa" ? x.letra : x.nome;
  // com várias curvas, a margem da direita abre espaço para os nomes nas pontas
  const m = margens(g, op.mvis || vis, comp);
  // a margem da esquerda cresce com os números da escala vertical (não passam por baixo do botão do nome do eixo); na
  // imagem empilhada, vem a maior de todos os gráficos (op.L), para o eixo horizontal ficar alinhado
  m.L = op.L || margemEsq(g, ey.rotulos);
  const { L, Tm, Rm } = m, W = r.width - L - Rm, H = r.height - Tm - m.B;
  const X = (t) => L + (t - tmin) / (tmax - tmin) * W, Y = (v) => Tm + (1 - (v - ymin) / (ymax - ymin)) * H;
  g.font = "10px " + tok("--font-mono"); g.lineWidth = 1;
  g.strokeStyle = grid; g.fillStyle = ink; g.textAlign = "right"; g.textBaseline = "middle";
  ey.marcas.forEach((v, j) => { g.beginPath(); g.moveTo(L, Y(v)); g.lineTo(L + W, Y(v)); g.stroke(); g.fillText(ey.rotulos[j], L - 5, Y(v)); });
  g.textAlign = "center"; g.textBaseline = "top";
  const ts0 = niceStep((tmax - tmin) / 5), mt = marcas(tmin, tmax, ts0), rt = rotulosEscala(mt, ts0, casasPasso(ts0));
  mt.forEach((v, j) => { g.beginPath(); g.moveTo(X(v), Tm); g.lineTo(X(v), Tm + H); g.stroke(); g.fillText(rt[j], X(v), Tm + H + 4); });
  if (rotulos) {
    g.save(); g.translate(13, Tm + H / 2); g.rotate(-Math.PI / 2); g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(rotuloEixo(key), 0, 0); g.restore();
    if (op.rotuloX !== false) { g.textAlign = "right"; g.textBaseline = "bottom"; g.fillText(rotuloEixo(xk), L + W, Tm + H - 2); }
  }
  const XQ = (q) => X(valor(q, xk));
  const linha = (Q, c, a, w) => { if (Q.length < 2) return; g.strokeStyle = c; g.lineWidth = w; g.globalAlpha = a; g.beginPath(); Q.forEach((q, j) => { j ? g.lineTo(XQ(q), Y(q[key])) : g.moveTo(XQ(q), Y(q[key])); }); g.stroke(); g.globalAlpha = 1; };
  // os comparados primeiro; o ativo por cima, com a linha mais grossa
  for (const s of vis) {
    const cor = s.o.cor, w = !comp ? 1.2 : s.ativo ? 1.6 : 1.1, rp = s.ativo ? 2.4 : 2;
    const passados = s.R.filter((q) => q.i <= atual), futuros = s.R.filter((q) => q.i >= atual);
    if (comp) linha(futuros, cor, 0.25, w); else linha(futuros, cinza, 1, w);
    linha(passados, cor, comp ? 0.75 : 0.6, w);
    for (const q of s.R) {
      const futuro = q.i > atual;
      g.globalAlpha = comp && futuro ? 0.3 : 1;
      g.fillStyle = edge; g.beginPath(); g.arc(XQ(q), Y(q[key]), rp + 1, 0, 2 * Math.PI); g.fill();
      g.fillStyle = futuro && !comp ? cinza : cor; g.beginPath(); g.arc(XQ(q), Y(q[key]), rp, 0, 2 * Math.PI); g.fill();
    }
    g.globalAlpha = 1;
  }
  // nome de cada curva na ponta direita, numa etiqueta escura (como as do vídeo), sem sobrepor as outras
  if (comp) {
    const et = vis.map((s) => { const q = s.R[s.R.length - 1]; return { s, x: XQ(q) + 6, y: Y(q[key]) }; }).sort((a, b) => a.y - b.y);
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
    g.lineWidth = 4.5; g.strokeStyle = edge; g.beginPath(); g.arc(XQ(cq), Y(cq[key]), 6, 0, 2 * Math.PI); g.stroke();
    g.lineWidth = 2.5; g.strokeStyle = hi; g.stroke();
  }
  return { R, X, Y, xk, key, m };
}
// imagem do gráfico (pedido do autor, 05/12/2026; personalizada na etapa E3, decisões do autor no mesmo dia): as
// grandezas do eixo vertical (uma ou várias, até IMG_MAX_Y), a do horizontal e os objetos; vazio é "como na tela".
// Com várias grandezas, todas empilhadas numa imagem, com o mesmo eixo horizontal, ou um arquivo por grandeza
const IMG_W = 640, IMG_H = 400, IMG_K = 3, IMG_TIT = 26, IMG_PAINEL = 230, IMG_MAX_Y = 6;
/**
 * Grandezas do eixo vertical da imagem: as escolhidas, na ordem das colunas do Tracker, ou a do gráfico da tela.
 * @returns {string[]} As grandezas.
 */
const gfYs = () => { const g = GRANDEZAS.filter((c) => S.gf.ys.includes(c)); return g.length ? g : [S.plotVar]; };
/**
 * Grandeza do eixo horizontal da imagem: a escolhida ou a do gráfico da tela.
 * @returns {string} "t" ou uma grandeza.
 */
const gfX = () => S.gf.x || S.plotX;
/**
 * Objetos da imagem: os escolhidos (o ativo por último, desenhado por cima) ou os do gráfico da tela.
 * @returns {Array<object>} Os objetos.
 */
function gfObjs() {
  if (!S.gf.objs) return objsDoGrafico();
  const a = objAtivo(), es = S.objs.filter((o) => S.gf.objs.includes(o.nome));
  // os escolhidos foram todos excluídos: volta a seguir a tela
  if (!es.length) return objsDoGrafico();
  return [...es.filter((o) => o !== a), ...es.filter((o) => o === a)];
}
/**
 * Os gráficos da imagem: um por grandeza do eixo vertical, com as curvas que têm pontos.
 * @returns {Array<{key: string, vis: Array<object>}>} Os gráficos (também os sem pontos).
 */
const gfPaineis = () => { const objs = gfObjs(), xk = gfX(); return gfYs().map((key) => ({ key, vis: curvasDe(objs, key, xk).filter((c) => c.R.length) })); };
/**
 * Diz se há o que exportar como imagem (algum gráfico da escolha com pontos).
 * @returns {boolean} Há pontos.
 */
export const temGrafico = () => S.frames.length > 0 && gfPaineis().some((p) => p.vis.length);
/**
 * Desenha uma imagem PNG com um ou mais gráficos empilhados, com o mesmo eixo horizontal (a faixa de todos os pontos
 * e as mesmas margens), no tema claro (para relatórios e impressão; o da tela volta em seguida), todos os pontos como
 * passados e sem o anel do quadro atual, e um título com os objetos (o ativo primeiro) e as grandezas. Um gráfico:
 * 1920 × 1200 px; cada um a mais, 690 px de altura.
 * @param {Array<{key: string, vis: Array<object>}>} paineis Os gráficos, de cima para baixo.
 * @param {string} xk Grandeza do eixo horizontal.
 * @param {boolean} comp Mais de um objeto (os nomes vão às pontas das curvas).
 * @returns {Promise<Blob|null>} A imagem.
 */
async function imagemGrafico(paineis, xk, comp) {
  const n = paineis.length, alt = n === 1 ? IMG_H : IMG_TIT + n * IMG_PAINEL, todas = paineis.flatMap((p) => p.vis);
  const xs = todas.flatMap((c) => c.R.map((q) => valor(q, xk))), xr = [Math.min(...xs), Math.max(...xs)];
  const mvis = [...new Map(todas.map((c) => [c.o, c])).values()];
  const html = document.documentElement, antes = html.dataset.theme;
  html.dataset.theme = "light";
  const c = document.createElement("canvas"), g = c.getContext("2d");
  c.width = IMG_W * IMG_K; c.height = alt * IMG_K;
  try {
    g.setTransform(IMG_K, 0, 0, IMG_K, 0, 0);
    const cs = getComputedStyle(html), tok = (v) => cs.getPropertyValue(v).trim();
    g.fillStyle = tok("--surface"); g.fillRect(0, 0, IMG_W, alt);
    const nomes = [...mvis].sort((a, b) => b.ativo - a.ativo).map((v) => v.o.nome).join(", ");
    const grs = n === 1 ? DESCRICAO[paineis[0].key] : paineis.map((p) => nomeTexto(p.key)).join(", ");
    const titulo = `${nomes} · ${grs}${xk === "t" ? "" : ` × ${n === 1 ? DESCRICAO[xk] : nomeTexto(xk)}`}`;
    g.font = "600 12px " + tok("--font-ui"); g.fillStyle = tok("--ink"); g.textAlign = "left"; g.textBaseline = "middle";
    g.fillText(titulo, 12, 14);
    // a mesma margem da esquerda em todos (a maior), para o eixo horizontal ficar alinhado
    const L = Math.max(...paineis.map((p) => margemEsq(g, escalaY(p.vis.flatMap((c) => c.R.map((q) => q[p.key]))).rotulos)));
    paineis.forEach((p, j) => {
      g.save(); g.translate(0, IMG_TIT + j * IMG_PAINEL);
      desenharCurvas(g, IMG_W, n === 1 ? IMG_H - IMG_TIT : IMG_PAINEL, p.vis, comp, Infinity, null, { key: p.key, xk, xr, mvis, L, rotuloX: j === n - 1 });
      g.restore();
    });
  } finally {
    if (antes === undefined) delete html.dataset.theme; else html.dataset.theme = antes;
  }
  return new Promise((ok) => c.toBlob(ok, "image/png"));
}
/**
 * Exporta o gráfico como imagem PNG (passo 7 e gaveta ≡) com a escolha do passo 7 (por padrão, o gráfico da tela):
 * uma imagem com todas as grandezas empilhadas ou um arquivo por grandeza. As grandezas sem pontos ficam de fora, com
 * um aviso.
 * @returns {Promise<void>}
 */
export async function exportarGrafico() {
  if (!S.dl) return;
  const xk = gfX(), pain = gfPaineis(), com = pain.filter((p) => p.vis.length);
  if (!com.length) { toast("Não há pontos no gráfico para exportar."); return; }
  const sem = pain.filter((p) => !p.vis.length).map((p) => nomeTexto(p.key));
  const grupos = S.gf.modo === "separados" ? com.map((p) => [p]) : [com];
  const imgs = [];
  for (const gr of grupos) {
    const blob = await imagemGrafico(gr, xk, gfObjs().length > 1);
    if (!blob) { toast("Não foi possível gerar a imagem do gráfico."); return; }
    imgs.push({ blob, nome: `${baseName()}_grafico_${gr.map((p) => p.key).join("-")}${xk === "t" ? "" : "_" + xk}.png` });
  }
  try {
    for (const im of imgs) await S.dl.save({ filename: im.nome, data: im.blob });
    toast((imgs.length > 1 ? `${imgs.length} imagens do gráfico salvas` : "Imagem do gráfico salva") + (sem.length ? ` (sem pontos, de fora: ${sem.join(", ")})` : ""));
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
  // as casas da tabela (nas grandezas sem escala, 4 algarismos significativos do maior valor da curva); com uma
  // grandeza no eixo horizontal, ela entra entre t e a do vertical
  const um = (g) => `${nomeHtml(g)} = ${fmtCurto(q[g], casasDe(g, at.R, 1))} ${esc(unidadeGr(g))}`;
  if (q) html = [`t = ${fmt(q.t, 4)} s`, ...(S.plotX === "t" ? [] : [um(S.plotX)]), um(key)].join(" · ");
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
 * Vai ao quadro do ponto do gráfico mais perto de um toque: na horizontal com o tempo no eixo horizontal; com outra
 * grandeza, no plano (a curva pode passar duas vezes pelo mesmo valor do eixo horizontal).
 * @param {number} clientX x do toque na tela.
 * @param {number} clientY y do toque na tela.
 */
export function irAoPontoDoGrafico(clientX, clientY) {
  if (!plotMap) return;
  const { R, X, Y, xk, key } = plotMap, r = $("plot").getBoundingClientRect(), x = clientX - r.left, y = clientY - r.top;
  const dist = xk === "t" ? (q) => Math.abs(X(q.t) - x) : (q) => Math.hypot(X(valor(q, xk)) - x, Y(q[key]) - y);
  let best = null, bd = Infinity;
  R.forEach((q) => { const d = dist(q); if (d < bd) { bd = d; best = q; } });
  if (best) { stopPlay(); show(best.i); }
}
/**
 * Onde está na tela o ponto de um quadro no gráfico (para os testes tocarem nele).
 * @param {number} i O quadro.
 * @returns {{x: number, y: number}|null} Coordenadas de tela, ou null se o ponto não está no gráfico.
 */
export function pontoDoGrafico(i) {
  const q = plotMap && plotMap.R.find((p) => p.i === i); if (!q) return null;
  const r = $("plot").getBoundingClientRect();
  return { x: r.left + plotMap.X(valor(q, plotMap.xk)), y: r.top + plotMap.Y(q[plotMap.key]) };
}
// na tela cheia, o toque no gráfico é tratado pela janela (janela.js), que espera para distinguir o toque duplo
$("plot").addEventListener("click", (e) => { if (!document.body.classList.contains("pais-c")) irAoPontoDoGrafico(e.clientX, e.clientY); });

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
  return "unidades: " + ["t em s", ...[...por].map(([un, n]) => un ? `${lista(n)} em ${un}` : `${lista(n)} sem unidade`)].join(" · ");
}
/**
 * Unidade dos ângulos escolhida (decisão do autor, 28/11/2026: graus por padrão, ou radianos).
 * @returns {"°"|"rad"} A unidade.
 */
export const unidadeAng = () => S.angUnit === "rad" ? "rad" : "°";
/**
 * Casas decimais de cada grandeza exportada: os comprimentos com as da escala (mais 2), os pixels com 2; as outras com
 * 5 algarismos significativos do maior valor entre os objetos exportados; sempre no automático, sem os algarismos
 * escolhidos para a tabela (decisão do autor, 21/12/2026).
 * @param {string[]} gs As grandezas.
 * @param {Array<{R: Array<object>}>} exp Objetos exportáveis.
 * @returns {Object<string, number>} Grandeza → casas decimais.
 */
function casasExp(gs, exp) {
  const R = exp.flatMap((e) => e.R);
  return Object.fromEntries(gs.map((g) => [g, casasDe(g, R, 2, true)]));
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
export function baseName() { return S.isSample ? "exemplo" : S.file.name.replace(/\.[^.]+$/, "").replace(/[^\w\-]+/g, "_").slice(0, 60) || "video"; }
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
$("algSel").addEventListener("change", (e) => { S.algs = Number(e.target.value) || 0; persist(); renderData(); drawPlot(); });
const NOME_FAMILIA = {
  pos: "posição", vel: "velocidade", acel: "aceleração", ang: "ângulos", rot: "rotação",
  mom: "momento", forca: "força resultante", ener: "energia e caminho", pix: "pixels", def: "definidas",
};
// rótulo curto de cada família no botão do seletor do gráfico
const ROTULO_FAMILIA = { pos: "pos", vel: "vel", acel: "acel", ang: "âng", rot: "rot", mom: "mom", forca: "m·a", ener: "K, L", pix: "pix", def: "def" };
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
  // as grandezas definidas pelo usuário entram no menu só se houver alguma
  const fd = $("famLista").querySelector("[data-fam=def]");
  fd.hidden = !FAMILIAS.def;
  fd.querySelector("small").innerHTML = FAMILIAS.def ? FAMILIAS.def.map(nomeHtml).join(", ") : "";
  const comp = $("plotComp");
  if ([...comp.children].map((b) => b.dataset.plot).join() !== gs.join())
    comp.innerHTML = gs.map((g) => `<button type="button" data-plot="${g}" aria-pressed="false">${nomeHtml(g)}</button>`).join("");
  for (const b of comp.children) {
    b.setAttribute("aria-pressed", String(b.dataset.plot === S.plotVar));
    b.setAttribute("aria-label", DESCRICAO[b.dataset.plot]);
  }
  ajustarSeletor();
  if (eixoXPop.aberta()) montarEixo("x");
  if (eixoYPop.aberta()) montarEixo("y");
}
// o seletor encolhe com o espaço (decisão do autor, 05/12/2026, como as coordenadas): o texto até 1/3, a área de
// toque nunca abaixo de 24 px (CSS); sem espaço, a família e os botões somem juntos, e o nome do eixo vertical, dentro
// do gráfico, continua escolhendo a grandeza
const SEL_MIN = 1 / 3;
/**
 * Ajusta o tamanho do seletor da grandeza (família e botões) ao espaço da linha em que está (a alça do painel ou o
 * cabeçalho da janela do gráfico, deitado): inteiro quando cabe; senão, menor na proporção, até SEL_MIN; abaixo
 * disso, some (o comparar fica).
 */
function ajustarSeletor() {
  const seg = $("plotSeg"), pai = seg.parentElement;
  seg.style.removeProperty("--sel-k"); seg.classList.remove("sem-espaco");
  if (!document.body.classList.contains("paisagem") || !seg.offsetWidth || !pai) return;
  // quanto falta na linha: o seletor passa da borda de dentro (sem o padding) do contêiner
  const falta = () => seg.getBoundingClientRect().right - (pai.getBoundingClientRect().right - parseFloat(getComputedStyle(pai).paddingRight));
  let k = 1;
  for (let i = 0; i < 4 && falta() > 0.5; i++) {
    const enc = $("famBtn").getBoundingClientRect().width + $("plotComp").getBoundingClientRect().width;
    k *= Math.max(0, (enc - falta()) / enc) * 0.98;
    if (k < SEL_MIN) { seg.style.removeProperty("--sel-k"); seg.classList.add("sem-espaco"); return; }
    seg.style.setProperty("--sel-k", k.toFixed(3));
  }
}
// a linha muda com a janela do gráfico, o painel, a alça e a diagramação: as linhas em que o seletor pode estar e o
// próprio seletor (que aparece com a aba Gráfico e muda de lugar com a diagramação)
const selObs = new ResizeObserver(() => ajustarSeletor());
for (const id of ["plotSeg", "pAlca", "pMiniCab"]) if ($(id)) selObs.observe($(id));
/**
 * Monta a lista de um eixo: todas as grandezas, uma linha por família, com o tempo no começo do eixo horizontal; a
 * do eixo vem marcada.
 * @param {"x"|"y"} eixo O eixo.
 */
function montarEixo(eixo) {
  $(eixo === "x" ? "eixoXLista" : "eixoYLista").innerHTML = `<p class="cmp-t">${eixo === "x" ? "Eixo horizontal" : "Eixo vertical"}</p>`
    + linhasEixo(eixo === "x" ? S.plotX : S.plotVar, eixo === "x", "data-eixo")
    + `<div class="eixo-def"><button type="button" class="btn ghost small" data-definir>Definir…</button></div>`;
}
/**
 * Linhas de uma lista de eixo: uma por família, com as grandezas em botões (e o tempo antes, no eixo horizontal).
 * @param {string} atual A grandeza marcada.
 * @param {boolean} comTempo Com a linha do tempo.
 * @param {string} attr Atributo com a grandeza de cada botão ("data-eixo", "data-gfx").
 * @returns {string} O HTML.
 */
function linhasEixo(atual, comTempo, attr) {
  const linha = (rot, gs) => `<div class="eixo-grupo"><span class="eixo-fam">${rot}</span><span class="seg">${gs.map((g) =>
    `<button type="button" ${attr}="${g}" aria-pressed="${g === atual}" aria-label="${g === "t" ? "tempo" : DESCRICAO[g]}">${g === "t" ? "t" : nomeHtml(g)}</button>`).join("")}</span></div>`;
  return (comTempo ? linha("tempo", ["t"]) : "") + Object.keys(FAMILIAS).map((f) => linha(NOME_FAMILIA[f], FAMILIAS[f])).join("");
}
/**
 * Vai ao passo 5, Definir, e mostra as grandezas definidas (deitado, pela coluna das etapas; em pé, rolando a página).
 */
function irParaDefinir() {
  const b = document.querySelector('#etapas [data-etapa="massas"]');
  if (b && b.offsetParent && !b.disabled) b.click();
  requestAnimationFrame(() => $("defs").scrollIntoView({ block: "start" }));
}
const eixoXPop = criarPopup($("eixoX"), $("eixoXLista"), "eixo-x", () => montarEixo("x"));
const eixoYPop = criarPopup($("eixoY"), $("eixoYLista"), "eixo-y", () => montarEixo("y"));
for (const [id, pop, campo] of [["eixoXLista", eixoXPop, "plotX"], ["eixoYLista", eixoYPop, "plotVar"]]) {
  $(id).addEventListener("click", (e) => {
    // "Definir…" (decisão do autor, 06/12/2026): vai ao passo 5, Definir, nas grandezas definidas
    if (e.target.closest("[data-definir]")) { pop.fechar(); irParaDefinir(); return; }
    const b = e.target.closest("[data-eixo]"); if (!b) return;
    S[campo] = b.dataset.eixo; pop.fechar(); persist(); renderPanels();
  });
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
/**
 * Botão "como na tela" no começo de uma lista da imagem do gráfico: marcado quando a escolha segue a tela.
 * @param {boolean} segue A escolha segue o gráfico da tela.
 * @param {string} detalhe O que a tela mostra.
 * @returns {string} O HTML.
 */
const comoNaTela = (segue, detalhe) => `<button type="button" class="fam-item gf-tela" data-gf-tela aria-pressed="${segue}">como na tela <small>${detalhe}</small></button>`;
/**
 * Monta a escolha das grandezas do eixo vertical da imagem: "como na tela" e as grandezas em grupos, com caixas (até
 * IMG_MAX_Y).
 */
function montarGfY() {
  const gs = gfYs(), cheio = S.gf.ys.length >= IMG_MAX_Y;
  $("gfYLista").innerHTML = `<p class="cmp-t">Uma ou mais, até ${IMG_MAX_Y}. Com várias, empilhadas numa imagem ou um arquivo cada.</p>`
    + comoNaTela(!S.gf.ys.length, nomeHtml(S.plotVar))
    + listaGrandezas({ marcada: (g) => gs.includes(g), travada: (g) => (!gs.includes(g) && cheio) || (gs.length === 1 && gs.includes(g)) });
}
/**
 * Monta a escolha do eixo horizontal da imagem: "como na tela" e as grandezas, uma linha por família.
 */
function montarGfX() {
  $("gfXLista").innerHTML = `<p class="cmp-t">Eixo horizontal da imagem</p>`
    + comoNaTela(!S.gf.x, S.plotX === "t" ? "t" : nomeHtml(S.plotX)) + linhasEixo(S.gf.x, true, "data-gfx");
}
/**
 * Monta a escolha dos objetos da imagem: "como na tela" e os objetos com pontos, com caixas (ao menos um).
 */
function montarGfObj() {
  const com = new Set(comPontos()), vao = gfObjs(), so = vao.filter((o) => com.has(o)).length <= 1;
  $("gfObjLista").innerHTML = `<p class="cmp-t">Objetos na imagem (cada um na sua cor).</p>`
    + comoNaTela(!S.gf.objs, S.gf.objs ? "" : esc(objsDoGrafico().map((o) => o.nome).join(", ")))
    + S.objs.map((o, i) => {
      const tem = com.has(o), marc = vao.includes(o);
      return itemLista(`data-gfo="${i}"`, `<i class="dot" style="background:${o.cor}"></i>${esc(o.nome)}`, tem ? "" : "sem pontos", tem && marc, !tem || (so && marc));
    }).join("");
}
const gfYPop = criarPopup($("gfYBtn"), $("gfYLista"), "gf-grandezas", montarGfY);
const gfXPop = criarPopup($("gfXBtn"), $("gfXLista"), "gf-eixo", montarGfX);
const gfObjPop = criarPopup($("gfObjBtn"), $("gfObjLista"), "gf-objetos", montarGfObj);
/**
 * Atualiza a escolha da imagem do gráfico no passo 7: o resumo de cada botão, a opção empilhadas · um arquivo cada
 * (só com várias grandezas) e, abertas, as listas.
 */
function renderGf() {
  const on = S.frames.length > 0, ys = gfYs(), objs = gfObjs();
  $("gfYBtn").innerHTML = `<span class="rs">${S.gf.ys.length ? (ys.length <= 4 ? ys.map(nomeHtml).join(", ") : `${ys.length} grandezas`) : `como na tela: ${nomeHtml(S.plotVar)}`}</span>${IC.abaixo}`;
  const xn = (g) => g === "t" ? "t" : nomeHtml(g);
  $("gfXBtn").innerHTML = `<span class="rs">${S.gf.x ? xn(S.gf.x) : `como na tela: ${xn(S.plotX)}`}</span>${IC.abaixo}`;
  const nomes = objs.map((o) => esc(o.nome));
  $("gfObjBtn").innerHTML = `<span class="rs">${S.gf.objs ? (nomes.length <= 2 ? nomes.join(", ") : `${nomes.length} objetos`) : "como na tela"}</span>${IC.abaixo}`;
  $("gfYBtn").disabled = $("gfXBtn").disabled = $("gfObjBtn").disabled = !on;
  $("gfModoF").hidden = ys.length < 2;
  document.querySelectorAll("#gfModo [data-gfmodo]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.gfmodo === S.gf.modo)));
  if (gfYPop.aberta()) montarGfY();
  if (gfXPop.aberta()) montarGfX();
  if (gfObjPop.aberta()) montarGfObj();
}
$("gfYLista").addEventListener("click", (e) => {
  if (!e.target.closest("[data-gf-tela]")) return;
  S.gf = { ...S.gf, ys: [] }; persist(); renderData();
});
$("gfYLista").addEventListener("change", (e) => {
  const g = e.target.dataset.g; if (!g) return;
  const gs = gfYs();
  const novo = gs.includes(g) ? gs.filter((x) => x !== g) : [...gs, g].slice(0, IMG_MAX_Y);
  // ao menos uma (a última vem travada; isto é só uma garantia)
  if (novo.length) S.gf = { ...S.gf, ys: novo };
  persist(); renderData();
});
$("gfXLista").addEventListener("click", (e) => {
  const tela = e.target.closest("[data-gf-tela]"), b = e.target.closest("[data-gfx]"); if (!tela && !b) return;
  S.gf = { ...S.gf, x: tela ? "" : b.dataset.gfx }; gfXPop.fechar(); persist(); renderData();
});
$("gfObjLista").addEventListener("click", (e) => {
  if (!e.target.closest("[data-gf-tela]")) return;
  S.gf = { ...S.gf, objs: null }; persist(); renderData();
});
$("gfObjLista").addEventListener("change", (e) => {
  const o = S.objs[Number(e.target.dataset.gfo)]; if (!o) return;
  const vao = gfObjs().map((x) => x.nome);
  const novo = vao.includes(o.nome) ? vao.filter((n) => n !== o.nome) : [...vao, o.nome];
  if (novo.length) S.gf = { ...S.gf, objs: novo };
  persist(); renderData();
});
$("gfModo").addEventListener("click", (e) => {
  const b = e.target.closest("[data-gfmodo]"); if (!b) return;
  S.gf = { ...S.gf, modo: b.dataset.gfmodo }; persist(); renderGf();
});
// a componente escolhe dentro da família
$("plotComp").addEventListener("click", (e) => {
  const b = e.target.closest("[data-plot]"); if (!b) return;
  S.plotVar = b.dataset.plot; persist(); renderPanels();
});
// trocar a família mantém a componente (de vx para ax; numa família menor, a última dela); de ou para as definidas,
// cuja ordem não tem nada a ver com as componentes, vai à primeira
$("famLista").addEventListener("click", (e) => {
  const b = e.target.closest("[data-fam]"); if (!b) return;
  const de = familia(S.plotVar), gs = FAMILIAS[b.dataset.fam];
  const j = de === "def" || b.dataset.fam === "def" ? 0 : Math.max(0, FAMILIAS[de].indexOf(S.plotVar));
  S.plotVar = gs[Math.min(j, gs.length - 1)];
  famPop.fechar(); persist(); renderPanels();
});
