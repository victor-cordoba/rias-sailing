// Solo existe en los dispositivos que han guardado el juego para jugar sin red.
// Nunca guarda nada: sirve la copia completa que ha bajado src/offline.ts.
const patience = 4000
const fixed = url => /\/assets\/[^/]+-[\w-]{8}\.\w+$/.test(url.pathname) || url.searchParams.has('v')

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))

async function kept(request, options) {
  for (const name of (await caches.keys()).filter(name => /^ria-copia-\w+$/.test(name)).reverse()) {
    const cache = await caches.open(name)
    // Una descarga a medias no tiene portada y no cuenta.
    if (!(await cache.match('./'))) continue
    const found = await cache.match(request, options)
    if (found) return found
  }
}
async function page(request) {
  const network = fetch(request)
  const late = new Promise(done => setTimeout(done, patience))
  // Con mala cobertura no se espera: se abre la copia.
  const answer = await Promise.race([network.catch(() => undefined), late])
  if (answer && answer.ok) return answer
  return (await kept('./')) ?? network
}
async function piece(request) {
  try {
    return await fetch(request)
  } catch (error) {
    const found = await kept(request, { ignoreSearch: true })
    if (found) return found
    throw error
  }
}

self.addEventListener('fetch', event => {
  const { request } = event, url = new URL(request.url)
  const scope = new URL(self.registration.scope)
  if (request.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return
  if (/\/(?:version|sin-red)\.json$/.test(url.pathname)) return
  if (request.mode === 'navigate') {
    if (url.pathname === scope.pathname || url.pathname === scope.pathname + 'index.html') event.respondWith(page(request))
    return
  }
  // El nombre o la huella identifican el contenido: la copia vale siempre.
  event.respondWith(fixed(url) ? kept(request).then(found => found ?? fetch(request)) : piece(request))
})
