// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * @file Análise: valores iniciais e salvamento por vídeo no localStorage (persist), escala e conversão para unidades
 * físicas (phys), alça dos eixos, intervalo de análise, tempo de cada quadro (como no Tracker) e previsão da mira na
 * marcação.
 */

import { GRANDEZAS } from "./cinematica.js";
import { atualizarDefinidas, conferirSalvas } from "./definidas.js";
import { ESTICAR } from "./vetores.js";
import { conferirFiltros, filtrosIniciais } from "./filtros.js";
import { ALGS, S } from "./estado.js";
import { desserializar, objetosIniciais, serializar } from "./objetos.js";
import { $, LS, clampF, dist, parseNum } from "./util.js";

/**
 * Põe os valores iniciais do vídeo aberto (intervalo inteiro, escala, eixos, objetos, rastreamento; no vídeo de
 * exemplo, a escala de 30 cm e a massa de 250 g) e recupera o que foi salvo para este vídeo (formatos 1 e 2; o 1, de
 * uma massa só, vira a "massa A").
 */
export function restoreOrDefaults() {
  const N = S.frames.length, W = S.dispW, H = S.dispH;
  S.start = 0; S.end = N - 1; S.every = 1; S.rastro = "curto"; S.angUnit = "°"; S.vet = { r: false, v: false, a: false, xm: false, ev: 1, ea: 1 };
  S.vetSoltos = new Map(); S.vetSel = null; S.soma = { q: "", objs: [] };
  const a = objetosIniciais();
  S.scale = { p1: { x: W * 0.25, y: H * 0.3 }, p2: { x: W * 0.25, y: H * 0.7 }, len: "", unit: "cm" };
  S.axes = { o: { x: W / 2, y: H / 2 }, ang: 0 };
  S.massUnit = "g";
  S.trR = Math.max(4, Math.round(0.02 * Math.min(W, H))); S.trThr = 0.7; S.trAuto = true; S.objR = 0;
  if (S.isSample) {
    S.trR = 30;
    S.scale = { p1: { x: W * 0.16, y: H * 0.2 }, p2: { x: W * 0.16, y: H * 0.8 }, len: "30", unit: "cm" };
    S.axes = { o: { x: W * 0.6, y: H * 0.5 }, ang: 0 };
    a.massa = { val: "250", sig: "1" };
  }
  S.cross = null;
  S.comparar = new Set(); S.colunas = ["x", "y"]; S.expFora = new Set(); S.expGr = ["x", "y"];
  S.gf = { ys: [], x: "", objs: null, modo: "empilhados" };
  S.defs = { funcs: [], params: [] };
  S.tempo = { fps: 0, t0: null, q0: 0 };
  S.medidas = medidasIniciais(); S.filtros = filtrosIniciais();
  const saved = LS.get(cfgKey());
  $("restoreLine").hidden = true;
  if (saved && (saved.v === 1 || saved.v === 2)) {
    S.start = clampI(saved.start, 0, N - 1); S.end = clampI(saved.end, S.start, N - 1);
    S.every = [1, 2, 3, 5, 10].includes(saved.every) ? saved.every : 1;
    if (saved.scale && saved.scale.p1) S.scale = saved.scale;
    if (saved.axes && saved.axes.o) S.axes = saved.axes;
    if (saved.v === 2) {
      const objs = desserializar(saved.objs, N);
      // a lista pode voltar vazia: a última massa pode ser excluída (22/11/2026)
      if (Array.isArray(saved.objs)) { S.objs = objs; S.ativo = objs.length ? clampI(saved.ativo, 0, objs.length - 1) : 0; }
      if (saved.massUnit === "g" || saved.massUnit === "kg") S.massUnit = saved.massUnit;
    } else {
      // formato antigo (uma massa só): as marcações e a massa viram a "massa A"
      if (saved.mass) { a.massa = { val: String(saved.mass.val ?? ""), sig: String(saved.mass.sig ?? "") }; if (saved.mass.unit === "kg") S.massUnit = "kg"; }
      a.marks = new Map((saved.marks || []).filter((e) => e[0] >= 0 && e[0] < N).map((e) => [e[0], { x: e[1].x, y: e[1].y }]));
    }
    // unidade dos ângulos (campo opcional, desde 28/11/2026): graus, o padrão, ou radianos
    if (saved.angUnit === "rad" || saved.angUnit === "°") S.angUnit = saved.angUnit;
    // vetores no vídeo (campo opcional, desde 28/11/2026)
    if (saved.vet && typeof saved.vet === "object") {
      const v = saved.vet;
      S.vet = { r: !!v.r, v: !!v.v, a: !!v.a, xm: !!v.xm, ev: ESTICAR.includes(v.ev) ? v.ev : 1, ea: ESTICAR.includes(v.ea) ? v.ea : 1 };
    }
    // soma de vetores (campo opcional, desde 29/11/2026): só os objetos que ainda existem
    if (saved.soma && typeof saved.soma === "object") {
      const q = ["r", "v", "a"].includes(saved.soma.q) ? saved.soma.q : "";
      S.soma = { q, objs: Array.isArray(saved.soma.objs) ? saved.soma.objs.filter((n) => S.objs.some((o) => o.nome === n)) : [] };
    }
    // rastro: nenhum, curto ou completo (desde 23/11/2026); um salvamento antigo com o rastro desligado fica sem rastro
    if (["nenhum", "curto", "completo"].includes(saved.rastro)) S.rastro = saved.rastro; else if (saved.trail === false) S.rastro = "nenhum";
    if (saved.trR > 0) S.trR = saved.trR;
    if (typeof saved.trAuto === "boolean") S.trAuto = saved.trAuto;
    if ([0.55, 0.7, 0.85].includes(saved.trThr)) S.trThr = saved.trThr;
    // taxa de gravação e tempo inicial (campo opcional, desde 08/12/2026)
    if (saved.tempo && typeof saved.tempo === "object") S.tempo = conferirTempo(saved.tempo, N);
    // fitas métricas e transferidores (campo opcional, desde 19/12/2026)
    if (saved.medidas && typeof saved.medidas === "object") S.medidas = conferirMedidas(saved.medidas, W, H);
    if (saved.filtros) S.filtros = conferirFiltros(saved.filtros);
    // grandezas definidas pelo usuário (campo opcional, desde 06/12/2026): antes das escolhas que podem usá-las
    if (saved.defs) S.defs = conferirSalvas(saved.defs);
    atualizarDefinidas(S.defs);
    if (GRANDEZAS.includes(saved.plotVar)) S.plotVar = saved.plotVar;
    // eixo horizontal do gráfico (campo opcional, desde 05/12/2026)
    if (saved.plotX === "t" || GRANDEZAS.includes(saved.plotX)) S.plotX = saved.plotX;
    // imagem do gráfico (campo opcional, desde 05/12/2026)
    if (saved.gf && typeof saved.gf === "object") {
      const g = saved.gf, objs = Array.isArray(g.objs) ? g.objs.filter((n) => S.objs.some((o) => o.nome === n)) : null;
      S.gf = {
        ys: Array.isArray(g.ys) ? g.ys.filter((c) => GRANDEZAS.includes(c)).slice(0, 6) : [],
        x: g.x === "t" || GRANDEZAS.includes(g.x) ? g.x : "", objs: objs && objs.length ? objs : null,
        modo: g.modo === "separados" ? "separados" : "empilhados",
      };
    }
    // objetos comparados no gráfico (campo opcional, desde 22/11/2026): só os que ainda existem
    if (Array.isArray(saved.comparar)) S.comparar = new Set(saved.comparar.filter((n) => S.objs.some((o) => o.nome === n)));
    // colunas da tabela (campo opcional, desde 23/11/2026)
    if (Array.isArray(saved.colunas)) S.colunas = saved.colunas.filter((c) => GRANDEZAS.includes(c));
    // o que exportar e copiar (campos opcionais, desde 23/11/2026)
    if (Array.isArray(saved.expFora)) S.expFora = new Set(saved.expFora.filter((n) => S.objs.some((o) => o.nome === n)));
    if (Array.isArray(saved.expGr)) { const g = saved.expGr.filter((c) => GRANDEZAS.includes(c)); if (g.length) S.expGr = g; }
    if (saved.fmt === "excel" || saved.fmt === "intl") S.fmt = saved.fmt;
    // algarismos significativos (campo opcional, desde 20/12/2026)
    if (ALGS.includes(saved.algs)) S.algs = saved.algs;
    S.ver++;
    const n = S.objs.reduce((s, o) => s + (o.tipo === "massa" ? o.marks.size : 0), 0);
    $("restoreLine").textContent = n ? `Recuperei ${n} ponto${n > 1 ? "s" : ""} marcado${n > 1 ? "s" : ""} e as configurações deste vídeo.` : "Recuperei as configurações deste vídeo.";
    $("restoreLine").hidden = false;
  }
}
/**
 * Confere o tempo salvo (taxa de gravação e tempo inicial): o que não vale volta ao padrão.
 * @param {{fps: *, t0: *, q0: *}} t O que veio do salvamento.
 * @param {number} N Número de quadros do vídeo.
 * @returns {{fps: number, t0: number|null, q0: number}} O tempo conferido.
 */
