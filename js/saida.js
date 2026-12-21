// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * @file Saída (fase 11; decisões do autor em 20/12/2026): a imagem do quadro atual e o vídeo do intervalo de análise
 * com as marcas, como em Navegar (pontos, rastros, vetores, eixos, fita da escala, medidas), com os filtros e o estrobo
 * ligados. A imagem sai em PNG na resolução do vídeo e vai para o compartilhar do celular (ou é salva, sem ele); o
 * vídeo sai em MP4 (H.264, sem som), com o passo "a cada" da marcação e a velocidade do arquivo original, codificado
 * pelo próprio navegador (WebCodecs) mais rápido que o tempo real. As duas leem o vídeo numa passada própria
 * (video/passada.js), na resolução cheia, sem depender dos quadros guardados na memória.
 *
 * Enquanto a saída trabalha, um véu cobre o aplicativo (com o progresso e Cancelar): nada muda nas marcas no meio do
 * caminho. No fim, o véu oferece Compartilhar e Salvar (o compartilhar exige um toque recente, que o vídeo já perdeu).
 */

import { baseName } from "./dados.js";
import { desenharSaida, render } from "./desenho.js";
import { S } from "./estado.js";
import { stopPlay } from "./navegacao.js";
import { $, toast } from "./util.js";
import { pump } from "./video/decodificador.js";
import { esperarEstrobo } from "./video/estrobo.js";
import { ESCALA_MP4, montarMp4 } from "./video/mp4saida.js";
import { desenharGirado, passada, pararPassada } from "./video/passada.js";

// lado maior do vídeo exportado (o nível 4 do H.264 vai até 1920 × 1080) e da imagem
const LADO_VIDEO = 1920, LADO_IMAGEM = 4096;
// um quadro-chave a cada tantos quadros (para avançar e voltar no player)
const CHAVE_A_CADA = 30;
// perfis H.264 tentados, do melhor para o mais simples (High, Main e Baseline; nível 4.0 e, para taxas altas, 5.1)
const CODECS = ["avc1.640028", "avc1.4d0028", "avc1.42e028", "avc1.640033", "avc1.4d0033", "avc1.42e033"];

// a saída em andamento: a passada (para cancelar) e se o usuário cancelou
let trabalho = null;
// o último resultado (arquivo e nome) que o véu oferece
let pronto = null;

/**
 * Diz se a saída pode começar: vídeo aberto, sem rastreamento nem outra saída.
 * @returns {boolean} Pode.
 */
export const podeSair = () => S.frames.length > 0 && !S.tracking && !trabalho && typeof VideoDecoder === "function";
/**
 * Diz se o navegador grava vídeo (WebCodecs com codificador).
 * @returns {boolean} Grava.
 */
export const gravaVideo = () => typeof VideoEncoder === "function";

/**
 * Tamanho da saída: o do vídeo (já girado), reduzido para caber no lado maior, com largura e altura pares (o H.264
 * exige).
 * @param {number} lado O lado maior permitido.
 * @returns {{w: number, h: number}} O tamanho.
 */
function tamanho(lado) {
  const k = Math.min(1, lado / Math.max(S.dispW, S.dispH));
  const par = (v) => Math.max(2, 2 * Math.round(v * k / 2));
  return { w: par(S.dispW), h: par(S.dispH) };
}

/**
 * Mostra o véu da saída com um título; com `prog`, a barra de progresso; com `fim`, os botões do arquivo pronto.
 * @param {string} titulo O título.
 * @param {{prog?: number, info?: string, fim?: boolean}} [o] Progresso (0 a 1), linha de informação e se terminou.
 */
function veu(titulo, o = {}) {
  const v = $("saidaVeu");
  v.hidden = false;
  $("saidaT").textContent = titulo;
  const p = $("saidaProg");
  p.hidden = o.prog == null; if (o.prog != null) p.value = o.prog;
  $("saidaInfo").textContent = o.info || "";
  $("saidaComp").hidden = !o.fim || !podeCompartilhar(pronto);
  $("saidaSalvar").hidden = !o.fim || !S.dl;
  $("saidaFechar").textContent = o.fim ? "Fechar" : "Cancelar";
}
/**
 * Fecha o véu da saída (e esquece o arquivo pronto).
 */
