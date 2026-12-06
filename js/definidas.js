// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * @file Grandezas definidas pelo usuário, como o "Define…" do Tracker (o Data Builder): funções das grandezas de cada
 * objeto, por exemplo a energia mecânica E = K + m*g*y, e parâmetros, por exemplo g = 9.8 (etapa E4, decisões do autor
 * em 06/12/2026). Sem DOM: testado no Node.
 *
 * Diferente do Tracker, onde cada trilha tem as suas, uma função vale para todos os objetos do vídeo, cada um com as
 * suas grandezas e a sua massa m (decisão do autor; no .trk, quando existir, ela vai em cada trilha). Também diferente
 * do Tracker, a função pode ter uma unidade, um texto escolhido pelo usuário, sem conversão (decisão do autor).
 *
 * As expressões seguem o leitor de expressões do Tracker (SuryonoParser, do OSP), conferido no código-fonte:
 * - operadores + − * / ^, com ^ à direita (2^3^2 = 2^9) e o sinal de menos depois da potência (−2^2 = −4); 2^−1 vale
 *   0,5 (o Tracker dá −2, um erro que não foi copiado);
 * - comparações = < > <= >= <> (abaixo da aritmética: x+1 > 2 é (x+1) > 2), & e | (o mesmo nível) e !; verdadeiro é 1,
 *   falso é 0; o Tracker exige parênteses em (x>1)&(y>2), aqui não é preciso;
 * - funções de um argumento: sin cos tan asin acos atan sinh cosh tanh asinh acosh atanh exp ln (natural) log (base 10)
 *   sqrt sqr (quadrado) abs sign int (o inteiro mais perto, com o meio para o par) frac (x − int(x)) ceil floor round
 *   step (0 se negativo, senão 1) random (um valor ao acaso entre 0 e o argumento); de dois: min max mod (o resto de
 *   Java, x − y·int(x/y)) atan2; e if(condição, a, b), em que a condição é verdadeira se não for 0;
 * - constantes pi (ou π) e e; números só com ponto decimal (a vírgula separa os argumentos), também 1e3 e .5;
 * - ângulos em radianos, sempre (as grandezas angulares entram em radianos mesmo com a tela em graus);
 * - maiúsculas e minúsculas contam; sem multiplicação implícita (2*x, não 2x); × e · valem como * e − como -;
 * - um nome seguido de "(" é função; sem "(", é grandeza, parâmetro ou outra função definida (por isso "max", a
 *   componente x de m·a, não se confunde com a função max).
 * Um valor que falta (NaN) faz faltar o resultado, mas só se for usado (o ramo de um if que não vale não conta), como no
 * Tracker. Uma condição sem valor (if(vx>0, 1, −1) no primeiro quadro, sem vx) também deixa o resultado sem valor; no
 * Tracker, a comparação com NaN dá falso e o if escolhe o segundo ramo, um valor inventado que não foi copiado. Divisão
 * por zero não dá resultado (o Tracker divide por 1e−128); o que não é finito vira NaN.
 */

import { COM_MASSA, definirGrandezas, pontosPrecisos } from "./cinematica.js";

/**
 * Diz se o objeto tem a chave como própria (não as herdadas, como toString e constructor, que um nome do usuário pode
 * ter).
 * @param {object} o O objeto.
 * @param {string} k A chave.
 * @returns {boolean} Se tem.
 */
const tem = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

/**
 * As grandezas que uma expressão pode usar: o nome na expressão (o do Tracker sem os índices: v_{x} → vx, θ_{r} → θr,
 * pixel_{x} → pixelx) → a chave da linha. Na ordem das colunas do Tracker, com a força m·a no fim.
 */
