# SPDX-License-Identifier: AGPL-3.0-or-later
"""Saída (fase 11, 20/12/2026): algarismos significativos da tabela (o maior valor de cada coluna com os algarismos
escolhidos, os outros com as mesmas casas; salvo com o vídeo; o CSV fica sempre no automático, 21/12/2026), a imagem do quadro atual com as marcas (PNG na
resolução do vídeo, pelo compartilhar do celular ou salva; com os filtros; igual em qualquer ferramenta, sem a mira) e
o vídeo com as marcas (MP4 H.264 do intervalo de análise com o passo "a cada": reaberto no próprio aplicativo, os
quadros certos, na ordem, já girados e com a duração do original; o índice antes dos dados; as marcas no lugar;
cancelar no meio; com o estrobo ligado).

Usa o vídeo de exemplo e os vídeos de teste (rot90.mp4, long720.mp4): rode antes  python tests/gerar_videos.py
Uso:  python tests/test_saida.py
"""
import asyncio
import base64
import re
import struct
import tempfile
from pathlib import Path

from playwright.async_api import async_playwright

from helpers import Resultado, abrir, abrir_video, ir_para, numero_do_quadro, verdade

# troca o salvar (download) e o compartilhar do aplicativo por versões que guardam o arquivo numa lista da página
CAPTURA = """(modo) => {
  window.__salvos = []; window.__compart = [];
  const guardar = async (lista, f, nome) => { const b = typeof f === 'string' ? new TextEncoder().encode(f) : new Uint8Array(await f.arrayBuffer()); let s = '';
    for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
    lista.push({ nome: nome || f.name, tipo: f.type || 'text', b64: btoa(s) }); };
  __va.dl = { save: async ({ filename, data }) => { await guardar(__salvos, data, filename); return { status: 'saved' }; } };
  navigator.canShare = () => modo !== 'sem';
  navigator.share = async ({ files }) => { if (modo === 'recusa') { const e = new Error('sem toque'); e.name = 'NotAllowedError'; throw e; }
    await guardar(__compart, files[0]); };
}"""
# pixels de um PNG (base64) nos pontos pedidos
PIXELS_PNG = """async ([b64, pts]) => { const b = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const im = await createImageBitmap(new Blob([b], { type: 'image/png' })), oc = new OffscreenCanvas(im.width, im.height), g = oc.getContext('2d');
  g.drawImage(im, 0, 0); return [im.width, im.height, pts.map(([x, y]) => Array.from(g.getImageData(Math.round(x), Math.round(y), 1, 1).data))]; }"""
# todos os pixels de um PNG, numa string (para comparar duas imagens)
TODOS_PNG = """async (b64) => { const b = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const im = await createImageBitmap(new Blob([b], { type: 'image/png' })), oc = new OffscreenCanvas(im.width, im.height), g = oc.getContext('2d');
  g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, im.width, im.height).data; let h = 0; for (let i = 0; i < d.length; i++) h = (h * 31 + d[i]) >>> 0; return h + ':' + d.length; }"""
VEU_FIM = "() => !document.getElementById('saidaVeu').hidden && document.getElementById('saidaFechar').textContent === 'Fechar'"
VEU_FECHADO = "() => document.getElementById('saidaVeu').hidden && !__va.passada"


def cor_rgb(c):
    c = c.lstrip("#")
    return [int(c[i:i + 2], 16) for i in (0, 2, 4)]


def perto(a, b, tol):
    return all(abs(x - y) <= tol for x, y in zip(a, b))


def caixas(dados):
    """Tipos das caixas do primeiro nível de um MP4, em ordem."""
    i, r = 0, []
    while i + 8 <= len(dados):
        n, t = struct.unpack(">I4s", dados[i:i + 8])
        r.append(t.decode("latin-1"))
        if n < 8:
            break
        i += n
    return r


