// SPDX-License-Identifier: AGPL-3.0-or-later
// Testes das partes de cálculo, direto no Node (sem navegador): previsão, máscara circular, correlação e
// modelo de objetos (várias massas e centro de massa), grandezas definidas pelo usuário (expressões do "Define…") e a
// forma curta dos números longos (4·10⁶), as casas para n algarismos significativos e o montador de MP4 da saída.
// Uso:  node tests/test_calculo.mjs
import { predictNext } from "../js/rastreio/previsao.js";
import { finalizeT, nccSearch } from "../js/rastreio/modelo.js";
import { COM_MASSA, FAMILIAS, GRANDEZAS, cinematica, familia, nomeTracker, pontosPrecisos, unidadeDe } from "../js/cinematica.js";
import { fatoresMassa, grudar, massasVetor, setaEm, setas, somar, vetorNoQuadro } from "../js/vetores.js";
import { ErroExpressao, VARIAVEIS, calcular, compilar, conferirSalvas, erroNoNome, lerNumero, nomeNovo, preparar } from "../js/definidas.js";
import { casasPara, fmtCurto, rotulosEscala } from "../js/util.js";
import { ESCALA_MP4, montarMp4 } from "../js/video/mp4saida.js";
import { metadados, taxaDeCaptura } from "../js/video/metadados.js";
import { PESOS, aplicarPixels, coefBrilho, conferirFiltros, filtrosIniciais, ligados, preparar as prepararFiltros, tabelaRealce, passoEstrobo, FADE_ESTROBO } from "../js/filtros.js";
import { avisoFaltam, desserializar, novaMassa, novoCm, pontosCm, serializar, sistemaCm } from "../js/objetos.js";

let falhas = 0;
const conferir = (ok, msg) => { console.log((ok ? "  ok    " : "  FALHA ") + msg); if (!ok) falhas++; };

console.log("previsão (pêndulo sintético, taxa de quadros variando ±5%)");
for (const [fps, limMedio] of [[30, 0.8], [15, 6]]) {
  const pos = (t) => ({ x: 5000 + 200 * Math.sin(2 * Math.PI * t / 1.6), y: 5000 + 20 * Math.cos(4 * Math.PI * t / 1.6) });
  let eV = 0, eA = 0, n = 0, t = 0, semente = 1;
  const aleat = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  const hist = [];
  for (let i = 0; i < 200; i++) {
    if (hist.length >= 2) {
      const P = pos(t), a = predictNext(hist, t, 1e4, 1e4);
      const l = hist[hist.length - 1], p = hist[hist.length - 2], f = (t - l.t) / (l.t - p.t);
      const v = { x: l.p.x + (l.p.x - p.p.x) * f, y: l.p.y + (l.p.y - p.p.y) * f };
      eV += Math.hypot(v.x - P.x, v.y - P.y); eA += Math.hypot(a.x - P.x, a.y - P.y); n++;
    }
    hist.push({ p: pos(t), t }); if (hist.length > 4) hist.shift();
    t += (1 / fps) * (1 + 0.1 * (aleat() - 0.5));
  }
  conferir(eA / n < limMedio && eA < eV, `${fps} quadros/s: erro médio ${(eA / n).toFixed(2)} px (velocidade constante daria ${(eV / n).toFixed(2)} px)`);
}
const parado = predictNext([{ p: { x: 10, y: 10 }, t: 0 }, { p: { x: 10, y: 10 }, t: 0.1 }], 0.2, 100, 100);
conferir(parado.x === 10 && parado.y === 10, "objeto parado: a previsão fica no lugar");
const borda = predictNext([{ p: { x: 90, y: 50 }, t: 0 }, { p: { x: 99, y: 50 }, t: 0.1 }], 0.2, 100, 100);
conferir(borda.x === 100, "a previsão não sai da imagem");

console.log("máscara circular e correlação");
const W = 80, H = 60, I = new Uint8ClampedArray(W * H * 4);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = (y * W + x) * 4, d = Math.hypot(x - 50, y - 25);
  I[i] = d < 7 ? 220 : 30 + ((x * 7 + y * 13) % 40); I[i + 1] = d < 7 ? 40 : 60; I[i + 2] = 90; I[i + 3] = 255;
}
const raw = new Float32Array(21 * 21 * 3);
for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) { const i = ((15 + y) * W + 40 + x) * 4, k = (y * 21 + x) * 3; raw[k] = I[i]; raw[k + 1] = I[i + 1]; raw[k + 2] = I[i + 2]; }
const T = finalizeT({ raw, w: 21, h: 21 });
conferir(T.nm === 349, `máscara 21 × 21: ${T.nm} pixels dentro do círculo (79%)`);
conferir(T.runs[0] === 7 && T.runs[1] === 13 && T.runs[20] === 0 && T.runs[21] === 20, "primeira linha do círculo vai de 7 a 13; a do meio, de 0 a 20");
const r = nccSearch(I, W, H, T);
conferir(r.u === 40 && r.v === 15 && Math.abs(r.score - 1) < 1e-6, `acha o alvo na posição exata (${r.u}, ${r.v}), semelhança ${r.score.toFixed(4)}`);

console.log("várias massas e centro de massa");
const objs = [];
for (let i = 0; i < 10; i++) objs.push(novaMassa(objs));
conferir(objs.map((m) => m.letra).join("") === "ABCDEFGHIJ" && objs[1].nome === "massa B" && novaMassa(objs) === null, "nomes massa A a massa J, como no Tracker, e no máximo 10");
conferir(objs[0].cor === "#ff3030" && objs[1].cor === "#00e5ff" && new Set(objs.map((m) => m.cor)).size === 10, "cores do Tracker em A a D e todas diferentes");
conferir(novaMassa(objs.filter((m) => m.letra !== "C")).letra === "C", "massa nova usa a primeira letra livre");
const A = novaMassa([]), B = novaMassa([A]), cm = novoCm([A, B]), sis = [A, B, cm];
conferir(cm.nome === "cm A" && cm.massas.length === 0 && pontosCm(cm, sis).size === 0, "centro de massa novo: cm A, vazio (as massas são escolhidas pelo usuário, como no Tracker)");
conferir(novoCm(sis).nome === "cm B", "o segundo centro de massa é o cm B");
cm.massas = ["massa A", "massa B"];
A.marks.set(0, { x: 0, y: 0 }); A.marks.set(1, { x: 10, y: 0 }); A.marks.set(2, { x: 20, y: 4 });
B.marks.set(0, { x: 10, y: 0 }); B.marks.set(2, { x: 20, y: 8 });
let s = sistemaCm(cm, sis), P = pontosCm(cm, sis);
conferir(s.generica && s.pesos.join() === "1,1" && P.size === 2 && P.get(0).x === 5 && P.get(2).y === 6 && !P.has(1), "sem valores: massas iguais; sem ponto do cm no quadro em que falta uma massa");
A.massa.val = "100";
s = sistemaCm(cm, sis); P = pontosCm(cm, sis);
conferir(!s.pesos && s.faltam.join() === "massa B" && avisoFaltam(s.faltam) === "massa B faltante" && P.size === 0, `só uma massa informada: cm sem posição e aviso "${avisoFaltam(s.faltam)}"`);
B.massa.val = "300,0";
s = sistemaCm(cm, sis); P = pontosCm(cm, sis);
conferir(s.total === 400 && P.get(0).x === 7.5 && P.get(2).y === 7, "com as massas reais (100 e 300,0): cm ponderado e massa total 400");
B.massa.val = "abc"; A.massa.val = "";
conferir(sistemaCm(cm, sis).faltam.join() === "massa A,massa B", "valor inválido conta como faltante");
B.massa.val = "300"; A.massa.val = "100";
cm.massas = ["massa A"];
conferir(pontosCm(cm, sis).get(1).x === 10, "sistema com uma massa só: o cm é a própria massa");
const cmB = { ...novoCm(sis), massas: ["massa B"] };
const volta = desserializar(JSON.parse(JSON.stringify(serializar([A, B, { ...cm, massas: ["massa A", "massa Z"] }, cmB]))), 2);
conferir(volta.length === 4 && volta[0].marks.size === 2 && volta[1].massa.val === "300" && volta[2].massas.join() === "massa A" && volta[1].cor === B.cor
  && volta[3].nome === "cm B" && volta[3].massas.join() === "massa B",
  "salvar e reabrir: vários centros de massa; pontos fora do vídeo e massas inexistentes descartados");