export const VARIAVEIS = {
  t: "t", x: "x", y: "y", r: "r", "θr": "tr", vx: "vx", vy: "vy", v: "v", "θv": "tv", ax: "ax", ay: "ay", a: "a",
  "θa": "ta", "θ": "th", "ω": "om", "α": "al", step: "step", frame: "frame", px: "px", py: "py", p: "p", "θp": "tp",
  pixelx: "pix", pixely: "piy", L: "L", K: "K", m: "m", max: "max", may: "may", ma: "ma", "θma": "tma",
};

/**
 * O inteiro mais perto, com o meio para o par (Math.rint de Java).
 * @param {number} v Valor.
 * @returns {number} O inteiro.
 */
const rint = (v) => { const r = Math.round(v); return Math.abs(v % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r; };
/** Funções de um argumento, como as do Tracker. */
const F1 = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, asinh: Math.asinh, acosh: Math.acosh, atanh: Math.atanh,
  exp: Math.exp, ln: Math.log, log: Math.log10, sqrt: Math.sqrt, sqr: (v) => v * v, abs: Math.abs, sign: Math.sign,
  int: rint, frac: (v) => v - rint(v), ceil: Math.ceil, floor: Math.floor, round: Math.round,
  step: (v) => (Number.isNaN(v) ? NaN : v < 0 ? 0 : 1), random: (v) => v * Math.random(),
};
/** Funções de dois argumentos, como as do Tracker. */
const F2 = { min: Math.min, max: Math.max, mod: (a, b) => a - b * rint(a / b), atan2: Math.atan2 };
/** Todos os nomes de função (com if), para a lista de botões e para os nomes proibidos. */
export const FUNCOES = [...Object.keys(F1), ...Object.keys(F2), "if"];
const CONSTANTES = { pi: Math.PI, "π": Math.PI, e: Math.E };

/** Erro numa expressão: a mensagem, em português, e a posição no texto. */
export class ErroExpressao extends Error {
  /**
   * Cria o erro.
   * @param {string} msg Mensagem para o usuário.
   * @param {number} pos Posição no texto (índice do caractere).
   */
  constructor(msg, pos) { super(msg); this.pos = pos; }
}

/**
 * Separa o texto em pedaços: números, nomes, operadores, parênteses e vírgulas.
 * @param {string} txt A expressão.
 * @returns {{t: string, v: string|number, pos: number}[]} Os pedaços (t: "num", "nome", "op", "(", ")", ",").
 */
function pedacos(txt) {
  const out = [];
  const re = /\s+|(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)|([\p{L}_][\p{L}\p{N}_]*)|(<=|>=|<>|[-+*/^=<>&|!×·−])|([(),])/uy;
  let i = 0;
  while (i < txt.length) {
    re.lastIndex = i;
    const m = re.exec(txt);
    if (!m) throw new ErroExpressao(`não entendi "${txt[i]}"`, i);
    if (m[1]) out.push({ t: "num", v: Number(m[1]), pos: i });
    else if (m[2]) out.push({ t: "nome", v: m[2], pos: i });
    else if (m[3]) out.push({ t: "op", v: { "×": "*", "·": "*", "−": "-" }[m[3]] || m[3], pos: i });
    else if (m[4]) out.push({ t: m[4], v: m[4], pos: i });
    i = re.lastIndex;
  }
  return out;
}

/**
 * Lê uma expressão e a transforma numa função que calcula o valor.
 * @param {string} txt A expressão, por exemplo "K + m*g*y".
 * @returns {{calc: function(function(string): number): number, nomes: Set<string>}} calc recebe quem dá o valor de
 * cada nome; nomes são os nomes usados (grandezas, parâmetros e funções definidas; não as funções do Tracker nem pi e e).
 * @throws {ErroExpressao} Se a expressão não for válida.
 */
