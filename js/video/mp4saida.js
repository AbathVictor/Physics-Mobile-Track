// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * @file Montador de MP4 para a saída (fase 11): junta os quadros H.264 do codificador do navegador (WebCodecs) num
 * arquivo MP4 comum (não fragmentado), com o índice (moov) antes dos dados, para tocar e avançar em qualquer player.
 * Uma faixa de vídeo só, sem som. Funções puras (sem o aplicativo): os testes rodam no Node.
 */

// escala de tempo do arquivo (tiques por segundo), a usual de vídeo
export const ESCALA_MP4 = 90000;

/**
 * Uma caixa MP4: tamanho (4 bytes), tipo (4 letras) e o conteúdo.
 * @param {string} tipo As 4 letras.
 * @param {...Uint8Array} partes O conteúdo.
 * @returns {Uint8Array} A caixa.
 */
function caixa(tipo, ...partes) {
  const n = 8 + partes.reduce((s, p) => s + p.length, 0), b = new Uint8Array(n), dv = new DataView(b.buffer);
  dv.setUint32(0, n);
  for (let i = 0; i < 4; i++) b[4 + i] = tipo.charCodeAt(i);
  let o = 8;
  for (const p of partes) { b.set(p, o); o += p.length; }
  return b;
}
/**
 * Bytes de inteiros sem sinal em ordem big-endian, cada um com o seu tamanho.
 * @param {...Array<number>} campos Pares [valor, bytes] (1, 2 ou 4 bytes).
 * @returns {Uint8Array} Os bytes.
 */
function u(...campos) {
  const n = campos.reduce((s, c) => s + c[1], 0), b = new Uint8Array(n), dv = new DataView(b.buffer);
  let o = 0;
  for (const [v, t] of campos) {
    if (t === 1) dv.setUint8(o, v); else if (t === 2) dv.setUint16(o, v); else dv.setUint32(o, v >>> 0);
    o += t;
  }
  return b;
}
/**
 * Uma caixa "completa": versão e flags antes do conteúdo.
 * @param {string} tipo As 4 letras.
 * @param {number} flags As flags (24 bits; versão 0).
 * @param {...Uint8Array} partes O conteúdo.
 * @returns {Uint8Array} A caixa.
 */
const completa = (tipo, flags, ...partes) => caixa(tipo, u([flags, 4]), ...partes);
// matriz de transformação identidade (sem girar: a saída já vem girada)
const MATRIZ = u([0x10000, 4], [0, 4], [0, 4], [0, 4], [0x10000, 4], [0, 4], [0, 4], [0, 4], [0x40000000, 4]);

/**
 * Junta amostras iguais seguidas em pares (quantas, valor): as tabelas stts e ctts.
 * @param {number[]} v Os valores.
 * @returns {Array<[number, number]>} Os pares.
 */
function corridas(v) {
  const r = [];
  for (const x of v) { const l = r[r.length - 1]; if (l && l[1] === x) l[0]++; else r.push([1, x]); }
  return r;
}

/**
 * Monta o MP4 a partir dos quadros codificados (na ordem em que o codificador os entregou, que é a de decodificação).
 * O tempo de cada quadro vem do carimbo dele (em µs, a partir de 0); a duração do último, da dele.
 * @param {{w: number, h: number, avcC: Uint8Array, amostras: Array<{data: Uint8Array, ts: number, dur: number, key: boolean}>}} v
 *   Largura, altura, a configuração do decodificador (avcC, do codificador) e os quadros.
 * @returns {Uint8Array[]} As partes do arquivo, em ordem (para um Blob, sem copiar os dados).
 */
