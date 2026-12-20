// Regras de progresso puras (sem React, sem rede) — fáceis de testar.

/**
 * Junta missões (estáticas), dados do mapa (Open GTA 6 Map) e ligações de perdíveis num catálogo só.
 * Itens normalizados: { id, kind, group, title, type, detail, area, x, y, screenshot, edition,
 *                      disappearsAfter?, availableAfter? }
 */
export function buildCatalog(missionsData, mapData, missablesData = { entries: [] }, mapCheck = { kinds: [], unmatched: [] }) {
  const kinds = mapData.kinds
  const missables = missablesData.entries ?? []
  // Pontos do mapa ligados a um perdível somem quando a missão do perdível é concluída.
  const linked = {}
  for (const e of missables) {
    if (e.temporary || e.keepOnMap) continue
    for (const id of e.mapIds ?? []) linked[id] ??= { disappearsAfter: e.lostAt, missableId: e.id }
  }
  const comparedKinds = new Set(mapCheck.kinds)
  const unmatched = new Set(mapCheck.unmatched)
  const kindByKey = Object.fromEntries(kinds.map((k) => [k.key, k]))
  const items = mapData.items.map((it) => ({
    id: it.id,
    kind: it.k,
    group: kindByKey[it.k]?.group ?? 'Outros',
    title: it.n,
    type: it.t,
    detail: it.d,
    area: it.a,
    x: it.x,
    y: it.y,
    screenshot: it.s,
    edition: it.e,
    // true = um segundo mapa tem o mesmo ponto; false = só uma fonte
    confirmed: comparedKinds.has(it.k) && !unmatched.has(it.id),
    ...linked[it.id],
  }))
  return {
    chapters: missionsData.chapters,
    missables,
    missableById: new Map(missables.map((e) => [e.id, e])),
    missionsSource: missionsData.source,
    missablesSource: missablesData.source,
    kinds,
    kindByKey,
    groups: [...new Set(kinds.map((k) => k.group))],
    items,
    itemById: new Map(items.map((i) => [i.id, i])),
    map: mapData.map,
    source: mapData.source,
  }
}

/** Lista linear de missões, na ordem da história, com capítulo e índice. */
export function flattenMissions(catalog) {
  const list = []
  for (const chapter of catalog.chapters) {
    for (const mission of chapter.missions) {
      list.push({ ...mission, chapterId: chapter.id, chapterTitle: chapter.title, index: list.length })
    }
  }
  return list
}

export function missionIndex(missions, id) {
  if (!id) return -1
  return missions.findIndex((m) => m.id === id)
}

/** Próxima missão depois da última concluída (null se acabou o catálogo). */
export function nextMission(missions, lastId) {
  return missions[missionIndex(missions, lastId) + 1] ?? null
}

/** 'done' | 'next' | 'future' */
export function missionStatus(missions, mission, lastId) {
  const last = missionIndex(missions, lastId)
  if (mission.index <= last) return 'done'
  if (mission.index === last + 1) return 'next'
  return 'future'
}

/**
 * Situação de um item em relação à história:
 * 'collected' | 'locked' (ainda não liberado) | 'lost' (sumiu sem ser pego) | 'available'
 */
export function itemState(missions, item, lastId, collected) {
  if (collected.has(item.id)) return 'collected'
  const last = missionIndex(missions, lastId)
  if (item.availableAfter && missionIndex(missions, item.availableAfter) > last) return 'locked'
  if (item.disappearsAfter && missionIndex(missions, item.disappearsAfter) <= last) return 'lost'
  return 'available'
}

// ---------- Perdíveis ----------

/** Chave usada em `collected` para marcar um perdível como resolvido. */
export const missableKey = (id) => `perdivel:${id}`

/** Resolvido = marcado à mão, ou todos os pontos do mapa ligados a ele foram encontrados. */
export function missableDone(entry, collected) {
  if (collected.has(missableKey(entry.id))) return true
  return Boolean(entry.mapIds?.length) && entry.mapIds.every((id) => collected.has(id))
}

/**
 * O que some ao jogar `mission`: `before` (resolver antes de começar) e `during` (dentro da missão).
 * `verified` = a lista de perdíveis dessa missão foi conferida.
 * Se não foi, o site mostra "Não verificado", nunca "pode seguir tranquilo".
 */