export function compilar(txt) {
  const tk = pedacos(String(txt));
  if (!tk.length) throw new ErroExpressao("a expressão está vazia", 0);
  let k = 0, dentro = 0;
  const nomes = new Set();
  const ver = () => tk[k];
  const ehOp = (...ops) => ver()?.t === "op" && ops.includes(ver().v);
  const fim = () => (tk.length ? tk[tk.length - 1].pos + String(tk[tk.length - 1].v).length : 0);
  /**
   * Pede o próximo pedaço de um tipo.
   * @param {string} t Tipo esperado.
   * @param {string} msg Mensagem se não vier.
   */
  const pedir = (t, msg) => { if (ver()?.t !== t) throw new ErroExpressao(msg, ver()?.pos ?? fim()); k++; };
  /**
   * Nível mais baixo: & e |, encadeados à direita.
   * @returns {function} O cálculo.
   */
  function logico() {
    const a = relacao();
    if (ehOp("&", "|")) {
      // sem valor num dos lados, sem resultado (a não ser que o primeiro já decida: 0 & … é 0, 1 | … é 1)
      const op = tk[k++].v, b = logico(), e = op === "&";
      return (f) => {
        const x = a(f);
        if (Number.isNaN(x)) return NaN;
        if (e ? x === 0 : x !== 0) return e ? 0 : 1;
        const y = b(f);
        return Number.isNaN(y) ? NaN : y !== 0 ? 1 : 0;
      };
    }
    return a;
  }
  /**
   * Comparações (uma só por vez, como no Tracker).
   * @returns {function} O cálculo.
   */
  function relacao() {
    const a = soma();
    if (!ehOp("=", "<", ">", "<=", ">=", "<>")) return a;
    const op = tk[k++].v, b = soma();
    const cmp = { "=": (x, y) => x === y, "<": (x, y) => x < y, ">": (x, y) => x > y, "<=": (x, y) => x <= y,
      ">=": (x, y) => x >= y, "<>": (x, y) => x !== y }[op];
    return (f) => { const x = a(f), y = b(f); return Number.isNaN(x) || Number.isNaN(y) ? NaN : cmp(x, y) ? 1 : 0; };
  }
  /**
   * Soma e subtração.
   * @returns {function} O cálculo.
   */
  function soma() {
    let a = produto();
    while (ehOp("+", "-")) {
      const op = tk[k++].v, b = produto(), c = a;
      a = op === "+" ? (f) => c(f) + b(f) : (f) => c(f) - b(f);
    }
    return a;
  }
  /**
   * Produto e divisão.
   * @returns {function} O cálculo.
   */
  function produto() {
    let a = sinal();
    while (ehOp("*", "/")) {
      const op = tk[k++].v, b = sinal(), c = a;
      a = op === "*" ? (f) => c(f) * b(f) : (f) => c(f) / b(f);
    }
    return a;
  }
  /**
   * Sinais na frente (− + !), que valem depois da potência: −2^2 = −(2^2).
   * @returns {function} O cálculo.
   */
  function sinal() {
    if (ehOp("-")) { k++; const a = sinal(); return (f) => -a(f); }
    if (ehOp("+")) { k++; return sinal(); }
    if (ehOp("!")) { k++; const a = sinal(); return (f) => { const v = a(f); return Number.isNaN(v) ? NaN : v === 0 ? 1 : 0; }; }
    return potencia();
  }
  /**
   * Potência, à direita: 2^3^2 = 2^9; o expoente pode ter sinal (2^−1 = 0,5).
   * @returns {function} O cálculo.
   */
  function potencia() {
    const a = atomo();
    if (!ehOp("^")) return a;
    k++;
    const b = sinal();
    return (f) => Math.pow(a(f), b(f));
  }
  /**
   * Argumentos de uma função, entre parênteses e separados por vírgula.
   * @param {string} nome Nome da função.
   * @param {number} n Quantos argumentos ela pede.
   * @returns {function[]} Os cálculos de cada argumento.
   */
  function argumentos(nome, n) {
    const p0 = ver().pos;
    k++; dentro++;
    const args = [logico()];
    while (ver()?.t === ",") { k++; args.push(logico()); }
    pedir(")", `falta fechar o parêntese de ${nome}(`);
    dentro--;
    if (args.length !== n) throw new ErroExpressao(`${nome}( pede ${n} ${n === 1 ? "valor" : "valores separados por vírgula"}`, p0);
    return args;
  }
  /**
   * Um número, um nome, uma função com argumentos ou uma expressão entre parênteses.
   * @returns {function} O cálculo.
   */
  function atomo() {
    const p = ver();
    if (!p) throw new ErroExpressao("a expressão termina no meio", fim());
    if (p.t === "num") { k++; const v = p.v; return () => v; }
    if (p.t === "(") {
      k++; dentro++;
      const a = logico();
      pedir(")", "falta fechar um parêntese");
      dentro--;
      return a;
    }
    if (p.t === "nome") {
      k++;
      const nome = p.v;
      if (tk[k]?.t === "(") {
        if (nome === "if") { const [c, a, b] = argumentos(nome, 3); return (f) => { const v = c(f); return Number.isNaN(v) ? NaN : v !== 0 ? a(f) : b(f); }; }
        if (tem(F1, nome)) { const [a] = argumentos(nome, 1), fn = F1[nome]; return (f) => fn(a(f)); }
        if (tem(F2, nome)) { const [a, b] = argumentos(nome, 2), fn = F2[nome]; return (f) => fn(a(f), b(f)); }
        throw new ErroExpressao(`não existe a função ${nome}(`, p.pos);
      }
      if (tem(CONSTANTES, nome)) { const v = CONSTANTES[nome]; return () => v; }
      nomes.add(nome);
      return (f) => f(nome);
    }
    if (p.t === ",") {
      throw new ErroExpressao(dentro ? "falta um valor antes da vírgula" : "use ponto nos decimais (9.8, não 9,8); a vírgula só separa os valores de uma função", p.pos);
    }
    throw new ErroExpressao(p.t === ")" ? "parêntese fechado sem ter sido aberto" : `falta um valor antes de "${p.v}"`, p.pos);
  }
  const calc = logico();
  if (k < tk.length) {
    const p = tk[k];
    if (p.t === ",") throw new ErroExpressao("use ponto nos decimais (9.8, não 9,8); a vírgula só separa os valores de uma função", p.pos);
    if (p.t === ")") throw new ErroExpressao("parêntese fechado sem ter sido aberto", p.pos);
    if (p.t === "op" && ["=", "<", ">", "<=", ">=", "<>"].includes(p.v)) throw new ErroExpressao("compare uma coisa de cada vez; junte as comparações com & ou |", p.pos);
    throw new ErroExpressao(p.t === "op" ? `falta um valor depois de "${tk[k - 1].v}"` : `falta um operador antes de "${p.v}" (por exemplo, 2*x)`, p.pos);
  }
  return { calc, nomes };
}

