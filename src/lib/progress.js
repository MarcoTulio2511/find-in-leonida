// Regras de progresso puras (sem React, sem rede) — fáceis de testar.

/**
 * Junta missões (estáticas), dados do mapa (Open GTA 6 Map) e ligações de perdíveis num catálogo só.
 * Itens normalizados: { id, kind, group, title, type, detail, area, x, y, screenshot, edition,
 *                      disappearsAfter?, availableAfter? }
 */
export function buildCatalog(missionsData, mapData, missables = {}) {
  const kinds = mapData.kinds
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
    ...missables[it.id],
  }))
  return {
    chapters: missionsData.chapters,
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

/**
 * O que você perde se concluir `mission` agora.
 * `verified` = alguém conferiu a lista de perdíveis dessa missão.
 * Se não foi conferida, o site mostra "Não verificado", nunca "pode seguir tranquilo".
 */
export function missableWarning(catalog, mission, collected) {
  if (!mission) return null
  const items = catalog.items.filter(
    (it) => it.disappearsAfter === mission.id && !collected.has(it.id),
  )
  return { verified: Boolean(mission.missablesChecked), items }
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
  return { missions: { total: missions.length, done }, byGroup, byKind, completion }
}

// ---------- Leitura do save ----------

function normalize(text) {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

/**
 * Procura nomes de missões do catálogo dentro de um texto (nome do arquivo,
 * metadados ou conteúdo decodificado). Se achar mais de uma, fica com a mais
 * avançada na história. Retorna { mission, matched } ou null.
 */
export function findMissionInText(missions, text) {
  if (!text) return null
  const haystack = normalize(text)
  let best = null
  for (const mission of missions) {
    for (const name of mission.saveNames ?? [mission.title]) {
      if (name && haystack.includes(normalize(name))) {
        if (!best || mission.index > best.mission.index) best = { mission, matched: name }
      }
    }
  }
  return best
}

/** "Pacote do Donnie (17%)" -> 17 */
export function findPercent(text) {
  const m = /\((\d{1,3})\s*%\)/.exec(text ?? '')
  return m ? Number(m[1]) : null
}
