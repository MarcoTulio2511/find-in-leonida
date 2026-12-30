// Service worker do Diário de Leonida. VERSION e SHELL são preenchidos no build (vite.config.js).
const VERSION = '449b5a1027ec-rota'
const SHELL = ["./assets/index-BRaZAHPL.js","./assets/index-BpoZo-G7.css","./data/leonida.json","./favicon.svg","./icons/apple-touch-icon.png","./icons/icon-192.png","./icons/icon-512.png","./icons/maskable-512.png","./index.html","./login-e-save.js","./manifest.webmanifest","./rota.js"]

const PREFIX = 'leonida-'
const SHELL_CACHE = `${PREFIX}shell-${VERSION}`
const RUNTIME = { [`${PREFIX}tiles`]: 800, [`${PREFIX}shots`]: 120 }
const MAP_HOST = 'gta6.fbritoferreira.com'

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL.map((url) => new Request(url, { cache: 'reload' })))),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith(`${PREFIX}shell-`) && k !== SHELL_CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('message', (event) => event.data === 'SKIP_WAITING' && self.skipWaiting())

async function cacheFirst(request, name) {
  const cache = await caches.open(name)
  const hit = await cache.match(request)
  if (hit) return hit
  const res = await fetch(request)
  if (res.ok) {
    await cache.put(request, res.clone())
    const keys = await cache.keys()
    await Promise.all(keys.slice(0, Math.max(0, keys.length - RUNTIME[name])).map((k) => cache.delete(k)))
  }
  return res
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)

  if (url.host === MAP_HOST) {
    const name = url.pathname.startsWith('/tiles/') ? `${PREFIX}tiles` : `${PREFIX}shots`
    event.respondWith(cacheFirst(request, name))
    return
  }
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('./index.html', { cacheName: SHELL_CACHE })))
    return
  }
  event.respondWith(caches.match(request, { cacheName: SHELL_CACHE, ignoreSearch: true, ignoreVary: true }).then((hit) => hit ?? fetch(request)))
})
