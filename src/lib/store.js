// Onde o progresso fica guardado: localStorage, só neste navegador (sem conta e sem servidor).
// A versão com login e sincronização pelo Supabase está no commit f009675.

const EMPTY = { lastMissionId: null, source: 'manual', saveLabel: null, updatedAt: null, collected: new Set(), activity: [] }

const LOCAL_KEY = 'diario-leonida:progresso'

export function createStore() {
  const read = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(LOCAL_KEY))
      return raw ? { ...raw, collected: new Set(raw.collected) } : { ...EMPTY, collected: new Set() }
    } catch {
      return { ...EMPTY, collected: new Set() }
    }
  }
  const write = (s) => localStorage.setItem(LOCAL_KEY, JSON.stringify({ ...s, collected: [...s.collected] }))
  const log = (s, kind, refId, source = 'manual') => {
    s.activity = [{ id: Date.now(), kind, refId, source, at: new Date().toISOString() }, ...s.activity].slice(0, 15)
  }
  return {
    async load() {
      return read()
    },
    async setLastMission(missionId, { source, saveLabel, kind, refId }) {
      const s = read()
      Object.assign(s, { lastMissionId: missionId, source, saveLabel: saveLabel ?? null, updatedAt: new Date().toISOString() })
      log(s, kind, refId, source)
      write(s)
    },
    async setCollected(itemId, value) {
      const s = read()
      value ? s.collected.add(itemId) : s.collected.delete(itemId)
      log(s, value ? 'item_collected' : 'item_uncollected', itemId)
      write(s)
    },
  }
}