/**
 * Diz o que há de errado num nome novo de função ou parâmetro ("" se nada).
 * @param {string} nome O nome.
 * @param {string[]} [outros=[]] Os nomes das outras funções e parâmetros (não pode repetir).
 * @returns {string} A mensagem, ou "".
 */
export function erroNoNome(nome, outros = []) {
  if (!nome) return "dê um nome";
  if (/^\p{N}/u.test(nome)) return "o nome não pode começar com um número";
  if (!/^[\p{L}_][\p{L}\p{N}_]*$/u.test(nome)) return "use só letras, números e _ (sem espaços nem sinais)";
  if (tem(VARIAVEIS, nome)) return `${nome} já é uma grandeza`;
  if (FUNCOES.includes(nome)) return `${nome} já é uma função`;
  if (tem(CONSTANTES, nome)) return `${nome} já é uma constante`;
  if (outros.includes(nome)) return `já existe ${nome}`;
  return "";
}

/**
 * Lê um número escrito pelo usuário, com vírgula ou ponto decimal.
 * @param {string|number} v O texto.
 * @returns {number} O número (NaN se não for um número).
 */
export function lerNumero(v) {
  if (typeof v === "number") return v;
  const s = String(v ?? "").trim().replace(",", ".").replace("−", "-");
  return s && /^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(s) ? Number(s) : NaN;
}

