import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import missionsData from '../data/missions.json'
import missables from '../data/missables.json'
import mapCheck from '../data/map-check.json'
import { createStore } from './store.js'
import { buildCatalog, flattenMissions, missionIndex } from './progress.js'

const ProgressContext = createContext(null)
const missions = flattenMissions(missionsData)

// Dados do mapa (Open GTA 6 Map, ~1,7 MB) ficam em public/ e são baixados à parte.
let catalogPromise
function loadCatalog() {
  catalogPromise ??= fetch('./data/leonida.json')
    .then((r) => {
      if (!r.ok) throw new Error(`Não consegui carregar os dados do mapa (HTTP ${r.status}).`)
      return r.json()
    })
    .then((mapData) => buildCatalog(missionsData, mapData, missables, mapCheck))
    .catch((e) => {
      catalogPromise = null
      throw e
    })
  return catalogPromise
}

const SPOILER_KEY = 'diario-leonida:sem-spoilers'
const REVEALED_KEY = 'diario-leonida:revelados'

function useLocalState(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw === null ? initial : JSON.parse(raw)
    } catch {
      return initial
    }
  })
  useEffect(() => localStorage.setItem(key, JSON.stringify(value)), [key, value])
  return [value, setValue]
}

export function ProgressProvider({ children }) {
  const store = useMemo(() => createStore(), [])
  const [state, setState] = useState(null)
  const [catalog, setCatalog] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    loadCatalog().then(setCatalog, (e) => setError(e.message))
  }, [])
  const [spoilerFree, setSpoilerFree] = useLocalState(SPOILER_KEY, true)
  const [revealedList, setRevealedList] = useLocalState(REVEALED_KEY, [])
  const revealed = useMemo(() => new Set(revealedList), [revealedList])

  const reload = useCallback(async () => {
    try {
      setState(await store.load())
      setError(null)
    } catch (e) {
      setError(e.message)
    }
  }, [store])

  // Carrega ao entrar e de novo quando a aba volta ao foco (pode ter mudado em outra aba).
  useEffect(() => {
    reload()
    const onVisible = () => document.visibilityState === 'visible' && reload()
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [reload])

  const run = useCallback(
    async (fn) => {
      try {
        await fn()
      } catch (e) {
        setError(e.message)
      }
      await reload()
    },
    [reload],
  )

  /** Define a última missão concluída. `source`: 'manual' | 'save'. */
  const setLastMission = useCallback(
    (missionId, { source = 'manual', saveLabel = null } = {}) =>
      run(async () => {
        const prev = missionIndex(missions, state?.lastMissionId)
        const next = missionIndex(missions, missionId)
        const forward = next > prev
        await store.setLastMission(missionId, {
          source,
          saveLabel,
          kind: forward ? 'mission_done' : 'mission_undone',
          refId: forward ? missionId : state?.lastMissionId,
        })
      }),
    [run, store, state?.lastMissionId],
  )

  const toggleItem = useCallback(
    (itemId) => {
      const value = !state?.collected.has(itemId)
      // Atualização otimista para o clique responder na hora.
      setState((s) => {
        const collected = new Set(s.collected)
        value ? collected.add(itemId) : collected.delete(itemId)
        return { ...s, collected }
      })
      return run(() => store.setCollected(itemId, value))
    },
    [run, store, state],
  )

  const reveal = useCallback((id) => setRevealedList((l) => (l.includes(id) ? l : [...l, id])), [setRevealedList])
  const isRevealed = useCallback((id) => !spoilerFree || revealed.has(id), [spoilerFree, revealed])

  const value = {
    catalog,
    missions,
    state,
    error,
    clearError: () => setError(null),
    reload,
    setLastMission,
    toggleItem,
    spoilerFree,
    setSpoilerFree,
    reveal,
    isRevealed,
  }
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>
}

export function useProgress() {
  return useContext(ProgressContext)
}
