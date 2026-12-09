# SPDX-License-Identifier: AGPL-3.0-or-later
"""Desfazer e refazer (fase 2 das ferramentas do Tracker que faltam, 08/12/2026): marcar e apagar um ponto (o vídeo
vai ao quadro), uma ação nova limpa o refazer, digitar num campo é um passo só (fecha na saída do campo), eixos, criar
e excluir uma massa (volta com os pontos), uma grandeza definida, a taxa de gravação, um rastreamento inteiro como um
passo só (com os botões desativados enquanto ele roda), as escolhas de exibição fora do histórico, o limite de 50
passos, o histórico zerado ao abrir outro vídeo e os botões ↶ ↷ na barra de quadros, deitado.

Usa o vídeo de exemplo (massa A de 250 g e escala de 30 cm já definidas).
Uso:  python tests/test_historico.py
"""
import asyncio

from playwright.async_api import async_playwright

from helpers import Resultado, abrir, abrir_video

DESF = "document.getElementById('lDesfazer')"
REF = "document.getElementById('lRefazer')"


async def estado(pg):
    return await pg.evaluate(f"[{DESF}.disabled, {REF}.disabled]")


async def desfazer(pg):
    await pg.evaluate(f"{DESF}.click()")
    return await pg.inner_text("#toast")


async def refazer(pg):
    await pg.evaluate(f"{REF}.click()")
    return await pg.inner_text("#toast")


async def marcar(pg, q, x, y):
    """Marca a massa ativa no quadro q, pelo botão Marcar ponto (que salva e avança um quadro)."""
    await pg.evaluate("""async ([q, x, y]) => { const n = await import('./js/navegacao.js'); await n.show(q);
      __va.cross = { x, y }; __va.marcaMassa = true; (await import('./js/ferramentas.js')).markPoint(); }""", [q, x, y])


