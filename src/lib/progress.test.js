import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import missionsData from '../data/missions.json'
import missablesData from '../data/missables.json'
import mapCheck from '../data/map-check.json'
import {
  buildCatalog,
  chapterPending,
  findMissionInText,
  findPercent,
  flattenMissions,
  itemState,
  missableDone,
  missableKey,
  missableState,
  missableWarning,
  missionIndex,
  missionStatus,
  nextMission,
  stats,
} from './progress.js'

// Missões fictícias + mapa compacto pequeno, para testar as regras sem depender dos dados reais.
const fakeMissions = {
  chapters: [
    { id: 'cap-1', title: 'Capítulo 1', missions: ['m-a', 'm-b', 'm-c', 'm-d'].map((id) => ({ id, title: `Missão ${id.slice(2).toUpperCase()}`, missablesChecked: id !== 'm-d' })) },
    { id: 'cap-2', title: 'Capítulo 2', missions: ['m-e', 'm-f'].map((id) => ({ id, title: `Missão ${id.slice(2).toUpperCase()}` })) },
  ],
}
const mapData = {
  map: {},
  source: {},
  kinds: [
    { key: 'card', name: 'Cartões', group: 'Colecionáveis', completion: true },
    { key: 'loot', name: 'Caixas', group: 'Colecionáveis' },
    { key: 'race', name: 'Corridas', group: 'Atividades', completion: true },
  ],
  items: [
    { id: 'card-001', k: 'card', x: 1, y: 1, n: 'Cartão 1' },
    { id: 'card-002', k: 'card', x: 2, y: 2, n: 'Cartão 2' },
    { id: 'card-003', k: 'card', x: 3, y: 3, n: 'Cartão 3' },
    { id: 'loot-001', k: 'loot', x: 4, y: 4, n: 'Caixa 1' },
    { id: 'race-001', k: 'race', x: 5, y: 5, n: 'Corrida 1' },
  ],
}
const fakeMissables = {
  entries: [
    { id: 'p-card', lostAt: 'm-b', title: 'Cartão some', mapIds: ['card-003'] },
    { id: 'p-during', lostAt: 'm-b', during: true, title: 'Dentro da missão' },
    { id: 'p-end', lostAt: 'm-d', title: 'Fim do capítulo' },
    { id: 'p-tmp', lostAt: 'm-c', temporary: true, title: 'Temporário' },
    { id: 'p-cap2', lostAt: 'm-f', title: 'Outro capítulo' },
  ],
}
const catalog = buildCatalog(fakeMissions, mapData, fakeMissables)
const missions = flattenMissions(catalog)
const byId = (id) => catalog.itemById.get(id)
const entry = (id) => catalog.missableById.get(id)

describe('missões', () => {
  it('ordena missões entre capítulos', () => {
    expect(missions.map((m) => m.id)).toEqual(['m-a', 'm-b', 'm-c', 'm-d', 'm-e', 'm-f'])
    expect(missions[4].chapterId).toBe('cap-2')
  })

  it('calcula a próxima missão', () => {
    expect(nextMission(missions, null).id).toBe('m-a')
    expect(nextMission(missions, 'm-a').id).toBe('m-b')
    expect(nextMission(missions, 'm-d').id).toBe('m-e')
    expect(nextMission(missions, 'm-f')).toBeNull()
  })

  it('classifica status', () => {
    expect(missionStatus(missions, missions[0], 'm-a')).toBe('done')
    expect(missionStatus(missions, missions[1], 'm-a')).toBe('next')
    expect(missionStatus(missions, missions[2], 'm-a')).toBe('future')
  })
})

