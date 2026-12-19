import { useProgress } from '../lib/ProgressContext.jsx'
import { useSaveWatcher } from '../lib/SaveWatcherContext.jsx'

const fmt = (t) =>
  new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

/** Faixa curta mostrando de onde veio o progresso atual. */
export default function SaveStatus() {
  const { state, missions } = useProgress()
  const w = useSaveWatcher()
  const last = missions.find((m) => m.id === state.lastMissionId)

  return (
    <div className="save-status">
      <span>
        {last ? (
          <>
            Última concluída: <strong>{last.title}</strong>
            {state.updatedAt && <span className="muted"> · {fmt(state.updatedAt)}</span>}
            {state.source === 'save' && <span className="chip">via save</span>}
          </>
        ) : (
          'Nenhuma missão concluída ainda'
        )}
      </span>
      {w.status === 'needs-permission' && (
        <button className="btn btn--small" onClick={w.resume}>
          Reconectar pasta dos saves
        </button>
      )}
      {w.status === 'idle' && (
        <a className="link link--small" href="#/progresso">
          Conectar pasta dos saves
        </a>
      )}
      {w.applied && w.status === 'watching' && (
        <span className="chip chip--live">{w.applied.forward ? 'Atualizado pelo save' : 'Save mais antigo carregado'}</span>
      )}
    </div>
  )
}
