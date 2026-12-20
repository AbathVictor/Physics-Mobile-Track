// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * @file Aplica os filtros de vídeo (../filtros.js) à imagem que vai para a tela e para a lupa, num shader WebGL 2
 * (rápido o bastante para o arrasto, a pinça e o play), com a mesma conta do módulo de cálculo; sem WebGL 2, a conta
 * em JavaScript numa tela 2D. Também dá o preparo dos filtros ao rastreamento (os recortes passam pela mesma conta,
 * como no Tracker, cujo rastreador procura na imagem filtrada).
 */

import { S } from "../estado.js";
import { aplicarPixels, preparar } from "../filtros.js";

let chave = "", P = null, ver = 0;
/**
 * Refaz o preparo quando os filtros mudam (compara o texto deles: são poucos números).
 */
function sincronizar() {
  const k = JSON.stringify(S.filtros);
  if (k !== chave) { chave = k; P = preparar(S.filtros); ver++; }
}
/**
 * O preparo dos filtros de agora (tabelas e pesos), para aplicar a pixels soltos (os recortes do rastreamento).
 * @returns {ReturnType<typeof preparar>} O preparo.
 */
export function preparoAtual() { sincronizar(); return P; }

const VS = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main() { vUv = vec2((aPos.x + 1.0) / 2.0, (1.0 - aPos.y) / 2.0); gl_Position = vec4(aPos, 0.0, 1.0); }`;
// a mesma conta de aplicarPixels (filtros.js), nos valores de 0 a 255; as tabelas do brilho e do realce vêm numa
// textura de 256 × 2 (linha 0, brilho e contraste; linha 1, realce)
const FS = `#version 300 es
precision highp float;
uniform sampler2D uImg; uniform sampler2D uLut;
uniform bool uBc, uRealce, uCinza, uNeg; uniform vec3 uW;
in vec2 vUv; out vec4 cor;
float tab(int linha, float v) { return floor(texelFetch(uLut, ivec2(int(v), linha), 0).r * 255.0 + 0.5); }
void main() {
  vec4 t = texture(uImg, vUv);
  vec3 c = floor(t.rgb * 255.0 + 0.5);
  if (uBc) c = vec3(tab(0, c.r), tab(0, c.g), tab(0, c.b));
  if (uRealce) { float v = max(c.r, max(c.g, c.b)); if (v > 0.0) c = min(vec3(255.0), floor(c * (tab(1, v) / v) + 0.5)); }
  if (uCinza) c = vec3(floor(dot(uW, c) / (uW.r + uW.g + uW.b) + 1e-4));
  if (uNeg) c = 255.0 - c;
  cor = vec4(c / 255.0, t.a);
}`;

let G = null, falhou = false;
/**
 * Cria (uma vez) a tela WebGL 2, o programa e as texturas; sem WebGL 2, marca a falha e a conta vai para o JavaScript.
 * @returns {object|null} O contexto e o que ele usa, ou null.
 */
function iniciarGL() {
  if (G || falhou) return G;
  try {
    const cv = new OffscreenCanvas(2, 2), gl = cv.getContext("webgl2", { premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false });
    if (!gl) throw new Error("sem WebGL 2");
    const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, "aPos"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const textura = (unidade) => {
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unidade); gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v);
      return t;
    };
    const tImg = textura(0), tLut = textura(1);
    const u = (n) => gl.getUniformLocation(pr, n);
    gl.uniform1i(u("uImg"), 0); gl.uniform1i(u("uLut"), 1);
    // as cores do vídeo como estão, sem conversão de cor nem alfa pré-multiplicado
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    G = { cv, gl, tImg, tLut, u: { bc: u("uBc"), realce: u("uRealce"), cinza: u("uCinza"), neg: u("uNeg"), w: u("uW") }, verLut: -1 };
  } catch (e) { falhou = true; G = null; }
  return G;
}

let ultimo = null, ultimoVer = -1, cpu = null;
/**
 * A imagem a desenhar: a própria fonte, sem filtros ligados; com eles, uma tela com a imagem filtrada (refeita só
 * quando muda a fonte ou os filtros: a lupa e a vista principal usam o mesmo quadro no mesmo ciclo).
 * @param {CanvasImageSource & {width: number, height: number}} src O quadro (ImageBitmap).
 * @param {boolean} [refazer] Filtra de novo mesmo com a mesma fonte (a saída redesenha a mesma tela a cada quadro).
 * @returns {CanvasImageSource & {width: number, height: number}} O que desenhar.
 */
export function filtrada(src, refazer) {
  sincronizar();
  if (!src || !P.L.pixel) return src;
  const g = iniciarGL(), alvo = g ? g.cv : cpu;
  if (!refazer && src === ultimo && ultimoVer === ver && alvo) return alvo;
  try {
    if (g) desenharGL(g, src); else desenharCPU(src);
    ultimo = src; ultimoVer = ver;
    return g ? g.cv : cpu;
  } catch { ultimo = null; return src; }
}
/**
 * Filtra no shader: a imagem como textura, as tabelas do preparo numa textura de 256 × 2.
 * @param {object} g O contexto (iniciarGL).
 * @param {CanvasImageSource & {width: number, height: number}} src O quadro.
 */
function desenharGL(g, src) {
  const { gl, cv } = g;
  if (cv.width !== src.width || cv.height !== src.height) { cv.width = src.width; cv.height = src.height; }
  gl.viewport(0, 0, cv.width, cv.height);
  if (g.verLut !== ver) {
    const lut = new Uint8Array(512);
    if (P.bc) lut.set(P.bc, 0);
    if (P.realce) lut.set(P.realce, 256);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, g.tLut);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 2, 0, gl.RED, gl.UNSIGNED_BYTE, lut);
    gl.uniform1i(g.u.bc, P.bc ? 1 : 0); gl.uniform1i(g.u.realce, P.realce ? 1 : 0);
    gl.uniform1i(g.u.cinza, P.w ? 1 : 0); gl.uniform1i(g.u.neg, P.negativo ? 1 : 0);
    gl.uniform3fv(g.u.w, P.w || [1, 1, 1]);
    g.verLut = ver;
  }
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, g.tImg);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
/**
 * Filtra em JavaScript (sem WebGL 2): mais lento, mesma conta.
 * @param {CanvasImageSource & {width: number, height: number}} src O quadro.
 */
function desenharCPU(src) {
  if (!cpu || cpu.width !== src.width || cpu.height !== src.height) cpu = new OffscreenCanvas(src.width, src.height);
  const c = cpu.getContext("2d", { willReadFrequently: true });
  c.clearRect(0, 0, cpu.width, cpu.height); c.drawImage(src, 0, 0);
  const im = c.getImageData(0, 0, cpu.width, cpu.height);
  aplicarPixels(im.data, P);
  c.putImageData(im, 0, 0);
}
/**
 * Diz se a tela usa o WebGL (para o diagnóstico e os testes).
 * @returns {boolean|null} true com WebGL 2, false na conta em JavaScript, null se ainda não filtrou nada.
 */
export const usaGL = () => G ? true : falhou ? false : null;
