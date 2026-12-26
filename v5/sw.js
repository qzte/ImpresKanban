/* =====================================================
   SERVICE WORKER — Kanban KPI Analyzer
   Versão: 5.6.1
   ------------------------------------------------
   Estratégia:
   - App shell (HTML, manifest, ícones): cache-first,
     com atualização em segundo plano (stale-while-revalidate)
   - Sem recursos externos: as bibliotecas de Excel e PDF vão
     dentro do index.html (v5.3.0)
   - CACHE_NAME está ligado à versão da app: cada bump de
     versão invalida automaticamente o cache antigo
   ===================================================== */

const APP_VERSION = '5.6.1';
// Prefixo próprio: a app publicada partilha a origem e o CacheStorage (v5.1.1)
const CACHE_PREFIXO = 'kanban-kpi-beta5-';
const CACHE_NAME = `${CACHE_PREFIXO}${APP_VERSION}`;

const APP_SHELL = [
    './',
    './index.html',
    './manifest.json',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-192-maskable.png',
    './icons/icon-512-maskable.png',
];

// ==========================================
// INSTALL — pré-cache do app shell
// ==========================================
self.addEventListener('install', (event) => {
    event.waitUntil(
        // Se falhar, a instalação do SW falha (é essencial)
        caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
            .then(() => self.skipWaiting())
    );
});

// ==========================================
// ACTIVATE — limpar caches de versões antigas
// ==========================================
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((nomes) =>
            Promise.all(
                nomes
                    .filter((nome) => nome.startsWith(CACHE_PREFIXO) && nome !== CACHE_NAME)
                    .map((nome) => caches.delete(nome))
            )
        ).then(() => self.clients.claim())
    );
});

// ==========================================
// FETCH — cache-first com atualização em segundo plano
// ==========================================
self.addEventListener('fetch', (event) => {
    // Apenas GET é cacheável
    if (event.request.method !== 'GET') return;

    event.respondWith(
        // Só o cache desta versão: caches.match() também procuraria no da app publicada
        caches.open(CACHE_NAME).then((cache) => cache.match(event.request)).then((cachedResponse) => {
            const networkFetch = fetch(event.request)
                .then((networkResponse) => {
                    // Só guarda respostas válidas (ou opacas, no caso de recursos cross-origin no-cors)
                    if (networkResponse && (networkResponse.ok || networkResponse.type === 'opaque')) {
                        const clone = networkResponse.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
                    }
                    return networkResponse;
                })
                .catch(() => cachedResponse); // Offline e sem cache prévio: falha silenciosa

            // Cache-first: responde imediatamente se existir, atualiza em fundo
            return cachedResponse || networkFetch;
        })
    );
});
