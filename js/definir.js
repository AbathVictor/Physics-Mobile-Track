// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * @file Editor das grandezas definidas pelo usuário, no passo 5, Definir (etapa E4b, decisões do autor em 06/12/2026;
 * o cálculo fica em definidas.js): parâmetros (nome e valor) e funções (nome, expressão e unidade, um texto livre),
 * como o "Define…" do Tracker. Abaixo da expressão em edição, uma fileira de botões insere grandezas, parâmetros,
 * operadores e funções (o teclado do celular não tem θ, ω nem α). Cada função mostra o erro da expressão, se houver, ou
 * o valor no quadro atual do objeto ativo. Mudar o nome de uma função ou parâmetro muda também as expressões e as
 * escolhas (gráfico, tabela, exportar) que o usam; excluir pede dois toques.
 */

import { persist } from "./analise.js";
import { BASICAS, nomeHtml } from "./cinematica.js";
import { rows } from "./dados.js";
import { FUNCOES, VARIAVEIS, atualizarDefinidas, erroNoNome, lerNumero, nomeNovo } from "./definidas.js";
import { S } from "./estado.js";
import { objAtivo } from "./objetos.js";
import { renderPanels } from "./paineis.js";
import { ajustarTeclado, registrarJunto } from "./teclado.js";
import { $, esc, fmtCurto } from "./util.js";

// botões que inserem: as grandezas (com o nome da tela; o texto inserido é o da expressão), operadores e funções
const NOME_DE = Object.fromEntries(Object.entries(VARIAVEIS).map(([n, k]) => [n, BASICAS.includes(k) ? nomeHtml(k) : esc(n)]));
const OPERADORES = ["+", "−", "*", "/", "^", "(", ")", ",", "."];

/**
 * Todos os nomes já usados (parâmetros e funções), menos um.
 * @param {string} [fora] O nome que não conta (o que está sendo renomeado).
 * @returns {string[]} Os nomes.
 */
const nomesUsados = (fora) => [...S.defs.params, ...S.defs.funcs].map((d) => d.nome).filter((n) => n !== fora);
/**
 * Um nome de parâmetro novo: c, c1, c2…
 * @returns {string} O nome.
 */
function nomeParam() {
  const u = nomesUsados();
  if (!u.includes("c")) return "c";
  let i = 1;
  while (u.includes("c" + i)) i++;
  return "c" + i;
}
/**
 * Atualiza o que depende das definições: salvamento, gráfico, tabela e listas.
 */
function mudou() { persist(); renderPanels(); }

// ---------- montar ----------
let estrutura = null;
/**
 * Atualiza o editor: refeito só quando muda a estrutura (quantas definições e os nomes), para não tirar o foco de um
 * campo enquanto se digita; os erros, os valores no quadro atual e os campos fora de edição são atualizados sempre.
 */
export function renderDefinir() {
  const prep = atualizarDefinidas(S.defs);
  const sig = JSON.stringify([S.defs.params.map((p) => p.nome), S.defs.funcs.map((f) => f.nome)]);
  if (sig !== estrutura) {
    estrutura = sig;
    const teclas = $("defTeclas"); teclas.hidden = true; $("defs").append(teclas);
    $("defParams").innerHTML = S.defs.params.map((p, i) => `<div class="def-item" data-p="${i}">
      <div class="def-lin def-linp"><input class="def-nome" data-k="nome" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" aria-label="Nome do parâmetro ${esc(p.nome)}">
      <span class="def-ig">=</span><input class="num def-val" data-k="valor" inputmode="decimal" autocomplete="off" enterkeyhint="done" aria-label="Valor de ${esc(p.nome)}">
      <button type="button" class="btn ghost small sinal" data-sinal aria-label="Trocar o sinal de ${esc(p.nome)}">±</button>
      <button type="button" class="btn ghost small del" data-del aria-label="Excluir o parâmetro ${esc(p.nome)}">✕</button></div>
      <p class="def-msg" aria-live="polite"></p></div>`).join("");
    $("defFuncs").innerHTML = S.defs.funcs.map((f, i) => `<div class="def-item" data-f="${i}">
      <div class="def-lin"><input class="def-nome" data-k="nome" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" aria-label="Nome da função ${esc(f.nome)}">
      <span class="def-ig">=</span><input class="def-expr" data-k="expr" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="ex.: K + m*g*y" aria-label="Expressão de ${esc(f.nome)}">
      <button type="button" class="btn ghost small del" data-del aria-label="Excluir a função ${esc(f.nome)}">✕</button></div>
      <p class="def-msg" aria-live="polite"></p>
      <div class="def-lin2"><label class="def-un">unidade <input data-k="unid" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" maxlength="20" placeholder="opcional" aria-label="Unidade de ${esc(f.nome)}"></label></div></div>`).join("");
  }
  // campos (menos o que está em edição), erros e o valor no quadro atual
  S.defs.params.forEach((p, i) => {
    const el = $("defParams").querySelector(`[data-p="${i}"]`);
    for (const inp of el.querySelectorAll("input[data-k]")) {
      if (document.activeElement !== inp && !inp.classList.contains("bad")) inp.value = inp.dataset.k === "valor" ? String(p.valor).replace(".", ",") : p[inp.dataset.k];
    }
  });
  S.defs.funcs.forEach((f, i) => {
    const el = $("defFuncs").querySelector(`[data-f="${i}"]`);
    for (const inp of el.querySelectorAll("input[data-k]")) {
      if (document.activeElement !== inp && !(inp.dataset.k === "nome" && inp.classList.contains("bad"))) inp.value = f[inp.dataset.k] ?? "";
    }
  });
  mensagens(prep);
  $("defFuncs").previousElementSibling.hidden = !S.defs.funcs.length;
  $("defParams").previousElementSibling.hidden = !S.defs.params.length;
  if (!$("defTeclas").hidden) montarTeclas();
}
/**
 * Abaixo de cada função: o erro da expressão, em vermelho, ou o valor no quadro atual do objeto ativo (menos onde há
 * um aviso de nome inválido, que fica até o próximo toque).
 * @param {{erros: Map<string, string>}} prep O que atualizarDefinidas devolveu.
 */
