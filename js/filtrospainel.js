// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * @file Painel dos filtros de vídeo (passo Vídeo): uma fileira de botões, um por filtro, e embaixo a barra de
 * controle do escolhido, como nos editores de foto do celular (decisão do autor em 20/12/2026: sem empilhar). Cada
 * filtro ligado ganha um ponto no botão; "Desligar todos" volta ao vídeo como foi gravado. Os filtros vão no
 * salvamento do vídeo e ficam fora do desfazer, como as escolhas de exibição.
 */

import { persist } from "./analise.js";
import { agendarRender } from "./desenho.js";
import { S } from "./estado.js";
import { FADE_ESTROBO, filtrosIniciais, ligados } from "./filtros.js";
import { estrobo, estroboLendo, estroboPronto } from "./video/estrobo.js";
import { pump } from "./video/decodificador.js";
import { $, fmt } from "./util.js";

// a barra de cada filtro de valor: chave em S.filtros, limites, neutro e o que fica em cada ponta
const BARRAS = {
  brilho: { min: -128, max: 128, neutro: 0, pontas: ["mais escuro", "mais claro"] },
  contraste: { min: 0, max: 100, neutro: 50, pontas: ["menos", "mais"] },
  realce: { min: -100, max: 100, neutro: 0, pontas: ["realça os claros", "realça os escuros"] },
};
let escolhido = "brilho";

/**
 * Um número com o sinal de menos tipográfico e o "+" nos positivos (a barra vai dos dois lados do neutro).
 * @param {number} v O valor.
 * @param {boolean} comSinal Mostrar o "+".
 * @returns {string} O texto.
 */
const numero = (v, comSinal) => (comSinal && v > 0 ? "+" : "") + fmt(v, 0);

/**
 * Atualiza o painel a partir de S.filtros: o botão escolhido, os pontos dos ligados, a barra (ou as escolhas da
 * escala de cinza e do negativo) e o selo do bloco.
 */
export function renderFiltros() {
  const f = S.filtros, L = ligados(f);
  const on = { brilho: f.brilho !== 0, contraste: f.contraste !== 50, realce: L.realce, cinza: L.cinza, negativo: L.negativo, estrobo: L.estrobo };
  for (const b of $("filtroChips").querySelectorAll("[data-filtro]")) {
    b.setAttribute("aria-pressed", String(b.dataset.filtro === escolhido));
    b.classList.toggle("on", on[b.dataset.filtro]);
  }
  const B = BARRAS[escolhido];
  $("filtroBarra").hidden = !B; $("filtroCinza").hidden = escolhido !== "cinza"; $("filtroNeg").hidden = escolhido !== "negativo"; $("filtroEstrobo").hidden = escolhido !== "estrobo";
  if (B) {
    const r = $("filtroVal");
    r.min = B.min; r.max = B.max; r.value = f[escolhido];
    r.setAttribute("aria-label", $("filtroChips").querySelector(`[data-filtro="${escolhido}"]`).textContent);
    $("filtroNum").textContent = numero(f[escolhido], escolhido !== "contraste");
    $("filtroMin").textContent = B.pontas[0]; $("filtroMax").textContent = B.pontas[1];
    $("filtroZero").disabled = f[escolhido] === B.neutro;
  }
  for (const b of $("cinzaSeg").querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.cinza === f.cinza));
  $("cinzaPesos").hidden = f.cinza !== "pers";
  f.pesos.forEach((p, i) => { const r = $("peso" + i); r.value = Math.round(p * 100); $("pesoNum" + i).textContent = fmt(p, 2); });
  for (const b of $("negSeg").querySelectorAll("button")) b.setAttribute("aria-pressed", String((b.dataset.neg === "1") === f.negativo));
  const e = f.estrobo;
  for (const b of $("estroboSeg").querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.estrobo === e.tipo));
  $("estroboAjuste").hidden = e.tipo === "nao";
  $("estroboFade").value = Math.round(e.fade * 100); $("estroboFadeNum").textContent = fmt(e.fade, 2);
  $("estroboClaroSeg").hidden = e.tipo !== "estrobo";
  for (const b of $("estroboClaroSeg").querySelectorAll("button")) b.setAttribute("aria-pressed", String((b.dataset.claro === "1") === e.claro));
  renderEstroboMsg();
  const st = $("stFiltros");
  st.textContent = L.n ? `${L.n} ligado${L.n > 1 ? "s" : ""}` : "nenhum";
  st.className = "st " + (L.n ? "ok" : "def");
  $("filtrosDesl").disabled = !L.algum;
}
/**
 * O andamento do estrobo no painel: a leitura do vídeo (com a porcentagem), o aviso de intervalo longo ou de erro.
 */