const C1 = novaMassa([]), C2 = novaMassa([C1]);
C2.cor = "#123456";
const sc = serializar([C1, C2]);
const vc = desserializar(JSON.parse(JSON.stringify(sc)).concat([{ tipo: "massa", letra: "C", cor: "vermelho", massa: {}, marks: [] }]), 2);
conferir(!("cor" in sc[0]) && sc[1].cor === "#123456" && vc[0].cor === "#ff3030" && vc[1].cor === "#123456" && vc[2].cor === "#ff40ff",
  "cor escolhida pelo usuário salva e reaberta; a cor padrão não é gravada; cor inválida volta à padrão");
const semMassas = desserializar([{ tipo: "cm", letra: "A", massas: ["massa A"] }], 2);
conferir(desserializar([], 2).length === 0 && semMassas.length === 1 && semMassas[0].nome === "cm A" && semMassas[0].massas.length === 0,
  "sem massas (a última pode ser excluída): a lista volta vazia, e um cm volta sem as massas que não existem mais");

console.log("grandezas cinemáticas (como no Tracker)");
{
  // movimento uniformemente acelerado em x e uniforme em y: a diferença centrada (v) e o ajuste de 5 pontos (a) do
  // Tracker são exatos para um polinômio de grau 2
  const dt = 1 / 30, x0 = 3, v0x = 2, ax = -9.8, vy = 1.5;
  for (const h of [1, 2]) {
    const pos = new Map();
    for (let i = 0; i <= 40; i += h) { const t = i * dt; pos.set(i, { x: x0 + v0x * t + ax * t * t / 2, y: -1 + vy * t }); }
    const g = cinematica(pos, h, dt), L = [...g.values()], idx = [...g.keys()];
    let eV = 0, eA = 0;
    for (const [i, q] of g) {
      const t = i * dt;
      if (Number.isFinite(q.vx)) eV = Math.max(eV, Math.abs(q.vx - (v0x + ax * t)), Math.abs(q.vy - vy), Math.abs(q.v - Math.hypot(v0x + ax * t, vy)));
      if (Number.isFinite(q.ax)) eA = Math.max(eA, Math.abs(q.ax - ax), Math.abs(q.ay), Math.abs(q.a - Math.abs(ax)));
    }
    const semV = idx.filter((i) => !Number.isFinite(g.get(i).v)), semA = idx.filter((i) => !Number.isFinite(g.get(i).a));
    conferir(eV < 1e-9 && eA < 1e-6, `a cada ${h}: v e a exatos num movimento uniformemente acelerado (erros ${eV.toExponential(1)} e ${eA.toExponential(1)})`);
    conferir(semV.join() === [0, 40].join() && semA.join() === [0, h, 40 - h, 40].join(),
      `a cada ${h}: sem v no primeiro e no último ponto; sem a nos dois primeiros e nos dois últimos (${semV} / ${semA})`);
    conferir(Math.abs(L[3].r - Math.hypot(L[3].x, L[3].y)) < 1e-12, `a cada ${h}: r = √(x² + y²), a partir da origem`);
  }
  // ponto faltando no meio: as grandezas dos vizinhos que dependiam dele não existem
  const pos = new Map(); for (let i = 0; i <= 20; i++) if (i !== 10) pos.set(i, { x: i * i, y: 0 });
  const g = cinematica(pos, 1, 1);
  const semV = [...g.keys()].filter((i) => !Number.isFinite(g.get(i).v)), semA = [...g.keys()].filter((i) => !Number.isFinite(g.get(i).a));
  conferir(semV.join() === "0,9,11,20" && semA.join() === "0,1,8,9,11,12,19,20", `ponto 10 faltando: sem v em ${semV}; sem a em ${semA}`);
  // movimento harmônico: v com erro pequeno (diferença centrada, 30 pontos por período)
  const w = 2 * Math.PI, hp = new Map(); for (let i = 0; i <= 60; i++) hp.set(i, { x: Math.sin(w * i / 30), y: 0 });
  const gh = cinematica(hp, 1, 1 / 30);
  let eh = 0; for (const [i, q] of gh) if (Number.isFinite(q.vx)) eh = Math.max(eh, Math.abs(q.vx - w * Math.cos(w * i / 30)) / w);
  conferir(eh < 0.01, `movimento harmônico (30 pontos por período): erro relativo de v ${(eh * 100).toFixed(2)} %`);
  conferir(unidadeDe("x", "cm") === "cm" && unidadeDe("vy", "cm") === "cm/s" && unidadeDe("a", "u.a.") === "u.a./s²" && familia("ax") === "acel" && familia("r") === "pos",
    "unidades e famílias: cm, cm/s, u.a./s²");
  conferir(nomeTracker("vx") === "v_{x}" && nomeTracker("a") === "a" && FAMILIAS.vel.join() === "vx,vy,v", "nomes como no Tracker: v_{x}");
}

