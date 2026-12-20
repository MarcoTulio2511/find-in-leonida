import { useState } from 'react'
import { useProgress } from '../lib/ProgressContext.jsx'
import { chapterPending, missableWarning, missionIndex, missionStatus, nextMission } from '../lib/progress.js'
import Hidden from './Hidden.jsx'
import MissableWarning, { MissableRow } from './MissableWarning.jsx'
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

/** "Antes de fechar o capítulo": tudo que ainda some até o fim do capítulo atual. */
function ChapterEnd() {
  const { catalog, missions, state } = useProgress()
  const c = chapterPending(catalog, missions, state.lastMissionId, state.collected)
  if (!c) return null
  const n = c.pending.length
  return (
    <section className={`card chapter-end ${n ? 'chapter-end--alert' : ''}`}>
      <div className="chapter-end__head">
        <h2 className="detail__sub detail__sub--flush">Antes de fechar o {c.chapterTitle}</h2>
        <span className={n ? 'warn-text' : 'muted'}>
          {n ? `${n} ${n === 1 ? 'coisa pendente' : 'coisas pendentes'}` : 'Nada pendente'}
        </span>
      </div>
      {n > 0 && (
        <Hidden id={`capitulo:${c.chapterId}`} placeholder="Lista oculta" inline={false}>
          <ul className="missables">
            {c.pending.map((e) => (
              <MissableRow key={e.id} entry={e} showMission />
            ))}
          </ul>
        </Hidden>
      )}
    </section>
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

  const details = (
    <>
      <p className="mission-meta">
        <span className="chip">{selected.who}</span>
        {selected.optional && <span className="chip">Opcional</span>}
        {selected.choice && <span className="chip chip--cat">Tem escolha</span>}
      </p>
      {selected.unlocks?.length > 0 && (
        <>
          <h3 className="detail__sub">Desbloqueia</h3>
          <ul className="bullets">
            {selected.unlocks.map((u) => (
              <li key={u}>{u}</li>
            ))}
          </ul>
        </>
      )}
    </>
  )

  return (
    <>
      <h1>Registro de missões</h1>
      <SaveStatus />
      <ChapterEnd />
      <div className="missions">
        <div className="missions__list">
          {catalog.chapters.map((ch) => {
            const chMissions = missions.filter((m) => m.chapterId === ch.id)
            const done = chMissions.filter((m) => m.index <= lastIdx).length
            const open = done < chMissions.length && (done > 0 || chMissions[0].index === lastIdx + 1)
            return (
              <details key={ch.id} className="card card--flush chapter" open={open || chMissions.some((m) => m.id === selected.id)}>
                <summary className="card__title chapter__title">
                  <span>{ch.title}</span>
                  <span className="muted small">
                    {done}/{chMissions.length}
                  </span>
                </summary>
                <ul role="listbox" aria-label={ch.title}>
                  {chMissions.map((m) => {
                    const st = missionStatus(missions, m, last)
                    const hasWarn = st === 'next' && missableWarning(catalog, m, state.collected).pending.length > 0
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
                        <span className="mission-row__no">{m.no}</span>
                        <span className="mission-row__name">
                          <MissionName mission={m} status={st} />
                        </span>
                        {hasWarn && (
                          <span className="dot dot--warn" title="Algo some nesta missão" />
                        )}
                      </li>
                    )
                  })}
                </ul>
              </details>
            )
          })}
        </div>

        <article className="card missions__detail">
          <p className="eyebrow">
            {selected.chapterTitle} · Missão {selected.no} ·{' '}
            {status === 'done' ? 'Concluída' : status === 'next' ? 'Próxima' : 'Futura'}
          </p>
          <h2 className="detail__title">
            <MissionName mission={selected} status={status} />
          </h2>

          {status === 'done' ? (
            details
          ) : (
            <Hidden id={`detalhe:${selected.id}`} placeholder="Quem joga e o que desbloqueia: oculto" inline={false}>
              {details}
            </Hidden>
          )}

          {status === 'next' && (
            <>
              <h3 className="detail__sub">Antes de começar</h3>
              <MissableWarning mission={selected} />
            </>
          )}
          {status === 'future' && (
            <>
              <h3 className="detail__sub">Antes de começar</h3>
              <Hidden id={`aviso-futuro:${selected.id}`} placeholder="Avisos ocultos" inline={false}>
                <MissableWarning mission={selected} />
              </Hidden>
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
          <p className="small muted source">
            Missões e perdíveis:{' '}
            <a href={catalog.missionsSource?.url} target="_blank" rel="noreferrer">
              {catalog.missionsSource?.name}
            </a>
            , resumidos em pt-BR e comparados com outros guias.
          </p>
        </article>
      </div>
    </>
  )
}