export function missableWarning(catalog, mission, collected) {
  if (!mission) return null
  const all = catalog.missables.filter((e) => e.lostAt === mission.id)
  const pending = all.filter((e) => !missableDone(e, collected))
  return {
    verified: Boolean(mission.missablesChecked),
    all,
    pending,
    before: pending.filter((e) => !e.during),
    during: pending.filter((e) => e.during),
    notes: mission.notes ?? [],
  }
}

/** Perdíveis pendentes até o fim do capítulo da próxima missão, na ordem em que somem. */
export function chapterPending(catalog, missions, lastId, collected) {
  const next = nextMission(missions, lastId)
  if (!next) return null
  const last = missionIndex(missions, lastId)
  const pending = catalog.missables
    .map((e) => ({ ...e, mission: missions[missionIndex(missions, e.lostAt)] }))
    .filter((e) => e.mission && e.mission.index > last && e.mission.chapterId === next.chapterId)
    .filter((e) => !missableDone(e, collected))
    .sort((a, b) => a.mission.index - b.mission.index)
  return { chapterId: next.chapterId, chapterTitle: next.chapterTitle, pending }
}

/** 'done' | 'lost' | 'pending' (temporários nunca ficam 'lost'). */
export function missableState(missions, entry, lastId, collected) {
  if (missableDone(entry, collected)) return 'done'
  if (!entry.temporary && missionIndex(missions, entry.lostAt) <= missionIndex(missions, lastId)) return 'lost'
  return 'pending'
}

export function stats(catalog, missions, lastId, collected) {
  const done = missionIndex(missions, lastId) + 1
  const byGroup = {}
  const byKind = {}
  const completion = { total: 0, done: 0, lost: 0 }
  const add = (c, state) => {
    c.total++
    if (state === 'collected') c.done++
    if (state === 'lost') c.lost++
  }
  for (const item of catalog.items) {
    const state = itemState(missions, item, lastId, collected)
    add((byGroup[item.group] ??= { total: 0, done: 0, lost: 0 }), state)
    add((byKind[item.kind] ??= { total: 0, done: 0, lost: 0 }), state)
    if (catalog.kindByKey?.[item.kind]?.completion) add(completion, state)
  }
  const missables = { total: 0, done: 0, lost: 0 }
  for (const e of catalog.missables ?? []) {
    if (e.temporary) continue
    const st = missableState(missions, e, lastId, collected)
    missables.total++
    if (st === 'done') missables.done++
    if (st === 'lost') missables.lost++
  }
  return { missions: { total: missions.length, done }, byGroup, byKind, completion, missables }
}

// ---------- Leitura do save ----------

function normalize(text) {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

const escapeRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Procura nomes de missões do catálogo dentro de um texto (nome do arquivo,
 * metadados ou conteúdo decodificado). Se achar mais de uma, fica com a mais
 * avançada na história. Retorna { mission, matched, percent } ou null.
 * Com `requirePercent`, só aceita o nome seguido de "(NN%)", como no menu de
 * carregar: evita falso positivo quando o nome aparece solto no conteúdo do save.
 */
export function findMissionInText(missions, text, { requirePercent = false } = {}) {
  if (!text) return null
  const haystack = normalize(text)
  let best = null
  for (const mission of missions) {
    for (const name of mission.saveNames ?? [mission.title]) {
      if (!name) continue
      const n = normalize(name)
      let hit = false
      let percent = null
      if (requirePercent) {
        const m = new RegExp(`${escapeRe(n)}\\s*\\((\\d{1,3})\\s*%\\)`).exec(haystack)
        if (m) [hit, percent] = [true, Number(m[1])]
      } else if (haystack.includes(n)) {
        hit = true
        percent = findPercent(text)
      }
      if (hit && (!best || mission.index > best.mission.index)) best = { mission, matched: name, percent }
    }
  }
  return best
}

/** "Pacote do Donnie (17%)" -> 17 */
export function findPercent(text) {
  const m = /\((\d{1,3})\s*%\)/.exec(text ?? '')
  return m ? Number(m[1]) : null
}
