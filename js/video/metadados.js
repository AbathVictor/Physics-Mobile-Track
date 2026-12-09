// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * @file Metadados "mdta" do índice do vídeo (caixa moov), que o mp4box.js não lê: as chaves (caixa keys) e os valores
 * (caixa ilst) que o Android grava, como a taxa de captura da câmera lenta ("com.android.capture.fps"). Um vídeo em
 * câmera lenta pode ser gravado a 240 quadros/s e salvo para tocar a 30: as marcas de tempo do arquivo são as de 30, e
 * só essa chave diz a taxa da gravação. Sem DOM: testado no Node (tests/test_calculo.mjs).
 */

/**
 * Inteiro de 32 bits sem sinal, big-endian.
 * @param {DataView} d Os bytes.
 * @param {number} o Posição.
 * @returns {number} O inteiro.
 */
const u32 = (d, o) => d.getUint32(o);
/**
 * Os 4 caracteres do tipo de uma caixa.
 * @param {DataView} d Os bytes.
 * @param {number} o Posição do tipo.
 * @returns {string} O tipo ("moov", "meta"…).
 */
const tipo = (d, o) => o + 4 <= d.byteLength ? String.fromCharCode(d.getUint8(o), d.getUint8(o + 1), d.getUint8(o + 2), d.getUint8(o + 3)) : "";
/**
 * As caixas filhas de um trecho, em ordem; para no primeiro tamanho inválido (arquivo truncado ou estranho).
 * @param {DataView} d Os bytes.
 * @param {number} ini Começo do conteúdo.
 * @param {number} fim Fim do conteúdo.
 * @returns {{tipo: string, ini: number, fim: number}[]} Tipo e conteúdo (sem o cabeçalho) de cada filha.
 */
function filhas(d, ini, fim) {
  const r = [];
  for (let o = ini; o + 8 <= fim;) {
    let tam = u32(d, o), cab = 8;
    if (tam === 1) { if (o + 16 > fim) break; tam = u32(d, o + 8) * 2 ** 32 + u32(d, o + 12); cab = 16; }
    else if (tam === 0) tam = fim - o;
    if (tam < cab || o + tam > fim) break;
    r.push({ tipo: tipo(d, o + 4), ini: o + cab, fim: o + tam });
    o += tam;
  }
  return r;
}
/**
 * Lê o valor de uma caixa "data" da ilst pelo indicador de tipo: texto UTF-8 (1, como grava o ffmpeg), ponto
 * flutuante de 32 ou 64 bits (23 e 24; o Android grava a taxa de captura em 32 bits) e inteiros com e sem sinal (21 e
 * 22).
 * @param {DataView} d Os bytes.
 * @param {{ini: number, fim: number}} c O conteúdo da caixa data.
 * @returns {string|number|null} O valor, ou null num tipo desconhecido.
 */
function valor(d, c) {
  const t = u32(d, c.ini) & 0xffffff, o = c.ini + 8, n = c.fim - o;
  if (n < 0) return null;
  if (t === 1) return new TextDecoder().decode(new Uint8Array(d.buffer, d.byteOffset + o, n));
  if (t === 23 && n >= 4) return d.getFloat32(o);
  if (t === 24 && n >= 8) return d.getFloat64(o);
  if ((t === 21 || t === 22) && [1, 2, 4].includes(n)) {
    const v = n === 1 ? d.getUint8(o) : n === 2 ? d.getUint16(o) : u32(d, o);
    return t === 21 && v >= 2 ** (8 * n - 1) ? v - 2 ** (8 * n) : v;
  }
  return null;
}
/**
 * Lê as chaves e valores de uma caixa meta com manipulador "mdta". A meta do Android vem sem versão (como no
 * QuickTime); a do ffmpeg, com 4 bytes de versão e flags antes do hdlr: os dois servem.
 * @param {DataView} d Os bytes.
 * @param {{ini: number, fim: number}} m O conteúdo da caixa meta.
 * @param {Map<string, string|number>} out Onde pôr os pares.
 */
function lerMeta(d, m, out) {
  const ini = tipo(d, m.ini + 4) !== "hdlr" && tipo(d, m.ini + 8) === "hdlr" ? m.ini + 4 : m.ini;
  const cs = filhas(d, ini, m.fim), keys = cs.find((c) => c.tipo === "keys"), ilst = cs.find((c) => c.tipo === "ilst");
  if (!keys || !ilst || keys.fim - keys.ini < 8) return;
  const nomes = [];
  for (let o = keys.ini + 8, k = 0, n = u32(d, keys.ini + 4); k < n && o + 8 <= keys.fim; k++) {
    const tam = u32(d, o);
    if (tam < 8 || o + tam > keys.fim) break;
    nomes.push(new TextDecoder().decode(new Uint8Array(d.buffer, d.byteOffset + o + 8, tam - 8)));
    o += tam;
  }
  for (const it of filhas(d, ilst.ini, ilst.fim)) {
    // o "tipo" de cada item é o número da chave (a partir de 1), em 4 bytes
    const k = u32(d, it.ini - 4), dado = filhas(d, it.ini, it.fim).find((c) => c.tipo === "data");
    if (k >= 1 && k <= nomes.length && dado) { const v = valor(d, dado); if (v !== null) out.set(nomes[k - 1], v); }
  }
}
/**
 * Os metadados "mdta" do índice do vídeo, procurados nas caixas meta da moov, da udta e das trilhas.
 * @param {Uint8Array} moov A caixa moov inteira, com o cabeçalho.
 * @returns {Map<string, string|number>} Chave → valor (vazio se não houver ou se os bytes não forem lidos).
 */
export function metadados(moov) {
  const out = new Map();
  try {
    const d = new DataView(moov.buffer, moov.byteOffset, moov.byteLength);
    const raiz = filhas(d, 0, d.byteLength).find((c) => c.tipo === "moov");
    if (!raiz) return out;
    const visitar = (c, nivel) => {
      for (const f of filhas(d, c.ini, c.fim)) {
        if (f.tipo === "meta") lerMeta(d, f, out);
        else if (nivel < 3 && (f.tipo === "udta" || f.tipo === "trak")) visitar(f, nivel + 1);
      }
    };
    visitar(raiz, 0);
  } catch { /* bytes estranhos: sem metadados */ }
  return out;
}
/**
 * Taxa de captura que o Android grava nos vídeos (a da câmera lenta, por exemplo 240), se houver.
 * @param {Uint8Array} moov A caixa moov inteira, com o cabeçalho.
 * @returns {number} Quadros por segundo da gravação, ou 0 se o arquivo não disser.
 */
export function taxaDeCaptura(moov) {
  const v = Number(metadados(moov).get("com.android.capture.fps"));
  return Number.isFinite(v) && v > 0 && v < 1e7 ? v : 0;
}
