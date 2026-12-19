#!/usr/bin/env node
// Importa colecionáveis e atividades do Open GTA 6 Map (CC BY 4.0) para public/data/leonida.json.
//
//   node scripts/import-open-gta6.mjs                 # baixa do site publicado
//   node scripts/import-open-gta6.mjs ../gta6/public  # ou lê de um clone local (pasta public/)
//
// Só lê JSON (nada é executado). Guarda o mínimo que o app usa, já em pt-BR quando há tradução.
// Fonte: https://github.com/fbritoferreira/gta6 — "Map data from Open GTA 6 Map (fbritoferreira), CC BY 4.0".
// Mudanças: recorte (só categorias com pin), campos reduzidos e textos trocados pela tradução pt-BR do projeto.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SITE = 'https://gta6.fbritoferreira.com'
const source = process.argv[2]
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'data', 'leonida.json')

async function load(path) {
  if (source) return JSON.parse(await readFile(join(source, path), 'utf8'))
  const res = await fetch(`${SITE}/${path}`)
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`)
  return res.json()
}

const GROUP_PT = { Collectibles: 'Colecionáveis', Activities: 'Atividades', Crime: 'Crime', Other: 'Outros' }

const [categories, locations, l10n] = await Promise.all([
  load('data/categories.json'),
  load('data/locations.json'),
  load('data/l10n-pt-BR.json'),
])

const kinds = categories.kinds
  .filter((k) => k.pinnable && GROUP_PT[k.group])
  .map((k) => ({
    key: k.key,
    name: l10n.kinds?.[k.key] ?? k.name,
    group: GROUP_PT[k.group],
    color: k.colour,
    icon: k.icon,
    completion: Boolean(k.completion),
  }))
const kindKeys = new Set(kinds.map((k) => k.key))

const tr = (dict, text) => (text && dict?.[text]) || text || undefined
const round = (n) => Math.round(n * 100) / 100

const items = locations
  .filter((l) => kindKeys.has(l.kind) && Number.isFinite(l.x) && Number.isFinite(l.y))
  .map((l) => {
    const item = {
      id: l.id,
      k: l.kind,
      x: round(l.x),
      y: round(l.y),
      n: tr(l10n.names, l.name),
      t: tr(l10n.types, l.type),
      d: l10n.items?.[l.id]?.d ?? l.description ?? undefined,
      a: tr(l10n.names, l.area),
    }
    if (l.screenshot) item.s = l.screenshot
    if (l.edition) item.e = l.edition
    if (item.t === item.n) delete item.t
    return item
  })

const data = {
  source: {
    name: 'Open GTA 6 Map',
    url: 'https://github.com/fbritoferreira/gta6',
    site: SITE,
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    changes: 'Recorte das categorias com pin, campos reduzidos e textos em pt-BR.',
    importedAt: new Date().toISOString(),
  },
  map: {
    tiles: `${SITE}/tiles/{style}/{z}/{z},{y},{x}.webp`,
    screenshots: `${SITE}/`,
    // Área (em unidades do mapa, quadrado de 1024) que os tiles cobrem.
    bounds: { minX: 160, minY: 160, maxX: 832, maxY: 800 },
    maxNativeZoom: 5,
  },
  kinds,
  items,
}

await mkdir(dirname(out), { recursive: true })
await writeFile(out, JSON.stringify(data))
const perGroup = {}
for (const it of items) {
  const g = kinds.find((k) => k.key === it.k).group
  perGroup[g] = (perGroup[g] ?? 0) + 1
}
console.log(`ok: ${items.length} locais em ${kinds.length} categorias ->`, perGroup)