console.log("grandezas angulares (como no Tracker)");
{
  // movimento circular uniforme no sentido anti-horário, 3 voltas: θ contínuo (sem saltos de 2π), ω constante e α nula
  const R = 5, w = 2.3, dt = 1 / 30, pos = new Map();
  for (let i = 0; i <= 250; i++) pos.set(i, { x: R * Math.cos(w * i * dt + 0.4), y: R * Math.sin(w * i * dt + 0.4) });
  const g = cinematica(pos, 1, dt), L = [...g.values()];
  const dif = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  conferir(Math.abs(L[0].th - L[0].tr) < 1e-12 && Math.abs(L[250].th - (w * 250 * dt + 0.4)) < 1e-9,
    `θ começa no θr do primeiro ponto e não salta ao passar de 180° (${(L[250].th / Math.PI).toFixed(3)}π depois de 3 voltas)`);
  let eW = 0, eA = 0, eV = 0, eAc = 0;
  for (const q of L) {
    if (Number.isFinite(q.om)) eW = Math.max(eW, Math.abs(q.om - w));
    if (Number.isFinite(q.al)) eA = Math.max(eA, Math.abs(q.al));
    if (Number.isFinite(q.tv)) eV = Math.max(eV, dif(q.tv, q.tr + Math.PI / 2));
    if (Number.isFinite(q.ta)) eAc = Math.max(eAc, dif(q.ta, q.tr + Math.PI));
  }
  conferir(eW < 1e-9 && eA < 1e-8, `movimento circular uniforme: ω constante e α nula (erros ${eW.toExponential(1)} e ${eA.toExponential(1)})`);
  conferir(eV < 1e-9 && eAc < 1e-9, "θv perpendicular à posição (tangente) e θa apontando para o centro");
  conferir(!Number.isFinite(L[0].om) && Number.isFinite(L[1].om) && !Number.isFinite(L[1].al) && Number.isFinite(L[2].al), "sem ω no primeiro ponto; sem α nos dois primeiros");
  // pêndulo com a origem no ponto de suspensão: φ = A sen(Ωt); θr = φ − 90°; ω e α são as do pêndulo
  const A = 0.3, W = 2 * Math.PI / 1.6, pp = new Map();
  for (let i = 0; i <= 96; i++) { const f = A * Math.sin(W * i * dt); pp.set(i, { x: 0.8 * Math.sin(f), y: -0.8 * Math.cos(f) }); }
  const gp = cinematica(pp, 1, dt);
  let eT = 0, eO = 0, eAl = 0;
  for (const [i, q] of gp) {
    const t = i * dt;
    eT = Math.max(eT, Math.abs(q.th - (A * Math.sin(W * t) - Math.PI / 2)));
    if (Number.isFinite(q.om)) eO = Math.max(eO, Math.abs(q.om - A * W * Math.cos(W * t)) / (A * W));
    if (Number.isFinite(q.al)) eAl = Math.max(eAl, Math.abs(q.al + A * W * W * Math.sin(W * t)) / (A * W * W));
  }
  conferir(eT < 1e-12 && eO < 0.01 && eAl < 0.03, `pêndulo (48 pontos por período): θ = φ − 90°; ω e α com erro de ${(eO * 100).toFixed(2)} % e ${(eAl * 100).toFixed(2)} %`);
  // ponto faltando: θ continua a soma (não recomeça); ω falta nos vizinhos dele
  const pf = new Map([...pos].filter(([i]) => i !== 100)), gf = cinematica(pf, 1, dt);
  conferir(Math.abs(gf.get(250).th - g.get(250).th) < 1e-9 && !Number.isFinite(gf.get(99).om) && !Number.isFinite(gf.get(101).om),
    "ponto faltando: θ continua contínuo; sem ω nos vizinhos");
  conferir(unidadeDe("th", "cm") === "°" && unidadeDe("om", "cm", "rad") === "rad/s" && unidadeDe("al", "cm") === "°/s²" && unidadeDe("tr", "m", "rad") === "rad"
    && nomeTracker("tr") === "θ_{r}" && nomeTracker("om") === "ω" && familia("om") === "rot" && familia("tv") === "ang",
    "unidades dos ângulos (° ou rad, °/s, °/s²), nomes como no Tracker (θ_{r}, ω) e famílias");
}

console.log("vetores no vídeo (como no Tracker)");
{
  // trajetória em pixels; as setas são o deslocamento num passo (v) e a variação num passo² (a): v·T e a·T² da tabela
  const dt = 1 / 30, h = 2, T = h * dt, pts = new Map();
  for (let i = 0; i <= 40; i += h) { const t = i * dt; pts.set(i, { x: 100 + 80 * t + 30 * t * t, y: 300 - 50 * Math.sin(3 * t) }); }
  const g = cinematica(pts, h, dt);
  let e = 0, n = 0;
  for (const [i] of pts) {
    const s = setas(pts, i, h), q = g.get(i);
    if (s.v) { n++; e = Math.max(e, Math.abs(s.v.dx - q.vx * T), Math.abs(s.v.dy - q.vy * T)); }
    if (s.a) e = Math.max(e, Math.abs(s.a.dx - q.ax * T * T), Math.abs(s.a.dy - q.ay * T * T));
    if (!s.v && Number.isFinite(q.vx)) e = 1;
  }
  conferir(e < 1e-9 && n === 19 && !setas(pts, 0, h).v && !setas(pts, 2, h).a && setas(pts, 4, h).a,
    `setas = deslocamento num passo (v·T) e variação num passo² (a·T²), nos mesmos pontos em que v e a existem (erro ${e.toExponential(1)})`);
  // × massa: sem nenhum valor, 1 cada; só parte, null nas que faltam; cm com a massa total; fator = m / maior
  const A = novaMassa([]), B = novaMassa([A]), cm = { ...novoCm([A, B]), massas: ["massa A", "massa B"] };
  let f = fatoresMassa([A, B, cm]);
  conferir(f.get(A) === 0.5 && f.get(B) === 0.5 && f.get(cm) === 1, "massas sem valor: 1 cada; o cm (2) é a maior, fator 1; as massas, 0,5");
  A.massa.val = "300";
  f = fatoresMassa([A, B, cm]);
  conferir(f.get(A) === 1 && f.get(B) === null && f.get(cm) === null && massasVetor([A, B, cm]).get(B) === null, "só parte informada: sem p⃗ e F⃗ na que falta e no cm dela");
  B.massa.val = "100";
  f = fatoresMassa([A, B, cm]);
  conferir(f.get(cm) === 1 && f.get(A) === 0.75 && f.get(B) === 0.25, "300 g e 100 g: cm (400 g) fator 1, A 0,75 e B 0,25");
}