export function conferirTempo(t, N) {
  const fps = Number.isFinite(t.fps) && t.fps > 0 && t.fps < 1e7 ? t.fps : 0;
  const t0 = Number.isFinite(t.t0) ? t.t0 : null;
  return { fps, t0, q0: t0 === null ? 0 : clampI(t.q0, 0, N - 1) };
}
// fitas métricas e transferidores (medidas.js): o máximo de cada, as listas iniciais e a conferência do salvamento
export const MAX_MEDIDAS = 5;
/**
 * Medidas de um vídeo novo: nenhuma fita, nenhum transferidor.
 * @returns {{fitas: object[], transf: object[]}} As listas vazias.
 */
export const medidasIniciais = () => ({ fitas: [], transf: [] });
/**
 * Diz se é um ponto válido do vídeo (números finitos dentro da imagem).
 * @param {*} p O ponto.
 * @param {number} W Largura do vídeo.
 * @param {number} H Altura do vídeo.
 * @returns {boolean} Se vale.
 */
const pontoOk = (p, W, H) => !!p && Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= 0 && p.y >= 0 && p.x <= W && p.y <= H;
/**
 * Confere as medidas salvas: até 5 de cada, números de 1 a 99 sem repetir, pontos dentro do vídeo; o resto sai.
 * @param {*} m O que veio do salvamento.
 * @param {number} W Largura do vídeo.
 * @param {number} H Altura do vídeo.
 * @returns {{fitas: object[], transf: object[]}} As medidas conferidas.
 */
