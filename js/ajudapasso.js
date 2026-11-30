// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * @file Botão "?" das instruções de um passo (pedido do autor, 28/11/2026, primeiro na etapa Marcar; desde
 * 29/11/2026, a pedido do autor, em todos os passos): em vez do texto corrido, um botão redondo no título do passo, que
 * abre as instruções numa lista suspensa (popup.js).
 *
 * Basta pôr o atributo data-ajuda num passo (section.block): as notas dele (p.note sem id) ficam escondidas no próprio
 * passo, e a página Ajuda da gaveta ≡ continua a lê-las dali; o botão mostra uma cópia delas.
 */

import { criarPopup } from "./popup.js";
import { $ } from "./util.js";

const pop = $("ajudaPop");
for (const bloco of document.querySelectorAll(".block[data-ajuda]")) {
  const h = bloco.querySelector("h2"), notas = [...bloco.querySelectorAll(".note:not([id])")];
  if (!h || !notas.length) continue;
  const titulo = (h.querySelector(".n") ? h.childNodes[1] : h.firstChild)?.textContent?.trim() || "este passo";
  const b = document.createElement("button");
  b.type = "button"; b.className = "ajuda-btn"; b.textContent = "?";
  b.setAttribute("aria-haspopup", "dialog"); b.setAttribute("aria-expanded", "false");
  b.setAttribute("aria-label", `Como usar: ${titulo}`); b.title = `Como usar: ${titulo}`;
  // o botão vai logo depois do nome do passo, antes da situação ou do objeto (à direita)
  const st = h.querySelector(".st, .objtag");
  h.insertBefore(b, st || null);
  criarPopup(b, pop, "ajuda-passo", () => { pop.innerHTML = notas.map((n) => `<p>${n.innerHTML}</p>`).join(""); });
}
