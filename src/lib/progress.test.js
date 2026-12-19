import { describe, expect, it } from 'vitest'
import catalog from '../data/catalog.json'
import {
  findMissionInText,
  findPercent,
  flattenMissions,
  itemState,
  missableWarning,
  missionStatus,
  nextMission,
  stats,
} from './progress.js'

const missions = flattenMissions(catalog)
const byId = (id) => catalog.items.find((i) => i.id === id)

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
    expect(w.items.map((i) => i.id)).toEqual(['i-03'])
    expect(missableWarning(catalog, next, new Set(['i-03'])).items).toHaveLength(0)
  })

  it('marca perdido depois da missão e bloqueado antes de liberar', () => {
    expect(itemState(missions, byId('i-03'), 'm-a', new Set())).toBe('available')
    expect(itemState(missions, byId('i-03'), 'm-b', new Set())).toBe('lost')
    expect(itemState(missions, byId('i-03'), 'm-b', new Set(['i-03']))).toBe('collected')
    expect(itemState(missions, byId('i-15'), 'm-b', new Set())).toBe('locked')
    expect(itemState(missions, byId('i-15'), 'm-c', new Set())).toBe('available')
  })

  it('conta estatísticas', () => {
    const s = stats(catalog, missions, 'm-c', new Set(['i-01', 'a-01']))
    expect(s.missions).toEqual({ total: 8, done: 3 })
    expect(s.byCategory.colecionavel).toEqual({ total: 20, done: 1, lost: 1 })
    expect(s.byCategory.atividade.done).toBe(1)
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