describe('perdíveis', () => {
  it('separa o que resolver antes e durante a missão', () => {
    const w = missableWarning(catalog, nextMission(missions, 'm-a'), new Set())
    expect(w.verified).toBe(true)
    expect(w.before.map((e) => e.id)).toEqual(['p-card'])
    expect(w.during.map((e) => e.id)).toEqual(['p-during'])
  })

  it('missão sem conferência fica "não verificada"', () => {
    expect(missableWarning(catalog, missions[3], new Set()).verified).toBe(false)
  })

  it('resolve marcando à mão ou encontrando os pontos do mapa', () => {
    expect(missableDone(entry('p-card'), new Set(['card-003']))).toBe(true)
    expect(missableDone(entry('p-end'), new Set([missableKey('p-end')]))).toBe(true)
    expect(missableDone(entry('p-end'), new Set())).toBe(false)
  })

  it('liga o ponto do mapa à missão em que ele some', () => {
    expect(byId('card-003').disappearsAfter).toBe('m-b')
    expect(itemState(missions, byId('card-003'), 'm-a', new Set())).toBe('available')
    expect(itemState(missions, byId('card-003'), 'm-b', new Set())).toBe('lost')
    expect(itemState(missions, byId('card-003'), 'm-b', new Set(['card-003']))).toBe('collected')
  })

  it('temporário nunca vira perdido', () => {
    expect(missableState(missions, entry('p-tmp'), 'm-f', new Set())).toBe('pending')
    expect(missableState(missions, entry('p-end'), 'm-d', new Set())).toBe('lost')
  })

  it('lista o que falta até o fim do capítulo atual', () => {
    const c = chapterPending(catalog, missions, 'm-a', new Set(['card-003']))
    expect(c.chapterId).toBe('cap-1')
    expect(c.pending.map((e) => e.id)).toEqual(['p-during', 'p-tmp', 'p-end'])
  })

  it('conta estatísticas', () => {
    const s = stats(catalog, missions, 'm-c', new Set(['card-001', 'race-001']))
    expect(s.missions).toEqual({ total: 6, done: 3 })
    expect(s.byGroup['Colecionáveis']).toEqual({ total: 4, done: 1, lost: 1 })
    expect(s.byKind.race).toEqual({ total: 1, done: 1, lost: 0 })
    expect(s.completion).toEqual({ total: 4, done: 2, lost: 1 })
    expect(s.missables).toEqual({ total: 4, done: 0, lost: 2 })
  })
})

describe('dados reais', () => {
  const realMap = JSON.parse(readFileSync(new URL('../../public/data/leonida.json', import.meta.url), 'utf8'))
  const real = buildCatalog(missionsData, realMap, missablesData, mapCheck)
  const realMissions = flattenMissions(real)

  it('tem 94 missões em 5 capítulos, sem ids repetidos', () => {
    expect(realMissions).toHaveLength(94)
    expect(real.chapters).toHaveLength(5)
    expect(new Set(realMissions.map((m) => m.id)).size).toBe(94)
    expect(realMissions.map((m) => m.no)).toEqual(realMissions.map((_, i) => i + 1))
  })

  it('todo perdível aponta para uma missão e pontos do mapa que existem', () => {
    for (const e of real.missables) {
      expect(missionIndex(realMissions, e.lostAt), `${e.id} -> ${e.lostAt}`).toBeGreaterThanOrEqual(0)
      for (const id of e.mapIds ?? []) expect(real.itemById.has(id), `${e.id} -> ${id}`).toBe(true)
    }
    expect(new Set(real.missables.map((e) => e.id)).size).toBe(real.missables.length)
  })

  it('todo perdível foi comparado; o que diverge explica o motivo', () => {
    for (const e of real.missables) {
      expect(['ok', 'disputed'], e.id).toContain(e.check?.status)
      if (e.check.status === 'disputed') expect(e.check.note, e.id).toBeTruthy()
    }
  })

  it('marca como confirmado só o ponto que o segundo mapa também tem', () => {
    for (const id of mapCheck.unmatched) expect(real.itemById.get(id)?.confirmed, id).toBe(false)
    expect(real.itemById.get('mural-001').confirmed).toBe(true)
    expect(real.items.find((i) => i.kind === 'event').confirmed).toBe(false)
  })

  it('murais continuam no mapa depois que o post expira', () => {
    expect(itemState(realMissions, real.itemById.get('mural-001'), 'the-end-of-the-road', new Set())).toBe('available')
  })

  it('o nome do save "Pacote do Donnie" é reconhecido', () => {
    expect(findMissionInText(realMissions, '(Salvamento automático) Pacote do Donnie (17%)').mission.no).toBe(13)
  })
})

describe('leitura do save', () => {
  it('acha missão no texto, ignorando acento e caixa', () => {
    expect(findMissionInText(missions, '(Salvamento automático) MISSAO B (17%)').mission.id).toBe('m-b')
  })

  it('prefere a missão mais avançada quando acha várias', () => {
    expect(findMissionInText(missions, 'Missão A ... Missão C').mission.id).toBe('m-c')
  })

  it('retorna null sem correspondência', () => {
    expect(findMissionInText(missions, 'nada aqui')).toBeNull()
  })

  it('lê porcentagem', () => {
    expect(findPercent('Pacote do Donnie (17%)')).toBe(17)
    expect(findPercent('sem')).toBeNull()
  })
})

describe('save: proteção contra falso positivo', () => {
  it('no conteúdo, exige "(NN%)" depois do nome', () => {
    expect(findMissionInText(missions, 'lixo Missão B lixo', { requirePercent: true })).toBeNull()
    const r = findMissionInText(missions, 'lixo Missão B (42%) lixo', { requirePercent: true })
    expect([r.mission.id, r.percent]).toEqual(['m-b', 42])
  })
})
