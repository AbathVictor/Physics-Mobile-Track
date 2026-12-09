# SPDX-License-Identifier: AGPL-3.0-or-later
"""Taxa de gravação e tempo inicial (fase 1 das ferramentas do Tracker, 08/12/2026; como o Clip Settings do Tracker):
no passo Vídeo, a taxa de gravação informada pelo usuário (câmera lenta) muda o Δt de todos os quadros, e com ele o
tempo, a velocidade e o resumo do intervalo; o tempo no quadro de início desloca t e continua valendo para cada quadro
quando o início muda; texto inválido avisa e não muda nada; tudo vai no salvamento; "Usar o tempo do arquivo" volta ao
padrão. Num vídeo com a taxa de captura do Android nos metadados (camlenta.mp4: 240 q/s gravado, 30 q/s no arquivo),
o aviso de câmera lenta aparece, e o botão dele aplica a taxa; num vídeo sem ela, não aparece.

Uso:  python tests/test_tempo.py   (antes, python tests/gerar_videos.py, para o camlenta.mp4)
"""
import asyncio

from playwright.async_api import async_playwright

from helpers import Resultado, abrir, abrir_video, ir_para

TEMPO = "(i) => import('./js/analise.js').then((a) => a.tempo(i))"
LINHAS = "import('./js/dados.js').then((d) => d.rows(__va.objs[0]))"


