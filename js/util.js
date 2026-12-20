// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * @file Utilidades sem estado: acesso a elementos ($), números em pt-BR (fmt, parseNum), texto seguro em HTML (esc),
 * localStorage protegido (LS), avisos (toast) e contas simples (clampF, dist).
 */

/**
 * Devolve o elemento da página com esse id.
 * @param {string} id Id do elemento.
 * @returns {HTMLElement|null} O elemento, ou null se não existir.
 */
export const $ = (id) => document.getElementById(id);

const nfCache = {};
/**
 * Devolve (e guarda para reusar) o formatador pt-BR com d casas decimais fixas, sem separador de milhar.
 * @param {number} d Casas decimais.
 * @returns {Intl.NumberFormat} O formatador.
 */
const nf = (d) => nfCache[d] || (nfCache[d] = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: false }));
/**
 * Formata um número em pt-BR (vírgula decimal, sinal de menos tipográfico "−"), com d casas; zero sem sinal.
 * @param {number} v Valor.
 * @param {number} d Casas decimais.
 * @returns {string} O número formatado, ou "—" se não for um número finito.
 */
export const fmt = (v, d) => Number.isFinite(v) ? nf(d).format(Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).replace("-", "−") : "—";

// números longos (decisão do autor, 06/12/2026): com mais de MAX_DIGITOS algarismos, contando as casas decimais, o
// número vai para a forma curta "4,12346·10⁶" (no máximo MAX_DIGITOS algarismos na mantissa)
export const MAX_DIGITOS = 6;
const SOBRE = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
/**
 * Potência de 10 escrita com expoente sobrescrito: "·10⁶", "·10⁻⁵".
 * @param {number} e O expoente (inteiro).
 * @returns {string} O texto.
 */
export const vezes10 = (e) => "·10" + String(e).replace(/[-\d]/g, (c) => SOBRE[c]);
/**
 * Conta os algarismos de um número já formatado (a parte inteira e as casas decimais).
 * @param {string} s O número formatado.
 * @returns {number} Quantos algarismos.
 */
export const digitos = (s) => (s.match(/\d/g) || []).length;
/**
 * Expoente de 10 de um valor diferente de zero: o n de "m·10ⁿ", com 1 ≤ |m| < 10 (sem o erro de log10(1000) dar
 * 2,999…).
 * @param {number} v O valor.
 * @returns {number} O expoente.
 */
export function expoente(v) {
  let e = Math.floor(Math.log10(Math.abs(v)));
  if (Math.abs(v) >= 10 ** (e + 1)) e++;
  else if (Math.abs(v) < 10 ** e) e--;
  return e;
}
/**
 * Casas decimais que dão n algarismos significativos a um valor (o maior de uma coluna): 2,3456 com 3 → 2 casas
 * (2,35); 1234,5 com 3 → 0 casas (1235: a parte inteira passa dos algarismos pedidos, mas não perde nenhum); um valor
 * que arredonda para a potência de 10 seguinte (9,9996 com 4 → 10,00) fica com uma casa a menos.
 * @param {number} m O valor (em módulo; 0 dá n − 1 casas).
 * @param {number} n Algarismos significativos.
 * @returns {number} Casas decimais (de 0 a 20).
 */
export function casasPara(m, n) {
  if (!(m > 0)) return Math.max(0, n - 1);
  const e = expoente(m);
  let d = n - 1 - e;
  if (d >= 0 && Math.abs(Number(m.toFixed(Math.min(d, 100)))) >= 10 ** (e + 1)) d--;
  return Math.max(0, Math.min(20, d));
}
/**
 * Formata como fmt, mas um número com mais de MAX_DIGITOS algarismos (contando as casas decimais) sai na forma curta,
 * com os algarismos significativos que ele tinha, até MAX_DIGITOS: 4123456,7 → "4,12346·10⁶"; 0,0000123 →
 * "1,23·10⁻⁵".
 * @param {number} v Valor.
 * @param {number} d Casas decimais da forma comum.
 * @returns {string} O número formatado, ou "—" se não for um número finito.
 */
