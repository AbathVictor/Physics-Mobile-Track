# SPDX-License-Identifier: AGPL-3.0-or-later
"""Fita métrica e transferidor (fase 3 das ferramentas do Tracker que faltam, 19/12/2026): os valores conferidos com
a conta (com e sem escala, com os eixos girados, em graus e em radianos), o sinal do ângulo do transferidor nos
quatro quadrantes (anti-horário positivo, de −180° a 180°, como no Tracker), o arrasto das pontas com a lupa (o
vértice leva o transferidor inteiro), nenhum ponto marcado sem querer, o lugar das ferramentas novas (longe da fita da
escala e umas das outras), o limite de 5 de cada, excluir em dois toques, salvar e reabrir, desfazer, e a etapa
"Medidas" deitado, dentro e fora da tela cheia.

Usa o vídeo de exemplo (escala de 30 cm já definida).
Uso:  python tests/test_medidas.py
"""
import asyncio
import math

from playwright.async_api import async_playwright

from helpers import Resultado, abrir, tela
from test_lupa import Dedo, quadro

LUPA = "(() => { const l = document.getElementById('lupa'); return l && !l.hidden && getComputedStyle(l).display !== 'none' ? 1 : null; })()"
MED = "import('./js/medidas.js')"


async def medidas(pg):
    return await pg.evaluate("JSON.parse(JSON.stringify(__va.medidas))")


async def textos(pg):
    return await pg.evaluate("[...document.querySelectorAll('#medList .med-val')].map((e) => e.textContent)")


async def refazer_lista(pg):
    await pg.evaluate(f"async () => {{ (await {MED}).renderMedidas(); }}")


def esperado(pts, k, o, ang):
    """Os pontos (pixels do vídeo) nos eixos do usuário, como o phys() do aplicativo."""
    r = []
    for x, y in pts:
        u, v = x - o[0], -(y - o[1])
        r.append((k * (u * math.cos(ang) + v * math.sin(ang)), k * (-u * math.sin(ang) + v * math.cos(ang))))
    return r


