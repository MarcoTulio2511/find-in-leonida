import { useState } from 'react'
import { useProgress } from '../lib/ProgressContext.jsx'
import { missionIndex, missionStatus, nextMission } from '../lib/progress.js'
import Hidden from './Hidden.jsx'
import MissableWarning from './MissableWarning.jsx'
import SaveStatus from './SaveStatus.jsx'

const ICON = {
  done: (
    <svg viewBox="0 0 24 24" className="ico ico--done" aria-label="Concluída">
      <circle cx="12" cy="12" r="11" />
      <path d="M7 12.5l3.2 3.2L17 9" />
    </svg>
  ),
  next: (
    <svg viewBox="0 0 24 24" className="ico ico--next" aria-label="Próxima">
      <circle cx="12" cy="12" r="10" />
    </svg>
  ),
  future: (
    <svg viewBox="0 0 24 24" className="ico ico--future" aria-label="Futura">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  ),
}

function MissionName({ mission, status }) {
  if (status === 'done') return mission.title
  return (
    <Hidden id={`missao:${mission.id}`} placeholder={status === 'next' ? 'Próxima missão' : 'Missão futura'}>
      {mission.title}
    </Hidden>
  )
}

export default function MissionsPage() {
  const { catalog, missions, state, setLastMission } = useProgress()
  const last = state.lastMissionId
  const next = nextMission(missions, last)
  const [selectedId, setSelectedId] = useState(next?.id ?? missions.at(-1).id)
  const selected = missions.find((m) => m.id === selectedId) ?? missions[0]
  const status = missionStatus(missions, selected, last)
  const lastIdx = missionIndex(missions, last)

  function complete(mission) {
    const skipping = mission.index - lastIdx - 1
    if (skipping > 0 && !confirm(`Isso também marca ${skipping} missão(ões) anterior(es) como concluída(s). Continuar?`)) return
    setLastMission(mission.id)
    const after = missions[mission.index + 1]
    if (after) setSelectedId(after.id)
  }

  function undoTo(mission) {
    const prev = missions[mission.index - 1]
    setLastMission(prev?.id ?? null)
    setSelectedId(mission.id)
  }

  return (
    <>
      <h1>Registro de missões</h1>
      <SaveStatus />
      <div className="missions">
        <div className="missions__list">
          {catalog.chapters.map((ch) => (
            <section key={ch.id} className="card card--flush">
              <h2 className="card__title">{ch.title}</h2>
              <ul role="listbox" aria-label={ch.title}>
                {missions
                  .filter((m) => m.chapterId === ch.id)
                  .map((m) => {
                    const st = missionStatus(missions, m, last)
                    return (
                      <li
                        key={m.id}
                        role="option"
                        aria-selected={m.id === selected.id}
                        tabIndex={0}
                        className={`mission-row mission-row--${st} ${m.id === selected.id ? 'is-selected' : ''}`}
                        onClick={() => setSelectedId(m.id)}
                        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setSelectedId(m.id)}
                      >
                        {ICON[st]}
                        <span>
                          <MissionName mission={m} status={st} />
                        </span>
                      </li>
                    )
                  })}
              </ul>
            </section>
          ))}
        </div>

        <article className="card missions__detail">
          <p className="eyebrow">
            {selected.chapterTitle} · {status === 'done' ? 'Concluída' : status === 'next' ? 'Próxima' : 'Futura'}
          </p>
          <h2 className="detail__title">
            <MissionName mission={selected} status={status} />
          </h2>

          {status === 'done' ? (
            <p>{selected.detail}</p>
          ) : (
            <Hidden id={`detalhe:${selected.id}`} placeholder="Descrição oculta" inline={false}>
              <p>{selected.detail}</p>
            </Hidden>
          )}

          {status !== 'done' && (
            <>
              <h3 className="detail__sub">Antes de começar</h3>
              <MissableWarning mission={selected} />
            </>
          )}

          <div className="detail__actions">
            {status !== 'done' && (
              <button className="btn btn--primary btn--block" onClick={() => complete(selected)}>
                Marcar como concluída
              </button>
            )}
            {status === 'done' && (
              <button className="btn btn--ghost btn--block" onClick={() => undoTo(selected)}>
                {selected.id === last ? 'Desfazer conclusão' : 'Voltar o progresso para antes desta missão'}
              </button>
            )}
          </div>
        </article>
      </div>
    </>
  )
}
