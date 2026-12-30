// Service worker do Diário de Leonida. VERSION e SHELL são preenchidos no build (vite.config.js).
const VERSION = '449b5a1027ec-pins'
const SHELL = ["./assets/index-BRaZAHPL.js","./assets/index-BpoZo-G7.css","./data/leonida.json","./favicon.svg","./icons/apple-touch-icon.png","./icons/icon-192.png","./icons/icon-512.png","./icons/maskable-512.png","./index.html","./login-e-save.js","./manifest.webmanifest","./rota.js","./pins.js","./data/pins.json","./icons/pins/ahol-street-art.webp","./icons/pins/ammu-nation.webp","./icons/pins/arcade.webp","./icons/pins/atm.webp","./icons/pins/bank.webp","./icons/pins/bar.webp","./icons/pins/base-jump.webp","./icons/pins/basketball.webp","./icons/pins/book-swap.webp","./icons/pins/bus-stop.webp","./icons/pins/car-meet.webp","./icons/pins/car-wash.webp","./icons/pins/cinema.webp","./icons/pins/clothing.webp","./icons/pins/collectible-card.webp","./icons/pins/convenience-store.webp","./icons/pins/drone-race.webp","./icons/pins/easter-egg.webp","./icons/pins/electronics.webp","./icons/pins/ev-charger.webp","./icons/pins/fence.webp","./icons/pins/fire-station.webp","./icons/pins/fishing.webp","./icons/pins/footwear.webp","./icons/pins/gang-operation.webp","./icons/pins/garage.webp","./icons/pins/gas-station.webp","./icons/pins/golf.webp","./icons/pins/gym.webp","./icons/pins/haircut.webp","./icons/pins/helipad.webp","./icons/pins/hidden-package.webp","./icons/pins/hospital.webp","./icons/pins/hunting.webp","./icons/pins/kitty-litter-lab.webp","./icons/pins/knife-flight.webp","./icons/pins/landmark.webp","./icons/pins/liquor-store.webp","./icons/pins/luxury-watch.webp","./icons/pins/magazine.webp","./icons/pins/marina.webp","./icons/pins/message-bottle.webp","./icons/pins/meteorite.webp","./icons/pins/mini-golf.webp","./icons/pins/mural.webp","./icons/pins/nightclub.webp","./icons/pins/pay-n-spray.webp","./icons/pins/payday-loan.webp","./icons/pins/playlist.webp","./icons/pins/police-station.webp","./icons/pins/pool.webp","./icons/pins/public-transport.webp","./icons/pins/race.webp","./icons/pins/random-event.webp","./icons/pins/safe.webp","./icons/pins/safehouse.webp","./icons/pins/scoop-container.webp","./icons/pins/shooting-range.webp","./icons/pins/smash-n-grab.webp","./icons/pins/standout-vehicle.webp","./icons/pins/street-food.webp","./icons/pins/stunt-jump.webp","./icons/pins/tattoo.webp","./icons/pins/towable-atm.webp","./icons/pins/treasure.webp","./icons/pins/under-the-bridge.webp","./icons/pins/vehicle-rental.webp","./icons/pins/vehicle-request.webp","./icons/pins/vehicle-spawn.webp","./icons/pins/waink-curiosity.webp","./icons/pins/waink-landmark.webp","./icons/pins/waink-noflusher.webp","./icons/pins/waink-sculpture.webp","./icons/pins/weapon-spawn.webp","./icons/pins/wyman-car.webp","./icons/pins/yellow-loot-box.webp","./icons/kinds/bret.svg","./icons/kinds/clothing.svg","./icons/kinds/doubloon.svg","./icons/kinds/flamingo.svg","./icons/kinds/meditation.svg","./icons/kinds/other.svg","./icons/kinds/scoop.svg","./icons/kinds/underwater.svg","./icons/kinds/weapon.svg"]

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
