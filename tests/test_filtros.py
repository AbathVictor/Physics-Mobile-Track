# SPDX-License-Identifier: AGPL-3.0-or-later
"""Filtros de vídeo (fases 9a e 9b das ferramentas do Tracker que faltam, 20/12/2026): a imagem da tela (shader
WebGL) igual à conta do módulo de cálculo (filtros.js) em várias combinações, a lupa e o rastreamento com a imagem
filtrada (como no Tracker), o painel (botões, barra, zerar, escala de cinza com pesos, negativo, desligar todos), o
salvamento, os filtros fora do desfazer, o bloco no passo Vídeo deitado (dentro e fora da tela cheia) e em pé. Estrobo:
o rastro nas posições da massa nos quadros da grade (início, passo "a cada"), a mesma imagem por qualquer caminho, o
rastreamento sem o estrobo, a passada interrompida e refeita, o decodificador do aplicativo de volta depois dela, o
salvamento e o desligar todos.

Usa o vídeo de exemplo. As contas de cada filtro estão no test_calculo.mjs.
Uso:  python tests/test_filtros.py
"""
import asyncio

from playwright.async_api import async_playwright

from helpers import Resultado, abrir, verdade

# a imagem que a tela desenha (filtrada) e a conta em JavaScript sobre o mesmo quadro: maior diferença por canal
COMPARAR = """async (f) => {
  const fl = await import('./js/filtros.js'), gl = await import('./js/video/filtrogl.js');
  __va.filtros = { ...fl.filtrosIniciais(), ...f };
  const c = __va.low.get(__va.cur), src = c.bmp, w = src.width, h = src.height;
  const ler = (img) => { const o = new OffscreenCanvas(w, h), g = o.getContext('2d'); g.drawImage(img, 0, 0); return g.getImageData(0, 0, w, h).data; };
  const tela = ler(gl.filtrada(src)), conta = fl.aplicarPixels(ler(src), fl.preparar(__va.filtros));
  let max = 0, n = 0; for (let i = 0; i < conta.length; i++) { const d = Math.abs(tela[i] - conta[i]); if (d > max) max = d; if (d > 1) n++; }
  return [max, n, gl.usaGL()];
}"""