console.log("arrastar vetores (etapa C): seta tocada e onde ela gruda");
{
  const r = { chave: "r", cauda: { x: 0, y: 0 }, vec: { dx: 100, dy: 0 } }, v = { chave: "v", cauda: { x: 100, y: 0 }, vec: { dx: 0, dy: 50 } };
  conferir(setaEm([r, v], { x: 50, y: 6 }, 10) === r && setaEm([r, v], { x: 104, y: 30 }, 10) === v, "o toque pega a seta cuja haste está mais perto");
  conferir(setaEm([r, v], { x: 50, y: 30 }, 10) === null && setaEm([r, v], { x: 130, y: 0 }, 10) === null, "longe das hastes (ou além da ponta), nenhuma");
  conferir(setaEm([r, v], { x: 100, y: 0 }, 10) === v, "no ponto comum, a desenhada por último (por cima)");
  const vec = { dx: 30, dy: -10 }, alvos = [{ x: 10, y: 10, tipo: "proprio" }, { x: 200, y: 200, tipo: "origem" }, { x: 500, y: 0, tipo: "solto" }];
  let g = grudar({ x: 14, y: 7 }, vec, alvos, 12);
  conferir(g.reatar && g.x === 10 && g.y === 10, "perto do próprio ponto: volta a ficar presa");
  g = grudar({ x: 195, y: 205 }, vec, alvos, 12);
  conferir(!g.reatar && g.x === 200 && g.y === 200, "perto da origem dos eixos: a cauda gruda nela");
  g = grudar({ x: 465, y: 14 }, vec, alvos, 12);
  conferir(!g.reatar && g.x === 470 && g.y === 10, "a ponta perto de outra seta solta: a ponta gruda nela (cauda = alvo − seta)");
  g = grudar({ x: 300, y: 300 }, vec, alvos, 12);
  conferir(!g.reatar && g.x === 300 && g.y === 300, "longe de tudo: fica onde foi solta");
  g = grudar({ x: 10 + 30 - 2, y: 10 - 10 }, vec, alvos, 12);
  conferir(!g.reatar && g.x === 38, "o próprio ponto vale só para a cauda (a ponta perto dele não reata)");
}

console.log("soma de vetores (etapa D)");
{
  const pts = new Map([[0, { x: 0, y: 0 }], [1, { x: 2, y: 1 }], [2, { x: 4, y: 4 }], [3, { x: 6, y: 9 }], [4, { x: 8, y: 16 }]]), o = { x: 1, y: 1 };
  const r = vetorNoQuadro(pts, 2, "r", 1, o, 1, 1), v = vetorNoQuadro(pts, 2, "v", 1, o, 4, 0.5), a = vetorNoQuadro(pts, 2, "a", 1, o, 2, 1);
  conferir(r.dx === 3 && r.dy === 3 && v.dx === 4 && v.dy === 8 && Math.abs(a.dx) < 1e-12 && Math.abs(a.dy - 4) < 1e-12,
    `as parcelas são as setas desenhadas: r⃗ da origem, v⃗ e a⃗ com o esticar e o fator da massa (${JSON.stringify([r, v, a])})`);
  conferir(vetorNoQuadro(pts, 0, "v", 1, o, 1, 1) === null && vetorNoQuadro(pts, 2, "v", 1, o, 1, null) === null && vetorNoQuadro(pts, 9, "r", 1, o, 1, 1) === null,
    "sem os vizinhos, sem massa ou sem ponto: não há parcela");
  const s = somar({ x: 10, y: 20 }, [{ dx: 3, dy: 0 }, { dx: 0, dy: 4 }, { dx: -1, dy: 1 }]);
  conferir(s.total.dx === 2 && s.total.dy === 5 && s.caudas[1].x === 13 && s.caudas[2].y === 24 && s.caudas[0].x === 10,
    "encadeadas ponta com cauda: cada parcela sai da ponta da anterior; a resultante vai da cauda até a última ponta");
  conferir(somar(o, []) === null && somar(o, [{ dx: 1, dy: 1 }, null]) === null, "sem parcelas, ou faltando uma, não há soma");
}

console.log("grandezas da massa pontual (momento, energia, caminho, m·a, pixels; como no Tracker)");
{
  // movimento uniformemente acelerado em x, a cada 1 e a cada 2: p = m·v, K = ½·m·v², m·a e L exatos
  const m = 2.5, dt = 0.04, v0 = 3, ax = -1.5;
  for (const h of [1, 2]) {
    const pos = new Map();
    for (let i = 0; i <= 40; i += h) { const t = i * dt; pos.set(i, { x: v0 * t + ax * t * t / 2, y: 1.5, ix: 100 + i, iy: 200 - 2 * i }); }
    const g = cinematica(pos, h, dt, m), L = [...g.values()];
    let e = 0;
    for (const q of L) {
      if (Number.isFinite(q.vx)) e = Math.max(e, Math.abs(q.px - m * q.vx), Math.abs(q.py - m * q.vy), Math.abs(q.p - m * q.v), Math.abs(q.K - m * q.v * q.v / 2), Math.abs(q.tp - q.tv));
      if (Number.isFinite(q.ax)) e = Math.max(e, Math.abs(q.max - m * q.ax), Math.abs(q.may - m * q.ay), Math.abs(q.ma - m * q.a), Math.abs(q.tma - q.ta));
    }
    conferir(e < 1e-12, `a cada ${h}: pₓ = m·vₓ, p = m·v, θp = θv, K = ½·m·v², maₓ = m·aₓ, θma = θa`);
    const semP = L.filter((q) => !Number.isFinite(q.p)).length, semF = L.filter((q) => !Number.isFinite(q.ma)).length;
    conferir(semP === 2 && semF === 4, `a cada ${h}: sem p e K nas pontas (como v) e sem m·a nos dois primeiros e nos dois últimos (como a)`);
    // o movimento só vai (v muda de sinal em t = 2 s, depois do trecho, que acaba em 1,6 s): L é a distância andada
    const xs = [...pos.values()].map((q) => q.x), ida = Math.abs(xs[xs.length - 1] - xs[0]);
    conferir(L[0].L === 0 && Math.abs(L[L.length - 1].L - ida) < 1e-12, `a cada ${h}: L começa em 0 e soma o caminho (${L[L.length - 1].L.toFixed(4)})`);
    conferir(L[3].pix === 100 + 3 * h && L[3].piy === 200 - 6 * h, `a cada ${h}: pixelₓ e pixel_y são os da imagem, sem calibração`);
  }
  // ida e volta: L soma os trechos (não é o deslocamento)
  const vv = new Map([[0, { x: 0, y: 0 }], [1, { x: 3, y: 0 }], [2, { x: 3, y: 4 }], [3, { x: 0, y: 0 }]]);
  const gv = [...cinematica(vv, 1, 1).values()];
  conferir(gv.map((q) => q.L).join() === "0,3,7,12", `L soma as distâncias de cada ponto ao anterior (3, 4 e 5): ${gv.map((q) => q.L)}`);
  // ponto faltando: a corda entre os vizinhos marcados, como no Tracker
  const gf = cinematica(new Map([[0, { x: 0, y: 0 }], [2, { x: 6, y: 8 }]]), 1, 1);
  conferir(gf.get(2).L === 10, "com um ponto faltando, L soma a corda entre os vizinhos marcados");
  // sem massa: as grandezas da massa não existem; as outras, sim
  const sm = [...cinematica(new Map([[0, { x: 0, y: 0 }], [1, { x: 1, y: 0 }], [2, { x: 2, y: 0 }]]), 1, 1).values()][1];
  conferir([...COM_MASSA].every((k) => Number.isNaN(sm[k])) && sm.v === 1 && sm.L === 1 && Number.isNaN(sm.pix),
    "sem a massa (ou sem os pixels), essas grandezas não existem; v e L continuam");
  conferir(GRANDEZAS.slice(15).map(nomeTracker).join() === "p_{x},p_{y},p,θ_{p},pixel_{x},pixel_{y},L,K,ma_{x},ma_{y},ma,θ_{ma}",
    "nomes e ordem do Tracker: p_{x} p_{y} p θ_{p} pixel_{x} pixel_{y} L K (e m·a, que o Tracker não tem na tabela, no fim)");
  conferir(unidadeDe("px", "cm", "°", "g") === "g·cm/s" && unidadeDe("ma", "m", "°", "kg") === "kg·m/s²" && unidadeDe("K", "cm", "°", "g") === "g·cm²/s²"
    && unidadeDe("L", "cm") === "cm" && unidadeDe("piy", "cm") === "px" && unidadeDe("tp", "cm", "rad") === "rad",
    "unidades: g·cm/s, kg·m/s², g·cm²/s², cm, px, rad");
  conferir(pontosPrecisos("K") === 3 && pontosPrecisos("tma") === 5 && pontosPrecisos("L") === 1 && familia("K") === "ener" && FAMILIAS.mom.length === 4
    && Object.values(FAMILIAS).flat().sort().join() === [...GRANDEZAS].sort().join(), "pontos precisos, famílias de 2 a 4 e todas as grandezas no seletor");
}