function fecharVeu() { $("saidaVeu").hidden = true; pronto = null; }

/**
 * Diz se o celular compartilha esse arquivo (Web Share com arquivos).
 * @param {{arquivo: File}|null} r O resultado.
 * @returns {boolean} Compartilha.
 */
function podeCompartilhar(r) {
  try { return !!r && typeof navigator.share === "function" && typeof navigator.canShare === "function" && navigator.canShare({ files: [r.arquivo] }); }
  catch { return false; }
}
/**
 * Abre o compartilhar do celular com o arquivo pronto.
 * @param {{arquivo: File}} r O resultado.
 * @returns {Promise<"ok"|"cancelou"|"falhou">} Como terminou (falhou: sem toque recente, ou o sistema recusou).
 */
async function compartilhar(r) {
  try { await navigator.share({ files: [r.arquivo] }); return "ok"; }
  catch (e) { return e && e.name === "AbortError" ? "cancelou" : "falhou"; }
}
/**
 * Salva o arquivo pronto (download do navegador, ou a permissão de downloads do visualizador).
 * @param {{arquivo: File}} r O resultado.
 * @returns {Promise<boolean>} Se salvou.
 */
async function salvar(r) {
  if (!S.dl) return false;
  try { await S.dl.save({ filename: r.arquivo.name, data: r.arquivo }); return true; }
  catch (e) { if (!(e && e.code === "declined")) toast("Não foi possível salvar o arquivo aqui."); return false; }
}

/**
 * Prepara a saída: para o play, espera o estrobo (se ligado) e interrompe a passada dele.
 * @returns {Promise<boolean>} Se pode seguir.
 */
async function preparar() {
  stopPlay();
  if (!(await esperarEstrobo())) { veu("O estrobo não ficou pronto", { fim: true, info: "Desligue o estrobo ou ajuste o intervalo de análise e tente de novo." }); return false; }
  await pararPassada();
  return true;
}
/**
 * Termina a saída: devolve o decodificador ao aplicativo e redesenha a tela.
 */
function terminar() {
  trabalho = null;
  pump(); render();
}

/**
 * Imagem do quadro atual com as marcas (PNG na resolução do vídeo): abre o compartilhar do celular; sem ele (ou se o
 * sistema recusar), salva o arquivo; sem os dois, oferece no véu.
 * @returns {Promise<void>}
 */
export async function exportarImagem() {
  if (!podeSair()) return;
  const i = S.cur, cancelado = { v: false };
  trabalho = { cancelar: () => { cancelado.v = true; if (trabalho.passada) trabalho.passada.parar = true; } };
  veu("Preparando a imagem do quadro");
  try {
    if (!(await preparar())) return;
    if (cancelado.v) { fecharVeu(); return; }
    const { w, h } = tamanho(LADO_IMAGEM);
    const base = new OffscreenCanvas(w, h), oc = new OffscreenCanvas(w, h);
    let feito = false;
    const p = passada(i, i, new Set([i]), (k, f) => {
      desenharGirado(base.getContext("2d"), f, w, h);
      desenharSaida(oc.getContext("2d"), k, base);
      feito = true;
    });
    trabalho.passada = p;
    const r = await p.fim;
    if (cancelado.v) { fecharVeu(); return; }
    if (!r.ok || !feito) { veu("Não consegui gerar a imagem", { fim: true, info: r.erro ? String(r.erro.message || r.erro) : "" }); return; }
    const blob = await oc.convertToBlob({ type: "image/png" });
    pronto = { arquivo: new File([blob], `${baseName()}_quadro${i}.png`, { type: "image/png" }) };
    S.saidaUltima = { tipo: "imagem", w, h, bytes: blob.size, nome: pronto.arquivo.name };
    if (podeCompartilhar(pronto)) {
      const c = await compartilhar(pronto);
      if (c === "ok" || c === "cancelou") { fecharVeu(); return; }
    } else if (S.dl && await salvar(pronto)) { fecharVeu(); toast("Imagem do quadro salva"); return; }
    veu("Imagem do quadro pronta", { fim: true, info: `${w} × ${h} px · ${tamanhoTxt(blob.size)}` });
  } catch (e) {
    // um erro fora da passada (gerar o PNG): o véu mostra, em vez de ficar parado em "Preparando"
    veu("Não consegui gerar a imagem", { fim: true, info: String((e && e.message) || e) });
  } finally { terminar(); }
}