async def valores(R, pg):
    print("valores")
    await pg.evaluate("document.getElementById('addFita').click(); document.getElementById('addTransf').click()")
    m = await medidas(pg)
    R.conferir(len(m["fitas"]) == 1 and len(m["transf"]) == 1 and m["fitas"][0]["n"] == 1 and m["transf"][0]["n"] == 1,
               "+ fita métrica e + transferidor criam a fita 1 e o transferidor 1")
    t = await textos(pg)
    R.conferir(len(t) == 2 and t[1].startswith("θ = 60,0° · L₁ = "), f"o transferidor novo abre em 60° ({t[1] if len(t) > 1 else t})")

    # uma fita e um transferidor em lugares conhecidos, com os eixos girados
    o, ang = (150.0, 400.0), 0.4
    await pg.evaluate("""async ([o, ang]) => { const S = __va; S.axes = { o: { x: o[0], y: o[1] }, ang };
      S.medidas.fitas[0].p1 = { x: 40, y: 100 }; S.medidas.fitas[0].p2 = { x: 250, y: 220 };
      Object.assign(S.medidas.transf[0], { v: { x: 180, y: 450 }, b: { x: 300, y: 420 }, a: { x: 120, y: 330 } });
      (await import('./js/medidas.js')).renderMedidas(); }""", [list(o), ang])
    k = await pg.evaluate("30 / Math.hypot(__va.scale.p2.x - __va.scale.p1.x, __va.scale.p2.y - __va.scale.p1.y)")
    a, b = esperado([(40, 100), (250, 220)], k, o, ang)
    L, th = math.hypot(b[0] - a[0], b[1] - a[1]), math.atan2(b[1] - a[1], b[0] - a[0])
    v, bb, aa = esperado([(180, 450), (300, 420), (120, 330)], k, o, ang)
    tt = math.atan2(aa[1] - v[1], aa[0] - v[0]) - math.atan2(bb[1] - v[1], bb[0] - v[0])
    tt = tt - 2 * math.pi if tt > math.pi else tt + 2 * math.pi if tt <= -math.pi else tt
    L1, L2 = math.hypot(bb[0] - v[0], bb[1] - v[1]), math.hypot(aa[0] - v[0], aa[1] - v[1])
    num = lambda x, d: f"{x:.{d}f}".replace(".", ",").replace("-", "−")
    sig = lambda x: num(x, max(0, 3 - math.floor(math.log10(x))))
    t = await textos(pg)
    R.conferir(t[0] == f"{sig(L)} cm · {num(math.degrees(th), 1)}°", f"fita com os eixos girados: {t[0]} (conta: {L:.4f} cm, {math.degrees(th):.2f}°)")
    R.conferir(t[1] == f"θ = {num(math.degrees(tt), 1)}° · L₁ = {sig(L1)} cm · L₂ = {sig(L2)} cm",
               f"transferidor: {t[1]} (conta: {math.degrees(tt):.2f}°, {L1:.4f}, {L2:.4f})")
    # o ângulo do transferidor não depende dos eixos; o da fita sim
    await pg.evaluate(f"async () => {{ __va.axes.ang = 0; (await {MED}).renderMedidas(); }}")
    t2 = await textos(pg)
    R.conferir(t2[1] == t[1] and t2[0] != t[0], "girar os eixos muda o ângulo da fita, não o do transferidor")
    await pg.evaluate(f"async () => {{ __va.axes.ang = {ang}; (await {MED}).renderMedidas(); }}")

    await pg.evaluate(f"async () => {{ __va.angUnit = 'rad'; (await {MED}).renderMedidas(); }}")
    t = await textos(pg)
    R.conferir(t[0].endswith(f" · {num(th, 3)} rad") and t[1].startswith(f"θ = {num(tt, 3)} rad"), f"em radianos: {t[0]} | {t[1][:16]}")
    await pg.evaluate(f"async () => {{ __va.angUnit = '°'; (await {MED}).renderMedidas(); }}")

    # sem escala: em pixels
    len0 = await pg.evaluate("__va.scale.len")
    await pg.evaluate(f"async () => {{ __va.scale.len = ''; (await {MED}).renderMedidas(); }}")
    t = await textos(pg)
    Lpx = math.hypot(210, 120)
    R.conferir(t[0].startswith(f"{sig(Lpx)} u.a. · "), f"sem escala, em pixels (u.a.): {t[0]} (conta: {Lpx:.3f} px)")
    await pg.evaluate(f"async (l) => {{ __va.scale.len = l; (await {MED}).renderMedidas(); }}", len0)

    print("sinal do ângulo")
    # base para a direita (eixo x da imagem) e o braço em cada quadrante; y da imagem para baixo
    for dx, dy in ((60, -40), (-60, -40), (-60, 40), (60, 40), (-60, 0)):
        await pg.evaluate(f"""async ([dx, dy]) => {{ Object.assign(__va.medidas.transf[0], {{ v: {{ x: 180, y: 300 }}, b: {{ x: 260, y: 300 }},
          a: {{ x: 180 + dx, y: 300 + dy }} }}); (await {MED}).renderMedidas(); }}""", [dx, dy])
        graus = math.degrees(math.atan2(-dy, dx))
        txt = (await textos(pg))[1].split(" · ")[0]
        R.conferir(txt == f"θ = {num(graus, 1)}°", f"braço em ({dx}, {dy}) px: {txt} (conta: {graus:.1f}°)")