console.log("grandezas definidas pelo usuário (\"Define…\", as regras do leitor de expressões do Tracker)");
{
  const val = (txt, vars = {}) => compilar(txt).calc((n) => vars[n] ?? NaN);
  const perto = (a, b) => Math.abs(a - b) < 1e-12;
  conferir(val("1 + 2*3") === 7 && val("(1+2)*3") === 9 && val("2^3^2") === 512 && val("-2^2") === -4 && val("2^-1") === 0.5
    && val("10/4") === 2.5 && val("-x", { x: 3 }) === -3 && val("1e3 + .5") === 1000.5,
    "precedência: * antes de +, ^ à direita (2^3^2 = 512), −2^2 = −4, 2^−1 = 0,5 (o Tracker dá −2, erro não copiado)");
  conferir(perto(val("log(1000)"), 3) && perto(val("ln(e)"), 1) && perto(val("sin(pi/2)"), 1) && perto(val("cos(π)"), -1)
    && val("sqrt(16) + sqr(3) + abs(-2)") === 15 && perto(val("atan2(1, 1)"), Math.PI / 4) && val("min(2, 5) + max(2, 5)") === 7
    && val("exp(0) + sign(-3)") === 0, "funções: log na base 10, ln natural, ângulos em radianos, sqr, atan2, min e max");
  conferir(val("int(2.5)") === 2 && val("int(3.5)") === 4 && val("int(-2.5)") === -2 && val("round(2.5)") === 3 && val("round(-2.5)") === -2
    && perto(val("frac(2.7)"), -0.3) && val("mod(7, 4)") === -1 && val("mod(7, 3)") === 1 && val("step(-1) + step(0) + step(2)") === 2
    && val("ceil(1.2) + floor(1.8)") === 3,
    "como o Tracker: int arredonda com o meio para o par, frac = x − int(x), mod é o resto de Java (mod(7, 4) = −1), step");
  conferir(val("if(x > 1, 10, 20)", { x: 2 }) === 10 && val("if(x > 1, 10, 20)", { x: 0 }) === 20 && val("if(-3, 1, 2)") === 1
    && val("x+1 > 2", { x: 1.5 }) === 1 && val("x <> 1", { x: 1 }) === 0 && val("x >= 1 & x <= 3", { x: 2 }) === 1
    && val("x < 0 | x > 3", { x: 2 }) === 0 && val("!(x = 2)", { x: 2 }) === 0,
    "if (verdadeiro se não for 0), comparações abaixo da aritmética, & | e !");
  conferir(Number.isNaN(val("x + 1")) && val("if(1, 5, x)") === 5 && Number.isNaN(val("if(0, 5, x)")) && val("2 × 3 · 4 − 1") === 23
    && compilar("K + m*g*y").nomes.size === 4 && compilar("max(vx, max)").nomes.has("vx") && compilar("max(vx, max)").nomes.has("max"),
    "um valor que falta só faz faltar o resultado se for usado; × · − valem; \"max\" sem parênteses é a grandeza, com parênteses é a função");
  const erro = (txt) => { try { compilar(txt); return ""; } catch (e) { return e instanceof ErroExpressao ? e.message : "?" + e; } };
  conferir(erro("9,8 * x").startsWith("use ponto") && erro("2x").includes("2*x") && erro("(x + 1").includes("fechar")
    && erro("x + 1)").includes("aberto") && erro("x +").includes("termina") && erro("") === "a expressão está vazia"
    && erro("foo(x)").includes("não existe") && erro("atan2(x)").includes("2 valores") && erro("x $ 2").includes("não entendi")
    && erro("1 < x < 3").includes("uma coisa de cada vez"),
    `erros em português: vírgula decimal, multiplicação implícita, parênteses, função desconhecida, argumentos (${erro("9,8 * x")})`);
  conferir(erroNoNome("E") === "" && erroNoNome("Emec_2") === "" && erroNoNome("ΔE") === "" && erroNoNome("2E") !== ""
    && erroNoNome("E m") !== "" && erroNoNome("vx").includes("grandeza") && erroNoNome("θr").includes("grandeza") && erroNoNome("sin").includes("função")
    && erroNoNome("pi").includes("constante") && erroNoNome("g", ["g"]).includes("já existe") && erroNoNome("") !== "",
    "nomes: letras, números e _, sem começar com número, nem iguais a grandezas, funções, constantes ou a outro já definido");
  conferir(lerNumero("9,8") === 9.8 && lerNumero("−9.8") === -9.8 && lerNumero("1e-3") === 0.001 && Number.isNaN(lerNumero("9,8,1")) && Number.isNaN(lerNumero(""))
    && nomeNovo([]) === "f" && nomeNovo(["f"]) === "f1" && nomeNovo(["f", "f1"]) === "f2",
    "valor dos parâmetros com vírgula ou ponto; nomes novos f, f1, f2…");
  // energia mecânica de uma queda livre, com g como parâmetro e uma função que usa outra
  const prep = preparar({ params: [{ nome: "g", valor: 980 }], funcs: [
    { nome: "E", expr: "K + U", unid: "g·cm²/s²" }, { nome: "U", expr: "m*g*y" }, { nome: "vxy", expr: "sqrt(vx^2 + vy^2)" }] });
  const linha = { x: 0, y: 10, vx: 3, vy: 4, v: 5, K: 0.5 * 250 * 25, m: 250 };
  const r = calcular(prep, linha);
  conferir(prep.erros.size === 0 && prep.ordem.map((f) => f.nome).join() === "U,E,vxy" && r.U === 250 * 980 * 10
    && r.E === 0.5 * 250 * 25 + 250 * 980 * 10 && r.vxy === 5,
    "E = K + U com U = m*g*y: U calculada antes de E, com o parâmetro g e a massa m do objeto");
  conferir(Number.isNaN(calcular(prep, { ...linha, K: NaN }).E) && !Number.isNaN(calcular(prep, { ...linha, K: NaN }).U)
    && Number.isNaN(calcular(preparar({ params: [], funcs: [{ nome: "q", expr: "1/x" }] }), { x: 0 }).q),
    "falta K: E falta, U não; divisão por zero não dá resultado");
  const ruim = preparar({ params: [], funcs: [{ nome: "f", expr: "g + 1" }, { nome: "h", expr: "k*2" }, { nome: "k", expr: "h+1" },
    { nome: "w", expr: "f*2" }, { nome: "s", expr: "s+1" }, { nome: "z", expr: "x +" }, { nome: "ok", expr: "x*2" }] });
  conferir(ruim.erros.get("f").includes("\"g\"") && ruim.erros.get("h").includes("ciclo") + ruim.erros.get("k").includes("ciclo") >= 1
    && ruim.erros.has("h") && ruim.erros.has("k") && ruim.erros.get("w").includes("depende de f") && ruim.erros.get("s").includes("si mesma")
    && ruim.erros.has("z") && ruim.ordem.map((f) => f.nome).join() === "ok",
    `nome desconhecido, ciclo, dependência com problema e expressão inválida ficam de fora, com a mensagem (${[...ruim.erros].map((e) => e.join(": ")).join("; ")})`);
  const salvas = conferirSalvas({ params: [{ nome: "g", valor: 9.8 }, { nome: "g", valor: 1 }, { nome: "vx", valor: 1 }, { nome: "h", valor: "x" }],
    funcs: [{ nome: "E", expr: "K + m*g*y", unid: "J" }, { nome: "g", expr: "1" }, { nome: "F", expr: "x +" }, { nome: 3, expr: "1" }] });
  conferir(JSON.stringify(salvas) === JSON.stringify({ funcs: [{ nome: "E", expr: "K + m*g*y", unid: "J" }, { nome: "F", expr: "x +", unid: "" }], params: [{ nome: "g", valor: 9.8 }] })
    && JSON.stringify(conferirSalvas(null)) === JSON.stringify({ funcs: [], params: [] }),
    "salvamento: ficam os nomes válidos e sem repetir; a expressão com erro também (o usuário a corrige)");
  conferir(Number.isNaN(val("if(vx > 0, 1, -1)")) && val("if(vx > 0, 1, -1)", { vx: 2 }) === 1 && Number.isNaN(val("vx > 0 & 1"))
    && val("0 & vx") === 0 && val("1 | vx") === 1 && Number.isNaN(val("1 & vx")) && val("1 & 2") === 1 && val("0 | 0") === 0,
    "condição sem valor (vx no primeiro quadro): o if e o & | ficam sem valor, a não ser que o primeiro lado já decida");
  const herdados = preparar({ params: [{ nome: "constructor", valor: 2 }, { nome: "toString", valor: 3 }], funcs: [{ nome: "valueOf", expr: "constructor*toString" }, { nome: "h", expr: "hasOwnProperty + 1" }, { nome: "__proto__", expr: "valueOf + 1" }] });
  conferir(["constructor", "toString", "valueOf", "__proto__"].every((n) => erroNoNome(n) === "") && calcular(herdados, {}).valueOf === 6 && calcular(herdados, {}).__proto__ === 7
    && herdados.erros.get("h") === 'não conheço "hasOwnProperty"' && (() => { try { compilar("constructor(2)"); return false; } catch (e) { return e.message.includes("não existe a função"); } })(),
    "nomes que o JavaScript já tem nos objetos (constructor, toString…) valem como qualquer outro");
  conferir(Object.values(VARIAVEIS).filter((k) => !["t", "m", "step", "frame"].includes(k)).sort().join() === [...GRANDEZAS].sort().join(),
    "todas as grandezas podem entrar numa expressão (mais t, m, step e frame)");
}