export function conferirMedidas(m, W, H) {
  const lista = (l, chaves) => {
    const out = [];
    for (const it of Array.isArray(l) ? l : []) {
      if (out.length >= MAX_MEDIDAS || !Number.isInteger(it?.n) || it.n < 1 || it.n > 99 || out.some((o) => o.n === it.n)) continue;
      if (!chaves.every((k) => pontoOk(it[k], W, H))) continue;
      const o = { n: it.n };
      for (const k of chaves) o[k] = { x: it[k].x, y: it[k].y };
      out.push(o);
    }
    return out;
  };
  return { fitas: lista(m?.fitas, ["p1", "p2"]), transf: lista(m?.transf, ["v", "b", "a"]) };
}
/**
 * Arredonda e limita um índice ao intervalo [a, b]; um valor que não é número vira a.
 * @param {number} v Valor.
 * @param {number} a Mínimo.
 * @param {number} b Máximo.
 * @returns {number} O índice.
 */
export const clampI = (v, a, b) => Math.max(a, Math.min(b, Number.isFinite(v) ? Math.round(v) : a));
/**
 * Chave do salvamento deste vídeo no localStorage: nome, tamanho e número de quadros (ou "exemplo").
 * @returns {string} A chave.
 */
function cfgKey() { return "videoanalise:" + (S.isSample ? "exemplo" : S.file.name + ":" + S.file.size) + ":" + S.frames.length; }
// quem quer saber de cada alteração (historico.js: um passo do desfazer quando os dados mudam)
const aoSalvar = [];
/**
 * Registra uma função chamada a cada persist(), logo depois da alteração.
 * @param {function(): void} fn A função.
 */
