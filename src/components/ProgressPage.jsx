import { useProgress } from '../lib/ProgressContext.jsx'
import { CATEGORY_LABEL, stats } from '../lib/progress.js'
import SaveFolderPanel from './SaveFolderPanel.jsx'

function Bar({ icon, label, done, total, unit, extra }) {
  const pct = total ? Math.round((done / total) * 100) : 0
  return (
    <div className="stat">
      <span className="stat__icon">{icon}</span>
      <div className="stat__body">
        <div className="stat__head">
          <strong>{label}</strong>
          <span>
            {done} de {total} {unit}
          </span>
        </div>
        <div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
          <span style={{ width: `${pct}%` }} />
        </div>
        {extra}
      </div>
    </div>
  )
}

const ICONS = {
  missoes: (
    <svg viewBox="0 0 24 24" className="ico">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.5" />
    </svg>
  ),
  colecionavel: (
    <svg viewBox="0 0 24 24" className="ico">
      <path d="M12 2l10 10-10 10L2 12z" />
    </svg>
  ),
  atividade: (
    <svg viewBox="0 0 24 24" className="ico">
      <path d="M3 12h4l3-8 4 16 3-8h4" />
    </svg>
  ),
}

const KIND_TEXT = {
  mission_done: 'concluída',
  mission_undone: 'desmarcada',
  item_collected: 'coletado',
  item_uncollected: 'desmarcado',
}

export default function ProgressPage() {
  const { catalog, missions, state } = useProgress()
  const s = stats(catalog, missions, state.lastMissionId, state.collected)
  const findTitle = (id) =>
    missions.find((m) => m.id === id)?.title ?? catalog.items.find((i) => i.id === id)?.title ?? id

  return (
    <>
      <h1>Meu progresso</h1>
      <div className="progress-grid">
        <div>
          <section className="card stats">
            <Bar icon={ICONS.missoes} label="Missões" done={s.missions.done} total={s.missions.total} unit="missões" />
            {Object.entries(s.byCategory).map(([cat, c]) => (
              <Bar
                key={cat}
                icon={ICONS[cat]}
                label={CATEGORY_LABEL[cat] ?? cat}
                done={c.done}
                total={c.total}
                unit={(CATEGORY_LABEL[cat] ?? cat).toLowerCase()}
                extra={c.lost > 0 && <p className="small warn-text">{c.lost} ficou(aram) indisponível(is)</p>}
              />
            ))}
          </section>

          <h2 className="section-title">Atividade recente</h2>
          {state.activity.length === 0 ? (
            <p className="muted">Nada registrado ainda.</p>
          ) : (
            <ul className="activity">
              {state.activity.map((a) => {
                const name = a.refId ? findTitle(a.refId) : 'Progresso'
                const positive = a.kind === 'mission_done' || a.kind === 'item_collected'
                return (
                  <li key={a.id} className="card card--row">
                    <svg viewBox="0 0 24 24" className={`ico ${positive ? 'ico--done' : 'ico--undo'}`}>
                      <circle cx="12" cy="12" r="11" />
                      <path d="M7 12.5l3.2 3.2L17 9" />
                    </svg>
                    <span>
                      {name} {KIND_TEXT[a.kind]}
                      {a.source === 'save' && <span className="chip">via save</span>}
                    </span>
                    <time className="muted small">
                      {new Date(a.at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                    </time>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
        <SaveFolderPanel />
      </div>
    </>
  )
}