console.log("números longos: forma curta (mais de 6 algarismos, contando as casas decimais)");
{
  const casos = [[123456, 0, "123456"], [1234567, 0, "1,23457·10⁶"], [4000000, 0, "4,00000·10⁶"], [12345.67, 2, "1,23457·10⁴"],
    [1234.56, 2, "1234,56"], [0.000123, 6, "1,23·10⁻⁴"], [0.00012, 5, "0,00012"], [-9999999.6, 0, "−1,00000·10⁷"],
    [0, 8, "0,00000000"], [NaN, 2, "—"], [0.0000001, 6, "0,000000"]];
  const r = casos.map(([v, d]) => fmtCurto(v, d));
  conferir(r.every((x, j) => x === casos[j][2]), `valores: ${r.join(" · ")}`);
  conferir(rotulosEscala([0, 500000, 1000000, 1500000], 500000, 0).join(" ") === "0 0,5·10⁶ 1,0·10⁶ 1,5·10⁶"
    && rotulosEscala([-2e6, 0, 2e6, 4e6], 2e6, 0).join(" ") === "−2·10⁶ 0 2·10⁶ 4·10⁶",
    `escala: a mesma potência de 10 em todos os números (${rotulosEscala([0, 500000, 1000000, 1500000], 500000, 0).join(" ")})`);
  conferir(rotulosEscala([0, 0.5, 1, 1.5], 0.5, 1).join(" ") === "0,0 0,5 1,0 1,5" && rotulosEscala([0.000005, 0.00001], 0.000005, 6).join(" ") === "0,5·10⁻⁵ 1,0·10⁻⁵",
    "escala: números curtos ficam como estão; os pequenos também encurtam");
}