/**
 * Escolhe o primeiro perfil H.264 que o codificador do aparelho aceita nesse tamanho.
 * @param {number} w Largura.
 * @param {number} h Altura.
 * @param {number} fps Quadros por segundo da saída.
 * @returns {Promise<VideoEncoderConfig|null>} A configuração, ou null se nenhum servir.
 */
async function configCodec(w, h, fps) {
  const bitrate = Math.round(Math.min(16e6, Math.max(1.5e6, w * h * Math.min(fps, 60) * 0.12)));
  for (const codec of CODECS) {
    const cfg = { codec, width: w, height: h, bitrate, framerate: fps, avc: { format: "avc" } };
    try { const r = await VideoEncoder.isConfigSupported(cfg); if (r.supported) return r.config || cfg; } catch {}
  }
  return null;
}

/**
 * Vídeo do intervalo de análise com as marcas (MP4, H.264): os quadros do intervalo com o passo "a cada", cada um com
 * a duração que tem no arquivo original (o vídeo exportado toca na mesma velocidade dele).
 * @returns {Promise<void>}
 */
export async function exportarVideo() {
  if (!podeSair()) return;
  if (!gravaVideo()) { toast("Este navegador não grava vídeo. Use o Chrome atualizado no Android."); return; }
  const cancelado = { v: false };
  trabalho = { cancelar: () => { cancelado.v = true; if (trabalho.passada) trabalho.passada.parar = true; } };
  veu("Exportando o vídeo", { prog: 0, info: "Preparando…" });
  let enc = null;
  try {
    if (!(await preparar())) return;
    if (cancelado.v) { fecharVeu(); return; }
    const F = S.frames, passo = Math.max(1, Math.round(S.every) || 1), q = [];
    for (let i = S.start; i <= S.end; i += passo) q.push(i);
    const t0 = F[q[0]].t, dtq = q.length > 1 ? (F[q[q.length - 1]].t - t0) / (q.length - 1) : passo * (S.timing && S.timing.med > 0 ? S.timing.med : 1 / 30);
    const fps = dtq > 0 ? 1 / dtq : 30;
    const { w, h } = tamanho(LADO_VIDEO);
    const cfg = await configCodec(w, h, fps);
    if (!cfg) { veu("Este aparelho não grava vídeo MP4", { fim: true, info: "O codificador H.264 do navegador não aceitou este tamanho de vídeo." }); return; }
    const amostras = [];
    let avcC = null, erroEnc = null;
    enc = new VideoEncoder({
      output: (chunk, meta) => {
        if (!avcC && meta && meta.decoderConfig && meta.decoderConfig.description) {
          const d = meta.decoderConfig.description;
          avcC = new Uint8Array(d instanceof ArrayBuffer ? d.slice(0) : d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength));
        }
        const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data);
        amostras.push({ data, ts: chunk.timestamp, dur: chunk.duration || Math.round(dtq * 1e6), key: chunk.type === "key" });
      },
      error: (e) => { erroEnc = erroEnc || e; if (trabalho && trabalho.passada) trabalho.passada.parar = true; },
    });
    enc.configure(cfg);
    const base = new OffscreenCanvas(w, h), oc = new OffscreenCanvas(w, h), gb = base.getContext("2d"), go = oc.getContext("2d");
    let n = 0;
    const p = passada(q[0], q[q.length - 1], new Set(q), (k, f) => {
      desenharGirado(gb, f, w, h);
      desenharSaida(go, k, base);
      const ts = Math.max(0, Math.round((F[k].t - t0) * 1e6));
      const prox = q[n + 1], dur = prox != null ? Math.max(1, Math.round((F[prox].t - F[k].t) * 1e6)) : Math.round(dtq * 1e6);
      const vf = new VideoFrame(oc, { timestamp: ts, duration: dur });
      enc.encode(vf, { keyFrame: n % CHAVE_A_CADA === 0 });
      vf.close();
      n++;
      veu("Exportando o vídeo", { prog: n / q.length, info: `Quadro ${n} de ${q.length}` });
    }, async () => { while (enc.encodeQueueSize > 4 && !cancelado.v && !erroEnc) await new Promise((r) => setTimeout(r, 4)); });
    trabalho.passada = p;
    const r = await p.fim;
    if (cancelado.v) { fecharVeu(); return; }
    if (r.ok && !erroEnc) await enc.flush();
    if (!r.ok || erroEnc || n !== q.length || amostras.length !== q.length || !avcC) {
      const e = erroEnc || r.erro;
      veu("Não consegui exportar o vídeo", { fim: true, info: e ? String(e.message || e) : `${amostras.length} de ${q.length} quadros codificados.` });
      return;
    }
    const partes = montarMp4({ w, h, avcC, amostras });
    const blob = new Blob(partes, { type: "video/mp4" });
    pronto = { arquivo: new File([blob], `${baseName()}_marcas.mp4`, { type: "video/mp4" }) };
    S.saidaUltima = { tipo: "video", w, h, quadros: amostras.length, bytes: blob.size, codec: cfg.codec, nome: pronto.arquivo.name, escala: ESCALA_MP4 };
    const dur = amostras.length * dtq;
    veu("Vídeo pronto", { fim: true, info: `${amostras.length} quadros · ${w} × ${h} px · ${durTxt(dur)} · ${tamanhoTxt(blob.size)}` });
  } catch (e) {
    // um erro fora da passada (o flush do codificador, montar o arquivo): o véu mostra, em vez de ficar parado
    veu("Não consegui exportar o vídeo", { fim: true, info: String((e && e.message) || e) });
  } finally {
    try { if (enc && enc.state !== "closed") enc.close(); } catch {}
    terminar();
  }
}