/**
 * Um nome de função seguinte ao último "f": f, f1, f2…
 * @param {string[]} usados Os nomes que já existem.
 * @returns {string} O nome.
 */
export function nomeNovo(usados) {
  if (!usados.includes("f")) return "f";
  let i = 1;
  while (usados.includes("f" + i)) i++;
  return "f" + i;
}

/**
 * Prepara as definições: lê cada expressão, confere os nomes usados e põe as funções em ordem de cálculo (uma função
 * que usa outra vem depois dela). Funções com erro, que usam nomes desconhecidos, que formam um ciclo (f usa g, que usa
 * f) ou que usam uma função com erro ficam de fora, com a mensagem.
 * @param {{funcs: {nome: string, expr: string, unid?: string}[], params: {nome: string, valor: number}[]}} defs As
 * definições do usuário.
 * @returns {{ordem: {nome: string, calc: function, nomes: Set<string>}[], erros: Map<string, string>, params: Map<string,
 * number>}} As funções válidas, em ordem, com os nomes que usam; os erros, por nome de função; os valores dos parâmetros.
 */
export function preparar(defs) {
  const params = new Map((defs?.params || []).map((p) => [p.nome, lerNumero(p.valor)]));
  const funcs = defs?.funcs || [], erros = new Map(), lidas = new Map();
  const nomesF = new Set(funcs.map((f) => f.nome));
  for (const f of funcs) {
    try {
      const c = compilar(f.expr);
      const desconhecido = [...c.nomes].find((n) => !tem(VARIAVEIS, n) && !params.has(n) && !nomesF.has(n));
      if (desconhecido) erros.set(f.nome, `não conheço "${desconhecido}"`);
      else lidas.set(f.nome, c);
    } catch (e) {
      erros.set(f.nome, e instanceof ErroExpressao ? e.message : String(e));
    }
  }
  // ordem de cálculo (busca em profundidade); ciclos e dependências de funções com erro ficam de fora
  const ordem = [], estado = new Map();   // 1: visitando; 2: feita
  /**
   * Visita uma função e as que ela usa, pondo cada uma na ordem depois das que ela usa.
   * @param {string} n Nome da função.
   * @returns {boolean} Se ela pode ser calculada.
   */
  const visitar = (n) => {
    if (estado.get(n) === 2) return !erros.has(n);
    if (estado.get(n) === 1) { erros.set(n, "forma um ciclo (uma função depende dela mesma)"); return false; }
    if (erros.has(n)) { estado.set(n, 2); return false; }
    estado.set(n, 1);
    let ok = true;
    for (const u of lidas.get(n).nomes) {
      if (!nomesF.has(u)) continue;
      if (u === n) { erros.set(n, "usa a si mesma"); ok = false; continue; }
      if (!visitar(u)) { ok = false; if (!erros.has(n)) erros.set(n, `depende de ${u}, que tem um problema`); }
    }
    estado.set(n, 2);
    if (ok && !erros.has(n)) ordem.push({ nome: n, calc: lidas.get(n).calc, nomes: lidas.get(n).nomes });
    return ok && !erros.has(n);
  };
  for (const f of funcs) visitar(f.nome);
  return { ordem, erros, params };
}

/**
 * Calcula as funções definidas numa linha de grandezas.
 * @param {{ordem: {nome: string, calc: function}[], params: Map<string, number>}} prep O que preparar devolveu.
 * @param {Object<string, number>} linha As grandezas da linha, pelas chaves das linhas (x, vx, tr…; ângulos em
 * radianos), mais m, step e frame.
 * @returns {Object<string, number>} Nome da função → valor (NaN se faltar algum valor usado ou não for finito).
 */