async def main():
    R = Resultado()
    pasta = Path(tempfile.mkdtemp(prefix="va_saida_"))
    async with async_playwright() as p:
        nav, ctx, pg, erros = await abrir(p)

        print("algarismos significativos")
        await pg.evaluate("""(() => { const o = __va.objs[0]; o.marks.clear();
          for (let i = 0; i <= 30; i++) o.marks.set(i, { x: 100 + 3.7 * i, y: 523.4567 - 11.3 * i + 0.21 * i * i }); __va.ver++; })()""")
        await pg.evaluate("async () => { (await import('./js/dados.js')).renderData(); }")
        COL = "c => [...document.querySelectorAll(`#table tbody td[data-c=${c}]`)].map((t) => t.textContent).filter(Boolean)"
        auto = await pg.evaluate(COL, "y")
        R.conferir(await pg.evaluate("document.getElementById('algSel').value") == "0" and len(auto) == 31, f"no automático, como antes ({auto[:2]})")

        def sig_do_maior(vals):
            nums = [(abs(float(v.replace(",", ".").replace("−", "-"))), v) for v in vals]
            m = max(nums)[1].replace("−", "").replace("-", "").replace(",", "").lstrip("0")
            return len(m)

        def casas(vals):
            return {len(v.split(",")[1]) if "," in v else 0 for v in vals}

        for n in (3, 5, 2):
            await pg.select_option("#algSel", str(n))
            ys, vx = await pg.evaluate(COL, "y"), None
            R.conferir(sig_do_maior(ys) == n and len(casas(ys)) == 1, f"{n} algarismos: o maior y com {n}, todos com as mesmas casas ({ys[0]}, {max(ys, key=lambda v: float(v.replace(',', '.').replace('−', '-')))})")
        async def csv_y():
            await pg.evaluate(CAPTURA, "sem")
            await pg.evaluate("async () => { await (await import('./js/dados.js')).exportarCsv('excel'); }")
            csv = base64.b64decode((await pg.evaluate("__salvos[0].b64"))).decode("utf-8-sig").splitlines()
            cab = next((i for i, l in enumerate(csv) if l.startswith("t;") or l.startswith("t (")), None)
            linhas = [l.split(";") for l in csv if re.match(r"^\d", l)]
            icol = csv[cab].split(";").index(next(c for c in csv[cab].split(";") if c.startswith("y"))) if cab is not None else None
            return csv, ([l[icol] for l in linhas] if icol is not None else [])

        await pg.select_option("#algSel", "2")
        csv2, ycsv = await csv_y()
        await pg.select_option("#algSel", "4")
        await pg.reload()
        await pg.wait_for_function("window.__va && __va.frames.length === 120 && __va.low.has(0)", timeout=30000)
        v = await pg.evaluate("[document.getElementById('algSel').value, __va.algs]")
        R.conferir(v == ["4", 4], f"a escolha vai no salvamento do vídeo ({v})")
        await pg.select_option("#algSel", "0")
        csv0, _ = await csv_y()
        R.conferir(len(ycsv) == 31 and csv2 == csv0 and sig_do_maior(ycsv) > 2,
                   f"o CSV fica no automático, com todas as casas, qualquer que seja a escolha da tabela ({ycsv[:2]})")

        print("imagem do quadro")
        await ir_para(pg, 40)
        cor = cor_rgb(await pg.evaluate("__va.objs[0].cor"))
        await pg.evaluate("(() => { const o = __va.objs[0]; o.marks.clear(); o.marks.set(40, { x: 120, y: 300 }); __va.ver++; })()")
        await pg.evaluate(CAPTURA, "ok")
        await pg.click("#exportImg")
        await pg.wait_for_function("() => __compart.length === 1", timeout=20000)
        await pg.wait_for_function(VEU_FECHADO, timeout=5000)
        im = await pg.evaluate("__compart[0]")
        ref = await pg.evaluate("document.getElementById('cv').getBoundingClientRect().width")
        u = 360 / ref
        w, h, px = await pg.evaluate(PIXELS_PNG, [im["b64"], [[120 + 7 * u, 300], [120, 300 - 7 * u]]])
        R.conferir(im["tipo"] == "image/png" and im["nome"] == "exemplo_quadro40.png" and (w, h) == (360, 640), f"PNG do quadro 40 na resolução do vídeo, pelo compartilhar ({im['nome']}, {w} × {h})")
        R.conferir(all(perto(q[:3], cor, 40) for q in px), f"a marca no lugar do ponto, na cor da massa ({px}, {cor})")
        R.conferir(await pg.evaluate("__va.cur === 40 && __va.mode === 'nav' && !__va.passada"), "o aplicativo volta como estava")
        # na ferramenta Marcar, com a mira: a mesma imagem (sem a mira, com o rastro, como em Navegar)
        await pg.evaluate("(() => { __va.mode = 'marcar'; __va.cross = { x: 200, y: 200 }; })()")
        await pg.click("#exportImg")
        await pg.wait_for_function("() => __compart.length === 2", timeout=20000)
        a, b = await pg.evaluate(TODOS_PNG, im["b64"]), await pg.evaluate(TODOS_PNG, await pg.evaluate("__compart[1].b64"))
        R.conferir(a == b, "em Marcar, com a mira, a imagem é a mesma de Navegar")
        await pg.evaluate("(() => { __va.mode = 'nav'; __va.cross = null; })()")
        # com o negativo ligado
        await pg.evaluate("async () => { __va.filtros.negativo = true; }")
        await pg.click("#exportImg")
        await pg.wait_for_function("() => __compart.length === 3", timeout=20000)
        pts = [[30, 40], [330, 60], [300, 600]]
        _, _, s0 = await pg.evaluate(PIXELS_PNG, [im["b64"], pts])
        _, _, s1 = await pg.evaluate(PIXELS_PNG, [await pg.evaluate("__compart[2].b64"), pts])
        R.conferir(all(perto([255 - c for c in a[:3]], b[:3], 3) for a, b in zip(s0, s1)), f"com os filtros ligados (negativo: {s0[0][:3]} → {s1[0][:3]})")
        await pg.evaluate("async () => { __va.filtros.negativo = false; }")
        # sem o compartilhar: salva direto
        await pg.evaluate(CAPTURA, "sem")
        await pg.click("#exportImg")
        await pg.wait_for_function("() => __salvos.length === 1", timeout=20000)
        await pg.wait_for_function(VEU_FECHADO, timeout=5000)
        R.conferir(await pg.evaluate("__salvos[0].nome") == "exemplo_quadro40.png", "sem o compartilhar, a imagem é salva")
        # o compartilhar recusado (toque antigo): o véu oferece Compartilhar e Salvar
        await pg.evaluate(CAPTURA, "recusa")
        await pg.click("#exportImg")
        await pg.wait_for_function(VEU_FIM, timeout=20000)
        v = await pg.evaluate("['saidaT', 'saidaComp', 'saidaSalvar'].map((id) => { const e = document.getElementById(id); return id === 'saidaT' ? e.textContent : !e.hidden; })")
        R.conferir(v == ["Imagem do quadro pronta", True, True], f"compartilhar recusado: o véu oferece Compartilhar e Salvar ({v})")
        await pg.click("#saidaSalvar")
        await pg.wait_for_function("() => __salvos.length === 1", timeout=5000)
        await pg.wait_for_function(VEU_FECHADO, timeout=5000)
        R.conferir(True, "Salvar no véu salva a imagem e fecha")

        print("vídeo")
        R.conferir(await abrir_video(pg, "rot90.mp4"), "abre o rot90.mp4")
        await pg.evaluate(CAPTURA, "ok")
        await pg.evaluate("""(() => { const S = __va; S.start = 10; S.end = 40; S.every = 3;
          const o = S.objs[0]; o.marks.clear(); o.marks.set(13, { x: 150, y: 260 }); S.ver++; })()""")
        cor = cor_rgb(await pg.evaluate("__va.objs[0].cor"))
        ref = await pg.evaluate("document.getElementById('cv').getBoundingClientRect().width")
        await pg.click("#exportVid")
        await pg.wait_for_function(VEU_FIM, timeout=60000)
        v = await pg.evaluate("[document.getElementById('saidaT').textContent, !document.getElementById('saidaComp').hidden, !document.getElementById('saidaSalvar').hidden, __va.saidaUltima]")
        R.conferir(v[0] == "Vídeo pronto" and v[1] and v[2] and v[3]["quadros"] == 11 and (v[3]["w"], v[3]["h"]) == (360, 640),
                   f"vídeo pronto: 11 quadros (10 a 40, a cada 3), 360 × 640 (já em pé), com Compartilhar e Salvar ({v[3]})")
        await pg.click("#saidaComp")
        await pg.wait_for_function("() => __compart.length === 1", timeout=5000)
        await pg.wait_for_function(VEU_FECHADO, timeout=5000)
        vid = await pg.evaluate("__compart[0]")
        dados = base64.b64decode(vid["b64"])
        R.conferir(vid["tipo"] == "video/mp4" and vid["nome"] == "rot90_marcas.mp4", f"Compartilhar leva o MP4 ({vid['nome']}, {len(dados)} bytes)")
        cx = caixas(dados)
        R.conferir(cx == ["ftyp", "moov", "mdat"], f"MP4 comum, com o índice antes dos dados ({cx})")
        arq = pasta / "saida.mp4"
        arq.write_bytes(dados)
        await pg.set_input_files("#fileIn", str(arq))
        await pg.wait_for_function("() => (__va.file && __va.file.name === 'saida.mp4' && __va.low.has(0)) || document.getElementById('srcLine').classList.contains('bad')", timeout=30000)
        v = await pg.evaluate("[__va.frames.length, __va.dispW, __va.dispH, __va.rot, __va.frames.map((f) => f.t)]")
        R.conferir(v[:4] == [11, 360, 640, 0], f"reaberto no aplicativo: 11 quadros, 360 × 640, sem girar ({v[:4]})")
        R.conferir(all(abs(t - 0.1 * i) < 1e-3 for i, t in enumerate(v[4])), f"cada quadro dura 3/30 s, como no original ({v[4][:4]})")
        nums = []
        for i in range(11):
            await ir_para(pg, i)
            nums.append(await numero_do_quadro(pg, i, 640, 360, 270))
        R.conferir(nums == list(range(10, 41, 3)), f"os quadros certos, na ordem ({nums})")
        await ir_para(pg, 1)
        k = 360 / ref
        px = await pg.evaluate("""([pts]) => { const b = __va.low.get(1).bmp, oc = new OffscreenCanvas(b.width, b.height), g = oc.getContext('2d'); g.drawImage(b, 0, 0);
          const s = b.width / __va.dispW; return pts.map(([x, y]) => Array.from(g.getImageData(Math.round(x * s), Math.round(y * s), 1, 1).data)); }""",
                               [[[150 + 7 * k, 260], [150 - 7 * k, 260]]])
        # o H.264 guarda a cor em resolução menor: o anel fino da marca sai misturado com o fundo, mas vermelho
        R.conferir(all(q[0] - max(q[1], q[2]) > 80 for q in px), f"a marca do quadro 13 no lugar, na cor da massa ({px}, {cor})")

        print("cancelar e estrobo")
        R.conferir(await abrir_video(pg, "long720.mp4"), "abre o long720.mp4")
        await pg.evaluate(CAPTURA, "ok")
        n = await pg.evaluate("__va.frames.length")
        await pg.evaluate("n => { __va.start = 0; __va.end = n - 1; __va.every = 1; }", n)
        await pg.click("#exportVid")
        await pg.wait_for_function("() => document.getElementById('saidaProg').value > 0.05", timeout=30000)
        await pg.click("#saidaFechar")
        await pg.wait_for_function(VEU_FECHADO, timeout=10000)
        await ir_para(pg, 30)
        R.conferir(await pg.evaluate("__va.saidaUltima === null || __va.saidaUltima.nome !== 'long720_marcas.mp4'"), "Cancelar interrompe o vídeo, e o aplicativo volta a decodificar")
        await pg.evaluate("async () => { window.__est = await import('./js/video/estrobo.js'); }")
        await pg.evaluate("n => { __va.start = 0; __va.end = Math.min(n - 1, 60); __va.every = 5; __va.filtros.estrobo = { tipo: 'estrobo', fade: 0, claro: false }; }", n)
        await pg.click("#exportVid")
        await pg.wait_for_function(VEU_FIM, timeout=60000)
        v = await pg.evaluate("[document.getElementById('saidaT').textContent, __va.saidaUltima && __va.saidaUltima.quadros, __est.estroboPronto()]")
        R.conferir(v == ["Vídeo pronto", 13, True], f"com o estrobo ligado, a saída espera a leitura dele e grava ({v})")
        await pg.click("#saidaFechar")
        await pg.evaluate("() => { __va.filtros.estrobo = { tipo: 'nao', fade: 0.05, claro: false }; }")

        print("gaveta")
        await pg.click("#menuBtn")
        v = await pg.evaluate("['imagem', 'video'].map((id) => { const b = document.querySelector(`[data-item=${id}]`); return b ? !b.disabled : null; })")
        R.conferir(v == [True, True], f"a gaveta ≡ tem a imagem e o vídeo com as marcas ({v})")

        R.conferir(not erros, f"sem erros na página ({erros[:2]})")
        await nav.close()
    R.encerrar()


asyncio.run(main())