function mensagens(prep) {
  const o = objAtivo(), q = o && S.frames.length && S.defs.funcs.length ? rows(o).find((r) => r.i === S.cur) : null;
  S.defs.funcs.forEach((f, i) => {
    const el = $("defFuncs").querySelector(`[data-f="${i}"]`);
    if (!el) return;
    const msg = el.querySelector(".def-msg"), erro = prep.erros.get(f.nome);
    el.querySelector(".def-expr").classList.toggle("bad", !!erro);
    if (msg.dataset.nome) return;
    const v = q ? q["d_" + f.nome] : NaN;
    msg.className = "def-msg" + (erro ? " bad" : "");
    msg.textContent = erro ? erro
      : !o ? "" : Number.isFinite(v) ? `${o.nome}, quadro ${S.cur}: ${(f.unid ? `${fmtCurto(v, casas(v))} ${f.unid}` : fmtCurto(v, casas(v)))}`
      : `${o.nome}, quadro ${S.cur}: sem valor neste quadro`;
  });
}
/**
 * Ao trocar de quadro (também no play): atualiza o valor abaixo de cada função, se houver funções (antes, o valor ficava
 * no quadro em que o painel foi montado). Também com o passo Definir escondido, para ele já abrir certo.
 */
export function definirNoQuadro() {
  if (S.defs.funcs.length) mensagens(atualizarDefinidas(S.defs));
}
/**
 * Casas decimais para mostrar um valor com 4 algarismos significativos.
 * @param {number} v O valor.
 * @returns {number} Casas decimais (de 0 a 20; um valor muito pequeno vai para a forma curta, sem virar zero).
 */
const casas = (v) => v === 0 ? 0 : Math.max(0, Math.min(20, 3 - Math.floor(Math.log10(Math.abs(v)))));

// ---------- fileira de botões que inserem na expressão ----------
// com o teclado do celular aberto, a fileira encolhe para uma linha, um grupo de botões por vez (compacto; grupo, que
// começa nas grandezas, as que o teclado não tem)
let exprAtual = null, selecao = [0, 0], compacto = false, grupo = 1;
/**
 * Monta os botões que inserem na expressão: operadores; grandezas, parâmetros e as outras funções definidas; e as
 * funções do Tracker (com o parêntese aberto).
 */