async def main():
    R = Resultado()
    async with async_playwright() as p:
        nav, ctx, pg, erros = await abrir(p)
        # massa A em movimento uniforme: 4 px por quadro
        await pg.evaluate("""(() => { const o = __va.objs[0]; o.marks.clear();
          for (let i = 0; i < 60; i++) o.marks.set(i, { x: 60 + 4 * i, y: 300 }); __va.ver++; })()""")
        await pg.evaluate("import('./js/paineis.js').then((m) => m.renderPanels())")

        print("padrão: o tempo do arquivo")
        t30 = await pg.evaluate(TEMPO, 30)
        vx0 = (await pg.evaluate(LINHAS))[10]["vx"]
        R.conferir(abs(t30 - 1.0) < 1e-6 and await pg.input_value("#fpsIn") == "" and await pg.get_attribute("#fpsIn", "placeholder") == "arquivo: 30",
                   f"sem taxa informada: t no quadro 30 = 1 s (vídeo de 30 q/s), o campo vazio com a taxa do arquivo de sugestão ({t30})")
        R.conferir(await pg.evaluate("document.getElementById('tempoArq').disabled") and await pg.evaluate("document.getElementById('camLenta').hidden"),
                   "no padrão, \"Usar o tempo do arquivo\" desativado e sem aviso de câmera lenta (o exemplo não tem a marca)")

        print("taxa de gravação")
        await pg.fill("#fpsIn", "240")
        t30 = await pg.evaluate(TEMPO, 30)
        vx = (await pg.evaluate(LINHAS))[10]["vx"]
        kv = await pg.inner_text("#kvInt")
        R.conferir(abs(t30 - 0.125) < 1e-9 and await pg.evaluate("__va.tempo.fps") == 240, f"taxa 240: t no quadro 30 = 0,125 s ({t30})")
        R.conferir(abs(vx / vx0 - 8) < 1e-6, f"a velocidade fica 8 vezes maior ({vx0:.4g} → {vx:.4g})")
        R.conferir("4,167 ms (taxa de gravação informada)" in kv and "0,496 s · 120 quadros" in kv, "o resumo do intervalo: Δt de 4,167 ms e a duração do evento gravado (119 × Δt = 0,496 s)")
        R.conferir("240 quadros/s" in await pg.inner_text("#stInt"), "o selo do intervalo lembra a taxa em uso")
        await pg.fill("#fpsIn", "29,97")
        R.conferir(abs(await pg.evaluate("__va.tempo.fps") - 29.97) < 1e-12, "vírgula decimal: 29,97")
        await pg.fill("#fpsIn", "0")
        R.conferir(abs(await pg.evaluate("__va.tempo.fps") - 29.97) < 1e-12 and await pg.evaluate("document.getElementById('fpsIn').classList.contains('bad')")
                   and "quadros por segundo" in await pg.inner_text("#tempoMsg"), "taxa 0: avisa e não muda")
        await pg.fill("#fpsIn", "abc")
        await pg.evaluate("document.getElementById('fpsIn').blur()")
        R.conferir(await pg.input_value("#fpsIn") == "29,97" and not await pg.inner_text("#tempoMsg"), "sair do campo com texto inválido: volta a taxa em uso, sem aviso")
        await pg.fill("#fpsIn", "240")

        print("tempo no quadro de início")
        await pg.fill("#t0In", "2")
        R.conferir(abs(await pg.evaluate(TEMPO, 0) - 2) < 1e-12 and abs(await pg.evaluate(TEMPO, 24) - 2.1) < 1e-12, "t0 = 2 s: t = 2 no início e 2,1 s 24 quadros depois (240 q/s)")
        await ir_para(pg, 24)
        await pg.click("#setStart")
        R.conferir(abs(await pg.evaluate(TEMPO, 24) - 2.1) < 1e-12 and await pg.input_value("#t0In") == "2,1",
                   "mudar o início não muda o tempo de nenhum quadro; o campo mostra o tempo no início novo (2,1 s)")
        R.conferir("t = 2,100 s aqui" in await pg.inner_text("#toast"), "o aviso do início diz o tempo ali")
        await pg.fill("#fpsIn", "120")
        R.conferir(abs(await pg.evaluate(TEMPO, 24) - 2.1) < 1e-12 and abs(await pg.evaluate(TEMPO, 36) - 2.2) < 1e-12,
                   "mudar a taxa mantém o tempo no quadro de início (como no Tracker)")
        await pg.fill("#t0In", "")
        await pg.click("#t0In + [data-sinal]")
        R.conferir(await pg.input_value("#t0In") == "-" and not await pg.inner_text("#tempoMsg") and abs(await pg.evaluate(TEMPO, 24)) < 1e-12,
                   "± num campo vazio: só o \"-\", sem aviso (vazio é o padrão, t = 0 no início)")
        await pg.keyboard.type("1,5")
        R.conferir(abs(await pg.evaluate(TEMPO, 24) + 1.5) < 1e-12, "escrito depois do ±: −1,5 s no início")

        print("salvamento")
        await pg.wait_for_timeout(500)
        await pg.reload()
        await pg.wait_for_function("window.__va && __va.frames.length === 120 && __va.low.has(__va.start)", timeout=30000)
        R.conferir(await pg.evaluate("__va.tempo.fps") == 120 and abs(await pg.evaluate(TEMPO, 24) + 1.5) < 1e-12 and await pg.input_value("#fpsIn") == "120",
                   "ao recarregar, a taxa e o tempo inicial voltam")
        await pg.click("#tempoArq")
        R.conferir(await pg.evaluate("__va.tempo.fps === 0 && __va.tempo.t0 === null") and abs(await pg.evaluate(TEMPO, 54) - 1.0) < 1e-6
                   and await pg.input_value("#fpsIn") == "" and await pg.input_value("#t0In") == "",
                   "\"Usar o tempo do arquivo\": volta ao padrão (t = 0 no início, Δt do arquivo)")

        print("câmera lenta")
        if await abrir_video(pg, "camlenta.mp4"):
            txt = await pg.inner_text("#camLenta")
            R.conferir(await pg.evaluate("__va.capFps") == 240 and await pg.evaluate("!document.getElementById('camLenta').hidden")
                       and "240 quadros/s" in txt and "tocar a 30" in txt, f"camlenta.mp4: o aviso de câmera lenta ({txt.strip()})")
            R.conferir(await pg.evaluate("__va.tempo.fps") == 0, "o aviso não aplica a taxa sozinho")
            await pg.click("#camLentaUsar")
            R.conferir(await pg.evaluate("__va.tempo.fps") == 240 and await pg.evaluate("document.getElementById('camLenta').hidden")
                       and abs(await pg.evaluate(TEMPO, 30) - 0.125) < 1e-9, "o botão do aviso aplica 240 q/s, e o aviso some")
            diag = await pg.evaluate("import('./js/diagnostico.js').then((d) => d.diagPairs().find((l) => l[0] === 'gravação')?.[1])")
            R.conferir(diag == "240,00 quadros/s no arquivo (câmera do Android) · em uso: 240,00 quadros/s", f"diagnóstico: {diag}")
            await abrir_video(pg, "base30.mp4")
            R.conferir(await pg.evaluate("__va.capFps") == 0 and await pg.evaluate("document.getElementById('camLenta').hidden") and await pg.evaluate("__va.tempo.fps") == 0,
                       "outro vídeo, sem a marca: sem aviso e com o tempo do arquivo")
        else:
            R.conferir(False, "camlenta.mp4 não abriu (rode python tests/gerar_videos.py)")

        R.conferir(not erros, "sem erros de JavaScript " + "; ".join(erros[:3]))
        await nav.close()
    R.encerrar()


if __name__ == "__main__":
    asyncio.run(main())
