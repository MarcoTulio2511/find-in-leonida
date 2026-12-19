import { useEffect, useState } from 'react'
import { isLocalMode, supabase } from './lib/store.js'
import { ProgressProvider, useProgress } from './lib/ProgressContext.jsx'
import { SaveWatcherProvider } from './lib/SaveWatcherContext.jsx'
import Login from './components/Login.jsx'
import Header from './components/Header.jsx'
import MapPage from './components/MapPage.jsx'
import MissionsPage from './components/MissionsPage.jsx'
import ProgressPage from './components/ProgressPage.jsx'

const PAGES = { mapa: MapPage, missoes: MissionsPage, progresso: ProgressPage }

function useHashPage() {
  const read = () => {
    const p = location.hash.replace(/^#\/?/, '').split('?')[0]
    return PAGES[p] ? p : 'missoes'
  }
  const [page, setPage] = useState(read)
  useEffect(() => {
    const on = () => setPage(read())
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return page
}

function useSession() {
  const [session, setSession] = useState(isLocalMode ? { user: { id: 'local', email: 'modo local' } } : undefined)
  useEffect(() => {
    if (isLocalMode) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  return session
}

function Shell({ session }) {
  const page = useHashPage()
  const { state, catalog, error, clearError } = useProgress()
  const Page = PAGES[page]
  return (
    <div className="app">
      <Header page={page} email={session.user.email} />
      {isLocalMode && (
        <div className="banner">
          Modo local: Supabase não configurado, o progresso fica só neste navegador. Veja o README.
        </div>
      )}
      {error && (
        <div className="banner banner--error" role="alert">
          {error} <button className="link" onClick={clearError}>fechar</button>
        </div>
      )}
      <main className={`page page--${page}`}>{state && catalog ? <Page /> : <p className="muted pad">Carregando…</p>}</main>
    </div>
  )
}

export default function App() {
  const session = useSession()
  if (session === undefined) return <p className="muted pad">Carregando…</p>
  if (!session) return <Login />
  return (
    <ProgressProvider userId={session.user.id}>
      <SaveWatcherProvider>
        <Shell session={session} />
      </SaveWatcherProvider>
    </ProgressProvider>
  )
}
