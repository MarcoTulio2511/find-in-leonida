import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useProgress } from './ProgressContext.jsx'
import { missionIndex } from './progress.js'
import { clearHandle, isSupported, loadHandle, permission, pickFolder, scanFolder } from './saveFolder.js'

const Ctx = createContext(null)
const POLL_MS = 10_000

/**
 * status: 'unsupported' | 'idle' (sem pasta) | 'needs-permission' | 'watching' | 'error'
 * Enquanto a aba estiver aberta e visível, relê a pasta a cada 10 s.
 */
export function SaveWatcherProvider({ children }) {
  const { missions, state, setLastMission } = useProgress()
  const [status, setStatus] = useState(isSupported ? 'idle' : 'unsupported')
  const [handle, setHandle] = useState(null)
  const [report, setReport] = useState(null)
  const [error, setError] = useState(null)
  const [applied, setApplied] = useState(null)
  const appliedKey = useRef(null)
  const progressRef = useRef(state)
  progressRef.current = state
  const setLastRef = useRef(setLastMission)
  setLastRef.current = setLastMission

  // Recupera a pasta lembrada da visita anterior.
  useEffect(() => {
    if (!isSupported) return
    loadHandle()
      .then(async (h) => {
        if (!h) return
        setHandle(h)
        setStatus((await permission(h)) === 'granted' ? 'watching' : 'needs-permission')
      })
      .catch(() => {})
  }, [])

  const scan = useCallback(async () => {
    if (!handle) return
    try {
      const r = await scanFolder(handle, missions)
      setReport(r)
      setError(null)
      const m = r.match
      const current = progressRef.current
      if (!m || !current) return
      const key = `${m.path}@${m.modified}`
      const savedIsNewer = m.modified > Date.parse(current.updatedAt ?? 0)
      if (m.missionId !== current.lastMissionId && savedIsNewer && appliedKey.current !== key) {
        appliedKey.current = key
        const forward = missionIndex(missions, m.missionId) > missionIndex(missions, current.lastMissionId)
        setApplied({ missionId: m.missionId, at: Date.now(), forward })
        await setLastRef.current(m.missionId, { source: 'save', saveLabel: m.path })
      }
    } catch (e) {
      if (e.name === 'NotAllowedError' || e.name === 'SecurityError') setStatus('needs-permission')
      else {
        setError(e.message)
        setStatus('error')
      }
    }
  }, [handle, missions])

  useEffect(() => {
    if (status !== 'watching') return
    scan()
    const id = setInterval(() => document.visibilityState === 'visible' && scan(), POLL_MS)
    const onVisible = () => document.visibilityState === 'visible' && scan()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [status, scan])

  const connect = useCallback(async () => {
    try {
      const h = await pickFolder()
      setHandle(h)
      setReport(null)
      setStatus('watching')
    } catch (e) {
      if (e.name !== 'AbortError') {
        setError(e.message)
        setStatus('error')
      }
    }
  }, [])

  const resume = useCallback(async () => {
    if (handle && (await permission(handle, true)) === 'granted') setStatus('watching')
  }, [handle])

  const disconnect = useCallback(async () => {
    await clearHandle()
    setHandle(null)
    setReport(null)
    setApplied(null)
    setStatus(isSupported ? 'idle' : 'unsupported')
  }, [])

  const value = { status, folderName: handle?.name, report, error, applied, connect, resume, disconnect, scanNow: scan }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useSaveWatcher = () => useContext(Ctx)
