// Onde o progresso fica guardado. Duas implementações com a mesma interface:
// - Supabase (padrão quando .env.local está preenchido): sincroniza PC e celular.
// - Local (localStorage): modo de teste quando o Supabase não está configurado.
import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = url && anonKey ? createClient(url, anonKey) : null
export const isLocalMode = !supabase

const EMPTY = { lastMissionId: null, source: 'manual', saveLabel: null, updatedAt: null, collected: new Set(), activity: [] }

// ---------------- Supabase ----------------

function supabaseStore(userId) {
  const check = ({ error }) => {
    if (error) throw new Error(error.message)
  }
  const log = (kind, refId, source = 'manual') =>
    supabase.from('activity_log').insert({ user_id: userId, kind, ref_id: refId, source }).then(check)

  return {
    async load() {
      const [p, items, act] = await Promise.all([
        supabase.from('story_progress').select('*').eq('user_id', userId).maybeSingle(),
        supabase.from('collected_items').select('item_id').eq('user_id', userId),
        supabase.from('activity_log').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(15),
      ])
      for (const r of [p, items, act]) check(r)
      return {
        lastMissionId: p.data?.last_mission_id ?? null,
        source: p.data?.source ?? 'manual',
        saveLabel: p.data?.save_label ?? null,
        updatedAt: p.data?.updated_at ?? null,
        collected: new Set(items.data.map((r) => r.item_id)),
        activity: act.data.map((r) => ({ id: r.id, kind: r.kind, refId: r.ref_id, source: r.source, at: r.created_at })),
      }
    },
    async setLastMission(missionId, { source, saveLabel, kind, refId }) {
      check(
        await supabase.from('story_progress').upsert({
          user_id: userId,
          last_mission_id: missionId,
          source,
          save_label: saveLabel ?? null,
          updated_at: new Date().toISOString(),
        }),
      )
      await log(kind, refId, source)
    },
    async setCollected(itemId, value) {
      if (value) {
        check(await supabase.from('collected_items').upsert({ user_id: userId, item_id: itemId }))
      } else {
        check(await supabase.from('collected_items').delete().eq('user_id', userId).eq('item_id', itemId))
      }
      await log(value ? 'item_collected' : 'item_uncollected', itemId)
    },
  }
}

// ---------------- Local ----------------

const LOCAL_KEY = 'diario-leonida:progresso'

function localStore() {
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

export function createStore(userId) {
  return supabase ? supabaseStore(userId) : localStore()
}