{
  console.log("metadados do vídeo (câmera lenta)");
  // caixas montadas à mão: tamanho, tipo e conteúdo
  const caixa = (t, ...partes) => { const c = Buffer.concat(partes.map((p) => Buffer.from(p))); const h = Buffer.alloc(8); h.writeUInt32BE(8 + c.length); h.write(t, 4, "latin1"); return Buffer.concat([h, c]); };
  const u32 = (...v) => { const b = Buffer.alloc(4 * v.length); v.forEach((x, i) => b.writeUInt32BE(x, 4 * i)); return b; };
  const chave = (s) => { const n = Buffer.from(s); return Buffer.concat([u32(8 + n.length), Buffer.from("mdta"), n]); };
  const f32 = (v) => { const b = Buffer.alloc(4); b.writeFloatBE(v); return b; };
  const item = (k, tipo, v) => { const h = Buffer.alloc(8); h.writeUInt32BE(8 + 16 + v.length); h.writeUInt32BE(k, 4); return Buffer.concat([h, caixa("data", u32(tipo, 0), v)]); };
  const hdlr = caixa("hdlr", u32(0, 0), Buffer.from("mdta"), u32(0, 0, 0), Buffer.from([0]));
  const keys = caixa("keys", u32(0, 2), chave("com.android.version"), chave("com.android.capture.fps"));
  const ilst = caixa("ilst", item(1, 1, Buffer.from("14")), item(2, 23, f32(240)));
  const mvhd = caixa("mvhd", Buffer.alloc(100));
  const u8 = (b) => new Uint8Array(b.buffer, b.byteOffset, b.length);
  // como o MPEG4Writer do Android: meta sem versão, logo na moov, a taxa em ponto flutuante de 32 bits
  const android = caixa("moov", mvhd, caixa("meta", hdlr, keys, ilst));
  conferir(taxaDeCaptura(u8(android)) === 240 && metadados(u8(android)).get("com.android.version") === "14", "Android: meta sem versão, taxa em float32 (240)");
  // como o ffmpeg: meta com versão e flags, dentro da udta, a taxa em texto
  const ff = caixa("moov", mvhd, caixa("udta", caixa("meta", u32(0), hdlr, caixa("keys", u32(0, 1), chave("com.android.capture.fps")), caixa("ilst", item(1, 1, Buffer.from("120.000000"))))));
  conferir(taxaDeCaptura(u8(ff)) === 120, "ffmpeg: meta com versão, na udta, taxa em texto (120)");
  // bytes que começam no meio de outro buffer (byteOffset ≠ 0), como os lidos do arquivo
  const meio = Buffer.concat([Buffer.alloc(13), android]);
  conferir(taxaDeCaptura(new Uint8Array(meio.buffer, meio.byteOffset + 13, android.length)) === 240, "bytes com deslocamento: lidos do lugar certo");
  conferir(taxaDeCaptura(u8(caixa("moov", mvhd))) === 0, "sem metadados: 0");
  conferir(taxaDeCaptura(u8(android.subarray(0, android.length - 7))) === 0 && taxaDeCaptura(new Uint8Array([0, 0, 0, 1, 109, 111])) === 0, "truncado ou estranho: 0, sem erro");
  const neg = caixa("moov", caixa("meta", hdlr, caixa("keys", u32(0, 1), chave("com.android.capture.fps")), caixa("ilst", item(1, 23, f32(-5)))));
  conferir(taxaDeCaptura(u8(neg)) === 0, "taxa negativa: ignorada");
}

// filtros de vídeo (fase 9a): as contas do Tracker
{
  console.log("filtros");
  const px = (...c) => new Uint8ClampedArray(c.flatMap((v) => [...v, 255]));
  const ap = (f, d) => Array.from(aplicarPixels(d, prepararFiltros({ ...filtrosIniciais(), ...f })));
  const base = px([0, 0, 0], [10, 128, 250], [255, 255, 255], [200, 30, 90]);
  conferir(JSON.stringify(ap({}, base.slice())) === JSON.stringify(Array.from(base)) && !ligados(filtrosIniciais()).algum, "filtros desligados: a imagem não muda");
  const k = coefBrilho(0, 50);
  conferir(Math.abs(k.k - 1) < 1e-12 && Math.abs(k.d1 + 127) < 1e-12 && Math.abs(k.d2 - 127) < 1e-12, "contraste 50: inclinação 1 (45°)");
  conferir(JSON.stringify(ap({ brilho: 40 }, px([0, 100, 230]))) === JSON.stringify([40, 140, 255, 255]), `brilho +40 com contraste 50: soma 40 (sin² + cos² = 1), com o teto de 255: ${ap({ brilho: 40 }, px([0, 100, 230]))}`);
  const c = ap({ contraste: 75 }, px([100, 127, 160]));
  conferir(c[1] === 127 && c[0] < 100 && c[2] > 160, `mais contraste afasta do meio (127 fica): ${c.slice(0, 3)}`);
  conferir(ap({ contraste: 100 }, px([120, 140, 127])).slice(0, 2).join() === "0,255", "contraste 100: preto ou branco");
  const t0 = tabelaRealce(0), tp = tabelaRealce(50), tn = tabelaRealce(-50);
  conferir(t0[37] === 37 && tp[0] === 0 && tp[255] === 255 && tn[0] === 0 && tn[255] === 255, "realce: 0 é a identidade; as pontas ficam");
  conferir(tp[64] > 64 && tn[64] < 64 && [...tp].every((v, i) => !i || v >= tp[i - 1]), `realce +50 clareia os escuros (64 → ${tp[64]}), −50 escurece (64 → ${tn[64]}); a curva só sobe`);
  const r = ap({ realce: 50 }, px([64, 32, 16]));
  conferir(r[0] === tp[64] && Math.abs(r[1] / r[0] - 0.5) < 0.02 && Math.abs(r[2] / r[0] - 0.25) < 0.02, `o realce muda o brilho (o maior canal) e mantém o matiz e a saturação: ${r.slice(0, 3)}`);
  conferir(ap({ cinza: "video" }, px([200, 30, 90])).slice(0, 3).join() === "87,87,87", "cinza (vídeo): 0,30·200 + 0,59·30 + 0,11·90 = 87,6 → 87 (truncado, como no Tracker)");
  conferir(ap({ cinza: "plana" }, px([200, 30, 90])).slice(0, 3).join() === "106,106,106" && PESOS.plana[0] === 1 / 3, "cinza (plana): a média, 106");
  conferir(ap({ cinza: "pers", pesos: [0, 1, 0] }, px([200, 30, 90])).slice(0, 3).join() === "30,30,30", "cinza com pesos: só o verde");
  conferir(ap({ negativo: true }, px([200, 30, 90])).join() === "55,225,165,255", "negativo: 255 − cor, o alfa fica");
  conferir(ap({ cinza: "video", negativo: true }, px([200, 30, 90])).slice(0, 3).join() === "168,168,168", "a ordem: primeiro o cinza, depois o negativo");
  const cf = conferirFiltros({ brilho: 999, contraste: "x", realce: -40.4, cinza: "azul", pesos: [0, 0, 0], negativo: 1 });
  conferir(cf.brilho === 128 && cf.contraste === 50 && cf.realce === -40 && cf.cinza === "nao" && cf.pesos.join() === "0.3,0.59,0.11" && cf.negativo === false,
    `filtros estragados no salvamento: limites, padrões (${JSON.stringify(cf)})`);
  conferir(ligados({ ...filtrosIniciais(), brilho: 5, contraste: 60 }).n === 2, "brilho e contraste contam separados");
}

