// Faz o app abrir sem internet: guarda uma cópia dos arquivos do app e da Bíblia inteira.
// O app usa a cópia e busca a versão nova por trás; ela aparece na próxima abertura.
// O texto da Bíblia não muda, então não é buscado de novo.
const CACHE = 'devo-milt';
const LIVROS = ('GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN '
  + 'HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM '
  + 'HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV').split(' ');
const ICONES = ('simbolo estrela paginas favicon hoje hoje-cheio livro livro-cheio planos planos-cheio diario diario-cheio ajustes ajustes-cheio '
  + 'refletir orar certo busca copiar enviar ampliar marcador marcador-cheio adiante atras fechar').split(' ');
const TELAS = 'entrada hoje silencio devocional caminho biblia planos diario ajustes'.split(' ');
const PARTES = 'app tema html datas livros biblia devocionais planos modelo guarda partes leitura'.split(' ');
const DO_APP = ['./', 'index.html', 'estilo.css', 'manifest.webmanifest', 'fontes/outfit.woff2', 'fontes/literata.woff2',
  'marca/icone-180.png', 'marca/icone-192.png', ...ICONES.map(f => `marca/${f}.svg`), ...PARTES.map(f => `js/${f}.js`), ...TELAS.map(f => `js/telas/${f}.js`)];
const DA_BIBLIA = [...LIVROS.map(l => `biblia/livre/${l}.json`), ...LIVROS.slice(39).map(l => `biblia/simples/${l}.json`)];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(async cache => {
    const url = f => new URL(f, self.registration.scope).href;
    const tem = new Set((await cache.keys()).map(r => r.url));
    // Numa atualização, a Bíblia que já está no aparelho não é baixada de novo.
    await cache.addAll([...DO_APP, ...DA_BIBLIA.filter(f => !tem.has(url(f)))].map(f => new Request(f, { cache: 'reload' })));
    const usados = new Set([...DO_APP, ...DA_BIBLIA].map(url));
    await Promise.all([...tem].filter(u => !usados.has(u)).map(u => cache.delete(u)));
  }));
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