function montarTeclas() {
  const fora = exprAtual?.closest("[data-f]") ? S.defs.funcs[+exprAtual.closest("[data-f]").dataset.f]?.nome : "";
  const b = (txt, rot, rotulo) => `<button type="button" data-ins="${esc(txt)}"${rotulo ? ` aria-label="${esc(rotulo)}"` : ""}>${rot}</button>`;
  const grupos = [
    ["operadores", OPERADORES.map((o) => b(o === "−" ? "-" : o, o, o === "," ? "vírgula, separa os valores de uma função" : o === "." ? "ponto decimal" : "")).join("")],
    ["grandezas", Object.keys(VARIAVEIS).map((n) => b(n, NOME_DE[n])).join("")],
    ...(S.defs.params.length || S.defs.funcs.length > 1 ? [["definidas", [...S.defs.params.map((p) => p.nome), ...S.defs.funcs.map((f) => f.nome).filter((n) => n !== fora)]
      .map((n) => b(n, esc(n))).join("")]] : []),
    ["funções", [...FUNCOES, "pi", "e"].map((f) => b(f === "pi" || f === "e" ? f : f + "(", f === "pi" ? "π" : f)).join("")]];
  const t = $("defTeclas");
  t.classList.toggle("compacto", compacto);
  if (compacto) {
    // uma linha só: o botão do grupo (troca de grupo a cada toque) e os botões do grupo
    grupo %= grupos.length;
    const [titulo, h] = grupos[grupo];
    t.innerHTML = `<div class="def-tl"><button type="button" class="def-gr" data-grupo aria-label="${titulo}; tocar para o próximo grupo">${titulo} ▸</button><span class="def-tb">${h}</span></div>`;
    return;
  }
  t.innerHTML = grupos.map(([titulo, h], j) => `<div class="def-tl"><span class="def-tt">${j ? titulo : ""}</span><span class="def-tb">${h}</span></div>`).join("");
}
/**
 * Mostra os botões logo abaixo da expressão em edição.
 * @param {HTMLInputElement} inp O campo da expressão.
 */
function mostrarTeclas(inp) {
  exprAtual = inp;
  const t = $("defTeclas");
  montarTeclas();
  // logo abaixo da linha da expressão (acima do erro ou valor e da unidade): com o teclado aberto, sobra pouco espaço
  inp.closest(".def-lin").after(t);
  t.hidden = false;
  verTeclas();
}
/**
 * Rola o painel para que a expressão e os botões fiquem à vista, acima do teclado do celular (teclado.js).
 */
function verTeclas() { requestAnimationFrame(ajustarTeclado); }
// com a expressão em foco, os botões que inserem aparecem junto dela, acima do teclado; com o teclado aberto, numa
// linha só (deitado, sobram uns 120 px de painel acima do teclado: não cabem a expressão e as quatro linhas)
registrarJunto((el, teclado) => {
  if (el !== exprAtual || $("defTeclas").hidden) return [];
  if (compacto !== teclado > 0) { compacto = teclado > 0; montarTeclas(); }
  return [$("defTeclas")];
});
document.addEventListener("focusin", (e) => {
  const t = e.target;
  if (t.classList?.contains("def-expr")) mostrarTeclas(t);
  else if (!t.closest?.("#defTeclas")) $("defTeclas").hidden = true;
});
// guarda onde está o cursor (o toque num botão tira o foco do campo)
for (const ev of ["keyup", "select", "input", "click", "blur"]) {
  $("defFuncs").addEventListener(ev, (e) => {
    if (e.target.classList?.contains("def-expr")) selecao = [e.target.selectionStart ?? e.target.value.length, e.target.selectionEnd ?? e.target.value.length];
  }, true);
}
// o toque num botão não tira o foco do campo (onde o navegador deixa) e insere no lugar do cursor
$("defTeclas").addEventListener("mousedown", (e) => e.preventDefault());
$("defTeclas").addEventListener("click", (e) => {
  if (e.target.closest("[data-grupo]")) { grupo++; montarTeclas(); exprAtual?.focus({ preventScroll: true }); return; }
  const b = e.target.closest("[data-ins]"), inp = exprAtual;
  if (!b || !inp || !inp.isConnected) return;
  inp.focus({ preventScroll: true });
  inp.setSelectionRange(selecao[0], selecao[1]);
  inp.setRangeText(b.dataset.ins, selecao[0], selecao[1], "end");
  selecao = [inp.selectionStart, inp.selectionEnd];
  inp.dispatchEvent(new Event("input", { bubbles: true }));
});

// ---------- editar ----------
/**
 * Troca um nome nas expressões (só a palavra inteira, não dentro de outro nome) e nas escolhas do gráfico, da tabela
 * e do exportar.
 * @param {string} de Nome antigo.
 * @param {string} para Nome novo.
 * @param {boolean} funcao Se é uma função (as funções também são grandezas, com a chave "d_" + nome).
 */