/**
 * Tamanho de um arquivo em texto curto: "820 kB", "3,4 MB".
 * @param {number} b Bytes.
 * @returns {string} O texto.
 */
const tamanhoTxt = (b) => b < 999.5e3 ? `${Math.max(1, Math.round(b / 1e3))} kB` : `${(b / 1e6).toFixed(1).replace(".", ",")} MB`;
/**
 * Duração em texto curto: "4,2 s", "1 min 05 s" (119,6 s dá "2 min 00 s", não "1 min 60 s").
 * @param {number} s Segundos.
 * @returns {string} O texto.
 */
function durTxt(s) {
  if (s < 59.95) return `${s.toFixed(1).replace(".", ",")} s`;
  const t = Math.round(s);
  return `${Math.floor(t / 60)} min ${String(t % 60).padStart(2, "0")} s`;
}

$("saidaFechar").addEventListener("click", () => { if (trabalho) trabalho.cancelar(); else fecharVeu(); });
$("saidaComp").addEventListener("click", async () => { if (!pronto) return; const c = await compartilhar(pronto); if (c === "ok") fecharVeu(); else if (c === "falhou") toast("O celular não abriu o compartilhar. Use Salvar."); });
$("saidaSalvar").addEventListener("click", async () => { if (!pronto) return; const nome = pronto.arquivo.name; if (await salvar(pronto)) { fecharVeu(); toast(nome.endsWith(".mp4") ? "Vídeo salvo" : "Imagem salva"); } });
$("exportImg").addEventListener("click", () => exportarImagem());
$("exportVid").addEventListener("click", () => exportarVideo());
