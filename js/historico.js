// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * @file Desfazer e refazer (fase 2 das ferramentas do Tracker que faltam; decisões do autor em 08/12/2026). Cada ação
 * do usuário que muda os dados da análise vira um passo: antes dela, guarda-se uma cópia dos dados (o mesmo formato do
 * salvamento). Os dados são os pontos, as massas e os centros de massa, a escala, os eixos, o intervalo e o passo, a
 * unidade das massas, a taxa de gravação e o tempo inicial e as grandezas definidas; as escolhas de exibição (gráfico,
 * tabela, exportar, rastro, vetores, graus ou radianos) ficam de fora, como no Tracker, que desfaz edições.
 *
 * O passo nasce em cada persist() (analise.js) que muda os dados. Enquanto um campo de texto está em edição, espera a
 * saída do campo (digitar "30" é um passo, não dois); durante o rastreamento automático, espera o fim (o rastreamento
 * inteiro é um passo). Até 50 passos (decisão do autor), com um teto de memória; o histórico zera ao abrir outro vídeo
 * e não vai no salvamento, como no Tracker. Ao desfazer ou refazer um ponto num quadro só, o vídeo vai àquele quadro.
 */

import { aoPersistir, clampI, conferirMedidas, conferirTempo, persist } from "./analise.js";
import { conferirEscolhas } from "./dados.js";
import { conferirSalvas } from "./definidas.js";
import { render } from "./desenho.js";
import { S } from "./estado.js";
import { IC } from "./icones.js";
import { show } from "./navegacao.js";
import { desserializar, serializar } from "./objetos.js";
import { renderPanels } from "./paineis.js";
import { editavel } from "./teclado.js";
import { $, toast } from "./util.js";

export const MAX_PASSOS = 50;
// teto de memória das cópias guardadas (caracteres); só pesa com muitas massas e milhares de pontos
const MAX_CHARS = 20e6;
let desfazer = [], refazer = [], atual = null, aplicando = false;

/**
 * Cópia dos dados da análise, em texto (o mesmo formato do salvamento).
 * @returns {string} Os dados.
 */
const foto = () => JSON.stringify({
  start: S.start, end: S.end, every: S.every, scale: S.scale, axes: S.axes, massUnit: S.massUnit,
  objs: serializar(S.objs), tempo: S.tempo, defs: S.defs, medidas: S.medidas,
});
/**
 * Diz se o usuário está escrevendo num campo (o passo espera a saída do campo).
 * @returns {boolean} Se há um campo de texto em foco (fora o de escolher o arquivo).
 */
const emEdicao = () => editavel(document.activeElement);
/**
 * Ativa ou desativa os botões ↶ e ↷ (sem histórico, sem vídeo ou durante o rastreamento, desativados).
 */
export function atualizarBotoes() {
  const livre = S.frames.length > 0 && !S.tracking;
  $("lDesfazer").disabled = !livre || !desfazer.length;
  $("lRefazer").disabled = !livre || !refazer.length;
}
/**
 * Começa o histórico do vídeo aberto (vazio), com os dados de agora como ponto de partida; sem vídeo, só zera.
 */
export function iniciarHistorico() {
  desfazer = []; refazer = [];
  atual = S.frames.length ? foto() : null;
  atualizarBotoes();
}
/**
 * Registra um passo se os dados mudaram desde o último (chamada a cada persist(), na saída de um campo e no fim do
 * rastreamento): a cópia anterior vai para o desfazer, e o refazer se perde.
 */
export function registrar() {
  if (aplicando || !S.frames.length || S.tracking || emEdicao()) return;
  const f = foto();
  if (atual === null) { atual = f; return; }
  if (f === atual) return;
  desfazer.push(atual); refazer = []; atual = f;
  let total = desfazer.reduce((s, x) => s + x.length, 0);
  while (desfazer.length > MAX_PASSOS || (desfazer.length > 1 && total > MAX_CHARS)) total -= desfazer.shift().length;
  atualizarBotoes();
}
/**
 * Põe no estado os dados de uma cópia, mantendo o objeto ativo (pelo nome) e tirando das escolhas o que deixou de
 * existir (objetos comparados, exportados, somados ou da imagem do gráfico; grandezas definidas excluídas).
 * @param {string} txt A cópia.
 */
function aplicar(txt) {
  const d = JSON.parse(txt), N = S.frames.length, nomeAtivo = S.objs[S.ativo]?.nome;
  S.start = clampI(d.start, 0, N - 1); S.end = clampI(d.end, S.start, N - 1);
  if ([1, 2, 3, 5, 10].includes(d.every)) S.every = d.every;
  S.scale = d.scale; S.axes = d.axes; S.massUnit = d.massUnit;
  S.objs = desserializar(d.objs, N);
  const i = S.objs.findIndex((o) => o.nome === nomeAtivo);
  S.ativo = i >= 0 ? i : Math.max(0, Math.min(S.ativo, S.objs.length - 1));
  S.tempo = conferirTempo(d.tempo || {}, N);
  S.defs = conferirSalvas(d.defs);
  S.medidas = conferirMedidas(d.medidas, S.dispW, S.dispH);
  const existe = (n) => S.objs.some((o) => o.nome === n);
  S.comparar = new Set([...S.comparar].filter(existe));
  S.expFora = new Set([...S.expFora].filter(existe));
  S.soma = { ...S.soma, objs: S.soma.objs.filter(existe) };
  if (S.gf.objs) { const g = S.gf.objs.filter(existe); S.gf = { ...S.gf, objs: g.length ? g : null }; }
  for (const k of [...S.vetSoltos.keys()]) if (!existe(k.split(":")[0])) S.vetSoltos.delete(k);
  S.vetSel = null;
  conferirEscolhas();
  aplicando = true;
  try { persist(); } finally { aplicando = false; }
  atual = txt;
}
/**
 * Descreve o que muda de uma cópia para outra ("ponto da massa A no quadro 12", "escala", "45 pontos da massa A"…) e
 * o quadro a mostrar (o do ponto, quando a mudança é um ponto num quadro só).
 * @param {string} a A cópia de antes.
 * @param {string} b A cópia de depois.
 * @returns {{txt: string, quadro: number|null}} A descrição e o quadro (ou null).
 */
