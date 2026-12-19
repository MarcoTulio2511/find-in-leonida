import { describe, expect, it } from 'vitest'
import missionsData from '../data/missions.json'
import {
  buildCatalog,
  findMissionInText,
  findPercent,
  flattenMissions,
  itemState,
  missableWarning,
  missionStatus,
  nextMission,
  stats,
} from './progress.js'

// Dados do mapa no mesmo formato compacto do public/data/leonida.json.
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
const missables = {
  'card-003': { disappearsAfter: 'm-b' },
  'race-001': { availableAfter: 'm-c' },
}
const catalog = buildCatalog(missionsData, mapData, missables)
const missions = flattenMissions(catalog)
const byId = (id) => catalog.itemById.get(id)

describe('missões', () => {
  it('ordena missões entre capítulos', () => {
    expect(missions.map((m) => m.id)).toEqual(['m-a', 'm-b', 'm-c', 'm-d', 'm-e', 'm-f', 'm-g', 'm-h'])
    expect(missions[4].chapterId).toBe('cap-2')
  })

  it('calcula a próxima missão', () => {
    expect(nextMission(missions, null).id).toBe('m-a')
    expect(nextMission(missions, 'm-a').id).toBe('m-b')
    expect(nextMission(missions, 'm-d').id).toBe('m-e')
    expect(nextMission(missions, 'm-h')).toBeNull()
  })

  it('classifica status', () => {
    expect(missionStatus(missions, missions[0], 'm-a')).toBe('done')
    expect(missionStatus(missions, missions[1], 'm-a')).toBe('next')
    expect(missionStatus(missions, missions[2], 'm-a')).toBe('future')
  })
})

describe('itens perdíveis', () => {
  it('avisa antes da missão e some quando coletado', () => {
    const next = nextMission(missions, 'm-a')
    const w = missableWarning(catalog, next, new Set())
    expect(w.verified).toBe(false)
    expect(w.items.map((i) => i.id)).toEqual(['card-003'])
    expect(missableWarning(catalog, next, new Set(['card-003'])).items).toHaveLength(0)
  })

  it('marca perdido depois da missão e bloqueado antes de liberar', () => {
    expect(itemState(missions, byId('card-003'), 'm-a', new Set())).toBe('available')
    expect(itemState(missions, byId('card-003'), 'm-b', new Set())).toBe('lost')
    expect(itemState(missions, byId('card-003'), 'm-b', new Set(['card-003']))).toBe('collected')
    expect(itemState(missions, byId('race-001'), 'm-b', new Set())).toBe('locked')
    expect(itemState(missions, byId('race-001'), 'm-c', new Set())).toBe('available')
  })

  it('conta estatísticas', () => {
    const s = stats(catalog, missions, 'm-c', new Set(['card-001', 'race-001']))
    expect(s.missions).toEqual({ total: 8, done: 3 })
    expect(s.byGroup['Colecionáveis']).toEqual({ total: 4, done: 1, lost: 1 })
    expect(s.byKind.race).toEqual({ total: 1, done: 1, lost: 0 })
    // checklist 100%: só categorias com completion (cards + race)
    expect(s.completion).toEqual({ total: 4, done: 2, lost: 1 })
  })

  it('normaliza itens do formato compacto', () => {
    expect(byId('card-001')).toMatchObject({ kind: 'card', group: 'Colecionáveis', title: 'Cartão 1' })
    expect(catalog.groups).toEqual(['Colecionáveis', 'Atividades'])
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