export const aoPersistir = (fn) => { aoSalvar.push(fn); };
// salva 0,3 s depois da última mudança; se a aba for escondida ou fechada antes disso (no Android, ao trocar de
// aplicativo), salva na hora para não perder a última marcação
let saveTimer = null;
/**
 * Grava agora o estado do vídeo no localStorage (formato 2: intervalo, escala, eixos, objetos, objetos comparados no
 * gráfico e preferências).
 */
function writeNow() {
  saveTimer = null;
  if (!S.frames.length) return;
  LS.set(cfgKey(), { v: 2, start: S.start, end: S.end, every: S.every, scale: S.scale, axes: S.axes, massUnit: S.massUnit, objs: serializar(S.objs), ativo: S.ativo, rastro: S.rastro, angUnit: S.angUnit, vet: S.vet, soma: S.soma, trR: S.trR, trAuto: S.trAuto, trThr: S.trThr, plotVar: S.plotVar, plotX: S.plotX, gf: S.gf, defs: S.defs, tempo: S.tempo, medidas: S.medidas, filtros: S.filtros, fmt: S.fmt, algs: S.algs, comparar: [...S.comparar], colunas: S.colunas, expFora: [...S.expFora], expGr: S.expGr });
}
/**
 * Registra uma alteração: aumenta S.ver (avisa que o centro de massa precisa ser recalculado) e salva 0,3 s depois
 * da última mudança.
 */
export function persist() {
  S.ver++;
  for (const fn of aoSalvar) fn();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(writeNow, 300);
}
/**
 * Salva na hora, se houver salvamento pendente (aba escondida ou fechada; no Android, ao trocar de aplicativo),
 * para não perder a última marcação.
 */
function flushPersist() { if (saveTimer) { clearTimeout(saveTimer); writeNow(); } }
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushPersist(); });
window.addEventListener("pagehide", flushPersist);
/**
 * Escala digitada pelo usuário, em unidades por pixel.
 * @returns {number} Unidades por pixel, ou NaN enquanto não houver distância real ou se as pontas estiverem juntas
 * demais (menos de 3 px).
 */
export function escalaReal() {
  if (!S.scale) return NaN;
  const L = parseNum(S.scale.len), d = dist(S.scale.p1, S.scale.p2);
  return L > 0 && d > 3 ? L / d : NaN;
}
// sem escala, como no Tracker: 1 px = 1 unidade, aqui chamada u.a. (unidade arbitrária)
export const UA = "u.a.";
/**
 * Unidades por pixel em uso: a escala real ou, sem ela, 1 (1 px = 1 u.a., como no Tracker).
 * @returns {number} Unidades por pixel.
 */
export function unitPerPx() { const k = escalaReal(); return k > 0 ? k : 1; }
/**
 * Unidade das posições: a da escala ou "u.a." sem escala.
 * @returns {string} A unidade.
 */
export const unidade = () => escalaReal() > 0 ? S.scale.unit : UA;
/**
 * Converte um ponto em pixels do vídeo para unidades físicas, nos eixos do usuário (origem, ângulo do eixo x no
 * sentido anti-horário e y para cima).
 * @param {{x: number, y: number}} p Ponto em pixels do vídeo.
 * @returns {{x: number, y: number}|null} Posição em unidades físicas, ou null sem ponto.
 */
export function phys(p) {
  const k = unitPerPx(); if (!(k > 0) || !p) return null;
  const a = S.axes.ang, u = p.x - S.axes.o.x, v = -(p.y - S.axes.o.y);
  return { x: k * (u * Math.cos(a) + v * Math.sin(a)), y: k * (-u * Math.sin(a) + v * Math.cos(a)) };
}
/**
 * Comprimento da alça de girar os eixos (22% do menor lado do vídeo).
 * @returns {number} Comprimento em pixels do vídeo.
 */