function renderEstroboMsg() {
  const ligado = S.filtros.estrobo.tipo !== "nao", m = $("estroboMsg");
  m.textContent = !ligado ? "" : estrobo.msg ? estrobo.msg : estroboPronto() ? "" : estroboLendo() ? `Lendo o vídeo para o estrobo: ${Math.round(100 * estrobo.progresso)}%` : "";
  m.className = "status" + (ligado && estrobo.msg ? " bad" : "");
}
// a passada do estrobo: a cada avanço, o aviso (e a tela, com a porcentagem); no fim, o painel, a tela e o
// decodificador do aplicativo, que esperava
estrobo.aoMudar = () => { renderEstroboMsg(); agendarRender(); };
estrobo.aoTerminar = () => { renderFiltros(); agendarRender(); pump(); };
/**
 * Depois de mudar um filtro: o painel, o vídeo (no próximo quadro de tela) e, se pedido, o salvamento.
 * @param {boolean} salvar Salvar agora (ao soltar a barra; durante o arrasto, só a tela).
 */
function mudou(salvar) {
  renderFiltros(); agendarRender();
  if (salvar) persist();
}

$("filtroChips").addEventListener("click", (e) => {
  const b = e.target.closest("[data-filtro]"); if (!b) return;
  escolhido = b.dataset.filtro; renderFiltros();
});
// a barra: o vídeo acompanha o dedo; salva ao soltar
$("filtroVal").addEventListener("input", (e) => { if (BARRAS[escolhido]) { S.filtros[escolhido] = +e.target.value; mudou(false); } });
$("filtroVal").addEventListener("change", () => persist());
$("filtroZero").addEventListener("click", () => { const B = BARRAS[escolhido]; if (B) { S.filtros[escolhido] = B.neutro; mudou(true); } });
$("cinzaSeg").addEventListener("click", (e) => {
  const b = e.target.closest("[data-cinza]"); if (!b) return;
  S.filtros.cinza = b.dataset.cinza; mudou(true);
});
for (let i = 0; i < 3; i++) {
  $("peso" + i).addEventListener("input", (e) => {
    const p = S.filtros.pesos.slice(); p[i] = +e.target.value / 100;
    // os três em zero não dão cinza nenhum: o último não pode zerar sozinho
    if (p.every((v) => v === 0)) { e.target.value = 1; p[i] = 0.01; }
    S.filtros.pesos = p; mudou(false);
  });
  $("peso" + i).addEventListener("change", () => persist());
}
$("negSeg").addEventListener("click", (e) => {
  const b = e.target.closest("[data-neg]"); if (!b) return;
  S.filtros.negativo = b.dataset.neg === "1"; mudou(true);
});
$("estroboSeg").addEventListener("click", (e) => {
  const b = e.target.closest("[data-estrobo]"); if (!b) return;
  const t = b.dataset.estrobo, E = S.filtros.estrobo;
  // cada tipo começa com o esmaecimento do Tracker
  if (t !== E.tipo && FADE_ESTROBO[t] != null) E.fade = FADE_ESTROBO[t];
  E.tipo = t; mudou(true);
});
$("estroboFade").addEventListener("input", (e) => { S.filtros.estrobo.fade = +e.target.value / 100; mudou(false); });
$("estroboFade").addEventListener("change", () => persist());
$("estroboClaroSeg").addEventListener("click", (e) => {
  const b = e.target.closest("[data-claro]"); if (!b) return;
  S.filtros.estrobo.claro = b.dataset.claro === "1"; mudou(true);
});
$("filtrosDesl").addEventListener("click", () => { S.filtros = filtrosIniciais(); mudou(true); });
