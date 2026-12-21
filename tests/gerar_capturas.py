# SPDX-License-Identifier: AGPL-3.0-or-later
"""Gera as capturas de tela do manual do usuário (docs/img/manual/*.png): o aplicativo de verdade, no Chrome com tela
de celular deitado (915 × 412, como a maioria dos Android), com o vídeo de exemplo analisado (pontos marcados com a
posição exata da massa, a massa com valor, uma grandeza definida). Os números sobre algumas capturas (azul e amarelo da
identidade do manual) apontam as partes que o texto explica.

Refaça as capturas sempre que a interface mudar (decisão do autor, 21/12/2026: geradas por script, para não ficarem
desatualizadas).
Uso:  python tests/gerar_capturas.py
"""
import asyncio
import io
import sys
from pathlib import Path

from PIL import Image
from playwright.async_api import async_playwright

from helpers import abrir, tela, toque_cdp, verdade

DESTINO = Path(__file__).resolve().parent.parent / "docs" / "img" / "manual"
DEITADO = {"width": 915, "height": 412}

# os números sobre a captura: (seletor, número, canto do elemento onde fica: "ne", "no", "se", "so", "c", "n", "s",
# "l", "o")
ANOTAR = """(itens) => {
  document.querySelectorAll('.cap-anota').forEach((e) => e.remove());
  for (const [sel, n, onde] of itens) {
    const el = document.querySelector(sel); if (!el) throw new Error('sem ' + sel);
    const r = el.getBoundingClientRect(), d = document.createElement('div');
    d.className = 'cap-anota'; d.textContent = n;
    Object.assign(d.style, { position: 'fixed', zIndex: 99999, width: '22px', height: '22px', borderRadius: '50%',
      background: '#284b8c', color: '#fff', border: '2px solid #ffcc29', boxSizing: 'border-box',
      font: '700 12px/18px system-ui, sans-serif', textAlign: 'center', boxShadow: '0 1px 4px rgba(0,0,0,.45)',
      pointerEvents: 'none' });
    const x = { no: r.left, o: r.left - 13, so: r.left, n: r.left + r.width / 2, c: r.left + r.width / 2, s: r.left + r.width / 2,
      ne: r.right, l: r.right, se: r.right }[onde];
    const y = { no: r.top, n: r.top, ne: r.top, o: r.top + r.height / 2, c: r.top + r.height / 2, l: r.top + r.height / 2,
      so: r.bottom, s: r.bottom, se: r.bottom }[onde];
    d.style.left = Math.max(2, Math.min(innerWidth - 24, x - 11)) + 'px';
    d.style.top = Math.max(2, Math.min(innerHeight - 24, y - 11)) + 'px';
    document.body.append(d);
  }
}"""


async def foto(pg, nome, anotar=()):
    """Tira a captura (com os números, se houver) e a grava em PNG de paleta (a interface tem poucas cores)."""
    await pg.evaluate(ANOTAR, [list(a) for a in anotar])
    await pg.wait_for_timeout(250)
    png = await pg.screenshot()
    await pg.evaluate(ANOTAR, [])
    im = Image.open(io.BytesIO(png)).convert("RGB")
    im = im.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    DESTINO.mkdir(parents=True, exist_ok=True)
    im.save(DESTINO / f"{nome}.png", optimize=True)
    print(f"  {nome}.png  {(DESTINO / f'{nome}.png').stat().st_size // 1024} kB")


async def etapa(pg, e):
    """Vai a uma etapa da coluna da esquerda e espera o painel."""
    await pg.click(f"#etapas [data-etapa={e}]")
    await pg.wait_for_timeout(350)


async def rolar(pg, sel, bloco="start"):
    """Rola o painel até um elemento."""
    await pg.evaluate("([s, b]) => document.querySelector(s).scrollIntoView({ block: b })", [sel, bloco])
    await pg.wait_for_timeout(200)


async def quadro(pg, i):
    """Vai ao quadro i e espera a imagem."""
    await pg.evaluate("async (i) => { (await import('./js/navegacao.js')).show(i); }", i)
    await pg.wait_for_function("i => __va.cur === i && __va.low.has(i) && !__va.busy", arg=i, timeout=20000)
    await pg.wait_for_timeout(150)


