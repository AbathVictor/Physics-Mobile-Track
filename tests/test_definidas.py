# SPDX-License-Identifier: AGPL-3.0-or-later
"""Grandezas definidas pelo usuário (o "Define…" do Tracker; etapa E4b): no passo 5, Definir, criar um parâmetro e uma
função com os botões que inserem na expressão, mudar nomes (recusando os repetidos e os de grandezas), conferir os
valores (E = K + m*g*y), o erro de uma expressão, a função no seletor do gráfico, nas listas dos eixos (com
"Definir…"), na tabela e no CSV, o salvamento ao recarregar e a exclusão em dois toques. Deitado, com o teclado do
celular simulado (a área visível, visualViewport, encolhe), o campo novo e os botões que inserem ficam acima dele.

Usa o vídeo de exemplo (massa A de 250 g e escala de 30 cm já definidas).
Uso:  python tests/test_definidas.py
"""
import asyncio

from playwright.async_api import async_playwright

from helpers import Resultado, abrir

LINHAS = "import('./js/dados.js').then((d) => d.rows(__va.objs[0]))"


async def renderizar(pg):
    await pg.evaluate("import('./js/paineis.js').then((m) => m.renderPanels())")


async def mudar_nome(pg, sel, nome):
    await pg.fill(sel, nome)
    await pg.evaluate("s => document.querySelector(s).dispatchEvent(new Event('change', { bubbles: true }))", sel)


# teclado do celular simulado: a área visível (visualViewport) acaba window.__kb px acima do fim da tela
TECLADO = """(() => { const alvo = new EventTarget(); window.__kb = 0;
  Object.defineProperty(alvo, 'height', { get: () => document.documentElement.clientHeight - window.__kb });
  Object.defineProperty(alvo, 'offsetTop', { get: () => 0 });
  Object.defineProperty(alvo, 'width', { get: () => document.documentElement.clientWidth });
  Object.defineProperty(alvo, 'scale', { get: () => 1 });
  Object.defineProperty(window, 'visualViewport', { get: () => alvo, configurable: true }); })()"""
VISIVEL = """(sels) => { const base = document.documentElement.clientHeight - window.__kb, p = document.getElementById('pParam').getBoundingClientRect();
  return sels.map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return r.top >= p.top - 1 && r.bottom <= base + 1; }); }"""


