// Leitura da pasta de saves pelo navegador (File System Access API — Chrome/Edge no PC).
// Nada sai do computador: o arquivo é lido localmente; só a missão identificada vai pro Supabase.
import { findMissionInText } from './progress.js'

export const isSupported = typeof window !== 'undefined' && 'showDirectoryPicker' in window

const MAX_BYTES = 32 * 1024 * 1024
const MAX_DEPTH = 3
const CANDIDATES = 5

// ---------- IndexedDB mínimo para lembrar a pasta entre visitas ----------
const DB = 'diario-leonida'
const STORE = 'handles'
const KEY = 'pasta-saves'

function db() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
async function idb(mode, fn) {
  const d = await db()
  return new Promise((resolve, reject) => {
    const tx = d.transaction(STORE, mode)
    const req = fn(tx.objectStore(STORE))
    tx.oncomplete = () => resolve(req.result)
    tx.onerror = () => reject(tx.error)
  })
}
export const loadHandle = () => idb('readonly', (s) => s.get(KEY))
export const saveHandle = (h) => idb('readwrite', (s) => s.put(h, KEY))
export const clearHandle = () => idb('readwrite', (s) => s.delete(KEY))

export async function pickFolder() {
  const handle = await window.showDirectoryPicker({ id: 'saves-leonida', mode: 'read' })
  await saveHandle(handle)
  return handle
}

/** 'granted' | 'prompt' | 'denied'. Com `ask`, pede (precisa de clique do usuário). */
export async function permission(handle, ask = false) {
  const opts = { mode: 'read' }
  let p = await handle.queryPermission(opts)
  if (p !== 'granted' && ask) p = await handle.requestPermission(opts)
  return p
}

// ---------- Varredura ----------

async function listFiles(dir, path = '', depth = 0, out = []) {
  for await (const entry of dir.values()) {
    const p = path ? `${path}/${entry.name}` : entry.name
    if (entry.kind === 'file') {
      try {
        out.push({ path: p, file: await entry.getFile() })
      } catch {
        /* arquivo em uso pelo jogo: ignora nesta rodada */
      }
    } else if (depth < MAX_DEPTH) {
      await listFiles(entry, p, depth + 1, out)
    }
  }
  return out
}

function decodeAll(buffer) {
  const bytes = new Uint8Array(buffer)
  return [
    new TextDecoder('utf-8', { fatal: false }).decode(bytes),
    new TextDecoder('utf-16le', { fatal: false }).decode(bytes),
  ]
}

/**
 * Lê os saves mais recentes procurando o nome de uma missão do catálogo
 * no nome do arquivo ou no conteúdo. Retorna um relatório do que achou.
 */
export async function scanFolder(handle, missions) {
  const files = (await listFiles(handle)).sort((a, b) => b.file.lastModified - a.file.lastModified)
  const report = { scannedAt: Date.now(), totalFiles: files.length, newest: null, match: null }
  if (!files.length) return report
  report.newest = { path: files[0].path, modified: files[0].file.lastModified }

  for (const { path, file } of files.slice(0, CANDIDATES)) {
    const texts = [path]
    if (file.size <= MAX_BYTES) texts.push(...decodeAll(await file.arrayBuffer()))
    for (const text of texts) {
      // No conteúdo, exige o formato do menu ("Nome (17%)") para não pegar nomes soltos.
      const found = findMissionInText(missions, text, { requirePercent: text !== path })
      if (found) {
        report.match = {
          path,
          modified: file.lastModified,
          missionId: found.mission.id,
          percent: found.percent,
          where: text === path ? 'nome do arquivo' : 'conteúdo',
        }
        return report
      }
    }
  }
  return report
}
