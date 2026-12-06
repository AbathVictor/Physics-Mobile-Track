# SPDX-License-Identifier: AGPL-3.0-or-later
"""Marcação manual, zoom de pinça, reprodução, exportação e recuperação após recarregar.

Usa o vídeo de exemplo embutido na página (360 × 640, escala de 30 cm já definida, origem no equilíbrio),
em que y(t) = −11·exp(−0,15·t)·sen(2π·1,1·t) cm.
Uso:  python tests/test_marcacao.py
"""
import asyncio
import csv
import io
import math
import re

from playwright.async_api import async_playwright

from helpers import Resultado, abrir, ir_para, pinca, tela, tocar, toque_cdp, verdade

W, H = 360, 640


def y_cm(t):
    return -11 * math.exp(-0.15 * t) * math.sin(2 * math.pi * 1.1 * t)


async def main():
    R = Resultado()
    async with async_playwright() as p:
        nav, ctx, pg, erros = await abrir(p)
        await ctx.add_init_script("window.__salvo = null;")
        cdp = await ctx.new_cdp_session(pg)

        print("reprodução")
        await pg.click("#bPlay")
        await pg.wait_for_timeout(1000)
        cur = await pg.evaluate("__va.cur")
        R.conferir(24 <= cur <= 36, f"1 s de play avança cerca de 30 quadros (avançou {cur})")
        await pg.wait_for_function("!__va.playing", timeout=10000)
        R.conferir(await pg.evaluate("__va.cur") == 119, "o play para no último quadro")

        print("intervalo")
        await ir_para(pg, 20); await pg.click("#setStart")
        await ir_para(pg, 50); await pg.click("#setEnd")
        await pg.click("#bInt")
        await pg.wait_for_function("__va.playing", timeout=8000)
        primeiro = await pg.evaluate("__va.cur")
        await pg.wait_for_function("!__va.playing", timeout=8000)
        R.conferir(primeiro == 20 and await pg.evaluate("__va.cur") == 50, "Reproduzir do início ao fim vai do quadro 20 ao 50")
        await pg.click("#allRange")

        print("zoom no Navegar")
        R.conferir(await pg.evaluate("__va.mode") == "nav", "a ferramenta ativa é Navegar")
        await pg.evaluate("document.getElementById('cv').scrollIntoView({ block: 'center' })")
        bx, by = await pg.evaluate("(() => { const r = document.getElementById('cv').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")
        await pinca(cdp, bx, by, 40, 160)
        z = await pg.evaluate("__va.view.z")
        R.conferir(abs(z - 4) < 0.05, f"Navegar: pinça aproxima ×4 (zoom ×{z:.2f})")
        vx0 = await pg.evaluate("__va.view.vx")
        await toque_cdp(cdp, "touchStart", [(bx, by)])
        for s in range(1, 6):
            await toque_cdp(cdp, "touchMove", [(bx + 12 * s, by)])
        await toque_cdp(cdp, "touchEnd", [])
        vx1 = await pg.evaluate("__va.view.vx")
        R.conferir(vx1 < vx0 - 5, f"Navegar com zoom: arrastar com um dedo move a imagem (vx {vx0:.1f} → {vx1:.1f})")
        await pg.click("#zoomReset")
        R.conferir(await pg.evaluate("__va.view.z") == 1, "Restaurar vista volta ao zoom ×1")
        await pg.click("#bPlay")
        await pg.wait_for_function("__va.playing", timeout=8000)
        # clicar no play pode rolar a página: centraliza o vídeo de novo e mede o centro
        await pg.evaluate("document.getElementById('cv').scrollIntoView({ block: 'center' })")
        bx, by = await pg.evaluate("(() => { const r = document.getElementById('cv').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")
        await pinca(cdp, bx, by, 40, 120)
        R.conferir(await pg.evaluate("__va.playing && __va.view.z > 2"), "Navegar: a pinça aproxima durante o play sem interrompê-lo")
        await pg.wait_for_function("!__va.playing", timeout=10000)
        await pg.click("#zoomReset")

        print("zoom e marcação")
        await pg.click("[data-mode=marcar]")
        await ir_para(pg, 0)
        await pg.evaluate("document.getElementById('cv').scrollIntoView({ block: 'center' })")
        x0, y0 = verdade(W, H, 0)
        cx, cy = await tela(pg, x0, y0)
        mira = await pg.evaluate("JSON.stringify(__va.cross)")
        await pinca(cdp, cx, cy, 40, 160)
        z = await pg.evaluate("__va.view.z")
        ax, ay = await tela(pg, x0, y0)
        R.conferir(abs(z - 4) < 0.05, f"pinça aproxima ×4 (zoom ×{z:.2f})")
        R.conferir(math.hypot(ax - cx, ay - cy) < 0.5, "o ponto sob os dedos fica parado durante a pinça")
        R.conferir(mira == await pg.evaluate("JSON.stringify(__va.cross)"), "a pinça não mexe na mira")
        await toque_cdp(cdp, "touchStart", [(200, 300)])
        for s in range(1, 6):
            await toque_cdp(cdp, "touchMove", [(200 + 8 * s, 300)])
        await toque_cdp(cdp, "touchEnd", [])
        R.conferir(mira == await pg.evaluate("JSON.stringify(__va.cross)"), "arrastar com um dedo move a imagem, não a mira")
        # sem ancoragem (pedido do autor, 02/12/2026): Marcar ponto avança sem mexer na vista. Quando a massa chega
        # perto da borda, o usuário arrasta a imagem; aqui a vista é posta direto onde o arrasto a deixaria
        mexeu = arrastos = 0
        for i in range(40):
            await pg.wait_for_function(f"__va.cur === {i} && __va.low.has({i})", timeout=20000)
            await pg.evaluate("document.getElementById('cv').scrollIntoView({ block: 'center' })")
            x, y = verdade(W, H, i)
            b = await pg.evaluate("(() => { const r = document.getElementById('cv').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()")
            px, py = await tela(pg, x, y)
            if not (b[0] + 30 <= px <= b[0] + b[2] - 30 and b[1] + 30 <= py <= b[1] + b[3] - 30):
                await pg.evaluate("""([x, y]) => import('./js/desenho.js').then((d) => { const v = __va.view;
                    v.vx = x - __va.dispW / v.z / 2; v.vy = y - __va.dispH / v.z / 2; d.clampView(); d.render(); })""", [x, y])
                arrastos += 1
            await tocar(pg, x, y)
            v0 = await pg.evaluate("JSON.stringify(__va.view)")
            await pg.click("#bMark")
            if await pg.evaluate("JSON.stringify(__va.view)") != v0:
                mexeu += 1
        R.conferir(mexeu == 0 and arrastos > 0,
                   f"com zoom, Marcar ponto avança sem mexer na vista (mexeu {mexeu} vezes; a massa chegou à borda {arrastos} vezes e a imagem foi arrastada)")
        linhas = await pg.evaluate("""(() => { const S = __va, t0 = S.frames[S.start].t;
            const k = parseFloat(S.scale.len) / Math.hypot(S.scale.p1.x - S.scale.p2.x, S.scale.p1.y - S.scale.p2.y);
            return [...S.marks.entries()].sort((a, b) => a[0] - b[0]).map(([i, p]) => [S.frames[i].t - t0, -k * (p.y - S.axes.o.y)]); })()""")
        erro = max(abs(yv - y_cm(t)) for t, yv in linhas)
        R.conferir(len(linhas) == 40 and erro < 0.05, f"40 pontos marcados; y igual à equação (erro máx {erro:.3f} cm)")
        # trocar de quadro (barra, +1, play) também não mexe na vista; a mira vai para o ponto marcado de cada quadro.
        # A vista vai para o canto de cima, longe da massa: antes, ela se recentralizava sobre a mira
        await pg.evaluate("import('./js/desenho.js').then((d) => { __va.view.vx = 0; __va.view.vy = 0; d.clampView(); d.render(); })")
        v0 = await pg.evaluate("JSON.stringify(__va.view)")
        na_marca = "(() => { const m = __va.marks.get(__va.cur); return !!m && __va.cross.x === m.x && __va.cross.y === m.y; })()"
        await ir_para(pg, 10)
        ok_barra = await pg.evaluate("JSON.stringify(__va.view)") == v0 and await pg.evaluate(na_marca)
        await pg.click("#bP1")
        await pg.wait_for_function("__va.cur === 11 && __va.low.has(11)", timeout=10000)
        ok_passo = await pg.evaluate("JSON.stringify(__va.view)") == v0 and await pg.evaluate(na_marca)
        await pg.evaluate("import('./js/navegacao.js').then((n) => n.startPlay())")
        await pg.wait_for_function("__va.cur >= 25", timeout=10000)
        await pg.evaluate("import('./js/navegacao.js').then((n) => n.stopPlay())")
        ok_play = await pg.evaluate("JSON.stringify(__va.view)") == v0 and await pg.evaluate(na_marca)
        R.conferir(ok_barra and ok_passo and ok_play,
                   f"com zoom, a barra, o +1 e o play não mexem na vista; a mira vai para o ponto de cada quadro ({ok_barra}, {ok_passo}, {ok_play})")

        print("velocidade e aceleração (como no Tracker)")
        # y = −11 e^(−bt) sen(wt) cm: as derivadas da equação, comparadas com a diferença centrada (v) e o ajuste de 5
        # pontos (a) do Tracker sobre os pontos marcados à mão (erro de marcação de ~0,05 cm)
        b, w = 0.15, 2 * math.pi * 1.1
        vy_cm = lambda t: -11 * math.exp(-b * t) * (w * math.cos(w * t) - b * math.sin(w * t))
        ay_cm = lambda t: -11 * math.exp(-b * t) * ((b * b - w * w) * math.sin(w * t) - 2 * b * w * math.cos(w * t))
        L = await pg.evaluate("import('./js/dados.js').then((m) => m.rows(__va.objs[0]).map((q) => [q.i, q.t, q.vy, q.ay, q.v, q.vx, q.r, q.y]))")
        com_v = [q for q in L if q[2] is not None and math.isfinite(q[2])]
        com_a = [q for q in L if q[3] is not None and math.isfinite(q[3])]
        ev = max(abs(q[2] - vy_cm(q[1])) for q in com_v) / (11 * w)
        ea = max(abs(q[3] - ay_cm(q[1])) for q in com_a) / (11 * w * w)
        R.conferir(len(com_v) == 38 and len(com_a) == 36, f"v em 38 pontos e a em 36 (sem v nas pontas; sem a nos dois primeiros e nos dois últimos): {len(com_v)} e {len(com_a)}")
        R.conferir(ev < 0.04 and ea < 0.1, f"vy e ay seguem as derivadas da equação (erro máx {ev * 100:.1f} % e {ea * 100:.1f} % da amplitude)")
        R.conferir(all(abs(q[4] - math.hypot(q[5], q[2])) < 1e-9 for q in com_v), "v é o módulo de (vx, vy)")
        await pg.click("#famBtn"); await pg.click("#famLista [data-fam=vel]")
        R.conferir(await pg.evaluate("__va.plotVar") == "vy" and await pg.evaluate("__va.graficoEixo") == "vy (cm/s)"
                   and await pg.evaluate("[...document.querySelectorAll('#plotComp button')].map((b) => b.textContent).join()") == "vx,vy,v",
                   "vel: o gráfico passa a vy (a componente continua), em cm/s; os botões viram vx, vy e v")
        R.conferir(await pg.evaluate("document.getElementById('famLista').hidden && !(history.state && history.state.va === 'familia') && document.getElementById('famBtn').textContent === 'vel'"),
                   "escolher no menu da família o fecha (sem entrada sobrando no histórico); o botão mostra \"vel\"")
        await pg.click("#famBtn"); await pg.click("#famLista [data-fam=acel]")
        R.conferir(await pg.evaluate("__va.plotVar") == "ay" and await pg.evaluate("__va.graficoEixo") == "ay (cm/s²)", "acel: ay, em cm/s²")
        await pg.click("#plotComp [data-plot=a]")
        R.conferir(await pg.evaluate("__va.plotVar") == "a" and await pg.evaluate("document.getElementById('plotEmpty').hidden"), "o módulo a no gráfico")
        await pg.click("#famBtn"); await pg.click("#famLista [data-fam=pos]")
        R.conferir(await pg.evaluate("__va.plotVar") == "r" and await pg.evaluate("__va.graficoEixo") == "r (cm)", "pos: o módulo da posição, r, em cm")
        await pg.click("#plotComp [data-plot=y]")

        print("grandezas angulares (como no Tracker)")
        await pg.click("#famBtn"); await pg.click("#famLista [data-fam=rot]")
        R.conferir(await pg.evaluate("__va.plotVar") == "om" and await pg.evaluate("__va.graficoEixo") == "ω (°/s)"
                   and await pg.evaluate("[...document.querySelectorAll('#plotComp button')].map((b) => b.textContent).join()") == "θ,ω,α"
                   and await pg.evaluate("document.getElementById('famBtn').textContent") == "rot",
                   "rot: θ, ω e α; o gráfico passa a ω (a componente do meio continua), em °/s")
        A = await pg.evaluate("import('./js/dados.js').then((m) => m.rows(__va.objs[0]).map((q) => [q.th, q.om, q.tr]))")
        await pg.click("#angSeg [data-ang=rad]")
        Br = await pg.evaluate("import('./js/dados.js').then((m) => m.rows(__va.objs[0]).map((q) => [q.th, q.om, q.tr]))")
        k = math.pi / 180
        vazio = lambda v: v is None or (isinstance(v, float) and math.isnan(v))
        R.conferir(await pg.evaluate("__va.graficoEixo") == "ω (rad/s)" and all(abs(a[0] * k - b[0]) < 1e-9 and abs(a[2] * k - b[2]) < 1e-9 for a, b in zip(A, Br))
                   and all((vazio(a[1]) and vazio(b[1])) or abs(a[1] * k - b[1]) < 1e-9 for a, b in zip(A, Br)),
                   "radianos: ω em rad/s, e os valores são os em graus × π/180")
        R.conferir(all(-180 <= a[2] <= 180 for a in A) and A[0][0] == A[0][2], "θr entre −180° e 180°; o primeiro θ é o θr do primeiro ponto")
        await pg.click("#angSeg [data-ang=°]")
        await pg.click("#famBtn"); await pg.click("#famLista [data-fam=ang]")
        R.conferir(await pg.evaluate("__va.plotVar") == "tv" and await pg.evaluate("__va.graficoEixo") == "θv (°)", "âng: θr, θv e θa; o gráfico passa a θv, em graus")
        await pg.click("#famBtn"); await pg.click("#famLista [data-fam=pos]"); await pg.click("#plotComp [data-plot=y]")

        print("grandezas da massa pontual (como no Tracker)")
        botoes = "[...document.querySelectorAll('#plotComp button')].map((b) => b.textContent).join()"
        por_massa = "(v) => { const e = document.getElementById('maVal'); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }"
        m0 = await pg.evaluate("__va.objs[0].massa.val")
        await pg.evaluate(por_massa, "")
        await pg.click("#famBtn"); await pg.click("#famLista [data-fam=mom]")
        R.conferir(await pg.evaluate("__va.plotVar") == "py" and await pg.evaluate(botoes) == "px,py,p,θp"
                   and await pg.evaluate("document.getElementById('famBtn').textContent") == "mom"
                   and await pg.evaluate("__va.graficoEixo") == "py (u.a.·cm/s)",
                   f"mom: 4 botões (px, py, p, θp); o gráfico passa a py, em u.a.·cm/s sem massa informada ({await pg.evaluate('__va.graficoEixo')})")
        lin = "import('./js/dados.js').then((m) => m.rows(__va.objs[0]).map((q) => [q.i, q.vy, q.py, q.v, q.K, q.ay, q.may, q.L, q.pix, q.piy, q.tv, q.tp]))"
        fin = lambda v: v is not None and isinstance(v, (int, float)) and math.isfinite(v)
        Q = await pg.evaluate(lin)
        marcas = await pg.evaluate("Object.fromEntries([...__va.objs[0].marks].map(([i, p]) => [i, [p.x, p.y]]))")
        R.conferir(all(q[2] == q[1] and abs(q[4] - q[3] ** 2 / 2) < 1e-9 for q in Q if fin(q[1]))
                   and all(q[6] == q[5] for q in Q if fin(q[5])) and all(q[11] == q[10] for q in Q if fin(q[10])),
                   "sem massa informada, 1 u.a.: py = vy, K = v²/2, may = ay, θp = θv")
        R.conferir(Q[0][7] == 0 and all(b[7] >= a[7] for a, b in zip(Q, Q[1:]))
                   and all(q[8] == marcas[str(q[0])][0] and q[9] == marcas[str(q[0])][1] for q in Q),
                   "L começa em 0 e só cresce; pixelₓ e pixel_y são os pontos marcados na imagem")
        await pg.evaluate(por_massa, "200")
        Q2 = await pg.evaluate(lin)
        R.conferir(await pg.evaluate("__va.graficoEixo") == "py (g·cm/s)" and all(abs(b[2] - 200 * a[1]) < 1e-9 * max(1, abs(b[2])) for a, b in zip(Q, Q2) if fin(a[1]))
                   and all(abs(b[4] - 200 * a[4]) < 1e-9 * max(1, abs(b[4])) for a, b in zip(Q, Q2) if fin(a[4])),
                   "massa de 200 g: py = 200·vy, K = 200·v²/2, em g·cm/s")
        await pg.click("#famBtn"); await pg.click("#famLista [data-fam=ener]")
        R.conferir(await pg.evaluate("__va.plotVar") == "L" and await pg.evaluate(botoes) == "K,L" and await pg.evaluate("__va.graficoEixo") == "L (cm)",
                   "K, L: 2 botões; a componente do meio de uma família de 4 vira a última da de 2 (L, em cm)")
        await pg.click("#plotComp [data-plot=K]")
        R.conferir(await pg.evaluate("__va.graficoEixo") == "K (g·cm²/s²)" and await pg.evaluate("document.getElementById('plotEmpty').hidden"), "K no gráfico, em g·cm²/s²")
        await pg.click("#famBtn"); await pg.click("#famLista [data-fam=forca]")
        R.conferir(await pg.evaluate("__va.plotVar") == "max" and await pg.evaluate("__va.graficoEixo") == "max (g·cm/s²)", "m·a: maₓ, em g·cm/s²")
        await pg.click("#famBtn"); await pg.click("#famLista [data-fam=pix]")
        R.conferir(await pg.evaluate("__va.plotVar") == "pix" and await pg.evaluate("__va.graficoEixo") == "pixel x (px)", "pixels: pixelₓ, em px")
        await pg.evaluate(por_massa, m0)
        await pg.click("#famBtn"); await pg.click("#famLista [data-fam=pos]"); await pg.click("#plotComp [data-plot=y]")

        DIAG_EIXO = "[__va.plotX, __va.graficoEixoX, document.getElementById('eixoXLista').hidden, document.getElementById('plotEmpty').hidden]"
        print("eixo horizontal com qualquer grandeza (y × vy)")
        R.conferir(await pg.evaluate("__va.plotX") == "t" and await pg.evaluate("__va.graficoEixoX") == "t (s)"
                   and await pg.evaluate("!document.getElementById('eixoX').hidden && !document.getElementById('eixoY').hidden"),
                   "por padrão, o tempo no eixo horizontal; os nomes dos dois eixos são botões, dentro do gráfico")
        await pg.evaluate("document.getElementById('plotBox').scrollIntoView({ block: 'center' })")
        await pg.click("#eixoX")
        R.conferir(await pg.evaluate("!document.getElementById('eixoXLista').hidden && document.querySelector('#eixoXLista [data-eixo=t]').getAttribute('aria-pressed') === 'true'"
                                     " && document.querySelectorAll('#eixoXLista .eixo-grupo').length === 10"),
                   "o nome do eixo horizontal abre a lista: o tempo (marcado) e as 9 famílias, uma linha cada")
        await pg.click("#eixoXLista [data-eixo=vy]")
        R.conferir(await pg.evaluate("__va.plotX") == "vy" and await pg.evaluate("__va.graficoEixoX") == "vy (cm/s)"
                   and await pg.evaluate("document.getElementById('eixoXLista').hidden && document.getElementById('plotEmpty').hidden")
                   and "vy (cm/s)" in (await pg.inner_text("#eixoX")).replace("\n", ""),
                   f"escolher vy: a lista fecha, o eixo horizontal passa a vy (cm/s) e o gráfico y × vy aparece ({await pg.evaluate(DIAG_EIXO)} {await pg.inner_text('#eixoX')!r})")
        await ir_para(pg, 5)
        leit = await pg.inner_text("#plotLeit")
        R.conferir(leit.startswith("t = ") and " · vy = " in leit and leit.index("vy =") < leit.index(" y ="), f"as coordenadas mostram t, vy e y ({leit})")
        alvo = await pg.evaluate("import('./js/dados.js').then((d) => d.pontoDoGrafico(17))")
        await pg.mouse.click(alvo["x"], alvo["y"])
        await pg.wait_for_function("__va.cur === 17", timeout=5000)
        R.conferir(await pg.evaluate("__va.cur") == 17, "tocar num ponto do gráfico y × vy vai ao quadro dele (o mais perto no plano)")
        await pg.wait_for_timeout(400)
        salvo = await pg.evaluate("Object.keys(localStorage).some((k) => { try { return JSON.parse(localStorage[k]).plotX === 'vy'; } catch (e) { return false; } })")
        R.conferir(salvo, "o eixo horizontal vai no salvamento do vídeo")
        await pg.click("#eixoY")
        await pg.click("#eixoYLista [data-eixo=ax]")
        R.conferir(await pg.evaluate("__va.plotVar") == "ax" and await pg.evaluate("document.getElementById('famBtn').textContent") == "acel"
                   and await pg.evaluate("[...document.querySelectorAll('#plotComp button')].map((b) => b.textContent).join()") == "ax,ay,a"
                   and await pg.evaluate("!document.querySelector('#eixoYLista [data-eixo=t]')"),
                   "o nome do eixo vertical escolhe entre todas as grandezas (sem o tempo); o seletor acompanha (acel: ax ay a)")
        await pg.click("#eixoX"); await pg.click("#eixoXLista [data-eixo=t]")
        await pg.click("#famBtn"); await pg.click("#famLista [data-fam=pos]"); await pg.click("#plotComp [data-plot=y]")
        R.conferir(await pg.evaluate("__va.plotX === 't' && __va.plotVar === 'y'"), "de volta a y(t)")

        print("colunas da tabela")
        cab = "[...document.querySelectorAll('#table thead th')].map((th) => th.dataset.c).join()"
        R.conferir(await pg.evaluate(cab) == "n,t,x,y" and (await pg.inner_text("#table thead th[data-c=n]")).strip() == "n",
                   f"por padrão: n (o quadro, nome curto), t, x e y (a grandeza do gráfico, y, já está) ({await pg.evaluate(cab)})")
        await pg.click("#famBtn"); await pg.click("#famLista [data-fam=vel]"); await pg.click("#plotComp [data-plot=vx]")
        R.conferir(await pg.evaluate(cab) == "n,t,x,y,vx" and "vx (cm/s)" in (await pg.inner_text("#table thead")).replace("\n", ""),
                   "a grandeza do gráfico sempre entra: vx, em cm/s")
        R.conferir(await pg.evaluate("document.querySelector('#table tr[data-i=\"0\"] td[data-c=vx]').textContent") == ""
                   and await pg.evaluate("document.querySelector('#table tr[data-i=\"1\"] td[data-c=vx]').textContent") != "",
                   "sem vx no primeiro ponto (célula vazia, como no Tracker); com vx no segundo")
        await pg.click("#colBtn")
        R.conferir(await pg.evaluate("""!document.getElementById('colLista').hidden && document.querySelector('#colLista input[data-g=vx]').disabled && document.querySelector('#colLista input[data-g=vx]').checked
          && [...document.querySelectorAll('#colLista .cmp-g')].map((p) => p.textContent).join() === 'Posição,Velocidade,Aceleração,Ângulos,Rotação,Momento,Força resultante,Energia e caminho,Pixels'"""),
                   "o botão colunas abre a lista em grupos (Posição, Velocidade, … Momento, Força resultante, Energia e caminho, Pixels), com caixas; a do gráfico vem marcada e não se desmarca")
        await pg.click("#colLista input[data-g=v]")
        R.conferir(await pg.evaluate(cab) == "n,t,x,y,vx,v" and await pg.evaluate("document.querySelector('#colLista input[data-g=ax]').disabled")
                   and not await pg.evaluate("!!document.querySelector('#colLista [data-g=quadro], #colLista [data-g=n], #colLista [data-g=t]')"),
                   "ligar v: 4 grandezas além de n e t (que não estão na escolha); as outras ficam desligadas")
        await pg.click("#colLista input[data-g=x]"); await pg.click("#colLista input[data-g=ax]")
        R.conferir(await pg.evaluate(cab) == "n,t,y,vx,v,ax", f"tirar x e pôr ax ({await pg.evaluate(cab)})")
        await pg.keyboard.press("Escape")
        await pg.wait_for_function("document.getElementById('colLista').hidden && !(history.state && history.state.va === 'colunas')", timeout=3000)
        await pg.click("#famBtn"); await pg.click("#famLista [data-fam=pos]"); await pg.click("#plotComp [data-plot=y]")
        R.conferir(await pg.evaluate(cab) == "n,t,y,v,ax", "voltar o gráfico para y: ficam as escolhidas (y, v, ax)")
        await pg.evaluate("__va.colunas = ['x', 'y']")

        print("rastro no vídeo (como no Tracker)")
        await pg.click("[data-mode=nav]")
        await ir_para(pg, 20)
        n = "__va.rastroN['massa A']"
        R.conferir(await pg.evaluate("__va.rastro") == "curto" and await pg.evaluate(n) == 5, f"padrão: rastro curto, os 5 passos antes do quadro atual e nenhum futuro ({await pg.evaluate(n)})")
        await pg.click("#rastroSeg [data-rastro=completo]")
        R.conferir(await pg.evaluate(n) == 39, f"completo: todos os pontos, passados e futuros ({await pg.evaluate(n)})")
        await pg.click("#rastroSeg [data-rastro=nenhum]")
        R.conferir(await pg.evaluate(n) == 0, "nenhum: só o ponto do quadro atual")
        await pg.click("#rastroSeg [data-rastro=curto]")
        await pg.select_option("#every", "2")
        R.conferir(await pg.evaluate(n) == 10, f"a cada 2 quadros: a janela são os quadros 10 a 19 (5 passos), com os 10 pontos marcados nela ({await pg.evaluate(n)})")
        guardado = await pg.evaluate("(() => { const p = __va.objs[0].marks.get(16); __va.objs[0].marks.delete(16); __va.ver++; return p; })()")
        await ir_para(pg, 21); await ir_para(pg, 20)
        R.conferir(await pg.evaluate(n) == 9, "um ponto faltando na janela não é trocado por um mais antigo (9 pontos)")
        await pg.evaluate("p => { __va.objs[0].marks.set(16, p); __va.ver++; }", guardado)
        await pg.select_option("#every", "1")
        await pg.click("[data-mode=marcar]")
        R.conferir(await pg.evaluate(n) == 0, "marcando, a massa ativa mostra só o ponto atual")

        print("vetores no vídeo (como no Tracker)")
        vn = "JSON.stringify(__va.vetN['massa A'] || null)"
        await pg.click("[data-mode=nav]")
        await ir_para(pg, 20)
        R.conferir(await pg.evaluate("JSON.stringify(__va.vetN)") == "{}", "por padrão, nenhum vetor (como no Tracker)")
        for q in ("r", "v", "a"):
            await pg.click(f"#vetSeg [data-vet={q}]")
        R.conferir(await pg.evaluate(vn) == '{"r":6,"v":6,"a":6}', f"rastro curto: r⃗, v⃗ e a⃗ no ponto atual e nos 5 anteriores ({await pg.evaluate(vn)})")
        await pg.click("#rastroSeg [data-rastro=completo]")
        R.conferir(await pg.evaluate(vn) == '{"r":40,"v":38,"a":36}', f"rastro completo: v⃗ sem as pontas, a⃗ sem as duas primeiras e as duas últimas ({await pg.evaluate(vn)})")
        await pg.click("#rastroSeg [data-rastro=nenhum]")
        R.conferir(await pg.evaluate(vn) == '{"r":1,"v":1,"a":1}', "sem rastro: só no ponto atual")
        await ir_para(pg, 0)
        R.conferir(await pg.evaluate(vn) == '{"r":1,"v":0,"a":0}', "no primeiro ponto, sem v⃗ e a⃗ (não existem ali)")
        await ir_para(pg, 20)
        await pg.click("#rastroSeg [data-rastro=curto]")
        await pg.click("[data-mode=marcar]")
        R.conferir(await pg.evaluate(vn) == '{"r":1,"v":1,"a":1}', "marcando, a massa ativa só no ponto atual")
        await pg.click("[data-mode=nav]")
        await pg.check("#vetXm")
        R.conferir(await pg.evaluate(vn) == '{"r":6,"v":6,"a":6}' and await pg.evaluate("document.getElementById('vetAviso').hidden"),
                   "× massa com a massa informada (250 g): p⃗ e F⃗ desenhados, sem aviso")
        await pg.select_option("#vetEa", "8")
        R.conferir(await pg.evaluate("__va.vet.ea") == 8, "esticar a⃗ ×8")

        print("arrastar vetores (etapa C)")
        await pg.select_option("#vetEv", "8")
        await pg.click("[data-mode=marcar]")
        # seta do quadro atual em px da tela: um ponto da haste (a 3/4), a cauda, a ponta e o lugar de origem (base)
        seta_tela = """(ch) => import('./js/desenho.js').then((d) => {
            const s = d.setasNoQuadro().find((q) => q.chave === ch); if (!s) return null;
            const r = document.getElementById('cv').getBoundingClientRect(), k = d.viewK(), v = __va.view;
            const P = (p) => [r.left + (p.x - v.vx) * k, r.top + (p.y - v.vy) * k];
            const [x0, y0] = P(s.cauda), [x1, y1] = P({ x: s.cauda.x + s.vec.dx, y: s.cauda.y + s.vec.dy }), [bx, by] = P(s.base);
            return { hx: x0 + 0.75 * (x1 - x0), hy: y0 + 0.75 * (y1 - y0), x0, y0, x1, y1, bx, by, k, cauda: s.cauda, vec: s.vec, solto: s.solto }; })"""
        async def arrastar(x, y, dx, dy):
            await pg.mouse.move(x, y); await pg.mouse.down()
            await pg.mouse.move(x + dx, y + dy, steps=8); await pg.mouse.up()
        sv = await pg.evaluate(seta_tela, "massa A:v")
        cruz = await pg.evaluate("JSON.stringify(__va.cross)")
        # a massa ativa já tem pontos: ao entrar na Marcar, "marcar a massa" vem desligado (decisão do autor, 29/11/2026)
        R.conferir(not await pg.evaluate("__va.marcaMassa || document.getElementById('marcaMassa').checked"),
                   "ao entrar na Marcar com a massa ativa já marcada, \"marcar a massa\" vem desligado")
        mira = "import('./js/desenho.js').then((d) => d.miraVisivel())"
        R.conferir(not await pg.evaluate(mira), "com \"marcar a massa\" desligado, a mira não aparece")
        await pg.mouse.click(sv["hx"], sv["hy"])
        R.conferir(await pg.evaluate("__va.vetSel") == "massa A:v" and await pg.evaluate("JSON.stringify(__va.cross)") == cruz
                   and "Arraste para qualquer região da tela para explorar" in await pg.inner_text("#toast"),
                   "marcar a massa desligado: um toque na seta a seleciona, com o aviso, sem mover a mira")
        await arrastar(sv["hx"], sv["hy"], 90, 60)
        s2 = await pg.evaluate(seta_tela, "massa A:v")
        R.conferir(s2["solto"] and abs(s2["x0"] - sv["x0"] - 90) < 1 and abs(s2["y0"] - sv["y0"] - 60) < 1 and await pg.evaluate("__va.vetSel") is None
                   and abs(s2["vec"]["dx"] - sv["vec"]["dx"]) < 1e-9 and not await pg.evaluate("document.getElementById('vetReporV').hidden")
                   and not await pg.evaluate("document.getElementById('vetRepor').disabled"),
                   "arrastar solta a seta: ela vai junto com o dedo, continua a mesma seta e aparece Repor os vetores")
        # com o v⃗ desligado, a seta solta dele não aparece, e o Repor também não; religado, ela volta solta
        await pg.click("#vetSeg [data-vet=v]")
        R.conferir(await pg.evaluate("document.getElementById('vetReporV').hidden && document.getElementById('vetRepor').disabled"),
                   "seta solta de um tipo desligado: sem Repor os vetores (não há o que repor à vista)")
        await pg.click("#vetSeg [data-vet=v]")
        R.conferir(not await pg.evaluate("document.getElementById('vetReporV').hidden") and (await pg.evaluate(seta_tela, "massa A:v"))["solto"],
                   "religado, a seta volta solta e o Repor reaparece")
        await pg.evaluate("document.getElementById('cv').scrollIntoView({ block: 'center' })")  # os cliques rolaram a página
        await ir_para(pg, 21)
        s3 = await pg.evaluate(seta_tela, "massa A:v")
        R.conferir(s3["solto"] and abs(s3["x0"] - s2["x0"]) < 1e-6 and abs(s3["vec"]["dy"] - s2["vec"]["dy"]) + abs(s3["vec"]["dx"] - s2["vec"]["dx"]) > 1e-6,
                   "noutro quadro, a seta solta fica no mesmo lugar e mostra o vetor do quadro atual")
        await ir_para(pg, 20)
        # soltar a seta a perto de nada, depois encadear: a cauda da v⃗ grudada na ponta da a⃗
        sa = await pg.evaluate(seta_tela, "massa A:a")
        await arrastar(sa["hx"], sa["hy"], -40, 70)
        sa = await pg.evaluate(seta_tela, "massa A:a")
        s2 = await pg.evaluate(seta_tela, "massa A:v")
        await arrastar(s2["hx"], s2["hy"], sa["x1"] - s2["x0"] + 5, sa["y1"] - s2["y0"] - 4)
        s4 = await pg.evaluate(seta_tela, "massa A:v")
        R.conferir(s4["solto"] and abs(s4["cauda"]["x"] - sa["cauda"]["x"] - sa["vec"]["dx"]) < 1e-6 and abs(s4["cauda"]["y"] - sa["cauda"]["y"] - sa["vec"]["dy"]) < 1e-6,
                   "solta perto da ponta de outra seta solta, a cauda gruda nela (encadeia)")
        # a v⃗ encadeada volta por cima da haste da a⃗ (o toque pega a de cima): afasta a a⃗ antes de pegar a v⃗
        sa = await pg.evaluate(seta_tela, "massa A:a")
        await arrastar(sa["hx"], sa["hy"], 70, 0)
        s4 = await pg.evaluate(seta_tela, "massa A:v")
        await arrastar(s4["hx"], s4["hy"], s4["bx"] - s4["x0"] + 4, s4["by"] - s4["y0"] - 3)
        R.conferir(await pg.evaluate("!__va.vetSoltos.has('massa A:v') && __va.vetSoltos.has('massa A:a')") and not (await pg.evaluate(seta_tela, "massa A:v"))["solto"],
                   "solta perto do próprio ponto, volta a ficar presa (a outra continua solta)")
        await pg.click("#vetReporV")
        R.conferir(await pg.evaluate("__va.vetSoltos.size") == 0 and await pg.evaluate("document.getElementById('vetReporV').hidden")
                   and await pg.evaluate("document.getElementById('vetRepor').disabled"), "Repor os vetores devolve todas e some do vídeo")
        # com "marcar a massa" ligado, o toque na seta põe a mira (não arrasta)
        await pg.evaluate("document.getElementById('marcaMassa').click()")
        sv = await pg.evaluate(seta_tela, "massa A:v")
        await arrastar(sv["hx"], sv["hy"], 40, 30)
        R.conferir(await pg.evaluate("__va.vetSoltos.size") == 0, "marcar a massa ligado: a seta não se arrasta")
        R.conferir(await pg.evaluate(mira), "com \"marcar a massa\" ligado, a mira aparece")

        print("soma de vetores (etapa D)")
        # duas massas: a B é a A deslocada e com o dobro da velocidade (marcas da A × 2 em torno do primeiro ponto)
        await pg.evaluate("document.getElementById('marcaMassa').click()")
        await pg.uncheck("#vetXm")
        # só v⃗ ligado: no vídeo de exemplo, r⃗ fica na mesma linha vertical da resultante (o toque pegaria a de cima)
        await pg.click("#vetSeg [data-vet=r]"); await pg.click("#vetSeg [data-vet=a]")
        await pg.evaluate("""import('./js/objetos.js').then((m) => { const A = __va.objs[0], B = m.novaMassa(__va.objs);
            const p0 = A.marks.get(0); for (const [i, p] of A.marks) B.marks.set(i, { x: p0.x + 2 * (p.x - p0.x) - 40, y: p0.y + 2 * (p.y - p0.y) });
            __va.objs.push(B); __va.ver++; })""")
        await pg.select_option("#somaQ", "v")
        R.conferir(not await pg.evaluate("document.getElementById('somaObjs').hidden") and await pg.evaluate("__va.somaN") == 0
                   and "Escolha os objetos" in await pg.inner_text("#somaAviso"), "escolher a grandeza mostra os objetos; sem objeto, sem soma e com aviso")
        await pg.check("#somaObjs input[data-soma='massa A']"); await pg.check("#somaObjs input[data-soma='massa B']")
        # sem zoom e com o vídeo à vista (marcar as caixas rola a página), para a origem dos eixos ficar na tela
        await pg.evaluate("import('./js/desenho.js').then((d) => { d.resetView(); d.render(); document.getElementById('cv').scrollIntoView({ block: 'center' }); })")
        sm = await pg.evaluate(seta_tela, "soma")
        va = await pg.evaluate("import('./js/desenho.js').then((d) => d.setasNoQuadro().find((q) => q.chave === 'massa A:v').vec)")
        o = await pg.evaluate("__va.axes.o")
        R.conferir(await pg.evaluate("__va.somaN") == 2 and sm is not None and abs(sm["cauda"]["x"] - o["x"]) < 1e-9 and abs(sm["cauda"]["y"] - o["y"]) < 1e-9
                   and abs(sm["vec"]["dx"] - 3 * va["dx"]) < 1e-6 and abs(sm["vec"]["dy"] - 3 * va["dy"]) < 1e-6 and await pg.evaluate("document.getElementById('somaAviso').hidden"),
                   f"v⃗A + v⃗B: duas parcelas a partir da origem dos eixos e a resultante = 3 v⃗A ({sm and sm['vec']})")
        await arrastar(sm["hx"], sm["hy"], 60, 40)
        sm2 = await pg.evaluate(seta_tela, "soma")
        R.conferir(sm2["solto"] and abs(sm2["x0"] - sm["x0"] - 60) < 1 and abs(sm2["y0"] - sm["y0"] - 40) < 1, "a resultante se arrasta como um vetor só")
        await arrastar(sm2["hx"], sm2["hy"], sm2["bx"] - sm2["x0"] + 3, sm2["by"] - sm2["y0"] - 3)
        R.conferir(not await pg.evaluate("__va.vetSoltos.has('soma')"), "solta perto da origem dos eixos, volta ao lugar")
        await pg.check("#vetXm")
        R.conferir(await pg.inner_text("#somaQ option[value=v]") == "momento linear" and await pg.evaluate("__va.somaN") == 0
                   and "massa B faltante" in await pg.inner_text("#somaAviso"),
                   "× massa: vira momento linear; a massa B sem valor deixa sem soma, com aviso")
        await pg.uncheck("#vetXm")
        await pg.evaluate("__va.objs.pop(); __va.ver++; __va.soma = { q: '', objs: [] }")
        # massa ativa sem pontos: ao entrar na Marcar, "marcar a massa" vem ligado
        await pg.evaluate("import('./js/objetos.js').then((m) => { __va.objs.push(m.novaMassa(__va.objs)); __va.ativo = 1; __va.ver++; })")
        await pg.click("[data-mode=nav]"); await pg.click("[data-mode=marcar]")
        R.conferir(await pg.evaluate("__va.marcaMassa && document.getElementById('marcaMassa').checked"),
                   "ao entrar na Marcar com a massa ativa sem pontos, \"marcar a massa\" vem ligado")
        # trocar a massa ativa dentro da Marcar também segue a regra (relato do autor, 29/11/2026)
        await pg.evaluate("import('./js/massas.js').then((m) => m.ativar(0))")
        R.conferir(not await pg.evaluate("__va.marcaMassa || document.getElementById('marcaMassa').checked"),
                   "dentro da Marcar, escolher uma massa já marcada desliga \"marcar a massa\"")
        await pg.evaluate("import('./js/massas.js').then((m) => m.ativar(1))")
        R.conferir(await pg.evaluate("__va.marcaMassa && document.getElementById('marcaMassa').checked"),
                   "e escolher uma massa sem pontos o liga")
        # apagar as marcações da massa ativa religa "marcar a massa" (ela fica sem pontos)
        await pg.evaluate("__va.objs[1].marks.set(3, { x: 10, y: 10 }); __va.ver++; document.getElementById('marcaMassa').checked && document.getElementById('marcaMassa').click()")
        await pg.evaluate("document.getElementById('clearMarks').click(); document.getElementById('clearMarks').click()")
        R.conferir(await pg.evaluate("__va.marcaMassa && document.getElementById('marcaMassa').checked && __va.objs[1].marks.size === 0"),
                   "apagar as marcações da massa ativa religa \"marcar a massa\"")
        # excluir a massa ativa (sem pontos, com "marcar a massa" ligado): a massa A, que tem pontos, fica ativa com ele
        # desligado e a mira no ponto dela, como ao escolhê-la (antes, os dois ficavam como estavam)
        R.conferir(await pg.evaluate("__va.marcaMassa"), "(massa nova ativa, \"marcar a massa\" ligado)")
        await pg.evaluate("document.getElementById('delMassa').click(); document.getElementById('delMassa').click()")
        R.conferir(await pg.evaluate("""__va.objs.length === 1 && __va.ativo === 0 && !__va.marcaMassa && !document.getElementById('marcaMassa').checked
            && (() => { const m = __va.marks.get(__va.cur); return !m || (__va.cross.x === m.x && __va.cross.y === m.y); })()"""),
                   "excluir a massa ativa na Marcar: a massa A fica ativa com \"marcar a massa\" desligado e a mira no ponto dela")
        # o círculo do alvo do rastreamento só aparece enquanto se configura a região (pedido do autor, 29/11/2026)
        vis = "import('./js/desenho.js').then((d) => d.alvoVisivel())"
        await pg.wait_for_timeout(1600)
        R.conferir(not await pg.evaluate(vis), "o círculo do alvo do rastreamento não fica à vista o tempo todo")
        await pg.evaluate("(() => { const e = document.getElementById('trR'); e.value = String(Number(e.value) + 1); e.dispatchEvent(new Event('input')); })()")
        R.conferir(await pg.evaluate(vis), "mexer no tamanho do alvo mostra o círculo")
        await pg.wait_for_timeout(1700)
        R.conferir(not await pg.evaluate(vis), "e ele some pouco depois")
        await pg.check("#trAuto")
        # no play, a mira acompanha os pontos marcados (antes ficava parada no quadro onde o play começou)
        await ir_para(pg, 5)
        await pg.evaluate("import('./js/navegacao.js').then((n) => n.startPlay())")
        await pg.wait_for_function("__va.cur >= 15", timeout=10000)
        await pg.evaluate("import('./js/navegacao.js').then((n) => n.stopPlay())")
        R.conferir(await pg.evaluate("(() => { const m = __va.objs[0].marks.get(__va.cur); return __va.cur > 5 && !!m && __va.cross.x === m.x && __va.cross.y === m.y; })()"),
                   f"no play, a mira acompanha o ponto marcado de cada quadro (quadro {await pg.evaluate('__va.cur')})")
        await pg.click("[data-mode=nav]")
        await pg.evaluate("__va.vet = { r: false, v: false, a: false, xm: false, ev: 1, ea: 1 }")
        await pg.click("[data-mode=marcar]")

        print("exportação")
        for fmt, delim in (("excel", ";"), ("intl", ",")):
            await pg.check(f"input[name=fmt][value={fmt}]")
            await pg.evaluate("window.__salvo = null; __va.dl = { save: async (r) => { window.__salvo = r; return { status: 'saved' }; } }; document.getElementById('exportCsv').disabled = false;")
            await pg.click("#exportCsv")
            await pg.wait_for_function("window.__salvo", timeout=5000)
            sv = await pg.evaluate("window.__salvo")
            texto = sv["data"].lstrip("﻿")
            linhas_csv = texto.splitlines()
            R.conferir(linhas_csv[0].startswith("massa: (") and linhas_csv[2].startswith("calibração: ") and linhas_csv[4] == delim.join(["t", "x", "y"]),
                       f"{fmt}: cabeçalho com massa, unidades, calibração, objeto e t{delim}x{delim}y")
            # calibração como o .trk do Tracker guarda (origem em px, ângulo em graus e radianos, px por unidade), com os
            # valores da página e sem o separador de colunas (as planilhas e o Laboratório a leem como texto)
            cal = linhas_csv[2]
            m = re.search(r"x0 = (-?[\d.,]+) px · y0 = (-?[\d.,]+) px · ângulo (-?[\d.,]+)° \((-?[\d.,]+) rad\) · escala ([\d.,]+) px por (\S+)", cal)
            v = [float(g.replace(",", ".")) for g in m.groups()[:5]] if m else []
            e = await pg.evaluate("import('./js/analise.js').then((a) => [__va.axes.o.x, __va.axes.o.y, __va.axes.ang * 180 / Math.PI, __va.axes.ang, 1 / a.unitPerPx(), a.unidade()])")
            R.conferir(bool(m) and delim not in cal and abs(v[0] - e[0]) < 0.006 and abs(v[1] - e[1]) < 0.006 and abs(v[2] - e[2]) < 0.006 and abs(v[3] - e[3]) < 1e-6
                       and abs(v[4] - e[4]) < 1e-4 * max(1, e[4]) and m.group(6) == e[5], f"{fmt}: calibração com os valores da página ({cal})")
            dados = list(csv.reader(io.StringIO("\n".join(linhas_csv[5:])), delimiter=delim))
            yv = float(dados[1][2].replace(",", "."))
            R.conferir(len(dados) == 40 and abs(yv - y_cm(1 / 30)) < 0.05, f"{fmt}: 40 linhas e valores corretos (y₁ = {yv})")
            R.conferir(sv["filename"] == "exemplo_trajetoria.csv", f"{fmt}: nome do arquivo {sv['filename']}")
        # um objeto só, com a aceleração: a_{y} como no Tracker, em cm/s², e vazia nos dois primeiros pontos
        await pg.click("#expGrBtn"); await pg.click("#expGrLista input[data-g=ay]"); await pg.keyboard.press("Escape")
        R.conferir(await pg.inner_text("#expGrBtn") == "t, x, y, ay", f"o botão mostra o que vai ({await pg.inner_text('#expGrBtn')})")
        await pg.check("input[name=fmt][value=intl]")
        await pg.evaluate("window.__salvo = null")
        await pg.click("#exportCsv")
        await pg.wait_for_function("window.__salvo", timeout=5000)
        L = (await pg.evaluate("window.__salvo.data")).splitlines()
        d = [l.split(",") for l in L[5:]]
        ay = [float(r[3]) for r in d[2:-2]]
        R.conferir(L[1] == "unidades: t em s · x e y em cm · a_{y} em cm/s²" and L[4] == "t,x,y,a_{y}" and d[0][3] == "" and d[1][3] == "" and d[2][3] != "" and d[-1][3] == "",
                   f"um objeto com a_{{y}}: unidades, cabeçalho e células vazias nas pontas ({L[1]} | {L[4]})")
        q = await pg.evaluate("import('./js/dados.js').then((m) => m.rows(__va.objs[0]).filter((q) => Number.isFinite(q.ay)).map((q) => q.ay))")
        R.conferir(len(ay) == len(q) and max(abs(a - b) for a, b in zip(ay, q)) < 0.01, "os valores do CSV são os da tabela e do gráfico")
        await pg.click("#expGrBtn"); await pg.click("#expGrLista input[data-g=ay]"); await pg.keyboard.press("Escape")
        # todas as grandezas: as colunas na ordem do Tracker (cada direção logo depois do seu módulo)
        await pg.evaluate("__va.expGr = ['al', 'om', 'th', 'ta', 'tv', 'tr', 'a', 'ay', 'ax', 'v', 'vy', 'vx', 'r', 'y', 'x']")
        await pg.evaluate("window.__salvo = null")
        await pg.click("#exportCsv")
        await pg.wait_for_function("window.__salvo", timeout=5000)
        L = (await pg.evaluate("window.__salvo.data")).splitlines()
        R.conferir(L[4] == "t,x,y,r,θ_{r},v_{x},v_{y},v,θ_{v},a_{x},a_{y},a,θ_{a},θ,ω,α",
                   f"todas as grandezas: colunas na ordem do Tracker ({L[4]})")
        await pg.evaluate("__va.expGr = ['x', 'y']"); await pg.check("input[name=fmt][value=excel]")
        # gráfico como imagem (pedido do autor, 05/12/2026): PNG de 1920 × 1200, no tema claro, sem mudar o tema da tela
        await pg.evaluate("window.__salvo = null; __va.dl = { save: async (r) => { window.__salvo = r; return { status: 'saved' }; } }")
        tema = await pg.evaluate("document.documentElement.dataset.theme || ''")
        await pg.evaluate("import('./js/paineis.js').then((m) => m.renderPanels())")
        await pg.click("#exportGraf")
        await pg.wait_for_function("window.__salvo", timeout=5000)
        img = await pg.evaluate("""(async () => { const r = window.__salvo, b = await createImageBitmap(r.data), c = new OffscreenCanvas(b.width, b.height), g = c.getContext('2d');
          g.drawImage(b, 0, 0); const p = g.getImageData(5, b.height - 5, 1, 1).data;
          return { nome: r.filename, tipo: r.data.type, w: b.width, h: b.height, canto: [p[0], p[1], p[2]], tema: document.documentElement.dataset.theme || '' }; })()""")
        R.conferir(img["tipo"] == "image/png" and img["w"] == 1920 and img["h"] == 1200 and img["nome"] == f"exemplo_grafico_{await pg.evaluate('__va.plotVar')}.png"
                   and min(img["canto"]) > 230 and img["tema"] == tema,
                   f"Exportar gráfico: PNG de 1920 × 1200, fundo claro, e o tema da tela não muda ({img})")
        # imagem personalizada (etapa E3): várias grandezas, empilhadas ou um arquivo cada; eixo horizontal; objetos
        R.conferir((await pg.inner_text("#gfYBtn")).strip() == "como na tela: y" and (await pg.inner_text("#gfXBtn")).strip() == "como na tela: t"
                   and (await pg.inner_text("#gfObjBtn")).strip() == "como na tela" and await pg.evaluate("document.getElementById('gfModoF').hidden"),
                   "Imagem do gráfico: por padrão, tudo como na tela (y, t, os objetos do gráfico)")
        await pg.evaluate("document.getElementById('gfYBtn').scrollIntoView({ block: 'center' })")
        await pg.click("#gfYBtn")
        await pg.click("#gfYLista input[data-g=vy]"); await pg.click("#gfYLista input[data-g=ay]")
        await pg.keyboard.press("Escape")
        await pg.wait_for_function("document.getElementById('gfYLista').hidden", timeout=3000)
        R.conferir((await pg.inner_text("#gfYBtn")).strip() == "y, vy, ay" and await pg.evaluate("!document.getElementById('gfModoF').hidden")
                   and await pg.evaluate("document.querySelector('#gfModo [data-gfmodo=empilhados]').getAttribute('aria-pressed')") == "true",
                   "marcar vy e ay: o botão resume (y, vy, ay) e aparece empilhadas · um arquivo cada (empilhadas por padrão)")
        salvos = """(async () => { const out = []; for (const r of window.__salvos) { const b = await createImageBitmap(r.data); out.push([r.filename, b.width, b.height]); } return out; })()"""
        await pg.evaluate("window.__salvos = []; __va.dl = { save: async (r) => { window.__salvos.push(r); return { status: 'saved' }; } }")
        await pg.click("#exportGraf")
        await pg.wait_for_function("window.__salvos.length === 1", timeout=5000)
        R.conferir(await pg.evaluate(salvos) == [["exemplo_grafico_y-vy-ay.png", 1920, (26 + 3 * 230) * 3]],
                   f"empilhadas: uma imagem com os 3 gráficos, um sobre o outro ({await pg.evaluate(salvos)})")
        await pg.click("#gfModo [data-gfmodo=separados]")
        await pg.evaluate("window.__salvos = []")
        await pg.click("#exportGraf")
        await pg.wait_for_function("window.__salvos.length === 3", timeout=5000)
        await pg.wait_for_timeout(200)
        R.conferir(await pg.evaluate(salvos) == [[f"exemplo_grafico_{g}.png", 1920, 1200] for g in ("y", "vy", "ay")],
                   f"um arquivo cada: 3 imagens de 1920 × 1200 ({[s[0] for s in await pg.evaluate(salvos)]})")
        await pg.click("#gfXBtn"); await pg.click("#gfXLista [data-gfx=y]")
        await pg.click("#gfYBtn"); await pg.click("#gfYLista input[data-g=y]"); await pg.click("#gfYLista input[data-g=ay]")
        await pg.keyboard.press("Escape")
        await pg.wait_for_function("document.getElementById('gfYLista').hidden", timeout=3000)
        await pg.evaluate("window.__salvos = []")
        await pg.click("#exportGraf")
        await pg.wait_for_function("window.__salvos.length === 1", timeout=5000)
        R.conferir(await pg.evaluate(salvos) == [["exemplo_grafico_vy_y.png", 1920, 1200]] and (await pg.inner_text("#gfXBtn")).strip() == "y"
                   and await pg.evaluate("__va.plotX === 't' && __va.plotVar === 'y'"),
                   "só vy, com y no eixo horizontal: vy × y, sem mudar o gráfico da tela")
        await pg.click("#gfYBtn"); await pg.click("#gfYLista [data-gf-tela]"); await pg.keyboard.press("Escape")
        await pg.click("#gfXBtn"); await pg.click("#gfXLista [data-gf-tela]")
        R.conferir(await pg.evaluate("__va.gf.ys.length === 0 && __va.gf.x === ''") and (await pg.inner_text("#gfYBtn")).strip() == "como na tela: y",
                   "\"como na tela\" volta a seguir o gráfico da tela")
        await pg.click("#gfModo [data-gfmodo=empilhados]") if await pg.evaluate("!document.getElementById('gfModoF').hidden") else None
        await pg.evaluate("__va.gf = { ys: [], x: '', objs: null, modo: 'empilhados' }")

        print("play sincronizado com o gráfico, a tabela e a barra")
        # antes, o play só redesenhava o vídeo: o ponto do gráfico, a linha da tabela e a barra ficavam parados
        await pg.evaluate("""(() => { const A = window.__sinc = { n: 0, ruins: [], fim: false };
          const f = () => { if (A.fim) return; const S = __va;
            if (S.playing) {
              A.n++;
              const tr = document.querySelector('#table tr.cur'), temLinha = !!document.querySelector(`#table tr[data-i="${S.cur}"]`);
              const w = document.getElementById('tblWrap'), rw = w.getBoundingClientRect(), th = document.querySelector('#table thead').getBoundingClientRect().height;
              const avista = !tr || !w.clientHeight || (() => { const r = tr.getBoundingClientRect(); return r.top >= rw.top + th - 1 && r.bottom <= rw.bottom + 1; })();
              const barra = Math.abs(parseFloat(document.getElementById('fbar').style.getPropertyValue('--cur')) - S.cur / (S.frames.length - 1)) < 1e-6;
              if (S.graficoNoQuadro !== S.cur || (temLinha && (!tr || Number(tr.dataset.i) !== S.cur)) || !avista || !barra) A.ruins.push([S.cur, S.graficoNoQuadro, tr && tr.dataset.i, avista, barra]);
            }
            requestAnimationFrame(f); };
          requestAnimationFrame(f); })()""")
        await ir_para(pg, 0)
        await pg.evaluate("document.getElementById('tblWrap').scrollTop = 1e6")  # a tabela rolada até o fim: o play a traz de volta
        await pg.click("#bPlay")
        await pg.wait_for_timeout(1500)
        await pg.click("#bPlay")
        s = await pg.evaluate("(() => { window.__sinc.fim = true; return window.__sinc; })()")
        alt = await pg.evaluate("document.getElementById('tblWrap').clientHeight")
        R.conferir(s["n"] > 20 and not s["ruins"] and alt > 0,
                   f"no play, o ponto do gráfico, a linha destacada da tabela (à vista) e a barra seguem o quadro do vídeo ({s['n']} amostras" + (f"; fora: {s['ruins'][:3]}" if s["ruins"] else "") + ")")

        print("recuperação após recarregar")
        await pg.reload()
        await pg.wait_for_function("__va.frames.length === 120 && __va.low.has(0)", timeout=30000)
        R.conferir(await pg.evaluate("__va.marks.size") == 40, "os 40 pontos voltam ao reabrir o mesmo vídeo")
        await pg.click("[data-mode=marcar]")
        await pg.click("#clearMarks"); await pg.click("#clearMarks")
        R.conferir(await pg.evaluate("__va.marks.size") == 0, "Apagar todas as marcações (com confirmação em dois toques)")
        R.conferir(not erros, f"sem erros de JavaScript {erros[:3] if erros else ''}")
        await nav.close()
    R.encerrar()


if __name__ == "__main__":
    asyncio.run(main())