async def teclado(p, R):
    nav, ctx, pg, erros = await abrir(p, retrato=False)
    await pg.set_viewport_size({"width": 915, "height": 412})
    await ctx.add_init_script(TECLADO)
    await pg.reload()
    await pg.wait_for_function("__va.frames.length === 120 && __va.low.has(0)", timeout=30000)
    await pg.click('#etapas [data-etapa="massas"]')
    await pg.wait_for_timeout(300)

    async def abrir_teclado():
        await pg.evaluate("window.__kb = 230; visualViewport.dispatchEvent(new Event('resize'))")
        await pg.wait_for_timeout(100)

    await pg.click("#defParamAdd")
    await abrir_teclado()
    v = await pg.evaluate(VISIVEL, ["#defParams [data-p='0'] .def-nome"])
    R.conferir(all(v), "deitado, + parâmetro com o teclado aberto: o campo do nome fica acima do teclado")
    await pg.evaluate("window.__kb = 0; document.activeElement.blur(); visualViewport.dispatchEvent(new Event('resize'))")
    await pg.wait_for_timeout(100)
    R.conferir(await pg.evaluate("document.getElementById('pParam').style.paddingBottom === ''"), "teclado fechado: o painel volta ao normal")
    await pg.click("#defFuncAdd")
    await abrir_teclado()
    v = await pg.evaluate(VISIVEL, ["#defFuncs [data-f='0'] .def-expr", "#defTeclas"])
    R.conferir(all(v), f"+ função com o teclado aberto: a expressão e os botões que inserem acima dele ({v})")
    R.conferir(await pg.evaluate("document.querySelectorAll('#defTeclas .def-tl').length === 1 && document.querySelector('#defTeclas [data-grupo]').textContent.startsWith('grandezas')"),
               "com o teclado aberto, os botões numa linha só, começando pelas grandezas")
    await pg.click("#defTeclas [data-grupo]")
    R.conferir(await pg.evaluate("document.querySelector('#defTeclas [data-grupo]').textContent.startsWith('definidas') && document.activeElement.classList.contains('def-expr')"),
               "o botão do grupo troca para o próximo (definidas: o parâmetro c) e o cursor continua na expressão")
    for _ in range(3):   # funções, operadores e de volta às grandezas
        await pg.click("#defTeclas [data-grupo]")
    await pg.click("#defTeclas [data-ins='x']")
    await pg.wait_for_timeout(100)
    R.conferir(await pg.input_value("#defFuncs [data-f='0'] .def-expr") == "x" and all(await pg.evaluate(VISIVEL, ["#defFuncs [data-f='0'] .def-expr"])),
               "um toque num botão insere e a expressão continua à vista")
    await pg.evaluate("window.__kb = 0; visualViewport.dispatchEvent(new Event('resize'))")
    await pg.wait_for_timeout(100)
    R.conferir(await pg.evaluate("document.querySelectorAll('#defTeclas .def-tl').length >= 3"), "teclado fechado: os botões voltam às linhas de cada grupo")
    # um campo que já está à vista acima do teclado (a massa, na gaveta dos objetos) não mexe em nada
    await pg.click("#pObjBtn")
    await pg.wait_for_timeout(300)
    await pg.evaluate("document.getElementById('maVal').focus()")
    h0 = await pg.evaluate("document.getElementById('pObjsCorpo').getBoundingClientRect().height")
    await abrir_teclado()
    R.conferir(await pg.evaluate("document.getElementById('pObjsCorpo').style.paddingBottom === ''")
               and abs(await pg.evaluate("document.getElementById('pObjsCorpo').getBoundingClientRect().height") - h0) < 1
               and all(await pg.evaluate(VISIVEL.replace("'pParam'", "'pObjsCorpo'"), ["#maVal"])),
               "a massa na gaveta dos objetos, já à vista acima do teclado: a gaveta não muda")
    R.conferir(not erros, "deitado, sem erros de JavaScript " + "; ".join(erros[:3]))
    await nav.close()