export function calcular(prep, linha) {
  // sem protótipo: uma função chamada __proto__ vira uma chave como as outras
  const out = Object.create(null);
  /**
   * Valor de um nome: função já calculada, parâmetro ou grandeza.
   * @param {string} n O nome.
   * @returns {number} O valor.
   */
  const valor = (n) => (tem(out, n) ? out[n] : prep.params.has(n) ? prep.params.get(n) : tem(VARIAVEIS, n) ? linha[VARIAVEIS[n]] ?? NaN : NaN);
  for (const { nome, calc } of prep.ordem) {
    const v = calc(valor);
    out[nome] = Number.isFinite(v) ? v : NaN;
  }
  return out;
}

/**
 * Confere as definições lidas de um salvamento: fica só o que tem nome válido e sem repetir, expressão em texto (com
 * erro ou não: o usuário a corrige depois, como o Tracker guarda o texto tentado), unidade em texto curto e parâmetro
 * com valor finito.
 * @param {*} d As definições salvas.
 * @returns {{funcs: {nome: string, expr: string, unid: string}[], params: {nome: string, valor: number}[]}} As
 * definições conferidas (vazias se não houver).
 */
export function conferirSalvas(d) {
  const out = { funcs: [], params: [] }, usados = [];
  if (!d || typeof d !== "object") return out;
  for (const p of Array.isArray(d.params) ? d.params : []) {
    if (!p || typeof p.nome !== "string" || erroNoNome(p.nome, usados) || !Number.isFinite(p.valor)) continue;
    out.params.push({ nome: p.nome, valor: p.valor }); usados.push(p.nome);
  }
  for (const f of Array.isArray(d.funcs) ? d.funcs : []) {
    if (!f || typeof f.nome !== "string" || erroNoNome(f.nome, usados) || typeof f.expr !== "string") continue;
    out.funcs.push({ nome: f.nome, expr: f.expr.slice(0, 500), unid: typeof f.unid === "string" ? f.unid.slice(0, 20) : "" });
    usados.push(f.nome);
  }
  return out;
}

let chave = null, prepAtual = preparar({ funcs: [], params: [] });
/**
 * Prepara as definições do vídeo (só quando mudam) e registra as funções como grandezas (definirGrandezas), com
 * quantos pontos seguidos precisam e se usam a massa, pelo que usam, também através de outras funções. As que têm erro
 * também entram, com a mensagem e sem valores: assim a escolha do gráfico e da tabela não se perde enquanto o usuário
 * corrige a expressão.
 * @param {{funcs: {nome: string, expr: string, unid?: string}[], params: {nome: string, valor: number}[]}} defs As
 * definições (S.defs).
 * @returns {{ordem: {nome: string, calc: function, nomes: Set<string>}[], erros: Map<string, string>, params: Map<string,
 * number>}} O que preparar devolveu.
 */
export function atualizarDefinidas(defs) {
  const k = JSON.stringify(defs);
  if (k === chave) return prepAtual;
  chave = k; prepAtual = preparar(defs);
  const info = new Map();
  for (const f of prepAtual.ordem) {   // em ordem de cálculo: as usadas já têm a informação
    let precisa = 1, massa = false;
    for (const n of f.nomes) {
      const i = info.get(n), g = tem(VARIAVEIS, n) ? VARIAVEIS[n] : undefined;
      if (i) { precisa = Math.max(precisa, i.precisa); massa ||= i.massa; }
      else if (g) { precisa = Math.max(precisa, pontosPrecisos(g)); massa ||= n === "m" || COM_MASSA.has(g); }
    }
    info.set(f.nome, { precisa, massa });
  }
  definirGrandezas((defs?.funcs || []).map((f) => ({ nome: f.nome, unid: f.unid || "", erro: prepAtual.erros.get(f.nome) || "",
    ...(info.get(f.nome) || { precisa: 1, massa: false }) })));
  return prepAtual;
}