export function descrever(a, b) {
  const A = JSON.parse(a), B = JSON.parse(b), partes = [], igual = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  let quadro = null, soPontos = 0;
  if (A.start !== B.start || A.end !== B.end) partes.push("intervalo");
  if (A.every !== B.every) partes.push("passo da marcação");
  if (!igual(A.scale, B.scale)) partes.push("escala");
  if (!igual(A.axes, B.axes)) partes.push("eixos");
  if (A.massUnit !== B.massUnit) partes.push("unidade das massas");
  if (!igual(A.tempo, B.tempo)) partes.push("taxa de gravação e tempo inicial");
  if (!igual(A.defs, B.defs)) partes.push("grandezas definidas");
  for (const [l, nome] of [["fitas", "fita métrica"], ["transf", "transferidor"]]) {
    const a = A.medidas?.[l] || [], b = B.medidas?.[l] || [];
    for (const n of [...new Set([...a, ...b].map((m) => m.n))].sort((x, y) => x - y)) {
      if (!igual(a.find((m) => m.n === n), b.find((m) => m.n === n))) partes.push(`${nome} ${n}`);
    }
  }
  const nome = (o) => (o.tipo === "massa" ? "massa " : "cm ") + o.letra, chaves = new Map();
  for (const o of A.objs) chaves.set(nome(o), [o, null]);
  for (const o of B.objs) chaves.set(nome(o), [chaves.get(nome(o))?.[0] ?? null, o]);
  for (const [n, [x, y]] of chaves) {
    if (!x || !y) { partes.push(n); continue; }
    if (x.tipo === "cm") { if (!igual(x.massas, y.massas)) partes.push(n); continue; }
    const mx = new Map(x.marks.map(([q, p]) => [q, JSON.stringify(p)])), my = new Map(y.marks.map(([q, p]) => [q, JSON.stringify(p)]));
    const qs = [...new Set([...mx.keys(), ...my.keys()])].filter((q) => mx.get(q) !== my.get(q));
    if (qs.length === 1) { partes.push(`ponto da ${n} no quadro ${qs[0]}`); quadro = qs[0]; soPontos++; }
    else if (qs.length) { partes.push(`${qs.length} pontos da ${n}`); soPontos += 2; }
    if (!igual(x.massa, y.massa)) partes.push(`valor da ${n}`);
    if ((x.cor || "") !== (y.cor || "")) partes.push(`cor da ${n}`);
  }
  // o quadro só vale quando a mudança é exatamente um ponto
  if (partes.length !== 1 || soPontos !== 1) quadro = null;
  const txt = partes.length <= 2 ? partes.join(" e ") : `${partes.slice(0, 2).join(", ")} e mais ${partes.length - 2}`;
  return { txt: txt || "nada visível", quadro };
}
/**
 * Volta (desfazer) ou avança (refazer) um passo: sai antes do campo em edição (o que foi digitado vira um passo),
 * aplica a cópia, avisa o que mudou e, se foi um ponto num quadro só, vai àquele quadro.
 * @param {boolean} voltar true para desfazer, false para refazer.
 */
function andar(voltar) {
  if (!S.frames.length || S.tracking) return;
  if (emEdicao()) document.activeElement.blur();
  registrar();
  const de = voltar ? desfazer : refazer, para = voltar ? refazer : desfazer;
  if (!de.length) { atualizarBotoes(); return; }
  const antes = atual, alvo = de.pop();
  para.push(antes);
  aplicar(alvo);
  const { txt, quadro } = descrever(antes, alvo);
  renderPanels();
  if (quadro !== null && quadro !== S.cur) show(quadro); else render();
  toast(`${voltar ? "Desfeito" : "Refeito"}: ${txt}`);
  atualizarBotoes();
}
/**
 * Desfaz o último passo (botão ↶).
 */
export const desfazerPasso = () => andar(true);
/**
 * Refaz o último passo desfeito (botão ↷).
 */
export const refazerPasso = () => andar(false);

aoPersistir(registrar);
// a saída de um campo de texto fecha o passo do que foi digitado
document.addEventListener("focusout", () => setTimeout(() => { if (!emEdicao()) registrar(); }, 0));
$("lDesfazer").innerHTML = IC.desfazer; $("lRefazer").innerHTML = IC.refazer;
$("lDesfazer").addEventListener("click", desfazerPasso);
$("lRefazer").addEventListener("click", refazerPasso);
