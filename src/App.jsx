import { useEffect, useState } from 'react'
import { ProgressProvider, useProgress } from './lib/ProgressContext.jsx'
import { SaveWatcherProvider } from './lib/SaveWatcherContext.jsx'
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

function Shell() {
  const page = useHashPage()
  const { state, catalog, error, clearError } = useProgress()
  const Page = PAGES[page]
  return (
    <div className="app">
      <Header page={page} />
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
  return (
    <ProgressProvider>
      <SaveWatcherProvider>
        <Shell />
      </SaveWatcherProvider>
    </ProgressProvider>
  )
}