async def arrastar(R, pg, cdp, nome):
    print(f"arrasto {nome}")
    d = Dedo(cdp)
    await pg.evaluate("document.getElementById('cv').scrollIntoView({ block: 'center' })")
    marcas = await pg.evaluate("__va.objs.map((o) => o.marks.size)")
    await pg.evaluate(f"""async () => {{ __va.view = {{ z: 1, vx: 0, vy: 0 }};
      __va.medidas.fitas[0].p1 = {{ x: 120, y: 200 }}; __va.medidas.fitas[0].p2 = {{ x: 240, y: 200 }};
      Object.assign(__va.medidas.transf[0], {{ v: {{ x: 150, y: 450 }}, b: {{ x: 250, y: 450 }}, a: {{ x: 150, y: 350 }} }});
      (await {MED}).renderMedidas(); (await import('./js/desenho.js')).render(); }}""")
    await quadro(pg)
    # a ponta p2 da fita
    x, y = await tela(pg, 240, 200)
    await d.descer(x, y)
    await d.ir(x + 30, y + 20)
    await quadro(pg)
    lupa, grab = await pg.evaluate(f"[{LUPA}, __va.grab]")
    await d.subir()
    await quadro(pg)
    p2 = (await medidas(pg))["fitas"][0]["p2"]
    k = await pg.evaluate("__va.view.z * document.getElementById('cv').getBoundingClientRect().width / __va.dispW")
    R.conferir(grab == "f:1:p2" and lupa == 1, f"[{nome}] arrastar a ponta da fita pega a ponta e mostra a lupa ({grab}, lupa {lupa})")
    R.conferir(abs(p2["x"] - (240 + 30 / k)) < 1.5 and abs(p2["y"] - (200 + 20 / k)) < 1.5, f"[{nome}] a ponta acompanha o dedo ({p2})")
    # o vértice leva o transferidor inteiro; o braço gira só ele
    x, y = await tela(pg, 150, 450)
    await d.descer(x, y)
    await d.ir(x - 20, y - 10)
    await d.subir()
    t = (await medidas(pg))["transf"][0]
    dx, dy = -20 / k, -10 / k
    R.conferir(all(abs(t[c]["x"] - (p[0] + dx)) < 1.5 and abs(t[c]["y"] - (p[1] + dy)) < 1.5
                   for c, p in (("v", (150, 450)), ("b", (250, 450)), ("a", (150, 350)))),
               f"[{nome}] arrastar o vértice leva o transferidor inteiro ({t['v']}, {t['b']})")
    tx, ty = t["a"]["x"], t["a"]["y"]
    x, y = await tela(pg, tx, ty)
    await d.descer(x, y)
    await d.ir(x + 40, y)
    await d.subir()
    t2 = (await medidas(pg))["transf"][0]
    R.conferir(t2["v"] == t["v"] and t2["b"] == t["b"] and abs(t2["a"]["x"] - (tx + 40 / k)) < 1.5,
               f"[{nome}] arrastar o braço move só ele")
    txt = (await textos(pg))[1]
    R.conferir(txt.startswith("θ = ") and not txt.startswith("θ = 90,0°"), f"[{nome}] o valor no painel acompanha ({txt[:12]})")
    R.conferir(await pg.evaluate("__va.objs.map((o) => o.marks.size)") == marcas, f"[{nome}] nenhum ponto marcado sem querer")


async def lugares(R, pg):
    print("lugar das novas e limite")
    await pg.evaluate("__va.medidas = { fitas: [], transf: [] }; __va.view = { z: 1, vx: 0, vy: 0 }")
    await refazer_lista(pg)
    for _ in range(3):
        await pg.evaluate("document.getElementById('addFita').click(); document.getElementById('addTransf').click()")
    m = await medidas(pg)
    sc = await pg.evaluate("__va.scale")
    # amostras ao longo de cada figura (como no aplicativo) e a menor distância entre figuras diferentes
    def amostras(segs):
        return [(a["x"] + (b["x"] - a["x"]) * j / 5, a["y"] + (b["y"] - a["y"]) * j / 5) for a, b in segs for j in range(6)]
    figs = [amostras([(sc["p1"], sc["p2"])])] + [amostras([(f["p1"], f["p2"])]) for f in m["fitas"]] + \
           [amostras([(t["v"], t["b"]), (t["v"], t["a"])]) for t in m["transf"]]
    dmin = min(math.hypot(a[0] - b[0], a[1] - b[1]) for i in range(len(figs)) for j in range(i + 1, len(figs)) for a in figs[i] for b in figs[j])
    R.conferir(dmin > 15, f"3 fitas e 3 transferidores novos não se cruzam nem cruzam a fita da escala (menor distância {dmin:.0f} px)")
    for _ in range(3):
        await pg.evaluate("document.getElementById('addFita').click(); document.getElementById('addTransf').click()")
    m = await medidas(pg)
    dis = await pg.evaluate("[document.getElementById('addFita').disabled, document.getElementById('addTransf').disabled]")
    R.conferir(len(m["fitas"]) == 5 and len(m["transf"]) == 5 and dis == [True, True],
               f"limite de 5 de cada, com os botões desativados ({len(m['fitas'])}, {len(m['transf'])}, {dis})")
    st = await pg.inner_text("#stMed")
    R.conferir(st == "10 ferramentas", f"o selo conta as ferramentas ({st})")

    print("excluir")
    await pg.evaluate("document.querySelector('[data-meddel=\"f:2\"]').click()")
    m = await medidas(pg)
    arm = await pg.evaluate("document.querySelector('[data-meddel=\"f:2\"]').textContent")
    R.conferir(len(m["fitas"]) == 5 and arm == "excluir?", "o primeiro toque no ✕ só arma (excluir?)")
    await pg.evaluate("document.querySelector('[data-meddel=\"f:2\"]').click()")
    m = await medidas(pg)
    R.conferir([f["n"] for f in m["fitas"]] == [1, 3, 4, 5] and not await pg.evaluate("document.getElementById('addFita').disabled"),
               "o segundo exclui a fita 2 e libera o + fita métrica")
    await pg.evaluate("document.getElementById('addFita').click()")
    R.conferir([f["n"] for f in (await medidas(pg))["fitas"]] == [1, 2, 3, 4, 5], "a fita nova ocupa o número livre (2)")

    print("desfazer")
    antes = await medidas(pg)
    await pg.evaluate("document.querySelector('[data-meddel=\"t:4\"]').click(); document.querySelector('[data-meddel=\"t:4\"]').click()")
    await pg.evaluate("document.getElementById('lDesfazer').click()")
    toast = await pg.inner_text("#toast")
    R.conferir(await medidas(pg) == antes and toast == "Desfeito: transferidor 4", f"↶ devolve o transferidor excluído ({toast})")
    await pg.evaluate("document.getElementById('lRefazer').click()")
    R.conferir(len((await medidas(pg))["transf"]) == 4 and len(await textos(pg)) == 9, "↷ exclui de novo, e a lista acompanha")
    await pg.evaluate("document.getElementById('lDesfazer').click()")