async def main():
    R = Resultado()
    async with async_playwright() as p:
        nav, ctx, pg, erros = await abrir(p)

        print("tela igual à conta")
        for f in ({"brilho": 50}, {"brilho": -90, "contraste": 80}, {"contraste": 20}, {"realce": 60}, {"realce": -70},
                  {"cinza": "video"}, {"cinza": "pers", "pesos": [0.2, 0, 0.9]}, {"negativo": True},
                  {"brilho": 30, "contraste": 65, "realce": 40, "cinza": "plana", "negativo": True}):
            mx, n, gl = await pg.evaluate(COMPARAR, f)
            R.conferir(gl is True and mx <= 1, f"{f}: WebGL {gl}, diferença máxima {mx} (pixels com mais de 1: {n})")
        await pg.evaluate("async () => { __va.filtros = (await import('./js/filtros.js')).filtrosIniciais(); }")

        print("rastreamento e lupa")
        r = await pg.evaluate("""async () => { const m = await import('./js/rastreio/modelo.js'), fl = await import('./js/filtros.js');
          const b = __va.low.get(__va.cur).bmp, cru = Array.from(m.cropRGBA(b, 100, 100, 8, 8, 1));
          __va.filtros = { ...fl.filtrosIniciais(), negativo: true };
          const neg = Array.from(m.cropRGBA(b, 100, 100, 8, 8, 1));
          __va.filtros = fl.filtrosIniciais();
          return cru.every((v, i) => i % 4 === 3 ? neg[i] === v : neg[i] === 255 - v); }""")
        R.conferir(r, "os recortes do rastreamento saem filtrados (negativo: 255 − cor)")
        src_lupa = await pg.evaluate("""async () => { const t = await (await fetch('./js/lupa.js')).text(); return t.includes('drawImage(filtrada(src)'); }""")
        R.conferir(src_lupa, "a lupa desenha a imagem filtrada")

        print("painel")
        await pg.evaluate("document.getElementById('blocoFiltros').scrollIntoView()")
        st = await pg.inner_text("#stFiltros")
        R.conferir(st == "nenhum" and await pg.evaluate("document.getElementById('filtrosDesl').disabled"), f"sem filtros: \"{st}\", Desligar todos desativado")
        rng = await pg.query_selector("#filtroVal")
        await rng.evaluate("(r) => { r.value = 40; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change')); }")
        v = await pg.evaluate("[__va.filtros.brilho, document.getElementById('filtroNum').textContent, document.querySelector('[data-filtro=brilho]').classList.contains('on'), document.getElementById('stFiltros').textContent]")
        R.conferir(v == [40, "+40", True, "1 ligado"], f"a barra do brilho: valor, número, ponto no botão e selo ({v})")
        await pg.click("[data-filtro=contraste]")
        v = await pg.evaluate("[document.getElementById('filtroVal').min, document.getElementById('filtroVal').max, document.getElementById('filtroVal').value, document.getElementById('filtroNum').textContent, document.getElementById('filtroZero').disabled]")
        R.conferir(v == ["0", "100", "50", "50", True], f"o botão Contraste troca a barra: 0 a 100, em 50, zerar desativado ({v})")
        await rng.evaluate("(r) => { r.value = 70; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change')); }")
        await pg.click("#filtroZero")
        R.conferir(await pg.evaluate("__va.filtros.contraste") == 50, "zerar volta o contraste a 50")
        await pg.click("[data-filtro=realce]")
        pontas = await pg.evaluate("[document.getElementById('filtroMin').textContent, document.getElementById('filtroMax').textContent]")
        R.conferir(pontas == ["realça os claros", "realça os escuros"], f"as pontas da barra do realce ({pontas})")
        await pg.click("[data-filtro=cinza]")
        vis = await pg.evaluate("[document.getElementById('filtroBarra').hidden, document.getElementById('filtroCinza').hidden, document.getElementById('cinzaPesos').hidden]")
        R.conferir(vis == [True, False, True], f"Cinza: sem barra, com as escolhas, sem os pesos ({vis})")
        await pg.click("[data-cinza=pers]")
        await pg.evaluate("(() => { const r = document.getElementById('peso2'); r.value = 100; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change')); })()")
        v = await pg.evaluate("[__va.filtros.cinza, __va.filtros.pesos, document.getElementById('cinzaPesos').hidden, document.getElementById('pesoNum2').textContent]")
        R.conferir(v == ["pers", [0.3, 0.59, 1], False, "1,00"], f"pesos: as três barras aparecem e o B vai a 1 ({v})")
        for i in range(3):
            await pg.evaluate(f"(() => {{ const r = document.getElementById('peso{i}'); r.value = 0; r.dispatchEvent(new Event('input')); }})()")
        R.conferir(await pg.evaluate("__va.filtros.pesos.some((p) => p > 0)"), "os três pesos não zeram juntos")
        await pg.click("[data-filtro=negativo]")
        await pg.click("[data-neg='1']")
        R.conferir(await pg.evaluate("[__va.filtros.negativo, document.getElementById('stFiltros').textContent]") == [True, "3 ligados"], "negativo ligado: 3 ligados")
        des = await pg.evaluate("document.getElementById('lDesfazer').disabled")
        R.conferir(des, "os filtros ficam fora do desfazer (↶ continua desativado)")

        print("estrobo")
        # o módulo numa variável global: wait_for_function não espera uma Promise (ela já conta como verdadeira)
        await pg.evaluate("async () => { window.__est = await import('./js/video/estrobo.js'); }")
        # sem os outros filtros nesta parte (o rastro sai filtrado com eles); voltam antes de salvar
        outros = await pg.evaluate("(() => { const f = __va.filtros, o = { brilho: f.brilho, cinza: f.cinza, negativo: f.negativo }; f.brilho = 0; f.cinza = 'nao'; f.negativo = false; return o; })()")
        await pg.evaluate("(() => { const e = document.getElementById('every'); e.value = '5'; e.dispatchEvent(new Event('change')); })()")
        await pg.click("[data-filtro=estrobo]")
        await pg.click("[data-estrobo=estrobo]")
        v = await pg.evaluate("[__va.filtros.estrobo, document.getElementById('estroboClaroSeg').hidden, document.getElementById('estroboFadeNum').textContent]")
        R.conferir(v == [{"tipo": "estrobo", "fade": 0, "claro": False}, False, "0,00"], f"estroboscópico: esmaecimento 0 (o do Tracker) e a escolha do rastro ({v})")
        await pg.wait_for_function("__est.estroboPronto()", timeout=30000)
        await pg.evaluate("async () => { (await import('./js/navegacao.js')).show(60); }")
        await pg.wait_for_function("__va.cur === 60 && __va.low.has(60) && !__va.busy", timeout=20000)
        R.conferir(True, "a passada termina e o aplicativo volta a decodificar (quadro 60 na tela)")
        PIX = """async ([i, pts]) => { const m = await import('./js/video/estrobo.js'), c = m.rastroDe(i); if (!c) return null;
          const g = c.getContext('2d'), k = c.width / __va.dispW;
          return pts.map(([x, y]) => Array.from(g.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data)); }"""
        # a 12 px do centro da massa (raio de 21,6 px): fora da mola do vídeo, que passa pelo centro e também fica no rastro
        pts = [(x + 12, y) for x, y in (verdade(360, 640, q) for q in (0, 30, 55, 57))] + [(60, 600)]
        r = await pg.evaluate(PIX, [60, pts])
        R.conferir(r is not None and r[0][3] == 255 and r[1][3] == 255 and r[2][3] == 255, f"no quadro 60, o rastro da massa nos quadros 0, 30 e 55 da grade ({r and [p[3] for p in r]})")
        R.conferir(r is not None and r[1][0] > 150 and r[1][1] < 120, f"o rastro tem a cor da massa (vermelha): {r and r[1]}")
        R.conferir(r is not None and r[4][3] == 0, "longe da trajetória, nenhum rastro")
        a = await pg.evaluate("async () => { const m = await import('./js/video/estrobo.js'), c = m.rastroDe(60); return Array.from(c.getContext('2d').getImageData(0, 0, c.width, c.height).data).join(); }")
        await pg.evaluate("async () => { const m = await import('./js/video/estrobo.js'); m.rastroDe(10); m.rastroDe(35); }")
        b = await pg.evaluate("async () => { const m = await import('./js/video/estrobo.js'), c = m.rastroDe(60); return Array.from(c.getContext('2d').getImageData(0, 0, c.width, c.height).data).join(); }")
        R.conferir(a == b, "a mesma imagem por qualquer caminho (direto ao 60, ou passando pelo 10 e pelo 35)")
        r = await pg.evaluate("""async () => { const m = await import('./js/rastreio/modelo.js'), b = __va.low.get(__va.cur).bmp;
          const com = Array.from(m.cropRGBA(b, 150, 200, 8, 8, 1)).join(); const e = __va.filtros.estrobo.tipo; __va.filtros.estrobo.tipo = 'nao';
          const sem = Array.from(m.cropRGBA(b, 150, 200, 8, 8, 1)).join(); __va.filtros.estrobo.tipo = e; return com === sem; }""")
        R.conferir(r, "o rastreamento não usa o estrobo")
        # mudar o passo refaz a passada; interrompida (como o rastreamento faz), ela recomeça ao desenhar
        await pg.evaluate("(() => { const e = document.getElementById('every'); e.value = '3'; e.dispatchEvent(new Event('change')); })()")
        await pg.wait_for_function("__va.passada", timeout=5000)
        # como o rastreamento: liga S.tracking e pede para parar (desenhar, então, não recomeça a passada)
        await pg.evaluate("async () => { __va.tracking = true; await (await import('./js/video/passada.js')).pararPassada(); (await import('./js/desenho.js')).render(); }")
        r = await pg.evaluate("async () => [__va.passada, (await import('./js/video/estrobo.js')).estroboPronto()]")
        R.conferir(r == [False, False], f"a passada para quando o rastreamento pede, e não recomeça durante ele ({r})")
        await pg.evaluate("async () => { __va.tracking = false; (await import('./js/desenho.js')).render(); }")
        await pg.wait_for_function("__est.estroboPronto()", timeout=30000)
        # o 39 está na grade do passo 3 e fora da do 5; longe da massa do quadro 60 (50 px), onde o rastro é transparente
        # (o 33, usado antes, ficava a 20 px do centro dela, na borda: o teste falhava às vezes, 21/12/2026)
        x39, y39 = verdade(360, 640, 39)
        r = await pg.evaluate(PIX, [60, [(x39 + 12, y39)]])
        R.conferir(r is not None and r[0][3] == 255, f"depois dele, a passada recomeça; com o passo 3, o quadro 39 entra no rastro ({r}, {await pg.evaluate('[__va.every, __va.cur, __va.passada]')})")
        await pg.evaluate("async (o) => { Object.assign(__va.filtros, o); (await import('./js/analise.js')).persist(); }", outros)

        print("salvar e reabrir")
        antes = await pg.evaluate("JSON.stringify(__va.filtros)")
        await pg.wait_for_timeout(700)
        await pg.reload()
        await pg.wait_for_function("window.__va && __va.frames.length === 120 && __va.low.has(__va.start)", timeout=30000)
        R.conferir(await pg.evaluate("JSON.stringify(__va.filtros)") == antes and await pg.inner_text("#stFiltros") == "4 ligados", "os filtros voltam ao reabrir (com o estrobo)")
        await pg.evaluate("async () => { window.__est = await import('./js/video/estrobo.js'); }")
        await pg.wait_for_function("__est.estroboPronto()", timeout=30000)
        R.conferir(True, "ao reabrir, o estrobo se prepara sozinho")
        await pg.click("#filtrosDesl")
        R.conferir(await pg.evaluate("JSON.stringify(__va.filtros) === JSON.stringify({ brilho: 0, contraste: 50, realce: 0, cinza: 'nao', pesos: [0.3, 0.59, 0.11], negativo: false, estrobo: { tipo: 'nao', fade: 0.05, claro: false } })")
                   and await pg.inner_text("#stFiltros") == "nenhum", "Desligar todos volta ao vídeo como foi gravado")
        await nav.close()

        # deitado, como o usuário: o bloco no passo Vídeo, dentro e fora da tela cheia
        nav, ctx, pg, erros2 = await abrir(p, retrato=False)
        await pg.set_viewport_size({"width": 915, "height": 412})
        await pg.wait_for_timeout(300)
        for nome in ("tela cheia", "fora da tela cheia"):
            if nome != "tela cheia":
                await pg.click("#btnTela")
                await pg.wait_for_function("!document.body.classList.contains('pais-c')")
            await pg.click("#etapas [data-etapa=intervalo]")
            await pg.evaluate("document.getElementById('blocoFiltros').scrollIntoView()")
            await pg.click("[data-filtro=negativo]")
            await pg.click("[data-neg='1']" if nome == "tela cheia" else "[data-neg='0']")
            vis = await pg.evaluate("(() => { const b = document.getElementById('negSeg').getBoundingClientRect(); return b.width > 0 && b.right <= innerWidth + 1; })()")
            R.conferir(vis and await pg.evaluate("__va.filtros.negativo") == (nome == "tela cheia"), f"deitado, {nome}: o bloco aparece no passo Vídeo e funciona")
        await nav.close()
        erros += erros2
    R.conferir(not erros, f"sem erros de JavaScript ({erros[:2]})")
    R.encerrar()


if __name__ == "__main__":
    asyncio.run(main())
