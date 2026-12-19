import { isLocalMode, supabase } from '../lib/store.js'
import { useProgress } from '../lib/ProgressContext.jsx'
import { useSaveWatcher } from '../lib/SaveWatcherContext.jsx'
import Logo from './Logo.jsx'

const NAV = [
  ['mapa', 'Mapa'],
  ['missoes', 'Missões'],
  ['progresso', 'Progresso'],
]

export default function Header({ page, email }) {
  const { spoilerFree, setSpoilerFree } = useProgress()
  const watcher = useSaveWatcher()
  return (
    <header className="header">
      <Logo />
      <nav className="nav">
        {NAV.map(([id, label]) => (
          <a key={id} href={`#/${id}`} className={page === id ? 'active' : ''} aria-current={page === id ? 'page' : undefined}>
            {label}
          </a>
        ))}
      </nav>
      <div className="header__right">
        {watcher.status === 'watching' && (
          <span className="chip chip--live" title="Lendo a pasta de saves">
            Save conectado
          </span>
        )}
        <button
          className={`pill ${spoilerFree ? 'pill--on' : ''}`}
          onClick={() => setSpoilerFree(!spoilerFree)}
          aria-pressed={spoilerFree}
          title={spoilerFree ? 'Nomes futuros escondidos. Clique para mostrar tudo.' : 'Mostrando tudo. Clique para esconder spoilers.'}
        >
          {spoilerFree ? 'Sem spoilers' : 'Spoilers visíveis'}
        </button>
        {!isLocalMode && (
          <button className="link" onClick={() => supabase.auth.signOut()} title={email}>
            Sair
          </button>
        )}
      </div>
    </header>
  )
}
