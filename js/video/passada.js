// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * @file Passada própria pelo vídeo: um decodificador à parte lê, em ordem, os quadros de um trecho e entrega os que
 * interessam (o estrobo guarda cópias pequenas; a saída, fase 11, desenha a imagem e o vídeo com as marcas). Enquanto
 * ela anda, S.passada fica ligado e o decodificador do aplicativo espera: um decodificador só por vez, como no
 * rastreamento. Os quadros são identificados pela ordem dentro do grupo, não pelo carimbo de tempo (armadilha 3 do
 * HandOff).
 */

import { S } from "../estado.js";
import { lerBytes } from "./leitor.js";

/**
 * Os bytes de uma amostra do vídeo (o mesmo que lerAmostra do decodificador, sem importá-lo: ele importa a tela).
 * @param {number} d A amostra (ordem de decodificação).
 * @returns {Promise<Uint8Array>} Os bytes.
 */
const lerAmostra = (d) => { const s = S.samples[d]; return lerBytes(S.file, s.offset, s.offset + s.size); };

// a passada em andamento (uma só por vez)
let atual = null;
/**
 * Diz se há uma passada em andamento.
 * @returns {boolean} Em andamento.
 */
export const passadaAtiva = () => !!atual;
/**
 * Interrompe a passada em andamento (o rastreamento, que usa o decodificador, chama isto antes de começar).
 * @returns {Promise<void>} Quando ela terminou de fato.
 */
export async function pararPassada() {
  const p = atual;
  if (!p) return;
  p.parar = true;
  await p.fim;
}

/**
 * Lê os quadros de i0 a i1 (dos grupos que os contêm) com um decodificador à parte e chama aoQuadro com cada quadro de
 * `na`, na ordem do vídeo. O quadro entregue é fechado logo depois: aoQuadro tem de usá-lo ali mesmo (desenhar).
 * @param {number} i0 O primeiro quadro.
 * @param {number} i1 O último quadro.
 * @param {Set<number>} na Os quadros que interessam.
 * @param {function(number, VideoFrame): void} aoQuadro Recebe o quadro (índice e imagem, ainda sem girar).
 * @param {function(): Promise<void>} [esperar] Chamada a cada amostra enviada, para segurar o ritmo (a saída espera
 *   o codificador de vídeo).
 * @returns {{parar: boolean, fim: Promise<{ok: boolean, erro: *}>}} A passada: parar = true a interrompe; fim diz se
 *   ela chegou ao fim sem erro nem interrupção.
 */
export function passada(i0, i1, na, aoQuadro, esperar) {
  const p = { parar: false, fim: null };
  atual = p; S.passada = true;
  p.fim = (async () => {
    const gen = S.gen, F = S.frames;
    while (S.busy) await new Promise((r) => setTimeout(r, 20));
    if (S.decoder) { try { if (S.decoder.state !== "closed") S.decoder.close(); } catch {} S.decoder = null; }
    const order = []; let q = 0, erro = null;
    const dec = new VideoDecoder({
      output: (f) => {
        try {
          const k = order[q++];
          if (k == null || p.parar || gen !== S.gen || !na.has(k)) return;
          aoQuadro(k, f);
        } catch (e) { erro = erro || e; p.parar = true; }
        finally { f.close(); }
      },
      error: (e) => { erro = erro || e; p.parar = true; },
    });
    try {
      dec.configure(S.cfg);
      let d = S.gopStart[F[i0].d];
      const dEnd = S.gopEnd[F[i1].d];
      while (d <= dEnd && !p.parar && gen === S.gen) {
        const g1 = S.gopEnd[d], P = [];
        for (let k = d; k <= g1; k++) P.push(S.presOf[k]);
        P.sort((a, b) => a - b); order.push(...P);
        for (let k = d; k <= g1 && !p.parar; k++) {
          const s = S.samples[k], data = await lerAmostra(k);
          if (p.parar || gen !== S.gen) break;
          dec.decode(new EncodedVideoChunk({ type: k === d ? "key" : "delta", timestamp: Math.round(s.cts * 1e6 / S.ts), data }));
          while (dec.decodeQueueSize > 3 && !p.parar) await new Promise((r) => setTimeout(r, 2));
          if (esperar) await esperar();
        }
        d = g1 + 1;
      }
      if (!p.parar) await dec.flush();
    } catch (e) { if (!p.parar) erro = erro || e; }
    try { if (dec.state !== "closed") dec.close(); } catch {}
    if (atual === p) { atual = null; S.passada = false; }
    return { ok: !p.parar && !erro && gen === S.gen, erro };
  })();
  return p;
}

/**
 * Desenha um quadro do decodificador já girado (pela orientação gravada no arquivo) ocupando a tela toda.
 * @param {OffscreenCanvasRenderingContext2D|CanvasRenderingContext2D} g O contexto.
 * @param {VideoFrame} f O quadro.
 * @param {number} w A largura da tela.
 * @param {number} h A altura da tela.
 */
export function desenharGirado(g, f, w, h) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.translate(w / 2, h / 2); g.rotate(S.rot * Math.PI / 180);
  const rw = S.rot % 180 ? h : w, rh = S.rot % 180 ? w : h;
  g.drawImage(f, -rw / 2, -rh / 2, rw, rh);
  g.setTransform(1, 0, 0, 1, 0, 0);
}
