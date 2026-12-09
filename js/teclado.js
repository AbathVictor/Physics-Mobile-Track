// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * @file O teclado do celular sem esconder o campo em edição (problema relatado pelo autor em 06/12/2026: com o celular
 * deitado, o "+ parâmetro" do passo Definir criava o campo perto do fim do painel e o teclado o cobria). O Chrome do
 * Android, ao abrir o teclado, só encolhe a área visível (visualViewport), e o painel, sem conteúdo abaixo do campo,
 * não tinha para onde rolar. Enquanto o teclado está aberto, o painel que rola ganha embaixo um espaço do tamanho do
 * teclado, e o campo em foco (com o que deve aparecer junto dele, como a fileira de botões do Definir) é rolado para
 * a parte visível, logo acima do teclado.
 */

// abaixo disto, a diferença de altura não é o teclado (barras do navegador, arredondamento)
const MIN_TECLADO = 60;
const FOLGA = 8;
const juntos = [];
let painel = null;

/**
 * Registra quem diz o que deve aparecer junto do campo em foco (além dele). É chamada antes da medida, com a altura do
 * teclado: pode arrumar o que vai junto para caber (o Definir encolhe a fileira de botões para uma linha).
 * @param {function(HTMLElement, number): HTMLElement[]} fn Recebe o campo e a altura do teclado (0 sem ele) e devolve
 * os elementos que vão junto.
 */
export const registrarJunto = (fn) => { juntos.push(fn); };
/**
 * Diz se o elemento abre o teclado (campo de texto ou de número; não caixa de marcar, botão, faixa, arquivo).
 * @param {Element|null} el O elemento.
 * @returns {boolean} Se abre o teclado.
 */
export const editavel = (el) => !!el?.matches?.("input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=file]):not([type=color]), textarea, [contenteditable=true]");
/**
 * O primeiro ancestral que rola na vertical.
 * @param {HTMLElement} el O elemento.
 * @returns {HTMLElement|null} O painel que rola, ou null.
 */
function rolavel(el) {
  for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(e).overflowY)) return e;
  }
  return null;
}
/**
 * Altura do teclado: o quanto a área visível (visualViewport) acaba acima do fim da tela do aplicativo. Com a página
 * ampliada pela pinça, a área visível também encolhe, e não dá para saber se é o teclado: conta como sem teclado.
 * @returns {{teclado: number, topo: number, base: number}} A altura do teclado e a faixa visível, em px da tela.
 */
function areaVisivel() {
  const vv = window.visualViewport, alt = document.documentElement.clientHeight;
  if (!vv || Math.abs((vv.scale || 1) - 1) > 0.01) return { teclado: 0, topo: 0, base: alt };
  const base = vv.offsetTop + vv.height;
  return { teclado: Math.max(0, alt - base), topo: vv.offsetTop, base };
}
/**
 * Tira o espaço do teclado do painel.
 */
function soltar() {
  if (painel) painel.style.paddingBottom = "";
  painel = null;
}
/**
 * Com o teclado aberto e um campo em foco dentro de um painel que rola: rola até o campo (e o que vai junto dele) ficar
 * à vista, logo acima do teclado, dando ao painel, se for preciso rolar, um espaço embaixo do tamanho do teclado (sem
 * ele, um campo perto do fim não teria para onde subir); se não cabe tudo, o campo fica no alto da parte visível. Um
 * campo que já está à vista não mexe em nada (a gaveta dos objetos, que cresce com o conteúdo, cresceria à toa). Sem
 * teclado, tira o espaço.
 */
export function ajustarTeclado() {
  const el = document.activeElement, { teclado, topo, base } = areaVisivel(), aberto = teclado > MIN_TECLADO;
  const extra = editavel(el) ? juntos.flatMap((fn) => fn(el, aberto ? teclado : 0) || []) : [];
  const p = editavel(el) && aberto ? rolavel(el) : null;
  if (p !== painel) soltar();
  if (!p) return;
  painel = p;
  const els = [el, ...extra].filter((e) => e && !e.hidden && e.isConnected);
  const rs = els.map((e) => e.getBoundingClientRect()), rp = p.getBoundingClientRect();
  const cima = Math.max(topo, rp.top) + FOLGA, baixo = Math.min(base, rp.bottom) - FOLGA;
  const t = rs[0].top, b = Math.max(...rs.map((r) => r.bottom));
  // desce o que falta para o fim aparecer, sem passar o campo para cima da parte visível
  const d = b > baixo ? Math.min(b - baixo, t - cima) : t < cima ? t - cima : 0;
  // o espaço do teclado entra só quando é preciso rolar, e fica até o teclado fechar (tirar e pôr de novo faria o
  // campo pular); a altura do teclado pode mudar com ele aberto (a fileira de sugestões)
  const quer = teclado + FOLGA + "px";
  if ((d > 1 || p.style.paddingBottom) && p.style.paddingBottom !== quer) p.style.paddingBottom = quer;
  if (Math.abs(d) > 1) p.scrollTop += d;
}
/**
 * Ajusta depois que o navegador termina de mudar a tela (o teclado abre um pouco depois do foco).
 */
const depois = () => requestAnimationFrame(ajustarTeclado);
/**
 * Troca o sinal de um número escrito: tira o "-" do começo ou põe um; um campo vazio ou com zero vira só "-", para
 * o usuário seguir escrevendo.
 * @param {string} s O texto do campo.
 * @returns {string} O texto com o sinal trocado.
 */
export const trocarSinal = (s) => {
  const t = s.trim();
  if (/^[-−]/.test(t)) return t.slice(1);
  return /^(0([.,]0*)?)?$/.test(t) ? "-" : "-" + t;
};
// o botão ± ao lado dos campos que aceitam número negativo (valor do parâmetro no Definir, ângulo do eixo x): o
// teclado numérico de muitos celulares não tem o sinal de menos (relatado pelo autor em 06/12/2026). O toque no botão
// não tira o foco do campo, e o teclado fica aberto.
document.addEventListener("mousedown", (e) => { if (e.target.closest?.("[data-sinal]")) e.preventDefault(); });
document.addEventListener("click", (e) => {
  const inp = e.target.closest?.("[data-sinal]")?.previousElementSibling;
  if (!inp?.matches("input")) return;
  inp.value = trocarSinal(inp.value);
  if (document.activeElement === inp) inp.setSelectionRange(inp.value.length, inp.value.length);
  inp.dispatchEvent(new Event("input", { bubbles: true }));
  inp.dispatchEvent(new Event("change", { bubbles: true }));
});
window.visualViewport?.addEventListener("resize", depois);
window.visualViewport?.addEventListener("scroll", depois);
document.addEventListener("focusin", depois);
document.addEventListener("focusout", () => setTimeout(() => { if (!editavel(document.activeElement)) soltar(); }, 0));