async def main():
    R = Resultado()
    async with async_playwright() as p:
        nav, ctx, pg, erros = await abrir(p)
        R.conferir(await estado(pg) == [True, True], "vídeo aberto: sem histórico, ↶ e ↷ desativados")

        print("pontos")
        await marcar(pg, 5, 100, 120)
        await marcar(pg, 6, 104, 120)
        R.conferir(await estado(pg) == [False, True] and await pg.evaluate("__va.cur") == 7, "dois pontos marcados: ↶ ativo (o Marcar ponto avançou ao quadro 7)")
        t = await desfazer(pg)
        R.conferir(t == "Desfeito: ponto da massa A no quadro 6" and await pg.evaluate("!__va.objs[0].marks.has(6) && __va.objs[0].marks.has(5)")
                   and await pg.evaluate("__va.cur") == 6, f"↶ tira o último ponto e o vídeo vai ao quadro dele ({t})")
        t = await refazer(pg)
        R.conferir(t == "Refeito: ponto da massa A no quadro 6" and await pg.evaluate("__va.objs[0].marks.get(6)?.x") == 104, f"↷ devolve o ponto ({t})")
        await desfazer(pg)
        await pg.evaluate("__va.cur = 6; (async () => { const f = await import('./js/ferramentas.js'); })()")
        await marcar(pg, 8, 130, 120)
        R.conferir(await estado(pg) == [False, True], "uma ação nova depois do ↶ limpa o refazer")
        await pg.evaluate("async () => { const n = await import('./js/navegacao.js'); await n.show(8); __va.marcaMassa = true; (await import('./js/ferramentas.js')).deletePoint(); }")
        t = await desfazer(pg)
        R.conferir("ponto da massa A no quadro 8" in t and await pg.evaluate("__va.objs[0].marks.has(8)"), f"apagar também se desfaz ({t})")

        print("campos")
        antes = await pg.evaluate("__va.scale.len")
        await pg.evaluate("document.querySelector('section[data-etapa=escala]').scrollIntoView()")
        await pg.click("#scaleLen")
        await pg.fill("#scaleLen", "")
        await pg.keyboard.type("45", delay=400)
        R.conferir(await pg.evaluate("__va.scale.len") == "45", "digitando a escala: o valor já vale")
        await pg.evaluate("document.activeElement.blur()")
        await pg.wait_for_timeout(50)
        t = await desfazer(pg)
        R.conferir(t == "Desfeito: escala" and await pg.evaluate("__va.scale.len") == antes and await pg.input_value("#scaleLen") == antes,
                   f"digitar \"45\" devagar é um passo só, que volta a {antes} ({t})")
        await refazer(pg)
        await pg.evaluate("async () => { __va.axes = { o: { x: 200, y: 300 }, ang: 0.3 }; (await import('./js/analise.js')).persist(); }")
        t = await desfazer(pg)
        R.conferir(t == "Desfeito: eixos" and await pg.evaluate("__va.axes.o.x") != 200, f"eixos ({t})")

        print("massas")
        await pg.evaluate("document.getElementById('addMass').click()")
        R.conferir(await pg.evaluate("__va.objs.some((o) => o.nome === 'massa B') && __va.objs[__va.ativo].nome === 'massa B'"), "+ massa cria a massa B, ativa")
        await marcar(pg, 10, 200, 200)
        await pg.evaluate("document.getElementById('delMassa').click(); document.getElementById('delMassa').click()")
        R.conferir(await pg.evaluate("!__va.objs.some((o) => o.nome === 'massa B')"), "massa B excluída (dois toques)")
        t = await desfazer(pg)
        R.conferir(t == "Desfeito: massa B" and await pg.evaluate("__va.objs.find((o) => o.nome === 'massa B')?.marks.get(10)?.x") == 200,
                   f"↶ devolve a massa B com o ponto dela ({t})")
        t = await desfazer(pg)
        R.conferir(t == "Desfeito: ponto da massa B no quadro 10" and await pg.evaluate("__va.cur") == 10, f"↶ de novo: o ponto da B ({t})")
        t = await desfazer(pg)
        R.conferir(t == "Desfeito: massa B" and await pg.evaluate("!__va.objs.some((o) => o.nome === 'massa B') && __va.objs[__va.ativo].nome === 'massa A'"),
                   f"↶ de novo: a criação da B, e a ativa volta a ser a A ({t})")

        print("definir e tempo")
        await pg.evaluate("document.getElementById('defParamAdd').click()")
        await pg.evaluate("document.activeElement.blur()")
        await pg.wait_for_timeout(50)
        t = await desfazer(pg)
        R.conferir(t == "Desfeito: grandezas definidas" and await pg.evaluate("__va.defs.params.length") == 0, f"+ parâmetro se desfaz ({t})")
        await pg.fill("#fpsIn", "240")
        await pg.evaluate("document.activeElement.blur()")
        await pg.wait_for_timeout(50)
        t = await desfazer(pg)
        R.conferir(t == "Desfeito: taxa de gravação e tempo inicial" and await pg.evaluate("__va.tempo.fps") == 0 and await pg.input_value("#fpsIn") == "",
                   f"a taxa de gravação ({t})")

        print("exibição fora do histórico")
        n = await pg.evaluate("""async () => { const H = await import('./js/historico.js'); H.iniciarHistorico();
          __va.plotVar = 'vx'; __va.colunas = ['vx']; __va.rastro = 'completo'; __va.angUnit = 'rad';
          (await import('./js/analise.js')).persist(); return document.getElementById('lDesfazer').disabled; }""")
        R.conferir(n, "trocar o gráfico, as colunas, o rastro e a unidade dos ângulos não cria passo")

        print("rastreamento")
        r = await pg.evaluate("""async () => { const a = await import('./js/analise.js'), H = await import('./js/historico.js');
          __va.tracking = true; H.atualizarBotoes(); const durante = document.getElementById('lDesfazer').disabled;
          for (let q = 20; q < 45; q++) { __va.objs[0].marks.set(q, { x: q, y: 50 }); a.persist(); }
          __va.tracking = false; a.persist(); return durante; }""")
        t = await desfazer(pg)
        R.conferir(r and t == "Desfeito: 25 pontos da massa A" and await pg.evaluate("![...__va.objs[0].marks.keys()].some((q) => q >= 20 && q < 45)"),
                   f"um rastreamento inteiro é um passo só, e os botões ficam desativados enquanto ele roda ({t})")

        print("limite")
        await pg.evaluate("""async () => { const a = await import('./js/analise.js'), H = await import('./js/historico.js'); H.iniciarHistorico();
          for (let q = 50; q < 110; q++) { __va.objs[0].marks.set(q, { x: q, y: 60 }); a.persist(); } }""")
        k = await pg.evaluate(f"(() => {{ let k = 0; while (!{DESF}.disabled && k < 100) {{ {DESF}.click(); k++; }} return k; }})()")
        R.conferir(k == 50 and await pg.evaluate("__va.objs[0].marks.has(59) && !__va.objs[0].marks.has(60)"), f"60 ações: só as 50 últimas se desfazem ({k})")
        k = await pg.evaluate(f"(() => {{ let k = 0; while (!{REF}.disabled && k < 100) {{ {REF}.click(); k++; }} return k; }})()")
        R.conferir(k == 50 and await pg.evaluate("__va.objs[0].marks.has(109)"), "e as 50 se refazem")

        print("outro vídeo")
        if await abrir_video(pg, "base30.mp4"):
            R.conferir(await estado(pg) == [True, True], "abrir outro vídeo zera o histórico")
        R.conferir(not erros, "sem erros de JavaScript " + "; ".join(erros[:3]))
        await nav.close()

        print("deitado")
        nav, ctx, pg, erros = await abrir(p, retrato=False)
        await pg.set_viewport_size({"width": 915, "height": 412})
        await pg.wait_for_timeout(300)
        caixas = await pg.evaluate("""['lDesfazer', 'lRefazer', 'lM1', 'lP1', 'fbar'].map((id) => { const r = document.getElementById(id).getBoundingClientRect();
          return [r.left, r.right, r.width, r.height]; })""")
        (d0, d1, dw, dh), (r0, r1, rw, rh), (m0, *_), _, (f0, f1, fw, _) = caixas
        R.conferir(dw >= 40 and dh >= 40 and d1 <= r0 and r1 <= m0 and fw > 250, f"↶ e ↷ na barra de quadros, antes do −1, sem tirar a barra de quadros ({caixas})")
        await marcar(pg, 3, 100, 100)
        await pg.click("#lDesfazer")
        R.conferir(await pg.evaluate("!__va.objs[0].marks.has(3)") and await estado(pg) == [True, False], "o toque no ↶ desfaz; ↷ fica ativo")
        R.conferir(not erros, "deitado, sem erros de JavaScript " + "; ".join(erros[:3]))
        await nav.close()
    R.encerrar()


if __name__ == "__main__":
    asyncio.run(main())
