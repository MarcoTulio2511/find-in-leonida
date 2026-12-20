import { useProgress } from '../lib/ProgressContext.jsx'
import { stats } from '../lib/progress.js'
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
  missables: (
    <svg viewBox="0 0 24 24" className="ico">
      <path d="M12 3l10 18H2z" />
      <path d="M12 10v5M12 18v.5" />
    </svg>
  ),
  completion: (
    <svg viewBox="0 0 24 24" className="ico">
      <path d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8z" />
    </svg>
  ),
  'Colecionáveis': (
    <svg viewBox="0 0 24 24" className="ico">
      <path d="M12 2l10 10-10 10L2 12z" />
    </svg>
  ),
  Atividades: (
    <svg viewBox="0 0 24 24" className="ico">
      <path d="M3 12h4l3-8 4 16 3-8h4" />
    </svg>
  ),
  Crime: (
    <svg viewBox="0 0 24 24" className="ico">
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  ),
  Outros: (
    <svg viewBox="0 0 24 24" className="ico">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 8v5M12 16.5v.5" />
    </svg>
  ),
}

function KindTable({ catalog, s }) {
  return (
    <details className="card kinds">
      <summary>Por categoria</summary>
      {catalog.groups.map((g) => (
        <div key={g} className="kinds__group">
          <h3 className="eyebrow">{g}</h3>
          <ul>
            {catalog.kinds
              .filter((k) => k.group === g)
              .map((k) => {
                const c = s.byKind[k.key] ?? { done: 0, total: 0 }
                const pct = c.total ? (c.done / c.total) * 100 : 0
                return (
                  <li key={k.key} className="kinds__row">
                    <span className="dot" style={{ background: k.color }} />
                    <span className="kinds__name">
                      {k.name}
                      {k.completion && <span className="chip" title="Conta para os 100%">100%</span>}
                    </span>
                    <span className="bar bar--thin">
                      <span style={{ width: `${pct}%` }} />
                    </span>
                    <span className="muted small kinds__num">
                      {c.done}/{c.total}
                    </span>
                  </li>
                )
              })}
          </ul>
        </div>
      ))}
    </details>
  )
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
    missions.find((m) => m.id === id)?.title ?? catalog.itemById.get(id)?.title ?? catalog.missableById.get(id?.replace(/^perdivel:/, ''))?.title ?? id

  return (
    <>
      <h1>Meu progresso</h1>
      <p className="muted small">
        Fica salvo só neste navegador: limpar os dados do site apaga tudo, e ele não aparece em outro aparelho.
      </p>
      <div className="progress-grid">
        <div>
          <section className="card stats">
            <Bar icon={ICONS.missoes} label="Missões" done={s.missions.done} total={s.missions.total} unit="missões" />
            <Bar
              icon={ICONS.completion}
              label="Checklist 100%"
              done={s.completion.done}
              total={s.completion.total}
              unit="itens"
              extra={s.completion.lost > 0 && <p className="small warn-text">{s.completion.lost} ficou(aram) indisponível(is)</p>}
            />
            <Bar
              icon={ICONS.missables}
              label="Perdíveis resolvidos"
              done={s.missables.done}
              total={s.missables.total}
              unit="itens"
              extra={
                s.missables.lost > 0 && (
                  <p className="small warn-text">
                    {s.missables.lost} ficou(aram) para trás. Segundo o guia, nada disso conta para os 100%.
                  </p>
                )
              }
            />
            {catalog.groups.map((g) => {
              const c = s.byGroup[g] ?? { done: 0, total: 0, lost: 0 }
              return (
                <Bar
                  key={g}
                  icon={ICONS[g]}
                  label={g}
                  done={c.done}
                  total={c.total}
                  unit="locais"
                  extra={c.lost > 0 && <p className="small warn-text">{c.lost} ficou(aram) indisponível(is)</p>}
                />
              )
            })}
          </section>
          <KindTable catalog={catalog} s={s} />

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