function renomear(de, para, funcao) {
  const re = new RegExp(`(?<![\\p{L}\\p{N}_])${de.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}_])`, "gu");
  for (const f of S.defs.funcs) f.expr = f.expr.replace(re, para);
  if (!funcao) return;
  const k = (g) => g === "d_" + de ? "d_" + para : g;
  S.plotVar = k(S.plotVar); S.plotX = k(S.plotX);
  S.colunas = S.colunas.map(k); S.expGr = S.expGr.map(k); S.gf.ys = S.gf.ys.map(k); S.gf.x = k(S.gf.x);
}
/**
 * A definição (parâmetro ou função) de um elemento do editor.
 * @param {Element} el Um elemento dentro da linha.
 * @returns {{d: object, lista: object[], i: number, item: Element, funcao: boolean}|null} A definição, a lista em que
 * está, o índice, a linha e se é função.
 */
function defDe(el) {
  const item = el.closest(".def-item"); if (!item) return null;
  const funcao = "f" in item.dataset, lista = funcao ? S.defs.funcs : S.defs.params, i = +(funcao ? item.dataset.f : item.dataset.p);
  return lista[i] ? { d: lista[i], lista, i, item, funcao } : null;
}
/**
 * Mostra ou tira o aviso de nome inválido de uma linha.
 * @param {Element} item A linha.
 * @param {string} txt O aviso ("" tira).
 */
function avisoNome(item, txt) {
  const msg = item.querySelector(".def-msg");
  if (txt) { msg.dataset.nome = "1"; msg.className = "def-msg bad"; msg.textContent = txt; }
  else delete msg.dataset.nome;
}
for (const id of ["defParams", "defFuncs"]) {
  const box = $(id);
  box.addEventListener("input", (e) => {
    const inp = e.target, k = inp.dataset.k, r = defDe(inp); if (!r || !k) return;
    if (k === "nome") {
      // o nome muda ao sair do campo; aqui, só o aviso
      const erro = inp.value.trim() === r.d.nome ? "" : erroNoNome(inp.value.trim(), nomesUsados(r.d.nome));
      inp.classList.toggle("bad", !!erro); avisoNome(r.item, erro);
      return;
    }
    if (k === "valor") {
      // só o sinal (do botão ±): o número ainda vem, sem aviso e sem guardar
      if (/^\s*[-−]\s*$/.test(inp.value)) {
        inp.classList.remove("bad"); avisoNome(r.item, "");
        const msg = r.item.querySelector(".def-msg"); msg.className = "def-msg"; msg.textContent = "";
        return;
      }
      const v = lerNumero(inp.value), bad = !Number.isFinite(v);
      inp.classList.toggle("bad", bad);
      avisoNome(r.item, bad ? "escreva um número (9,8 ou 9.8)" : "");
      if (bad) return;
      r.d.valor = v;
    } else r.d[k] = inp.value;
    mudou();
  });
  box.addEventListener("change", (e) => {
    const inp = e.target, r = defDe(inp); if (!r || inp.dataset.k !== "nome") return;
    const novo = inp.value.trim();
    if (novo !== r.d.nome && !erroNoNome(novo, nomesUsados(r.d.nome))) {
      renomear(r.d.nome, novo, r.funcao);
      r.d.nome = novo;
    }
    inp.classList.remove("bad"); avisoNome(r.item, "");
    inp.value = r.d.nome;
    mudou();
  });
  // ao sair do valor com só o sinal (do botão ±), volta o valor guardado
  box.addEventListener("focusout", (e) => {
    const inp = e.target, r = defDe(inp);
    if (r && inp.dataset.k === "valor" && /^\s*[-−]\s*$/.test(inp.value)) inp.value = String(r.d.valor).replace(".", ",");
  });
  // excluir: dois toques (o primeiro arma o botão por 3 s)
  box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-del]"), r = b && defDe(b); if (!r) return;
    if (!b.classList.contains("arm")) {
      b.classList.add("arm"); b.textContent = "excluir?";
      setTimeout(() => { if (b.isConnected) { b.classList.remove("arm"); b.textContent = "✕"; } }, 3000);
      return;
    }
    r.lista.splice(r.i, 1);
    mudou();
  });
}
$("defParamAdd").addEventListener("click", () => {
  S.defs.params.push({ nome: nomeParam(), valor: 0 });
  mudou();
  $("defParams").lastElementChild?.querySelector(".def-nome")?.focus();
});
$("defFuncAdd").addEventListener("click", () => {
  S.defs.funcs.push({ nome: nomeNovo(nomesUsados()), expr: "", unid: "" });
  mudou();
  $("defFuncs").lastElementChild?.querySelector(".def-expr")?.focus();
});