async def main():
    R = Resultado()
    async with async_playwright() as p:
        nav, ctx, pg, erros = await abrir(p)
        # massa A num lançamento: 40 pontos
        await pg.evaluate("""(() => { const o = __va.objs[0]; o.marks.clear();
          for (let i = 0; i < 40; i++) o.marks.set(i, { x: 60 + 4 * i, y: 500 - 14 * i + 0.3 * i * i }); __va.ver++; })()""")
        await renderizar(pg)

        print("passo 5, Definir")
        R.conferir(await pg.evaluate("[...document.querySelector('section[data-etapa=massas] h2').childNodes].some((n) => n.nodeType === 3 && n.textContent === 'Definir')"),
                   "o passo 5 se chama Definir (antes, Massas)")
        R.conferir(await pg.evaluate("document.getElementById('defParams').previousElementSibling.hidden && document.getElementById('defFuncs').previousElementSibling.hidden"),
                   "sem definições, só os botões + função e + parâmetro")
        await pg.evaluate("document.getElementById('defs').scrollIntoView({ block: 'center' })")
        await pg.click("#defParamAdd")
        await mudar_nome(pg, "#defParams [data-p='0'] .def-nome", "g")
        await pg.fill("#defParams [data-p='0'] .def-val", "980,5")
        R.conferir(await pg.evaluate("JSON.stringify(__va.defs.params)") == '[{"nome":"g","valor":980.5}]', "parâmetro g = 980,5 (vírgula decimal)")
        await pg.fill("#defParams [data-p='0'] .def-val", "98x")
        R.conferir(await pg.evaluate("__va.defs.params[0].valor === 980.5") and "escreva um número" in await pg.inner_text("#defParams [data-p='0'] .def-msg"),
                   "valor que não é número: avisa e não muda")
        # o botão ± (o teclado numérico de muitos celulares não tem o menos): troca o sinal sem tirar o foco do campo
        val, sinal = "#defParams [data-p='0'] .def-val", "#defParams [data-p='0'] [data-sinal]"
        await pg.fill(val, "980")
        await pg.click(sinal)
        R.conferir(await pg.input_value(val) == "-980" and await pg.evaluate("__va.defs.params[0].valor") == -980
                   and await pg.evaluate(f"document.activeElement === document.querySelector(\"{val}\")"),
                   "± troca o sinal (980 → −980) e o foco (com o teclado) fica no campo")
        await pg.click(sinal)
        R.conferir(await pg.input_value(val) == "980" and await pg.evaluate("__va.defs.params[0].valor") == 980, "± de novo: volta a 980")
        await pg.fill(val, "0")
        await pg.click(sinal)
        R.conferir(await pg.input_value(val) == "-" and await pg.evaluate("__va.defs.params[0].valor") == 0
                   and not await pg.inner_text("#defParams [data-p='0'] .def-msg")
                   and await pg.evaluate(f"!document.querySelector(\"{val}\").classList.contains('bad')"),
                   "± num campo com zero: só o \"-\", sem aviso, à espera do número")
        await pg.keyboard.type("9,8")
        R.conferir(await pg.input_value(val) == "-9,8" and await pg.evaluate("__va.defs.params[0].valor") == -9.8, "escrito depois do ±: −9,8")
        await pg.fill(val, "")
        await pg.click(sinal)
        await pg.evaluate("document.activeElement.blur()")
        R.conferir(await pg.input_value(val) == "-9,8", "sair do campo com só o \"-\": volta o valor guardado")
        ang = await pg.evaluate("""(() => { const a = document.getElementById('axAng'); a.value = '30'; a.dispatchEvent(new Event('change'));
          a.nextElementSibling.click(); return [a.value, __va.axes.ang * 180 / Math.PI]; })()""")
        R.conferir(ang[0] == "−30,0" and abs(ang[1] + 30) < 1e-9, f"± no ângulo do eixo x: 30° → −30° ({ang})")
        await pg.evaluate("document.getElementById('axZero').click()")
        await pg.fill(val, "980")

        await pg.click("#defFuncAdd")
        expr = "#defFuncs [data-f='0'] .def-expr"
        R.conferir(await pg.evaluate("__va.defs.funcs[0].nome === 'f' && document.activeElement === document.querySelector(\"#defFuncs [data-f='0'] .def-expr\")")
                   and await pg.evaluate("!document.getElementById('defTeclas').hidden && document.querySelector(\"#defFuncs [data-f='0']\").contains(document.getElementById('defTeclas'))"),
                   "+ função cria f, com o cursor na expressão e os botões que inserem logo abaixo")
        R.conferir(await pg.evaluate("['K', 'θr', 'ω', 'pixelx', 'm', 'g', 'sqrt(', '^'].every((t) => !!document.querySelector(`#defTeclas [data-ins=\"${t}\"]`))"),
                   "botões de grandezas (também θr, ω), da massa m, do parâmetro g, de funções e operadores")
        for t in ("K", "+", "m", "*", "g", "*", "y"):
            await pg.click(f"#defTeclas [data-ins='{t}']")
        R.conferir(await pg.input_value(expr) == "K+m*g*y" and await pg.evaluate("__va.defs.funcs[0].expr") == "K+m*g*y",
                   f"os botões inserem no lugar do cursor ({await pg.input_value(expr)})")
        await pg.fill("#defFuncs [data-f='0'] [data-k=unid]", "g·cm²/s²")
        R.conferir(await pg.evaluate("document.getElementById('defTeclas').hidden"), "fora da expressão, os botões somem")

        print("nomes")
        nome = "#defFuncs [data-f='0'] .def-nome"
        await pg.fill(nome, "vx")
        R.conferir("vx já é uma grandeza" in await pg.inner_text("#defFuncs [data-f='0'] .def-msg"), "nome de uma grandeza: recusado, com aviso")
        await pg.evaluate("s => document.querySelector(s).dispatchEvent(new Event('change', { bubbles: true }))", nome)
        R.conferir(await pg.input_value(nome) == "f" and await pg.evaluate("__va.defs.funcs[0].nome") == "f", "ao sair do campo, o nome volta a f")
        await pg.fill(nome, "g")
        R.conferir("já existe g" in await pg.inner_text("#defFuncs [data-f='0'] .def-msg"), "nome repetido (o do parâmetro g): recusado")
        await mudar_nome(pg, nome, "E")
        R.conferir(await pg.evaluate("__va.defs.funcs[0].nome") == "E", "nome válido: E")

        print("valores")
        v = await pg.evaluate(f"{LINHAS}.then((R) => R.filter((q) => Number.isFinite(q.K)).map((q) => [q.d_E, q.K + 250 * 980 * q.y]))")
        R.conferir(len(v) == 38 and all(abs(a - b) <= 1e-9 * abs(b) for a, b in v),
                   f"E = K + m*g*y em cada ponto com K (38 de 40), com m = 250 g da massa A e g = 980 ({len(v)})")
        R.conferir("massa A, quadro" in await pg.inner_text("#defFuncs [data-f='0'] .def-msg"), "abaixo da função, o valor no quadro atual do objeto ativo")
        await pg.evaluate("__va.angUnit = '°'")
        await pg.click("#defFuncAdd")
        await pg.fill("#defFuncs [data-f='1'] .def-expr", "θr")
        a = await pg.evaluate(f"{LINHAS}.then((R) => [R[5].d_f, R[5].tr])")
        R.conferir(abs(a[0] * 180 / 3.141592653589793 - a[1]) < 1e-9, f"ângulos entram em radianos, mesmo com a tela em graus ({a[0]:.4f} rad, {a[1]:.2f}°)")

        print("erros")
        await pg.fill("#defFuncs [data-f='1'] .def-expr", "E*2 +")
        R.conferir("termina no meio" in await pg.inner_text("#defFuncs [data-f='1'] .def-msg")
                   and await pg.evaluate("document.querySelector(\"#defFuncs [data-f='1'] .def-expr\").classList.contains('bad')"),
                   "expressão incompleta: a mensagem em vermelho")
        await pg.fill("#defFuncs [data-f='1'] .def-expr", "9,8*x")
        R.conferir("use ponto nos decimais" in await pg.inner_text("#defFuncs [data-f='1'] .def-msg"), "vírgula decimal na expressão: avisa para usar ponto")
        await pg.fill("#defFuncs [data-f='1'] .def-expr", "E*2")
        await mudar_nome(pg, "#defParams [data-p='0'] .def-nome", "g2")
        R.conferir(await pg.evaluate("__va.defs.funcs[0].expr") == "K+m*g2*y", "mudar o nome do parâmetro muda as expressões que o usam")

        print("gráfico, tabela e exportar")
        await pg.click("#famBtn")
        R.conferir(await pg.evaluate("!document.querySelector('#famLista [data-fam=def]').hidden"), "o menu das famílias ganha definidas")
        await pg.click("#famLista [data-fam=def]")
        R.conferir(await pg.evaluate("__va.plotVar === 'd_E' && document.getElementById('plotEmpty').hidden && __va.graficoEixo === 'E (g·cm²/s²)'")
                   and (await pg.inner_text("#plotComp")).split() == ["E", "f"],
                   f"definidas no gráfico: E com a unidade no eixo, e os botões E e f ({await pg.evaluate('__va.graficoEixo')})")
        R.conferir("E (g·cm²/s²)" in await pg.inner_text("#table thead"), "E na tabela, com a unidade")
        await mudar_nome(pg, nome, "Em")
        R.conferir(await pg.evaluate("__va.plotVar === 'd_Em' && __va.defs.funcs[1].expr === 'Em*2'"), "mudar o nome da função mantém o gráfico nela e muda as expressões")
        await pg.fill("#defFuncs [data-f='0'] .def-expr", "K + m*g*")
        R.conferir(await pg.evaluate("__va.plotVar === 'd_Em' && !document.getElementById('plotEmpty').hidden && document.getElementById('plotEmpty').textContent.includes('Em: a expressão termina no meio')"),
                   "com a expressão errada, o gráfico continua na função e mostra o erro")
        await pg.fill("#defFuncs [data-f='0'] .def-expr", "K + m*g2*y")
        await pg.click("#eixoX")
        R.conferir(await pg.evaluate("!!document.querySelector('#eixoXLista [data-eixo=d_Em]') && !!document.querySelector('#eixoXLista [data-definir]')"),
                   "a lista do eixo horizontal tem as definidas e termina com Definir…")
        await pg.click("#eixoXLista [data-definir]")
        await pg.wait_for_function("document.getElementById('eixoXLista').hidden", timeout=3000)
        await pg.evaluate("__va.expGr = ['x', 'y', 'd_Em']")
        await pg.evaluate("window.__salvo = null; __va.dl = { save: async (r) => { window.__salvo = r; return { status: 'saved' }; } }; document.getElementById('exportCsv').disabled = false;")
        await pg.check("input[name=fmt][value=intl]")
        await pg.click("#exportCsv")
        await pg.wait_for_function("window.__salvo", timeout=5000)
        csv = (await pg.evaluate("window.__salvo.data")).split("\r\n")
        cab = next((l for l in csv if l.startswith("t,")), "")
        R.conferir(cab.endswith(",Em") and any("Em em g·cm²/s²" in l for l in csv), f"CSV: a coluna Em e a unidade ({cab})")

        print("salvamento e exclusão")
        await pg.wait_for_timeout(500)
        await pg.reload()
        await pg.wait_for_function("__va.frames.length === 120 && __va.low.has(0)", timeout=30000)
        R.conferir(await pg.evaluate("JSON.stringify(__va.defs)") == '{"funcs":[{"nome":"Em","expr":"K + m*g2*y","unid":"g·cm²/s²"},{"nome":"f","expr":"Em*2","unid":""}],"params":[{"nome":"g2","valor":980}]}'
                   and await pg.evaluate("__va.plotVar") == "d_Em",
                   "ao recarregar, as definições e o gráfico na função voltam")
        await pg.evaluate("document.getElementById('defs').scrollIntoView({ block: 'center' })")
        await pg.click("#defFuncs [data-f='0'] [data-del]")
        R.conferir(await pg.evaluate("__va.defs.funcs.length === 2") and (await pg.inner_text("#defFuncs [data-f='0'] [data-del]")).strip() == "excluir?",
                   "excluir: o primeiro toque só arma o botão")
        await pg.click("#defFuncs [data-f='0'] [data-del]")
        R.conferir(await pg.evaluate("__va.defs.funcs.length === 1 && __va.plotVar === 'y' && !__va.expGr.includes('d_Em')")
                   and "não conheço \"Em\"" in await pg.inner_text("#defFuncs [data-f='0'] .def-msg"),
                   "o segundo exclui: o gráfico volta a y, sai do exportar, e f, que usava Em, avisa")

        print("casos-limite")
        expr0 = "#defFuncs [data-f='0'] .def-expr"
        await pg.fill(expr0, "frame")
        await pg.evaluate("import('./js/navegacao.js').then((m) => m.show(7))")
        await pg.wait_for_timeout(100)
        R.conferir("quadro 7: 7" in await pg.inner_text("#defFuncs [data-f='0'] .def-msg"), "o valor abaixo da função acompanha o quadro atual")
        await pg.fill(expr0, "1e-9*frame")
        await pg.evaluate("__va.plotVar = 'd_f'")
        await renderizar(pg)
        cel = await pg.inner_text("#table tbody tr[data-i='5'] td[data-c=d_f]")
        R.conferir(cel == "5,00·10⁻⁹", f"um valor muito pequeno não vira zero na tabela, com os algarismos da coluna ({cel})")
        # valores grandes que só diferem no último algarismo: a escala não pode travar o aplicativo
        # (com tempo limite: se travar, o teste falha em vez de ficar parado)
        try:
            await asyncio.wait_for(pg.fill(expr0, "1e6 + frame*2e-12"), 15)
            await asyncio.wait_for(pg.evaluate("import('./js/dados.js').then((d) => { d.drawPlot(); return true; })"), 10)
            ok = await pg.evaluate("document.getElementById('plotEmpty').hidden")
        except asyncio.TimeoutError:
            ok = False
            await nav.close()
            R.conferir(False, "o gráfico travou: os testes seguintes deste arquivo não rodaram")
            R.encerrar()
        R.conferir(ok, "valores grandes que diferem só no último algarismo: o gráfico desenha, sem travar")

        R.conferir(not erros, "sem erros de JavaScript " + "; ".join(erros[:3]))
        await nav.close()

        print("teclado do celular, deitado")
        await teclado(p, R)
    R.encerrar()


if __name__ == "__main__":
    asyncio.run(main())