export function fmtCurto(v, d) {
  const s = fmt(v, d);
  if (!Number.isFinite(v) || digitos(s) <= MAX_DIGITOS) return s;
  const r = Number(v.toFixed(Math.min(d, 100)));
  if (r === 0) return s;
  let e = expoente(r), md = Math.max(0, Math.min(MAX_DIGITOS - 1, e + d));
  // a mantissa arredondada pode virar 10 (9,999996 → 10,00000): sobe o expoente
  if (Math.abs(Number((r / 10 ** e).toFixed(md))) >= 10) { e++; md = Math.max(0, Math.min(MAX_DIGITOS - 1, e + d)); }
  return fmt(r / 10 ** e, md) + vezes10(e);
}
/**
 * Números da escala de um eixo do gráfico: na forma comum, com d casas; se algum passar de MAX_DIGITOS algarismos,
 * todos (menos o zero) na forma curta, com a mesma potência de 10 (a do maior) e as casas que o passo pede, para o
 * eixo ler de um jeito só: 0 · 0,5·10⁶ · 1,0·10⁶ · 1,5·10⁶.
 * @param {number[]} vals Os valores das marcas.
 * @param {number} passo O passo entre as marcas.
 * @param {number} d Casas decimais da forma comum.
 * @returns {string[]} O texto de cada marca.
 */
export function rotulosEscala(vals, passo, d) {
  const comum = vals.map((v) => fmt(v, d));
  if (!comum.some((s) => digitos(s) > MAX_DIGITOS)) return comum;
  const e = expoente(Math.max(...vals.map(Math.abs))), md = Math.max(0, e - expoente(passo));
  return vals.map((v) => v === 0 ? "0" : fmt(v / 10 ** e, md) + vezes10(e));
}
/**
 * Formata um tamanho em bytes como kB, MB ou GB (base 1000), em pt-BR.
 * @param {number} b Tamanho em bytes.
 * @returns {string} Por exemplo "4,1 MB".
 */
export const fmtBytes = (b) => b >= 1e9 ? fmt(b / 1e9, 2) + " GB" : b >= 1e6 ? fmt(b / 1e6, 1) + " MB" : fmt(b / 1e3, 0) + " kB";
/**
 * Escapa &, <, > e " para pôr um texto dentro de HTML.
 * @param {*} s Texto (ou valor convertido em texto).
 * @returns {string} O texto escapado.
 */
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
/**
 * Lê um número digitado pelo usuário: aceita vírgula ou ponto decimal, espaços, o menos tipográfico e notação
 * científica.
 * @param {*} s Texto digitado.
 * @returns {number} O número, ou NaN se o texto não for um número.
 */
export function parseNum(s) {
  if (s == null) return NaN;
  const t = String(s).trim().replace(/\s/g, "").replace(/[−–]/g, "-").replace(",", ".");
  if (!t) return NaN;
  return /^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(t) ? Number(t) : NaN;
}
/**
 * Preenche uma lista de definições (<dl>) com pares rótulo e valor (o diagnóstico, o intervalo).
 * @param {HTMLElement} el O elemento <dl>.
 * @param {Array<[string, string]>} pairs Pares [rótulo, valor].
 */
export function kv(el, pairs) { el.innerHTML = pairs.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join(""); }
/**
 * Mostra um aviso curto embaixo da tela por 2,6 s (um aviso novo substitui o anterior).
 * @param {string} msg Texto do aviso.
 */
export function toast(msg) { const t = $("toast"); t.textContent = msg; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => { t.hidden = true; }, 2600); }
export const LS = {
  get(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
/**
 * Distância entre dois pontos.
 * @param {{x: number, y: number}} a Primeiro ponto.
 * @param {{x: number, y: number}} b Segundo ponto.
 * @returns {number} A distância.
 */
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/**
 * Limita um valor ao intervalo [a, b].
 * @param {number} v Valor.
 * @param {number} a Mínimo.
 * @param {number} b Máximo.
 * @returns {number} O valor limitado.
 */
export const clampF = (v, a, b) => Math.max(a, Math.min(b, v));