export const handleLen = () => 0.22 * Math.min(S.dispW, S.dispH);
/**
 * Posição da alça na ponta do eixo x (arrastá-la gira os eixos).
 * @returns {{x: number, y: number}} Posição em pixels do vídeo.
 */
export const axisHandle = () => ({ x: S.axes.o.x + handleLen() * Math.cos(S.axes.ang), y: S.axes.o.y - handleLen() * Math.sin(S.axes.ang) });
/**
 * Diz se o quadro está dentro do intervalo de análise.
 * @param {number} i Índice do quadro.
 * @returns {boolean} Dentro do intervalo.
 */
export const inInterval = (i) => i >= S.start && i <= S.end;
/**
 * Δt usado para todos os quadros na análise, como no Tracker (decisão do autor, 21/11/2026): com a taxa de gravação
 * informada pelo usuário (câmera lenta; fase 1 de 08/12/2026), 1/taxa; sem ela, a média do intervalo de análise
 * (tempo do arquivo no quadro de fim − no de início, ÷ número de passos).
 *
 * Conferido com o Tracker de computador: no de_money.mp4 ele dá 33,38338 ms = 22,2333 s ÷ 666, a média do intervalo
 * analisado (a do vídeo inteiro seria 33,3505 ms). Um carimbo errado no arquivo (o de_money.mp4 tem um intervalo de
 * 66,7 ms sem quadro perdido) fica espalhado por igual, em vez de virar um ciclo 33 ms mais longo e a velocidade daquele
 * intervalo pela metade. S.frames[i].t continua sendo o tempo do arquivo (play e diagnóstico).
 * @returns {number} Δt em segundos (com início igual ao fim, o intervalo mediano do vídeo).
 */
export function dtMedio() {
  if (S.tempo.fps > 0) return 1 / S.tempo.fps;
  const F = S.frames, a = S.start, b = S.end;
  if (F[a] && F[b] && b > a && F[b].t > F[a].t) return (F[b].t - F[a].t) / (b - a);
  return S.timing && S.timing.med > 0 ? S.timing.med : 1 / 30;
}
/**
 * Tempo do quadro i na análise, como no Tracker: por padrão, (i − início) × Δt, com t = 0 no quadro de início; com o
 * tempo inicial do usuário, t0 + (i − q0) × Δt, onde q0 é o quadro de início quando ele deu t0 (mudar o início depois
 * não muda o tempo de nenhum quadro, como no Tracker, que desloca o tempo inicial junto).
 * @param {number} i Índice do quadro.
 * @returns {number} Tempo em segundos.
 */
export const tempo = (i) => S.tempo.t0 === null ? (i - S.start) * dtMedio() : S.tempo.t0 + (i - S.tempo.q0) * dtMedio();
/**
 * Quadros com ponto do objeto ativo, em ordem.
 * @returns {number[]} Índices dos quadros.
 */
export const sortedMarks = () => [...S.marks.keys()].sort((a, b) => a - b);
/**
 * Prevê a posição da mira no quadro j a partir dos dois últimos pontos marcados antes dele (velocidade
 * constante, com o tempo de cada quadro); com um ponto só, repete a posição dele.
 * @param {number} j Índice do quadro.
 * @returns {{x: number, y: number}|null} Posição prevista em pixels do vídeo, ou null sem pontos antes.
 */
export function predict(j) {
  const ks = sortedMarks().filter((k) => k < j);
  if (!ks.length) return null;
  const b = ks[ks.length - 1], pb = S.marks.get(b);
  if (ks.length < 2) return { x: pb.x, y: pb.y };
  const a = ks[ks.length - 2], pa = S.marks.get(a);
  const ta = tempo(a), tb = tempo(b), tj = tempo(j);
  if (tb - ta <= 0) return { x: pb.x, y: pb.y };
  const f = (tj - tb) / (tb - ta);
  return { x: clampF(pb.x + (pb.x - pa.x) * f, 0, S.dispW), y: clampF(pb.y + (pb.y - pa.y) * f, 0, S.dispH) };
}