async def main():
    R = Resultado()
    async with async_playwright() as p:
        nav, ctx, pg, erros = await abrir(p)
        cdp = await ctx.new_cdp_session(pg)
        await pg.click(".modes [data-mode=escala]")
        await valores(R, pg)
        await arrastar(R, pg, cdp, "em pé")
        await lugares(R, pg)

        print("salvar e reabrir")
        antes = await medidas(pg)
        await pg.evaluate("async () => { (await import('./js/analise.js')).persist(); }")
        await pg.wait_for_timeout(700)
        await pg.reload()
        await pg.wait_for_function("window.__va && __va.frames.length === 120 && __va.low.has(__va.start)", timeout=30000)
        R.conferir(await medidas(pg) == antes and len(await textos(pg)) == 10, "as ferramentas voltam iguais ao reabrir")
        await pg.evaluate("""async () => { const a = await import('./js/analise.js');
          const m = a.conferirMedidas({ fitas: [{ n: 1, p1: { x: 1, y: 1 }, p2: { x: 9e9, y: 1 } }, { n: 1, p1: { x: 2, y: 2 }, p2: { x: 3, y: 3 } }],
            transf: 'x' }, 360, 640); window.__m = m; }""")
        m = await pg.evaluate("__m")
        R.conferir(m == {"fitas": [{"n": 1, "p1": {"x": 2, "y": 2}, "p2": {"x": 3, "y": 3}}], "transf": []},
                   f"dados estragados no arquivo salvo não quebram nada ({m})")
        await nav.close()

        # deitado, como o usuário: a etapa se chama Medidas; dentro e fora da tela cheia
        nav, ctx, pg, erros2 = await abrir(p, retrato=False)
        await pg.set_viewport_size({"width": 915, "height": 412})
        await pg.wait_for_timeout(300)
        cdp = await ctx.new_cdp_session(pg)
        rot = await pg.inner_text("#etapas [data-etapa=escala]")
        R.conferir(rot.strip() == "Medidas", f"deitado: a etapa se chama Medidas ({rot.strip()})")
        await pg.click("#etapas [data-etapa=escala]")
        await pg.evaluate("document.getElementById('addFita').click(); document.getElementById('addTransf').click()")
        vis = await pg.evaluate("(() => { const b = document.getElementById('addFita').getBoundingClientRect(); return b.width > 0 && b.height > 0; })()")
        R.conferir(vis and len(await textos(pg)) == 2, "deitado, tela cheia: o bloco aparece no painel e cria as ferramentas")
        await arrastar(R, pg, cdp, "deitado, tela cheia")
        await pg.click("#btnTela")
        await pg.wait_for_function("!document.body.classList.contains('pais-c')")
        await pg.wait_for_timeout(300)
        await arrastar(R, pg, cdp, "deitado, fora da tela cheia")
        await nav.close()
        erros += erros2
    R.conferir(not erros, f"sem erros de JavaScript ({erros[:2]})")
    R.encerrar()


if __name__ == "__main__":
    asyncio.run(main())