async def preparar_analise(pg):
    """O vídeo de exemplo analisado: os 120 quadros marcados na posição exata, a massa A com 50 g ± 1 g, o parâmetro g
    e a energia mecânica E; salvo e recarregado, como o usuário encontra ao voltar."""
    pts = [verdade(360, 640, i) for i in range(120)]
    await pg.evaluate("""(pts) => { const o = __va.objs[0]; o.marks.clear(); pts.forEach(([x, y], i) => o.marks.set(i, { x, y }));
      o.massa = { val: '50', sig: '1' }; __va.massUnit = 'g';
      __va.defs = { params: [{ nome: 'g', valor: 980 }], funcs: [{ nome: 'E', expr: 'K + m*g*y', unid: 'erg' }] }; __va.ver++; }""", pts)
    await pg.evaluate("async () => { (await import('./js/analise.js')).persist(); }")
    await pg.reload()
    await pg.wait_for_function("window.__va && __va.frames.length === 120 && __va.low.has(0) && __va.objs[0].marks.size === 120", timeout=30000)
    await pg.wait_for_timeout(400)


async def main():
    async with async_playwright() as p:
        nav, ctx, pg, erros = await abrir(p, retrato=False)
        await pg.set_viewport_size(DEITADO)
        await pg.wait_for_function("document.body.classList.contains('paisagem')")
        await preparar_analise(pg)
        # o aplicativo abre em tela cheia; as capturas começam fora dela
        if await pg.evaluate("__va.telaCheia"):
            await pg.click("#btnTela"); await pg.wait_for_timeout(400)
        print("capturas")

        # visão geral: etapa Marcar, rastro completo
        await etapa(pg, "marcar")
        await pg.click("[data-rastro=completo]")
        await quadro(pg, 45)
        await rolar(pg, "section[data-etapa=marcar]")
        await foto(pg, "visao-geral", [("#etapas", 1, "l"), ("#pVideo", 2, "n"), ("#pGrafB", 3, "n"),
                                       ("#lPlay", 4, "n"), ("#fbar", 5, "n"), ("#lDesfazer", 6, "n"), ("#lP1", 7, "n"),
                                       ("#pObjBtn", 8, "s"), ("#pAbas .pseg", 9, "s"), ("#btnTela", 10, "s"), ("#menuBtn", 11, "s")])
        await pg.click("[data-rastro=curto]")

        # tela cheia, com a janela do gráfico
        await pg.click("#btnTela"); await pg.wait_for_timeout(500)
        await foto(pg, "tela-cheia", [("#pMini", 1, "n"), ("#pObjBtn", 2, "s"), ("#pPainelBtn", 3, "s"), ("#btnTela", 4, "s"),
                                      ("#menuBtn", 5, "s"), ("#etapas", 6, "l")])
        await pg.click("#btnTela"); await pg.wait_for_timeout(400)

        # passo Vídeo: intervalo de análise e taxa de gravação
        await etapa(pg, "intervalo")
        await quadro(pg, 0)
        await rolar(pg, "#blocoInt")
        await foto(pg, "intervalo", [(".fbar-alca.ini", 1, "s"), (".fbar-alca.fim", 2, "s"), ("#setStart", 3, "n")])

        # filtros e estrobo
        await pg.evaluate("(() => { const e = document.getElementById('every'); e.value = '5'; e.dispatchEvent(new Event('change')); })()")
        await rolar(pg, "#blocoFiltros")
        await pg.click("[data-filtro=estrobo]")
        await pg.click("[data-estrobo=estrobo]")
        await pg.evaluate("async () => { window.__est = await import('./js/video/estrobo.js'); }")
        await pg.wait_for_function("__est.estroboPronto()", timeout=30000)
        await quadro(pg, 75)
        await rolar(pg, "#blocoFiltros")
        await foto(pg, "filtros", [("#filtroChips", 1, "no"), ("#filtroEstrobo .seg", 2, "no")])
        await pg.click("#filtrosDesl")
        await pg.evaluate("(() => { const e = document.getElementById('every'); e.value = '1'; e.dispatchEvent(new Event('change')); })()")

        # medidas: escala com a lupa (arrastando a ponta de cima), fita métrica e transferidor
        await etapa(pg, "escala")
        await quadro(pg, 30)
        p1 = await pg.evaluate("[__va.scale.p1.x, __va.scale.p1.y]")
        x, y = await tela(pg, *p1)
        cdp = await ctx.new_cdp_session(pg)
        await toque_cdp(cdp, "touchStart", [(x, y)])
        for k in range(1, 6):
            await toque_cdp(cdp, "touchMove", [(x + k * 0.4, y + k * 0.6)])
            await pg.wait_for_timeout(30)
        await pg.wait_for_timeout(250)
        await foto(pg, "escala-lupa", [("#lupa", 1, "ne")])
        await toque_cdp(cdp, "touchEnd", [])
        await pg.evaluate("([x, y]) => { __va.scale.p1 = { x, y }; }", p1)  # a ponta volta ao lugar exato
        await pg.evaluate("async () => { (await import('./js/analise.js')).persist(); (await import('./js/desenho.js')).render(); }")
        await pg.click("#addFita"); await pg.click("#addTransf")
        await rolar(pg, "#medList", "end")
        await foto(pg, "medidas", [("#addFita", 1, "n"), ("#medList", 2, "no")])
        for _ in range(2):  # exclui as duas (dois toques em cada ✕)
            b = "#medList [data-meddel]"
            await pg.click(b); await pg.click(b)

        # eixos
        await etapa(pg, "eixos")
        await foto(pg, "eixos", [("#axAng", 1, "o"), ("#angSeg", 2, "o")])

        # definir: massa e grandeza definida
        await etapa(pg, "massas")
        await rolar(pg, "#defs")
        await foto(pg, "definir", [("#defParams", 1, "no"), ("#defFuncs", 2, "no")])

        # marcar: mira no quadro seguinte ao último marcado
        await pg.evaluate("(() => { const o = __va.objs[0]; for (let i = 40; i < 120; i++) o.marks.delete(i); __va.ver++; })()")
        await etapa(pg, "marcar")
        await quadro(pg, 40)
        if not await pg.evaluate("document.getElementById('marcaMassa').checked"):
            await pg.click("#marcaMassa")
        await pg.evaluate("""async (p) => { __va.cross = { x: p[0], y: p[1] };
          (await import('./js/paineis.js')).renderPanels(); (await import('./js/desenho.js')).render(); }""", list(verdade(360, 640, 40)))
        await rolar(pg, "section[data-etapa=marcar]")
        await foto(pg, "marcar", [(".marca-massa", 1, "o"), ("#bMark", 2, "n"), ("#bTrack", 3, "s"), ("#bDel", 4, "s")])
        await rolar(pg, "#trR", "center")
        await foto(pg, "rastreamento", [("#trR", 1, "no"), ("#trThr", 2, "o")])
        await pg.reload()
        await pg.wait_for_function("window.__va && __va.frames.length === 120 && __va.low.has(0) && __va.objs[0].marks.size === 120", timeout=30000)
        if await pg.evaluate("__va.telaCheia"):
            await pg.click("#btnTela"); await pg.wait_for_timeout(400)

        # vetores
        await etapa(pg, "marcar")
        await pg.click("[data-vet=v]"); await pg.click("[data-vet=a]")
        await pg.select_option("#vetEv", "3"); await pg.select_option("#vetEa", "12")
        await quadro(pg, 54)
        await rolar(pg, "#vetSeg", "center")
        await foto(pg, "vetores", [("#vetSeg", 1, "o")])
        await pg.click("[data-vet=v]"); await pg.click("[data-vet=a]")

        # dados: gráfico da velocidade e tabela
        await etapa(pg, "dados")
        await pg.click("#famBtn"); await pg.click("#famLista [data-fam=vel]")
        await pg.wait_for_timeout(300)
        await foto(pg, "dados", [("#famBtn", 1, "s"), ("#plotComp", 2, "s"), ("#cmpBtn", 3, "s"), ("#eixoX", 4, "n"),
                                 ("#colBtn", 5, "o")])
        await pg.click("#famBtn"); await pg.click("#famLista [data-fam=pos]")
        await pg.click("#pAbas [data-aba=param]")
        await rolar(pg, "#expSel")
        await foto(pg, "exportar", [("#expGrBtn", 1, "o"), ("#expObjBtn", 2, "o"), ("#algSel", 3, "o")])

        # menu ≡
        await pg.click("#menuBtn"); await pg.wait_for_timeout(500)
        await foto(pg, "menu")
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(300)
        if await pg.evaluate("!document.getElementById('gaveta').inert"):
            await pg.click("#gavetaFecha"); await pg.wait_for_timeout(300)

        # tema escuro
        await pg.emulate_media(color_scheme="dark")
        await etapa(pg, "marcar")
        await quadro(pg, 45)
        await pg.evaluate("document.getElementById('pConteudo').scrollTop = 0")
        await foto(pg, "tema-escuro")
        await pg.emulate_media(color_scheme="light")

        if erros:
            print("erros na página:", erros)
        await nav.close()


asyncio.run(main())
