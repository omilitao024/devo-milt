// Faz o app abrir sem internet: guarda uma cópia dos arquivos do app e da Bíblia inteira.
// O app usa a cópia e busca a versão nova por trás; ela aparece na próxima abertura.
// O texto da Bíblia não muda, então não é buscado de novo.
const CACHE = 'devo-milt';
const LIVROS = ('GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN '
  + 'HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM '
  + 'HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV').split(' ');
const ARQUIVOS = ['./', 'index.html', 'estilo.css', 'manifest.webmanifest', 'fontes/onest.woff2', 'fontes/literata.woff2',
  ...['simbolo.svg', 'pagina.svg', 'icone-180.png', 'icone-192.png', 'hoje.svg', 'livro.svg', 'planos.svg', 'diario.svg', 'ajustes.svg',
    'hoje-cheio.svg', 'livro-cheio.svg', 'planos-cheio.svg', 'diario-cheio.svg', 'ajustes-cheio.svg', 'refletir.svg', 'orar.svg', 'certo.svg'].map(f => `marca/${f}`),
  ...['app', 'tema', 'html', 'datas', 'livros', 'biblia', 'devocionais', 'planos', 'modelo', 'guarda', 'partes',
    'telas/entrada', 'telas/hoje', 'telas/devocional', 'telas/biblia', 'telas/planos', 'telas/diario', 'telas/ajustes']
    .map(f => `js/${f}.js`),
  ...LIVROS.map(l => `biblia/livre/${l}.json`), ...LIVROS.slice(39).map(l => `biblia/simples/${l}.json`)];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS.map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const guardado = await cache.match(e.request, { ignoreSearch: true });
    if (guardado && e.request.url.includes('/biblia/')) return guardado;
    const daRede = fetch(e.request.url, { cache: 'no-cache' }).then(resposta => {
      if (resposta.ok) cache.put(e.request, resposta.clone());
      return resposta;
    });
    if (!guardado) return daRede;
    e.waitUntil(daRede.catch(() => {})); // sem internet: segue com a cópia
    return guardado;
  }));
});
