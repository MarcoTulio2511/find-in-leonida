import { useProgress } from '../lib/ProgressContext.jsx'
import { missableWarning } from '../lib/progress.js'
import Hidden from './Hidden.jsx'

/** Aviso "antes de concluir": itens que somem + se a lista foi verificada. */
export default function MissableWarning({ mission, compact = false }) {
  const { catalog, state, toggleItem } = useProgress()
  const w = missableWarning(catalog, mission, state.collected)
  if (!w) return null
  const n = w.items.length

  let summary
  if (n > 0) summary = `${n} ${n === 1 ? 'item pode ficar indisponível' : 'itens podem ficar indisponíveis'}`
  else if (w.verified) summary = 'Nada perdível conhecido nesta missão'
  else summary = 'Ainda não sabemos se algo some aqui'

  return (
    <div className={`warning ${n > 0 ? 'warning--alert' : ''} ${compact ? 'warning--compact' : ''}`}>
      <div className="warning__head">
        <span className="warning__summary">{summary}</span>
        {!w.verified && <span className="badge badge--unverified">Não verificado</span>}
      </div>
      {n > 0 && (
        <Hidden id={`aviso:${mission.id}`} placeholder="Detalhes ocultos" inline={false}>
          <ul className="warning__list">
            {w.items.map((it) => (
              <li key={it.id}>
                <span>
                  <strong>{it.title}</strong> <span className="muted">— {it.detail}</span>
                </span>
                <span className="warning__actions">
                  <a className="link link--small" href={`#/mapa?item=${it.id}`}>
                    Ver no mapa
                  </a>
                  <button className="btn btn--small" onClick={() => toggleItem(it.id)}>
                    Peguei
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </Hidden>
      )}
    </div>
  )
}