export function montarMp4({ w, h, avcC, amostras }) {
  const A = amostras, n = A.length, tq = (us) => Math.round(us * ESCALA_MP4 / 1e6);
  // tempos de apresentação em tiques; a decodificação segue a ordem dos quadros, nos mesmos tempos em ordem crescente
  // (sem quadros B, que o codificador não usa, os dois coincidem e não há tabela ctts)
  const pts = A.map((a) => tq(a.ts)), ord = [...pts].sort((a, b) => a - b);
  const atraso = Math.max(0, ...pts.map((p, i) => ord[i] - p));
  const dts = ord.map((t) => t - atraso), comp = pts.map((p, i) => p - dts[i]);
  const ultimo = Math.max(1, tq(A[n - 1].dur));
  const durs = dts.map((d, i) => i < n - 1 ? Math.max(1, dts[i + 1] - d) : ultimo);
  const total = Math.max(...pts) + ultimo;
  const stts = corridas(durs), ctts = comp.some((c) => c) ? corridas(comp) : null;
  const sync = A.map((a, i) => a.key ? i + 1 : 0).filter(Boolean);
  const avc1 = caixa("avc1",
    u([0, 4], [0, 2], [1, 2], [0, 2], [0, 2], [0, 4], [0, 4], [0, 4], [w, 2], [h, 2], [0x480000, 4], [0x480000, 4], [0, 4], [1, 2]),
    new Uint8Array(32), u([0x18, 2], [0xffff, 2]), caixa("avcC", avcC));
  /**
   * O índice (moov) com o começo dos dados em `inicio` (o tamanho dele não depende desse valor).
   * @param {number} inicio Posição dos dados do primeiro quadro no arquivo.
   * @returns {Uint8Array} A caixa moov.
   */
  const moov = (inicio) => caixa("moov",
    completa("mvhd", 0, u([0, 4], [0, 4], [ESCALA_MP4, 4], [total, 4], [0x10000, 4], [0x100, 2], [0, 2], [0, 4], [0, 4]), MATRIZ, new Uint8Array(24), u([2, 4])),
    caixa("trak",
      completa("tkhd", 3, u([0, 4], [0, 4], [1, 4], [0, 4], [total, 4], [0, 4], [0, 4], [0, 2], [0, 2], [0, 2], [0, 2]), MATRIZ, u([w * 0x10000, 4], [h * 0x10000, 4])),
      caixa("mdia",
        completa("mdhd", 0, u([0, 4], [0, 4], [ESCALA_MP4, 4], [total, 4], [0x55c4, 2], [0, 2])),
        completa("hdlr", 0, u([0, 4]), new TextEncoder().encode("vide"), new Uint8Array(12), new TextEncoder().encode("VideoHandler\0")),
        caixa("minf",
          completa("vmhd", 1, u([0, 2], [0, 2], [0, 2], [0, 2])),
          caixa("dinf", completa("dref", 0, u([1, 4]), completa("url ", 1))),
          caixa("stbl",
            completa("stsd", 0, u([1, 4]), avc1),
            completa("stts", 0, u([stts.length, 4], ...stts.flatMap(([c, d]) => [[c, 4], [d, 4]]))),
            ...(ctts ? [completa("ctts", 0, u([ctts.length, 4], ...ctts.flatMap(([c, d]) => [[c, 4], [d, 4]])))] : []),
            ...(sync.length < n ? [completa("stss", 0, u([sync.length, 4], ...sync.map((s) => [s, 4])))] : []),
            completa("stsc", 0, u([1, 4], [1, 4], [n, 4], [1, 4])),
            completa("stsz", 0, u([0, 4], [n, 4], ...A.map((a) => [a.data.length, 4]))),
            completa("stco", 0, u([1, 4], [inicio, 4])))))));
  const ftyp = caixa("ftyp", new TextEncoder().encode("isom"), u([0x200, 4]), new TextEncoder().encode("isomiso2avc1mp41"));
  const dados = A.reduce((s, a) => s + a.data.length, 0);
  const m = moov(0), inicio = ftyp.length + m.length + 8;
  return [ftyp, moov(inicio), u([dados + 8, 4]), new TextEncoder().encode("mdat"), ...A.map((a) => a.data)];
}
