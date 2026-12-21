// SPDX-License-Identifier: AGPL-3.0-or-later
// Service worker da Videoanálise Móvel: guarda uma cópia de todos os arquivos do aplicativo no aparelho, para que ele
// continue funcionando sem internet (modo avião, por exemplo) e possa até ser recarregado sem conexão.
//
// Estratégia: rede primeiro. Com conexão, cada arquivo vem da rede (o usuário recebe sempre a versão publicada) e a
// cópia guardada é atualizada; sem conexão, ou se a rede demorar, usa a cópia guardada.
//
// Ao criar, renomear ou apagar um arquivo do aplicativo, atualize a lista ARQUIVOS (o teste test_offline.py confere)
// e mude VERSAO, para que a cópia antiga seja descartada.
// As cópias guardadas ficam no armazenamento do endereço de origem (abathvictor.github.io), que este aplicativo
// divide com outros: o endereço antigo (Physics_artifacts/Tracker-mobile/, cópias "videoanalise-N") e o Laboratório
// de Oscilações. Por isso o nome tem um prefixo próprio, e cada um apaga só as cópias com o seu prefixo (antes, o
// service worker apagava todas as outras, o que apagaria as de outro aplicativo no mesmo endereço).
const PREFIXO = "vam-";
const VERSAO = PREFIXO + "29";
const ARQUIVOS = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/app.css",
  "css/fontes.css",
  "css/paisagem.css",
  "fonts/OFL.txt",
  "fonts/ibm-plex-mono-400-latin-ext.woff2",
  "fonts/ibm-plex-mono-400-latin.woff2",
  "fonts/ibm-plex-mono-400-symbols2.woff2",
  "fonts/ibm-plex-mono-500-latin-ext.woff2",
  "fonts/ibm-plex-mono-500-latin.woff2",
  "fonts/ibm-plex-mono-500-symbols2.woff2",
  "fonts/ibm-plex-sans-400-greek.woff2",
  "fonts/ibm-plex-sans-400-latin-ext.woff2",
  "fonts/ibm-plex-sans-400-latin.woff2",
  "fonts/ibm-plex-sans-500-greek.woff2",
  "fonts/ibm-plex-sans-500-latin-ext.woff2",
  "fonts/ibm-plex-sans-500-latin.woff2",
  "fonts/ibm-plex-sans-600-greek.woff2",
  "fonts/ibm-plex-sans-600-latin-ext.woff2",
  "fonts/ibm-plex-sans-600-latin.woff2",
  "fonts/ibm-plex-sans-condensed-600-latin-ext.woff2",
  "fonts/ibm-plex-sans-condensed-600-latin.woff2",
  "img/icone-192.png",
  "img/icone-512.png",
  "img/icone-mascara-512.png",
  "js/ajudapasso.js",
  "js/analise.js",
  "js/arquivos.js",
  "js/barra.js",
  "js/cinematica.js",
  "js/comparar.js",
  "js/dados.js",
  "js/definidas.js",
  "js/definir.js",
  "js/teclado.js",
  "js/desenho.js",
  "js/diagnostico.js",
  "js/entradas.js",
  "js/estado.js",
  "js/ferramentas.js",
  "js/filtros.js",
  "js/filtrospainel.js",
  "js/fita.js",
  "js/gaveta.js",
  "js/gestos.js",
  "js/historico.js",
  "js/icones.js",
  "js/janela.js",
  "js/lupa.js",
  "js/main.js",
  "js/massas.js",
  "js/medicao.js",
  "js/medidas.js",
  "js/navegacao.js",
  "js/objetos.js",
  "js/paineis.js",
  "js/paisagem.js",
  "js/popup.js",
  "js/rastreio/modelo.js",
  "js/rastreio/previsao.js",
  "js/rastreio/rastreador.js",
  "js/saida.js",
  "js/tema.js",
  "js/util.js",
  "js/vetores.js",
  "js/video/conteiner.js",
  "js/video/decodificador.js",
  "js/video/estrobo.js",
  "js/video/exemplo.js",
  "js/video/filtrogl.js",
  "js/video/leitor.js",
  "js/video/metadados.js",
  "js/video/mp4saida.js",
  "js/video/passada.js",
  "vendor/mp4box.all.min.js",
  "vendor/mp4box.LICENSE.txt",
];
// sem resposta da rede neste tempo, usa a cópia guardada (conexão ruim se comporta como sem conexão)
const ESPERA_REDE_MS = 4000;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(ARQUIVOS.map((a) => new Request(a, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const nome of await caches.keys()) if (nome.startsWith(PREFIXO) && nome !== VERSAO) await caches.delete(nome);
    // passa a atender já o aplicativo aberto na primeira visita, sem precisar recarregar
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(redePrimeiro(req));
});

/**
 * Responde com a rede primeiro (e guarda a cópia nova); sem resposta em ESPERA_REDE_MS, ou sem conexão, usa a cópia
 * guardada (uma navegação sem cópia própria recebe o index.html).
 * @param {Request} req O pedido.
 * @returns {Promise<Response>} A resposta.
 */
async function redePrimeiro(req) {
  const cache = await caches.open(VERSAO);
  try {
    const resp = await Promise.race([
      fetch(req),
      new Promise((_, rej) => setTimeout(() => rej(new Error("rede lenta")), ESPERA_REDE_MS)),
    ]);
    if (resp.ok && resp.type === "basic") cache.put(req, resp.clone());
    return resp;
  } catch (err) {
    const guardada = await cache.match(req, { ignoreSearch: true }) || (req.mode === "navigate" ? await cache.match("index.html") : null);
    if (guardada) return guardada;
    throw err;
  }
}