// estrobo (fase 9b): um passo, pixel a pixel, com as contas do Tracker
{
  console.log("estrobo");
  const px = (...c) => new Uint8ClampedArray(c.flatMap((v) => [...v, 255]));
  const passo = (e, est, cur) => { const novo = new Uint8ClampedArray(cur.length), out = new Uint8ClampedArray(cur.length); passoEstrobo({ fade: FADE_ESTROBO[e.tipo], claro: false, ...e }, est, cur, novo, out); return [Array.from(novo), Array.from(out)]; };
  let [n, o] = passo({ tipo: "fantasma" }, null, px([90, 60, 30]));
  conferir(n.slice(0, 3).join() === "60,60,60" && o[3] === 0, "fantasma, primeiro quadro: guarda o valor (média 60), nada aparece");
  [n, o] = passo({ tipo: "fantasma" }, px([200, 200, 200]), px([60, 40, 50]));
  conferir(o.join() === "190,190,190,255" && n[0] === 190, "fantasma: 0,95 · 200 = 190, mais claro que o quadro (50): aparece em cinza e fica guardado");
  [n, o] = passo({ tipo: "fantasma" }, px([40, 40, 40]), px([200, 200, 200]));
  conferir(o[3] === 0 && n[0] === 200, "fantasma mais escuro que o quadro: vale o quadro, que passa a ser o guardado");
  [n, o] = passo({ tipo: "escuro" }, px([20, 20, 20]), px([200, 200, 200]));
  conferir(o.join() === "31,31,31,255", `fantasma escuro: 255 − 0,95 · 235 = 31,75 → 31, mais escuro que o quadro: aparece (${o})`);
  [n, o] = passo({ tipo: "estrobo" }, px([10, 20, 30]), px([200, 200, 200]));
  conferir(o.join() === "10,20,30,255" && n.slice(0, 3).join() === "10,20,30", "estroboscópico (rastro escuro, esmaecimento 0): a imagem anterior fica, colorida, onde é mais escura");
  [n, o] = passo({ tipo: "estrobo" }, px([200, 200, 200]), px([10, 20, 30]));
  conferir(o[3] === 0 && n.slice(0, 3).join() === "10,20,30", "estroboscópico: onde o quadro é mais escuro, vale o quadro");
  [n, o] = passo({ tipo: "estrobo", claro: true, fade: 0.1 }, px([250, 250, 250]), px([10, 10, 10]));
  conferir(o.join() === "225,225,225,255", "estroboscópico com rastro claro e esmaecimento 0,1: 0,9 · 250 = 225, mais claro: aparece");
  const cf = conferirFiltros({ estrobo: { tipo: "estrobo", fade: 3, claro: true } }), cf2 = conferirFiltros({ estrobo: { tipo: "x", fade: "y" } });
  conferir(cf.estrobo.tipo === "estrobo" && cf.estrobo.fade === 0.5 && cf.estrobo.claro && cf2.estrobo.tipo === "nao" && cf2.estrobo.fade === 0.05,
    "estrobo estragado no salvamento: esmaecimento até 0,5, tipo desconhecido desliga");
  const L = ligados({ ...filtrosIniciais(), estrobo: { tipo: "fantasma", fade: 0.05, claro: false } });
  conferir(L.estrobo && L.n === 1 && !L.pixel && L.algum, "o estrobo conta como ligado, mas não entra no shader nem no rastreamento");
}

console.log("algarismos significativos (fase 11)");
{
  const casos = [[2.3456, 3, 2], [1234.5, 3, 0], [0.012345, 3, 4], [9.9996, 4, 2], [99.96, 3, 0], [0.99996, 4, 3], [15.895, 2, 0], [5, 4, 3], [0, 3, 2], [1e-9, 2, 10]];
  for (const [m, n, d] of casos) conferir(casasPara(m, n) === d, `${m} com ${n} algarismos: ${d} casas (${casasPara(m, n)})`);
}

console.log("montador de MP4 (saída, fase 11)");
{
  const amostras = [0, 1, 2, 3, 4].map((i) => ({ data: new Uint8Array([i, i, i, 7 + i]), ts: Math.round(i * 1e6 / 10), dur: 100000, key: i % 3 === 0 }));
  const partes = montarMp4({ w: 360, h: 640, avcC: new Uint8Array([1, 0x64, 0, 0x1f, 0xff, 0xe0, 0]), amostras });
  const b = new Uint8Array(partes.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of partes) { b.set(x, o); o += x.length; }
  const dv = new DataView(b.buffer), txt = (i) => String.fromCharCode(...b.subarray(i, i + 4));
  // caixas do primeiro nível
  const topo = []; for (let i = 0; i < b.length;) { const n = dv.getUint32(i); topo.push([txt(i + 4), i, n]); i += n; }
  conferir(topo.map((t) => t[0]).join() === "ftyp,moov,mdat" && topo.reduce((s, t) => s + t[2], 0) === b.length, `caixas ftyp, moov e mdat, somando o arquivo (${topo.map((t) => t[0])})`);
  // procura uma caixa dentro do moov (pelo tipo)
  const achar = (tipo) => { for (let i = 0; i < b.length - 4; i++) if (txt(i) === tipo) return i - 4; return -1; };
  const stco = achar("stco"), inicio = dv.getUint32(stco + 16), mdat = topo[2][1];
  conferir(inicio === mdat + 8 && b[inicio] === 0 && b[inicio + 4] === 1, `o índice aponta para o primeiro quadro, logo depois do cabeçalho do mdat (${inicio})`);
  const stts = achar("stts");
  conferir(dv.getUint32(stts + 12) === 1 && dv.getUint32(stts + 16) === 5 && dv.getUint32(stts + 20) === ESCALA_MP4 / 10, "stts: 5 quadros de 1/10 s");
  const stss = achar("stss");
  conferir(dv.getUint32(stss + 12) === 2 && dv.getUint32(stss + 16) === 1 && dv.getUint32(stss + 20) === 4, "stss: os quadros-chave 1 e 4");
  const stsz = achar("stsz");
  conferir(dv.getUint32(stsz + 16) === 5 && dv.getUint32(stsz + 20) === 4, "stsz: 5 quadros de 4 bytes");
  const mvhd = achar("mvhd");
  conferir(dv.getUint32(mvhd + 20) === ESCALA_MP4 && dv.getUint32(mvhd + 24) === ESCALA_MP4 / 2, "duração de 0,5 s no cabeçalho");
  conferir(achar("ctts") < 0 && achar("avcC") > 0, "sem ctts (sem quadros B) e com a configuração do decodificador (avcC)");
}

console.log(falhas ? `\n${falhas} falha(s).` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
