import { useProgress } from '../lib/ProgressContext.jsx'
import { missableDone, missableKey, missableWarning } from '../lib/progress.js'
import Hidden from './Hidden.jsx'

const NOTE_LABEL = { noReturn: 'Ponto sem volta', beforeStart: 'Antes de começar', carry: 'Vale para depois' }

/** Uma linha de perdível: categoria, título, como resolver, link pro mapa e "Feito". */
export function MissableRow({ entry, showMission }) {
  const { state, toggleItem } = useProgress()
  const done = missableDone(entry, state.collected)
  const firstMapId = entry.mapIds?.[0]
  return (
    <li className={`missable ${done ? 'is-done' : ''}`}>
      <div className="missable__head">
        <span className="chip chip--cat">{entry.category}</span>
        <strong>{entry.title}</strong>
        {entry.altCopy && (
          <span className="chip" title="Existe outra cópia em outro lugar do mapa">
            tem outra cópia
          </span>
        )}
        {entry.check?.status === 'disputed' && <span className="badge badge--unverified">Não verificado</span>}
      </div>
      <p className="small muted">{entry.detail}</p>
      {entry.check?.note && <p className="small warn-text">{entry.check.note}</p>}
      {showMission && entry.mission && (
        <p className="small">
          Some em: <strong>#{entry.mission.no ?? entry.mission.index + 1}</strong>{' '}
          <Hidden id={`missao:${entry.mission.id}`} placeholder="missão oculta">
            {entry.mission.title}
          </Hidden>
          {entry.during && ' (durante a missão)'}
        </p>
      )}
      <div className="missable__actions">
        {firstMapId && (
          <a className="link link--small" href={`#/mapa?item=${firstMapId}`}>
            Ver no mapa{entry.mapIds.length > 1 ? ` (${entry.mapIds.length})` : ''}
          </a>
        )}
        <label className="check check--small">
          <input type="checkbox" checked={done} onChange={() => toggleItem(missableKey(entry.id))} disabled={done && !state.collected.has(missableKey(entry.id))} />
          {done ? 'Feito' : 'Marcar como feito'}
        </label>
      </div>
    </li>
  )
}

/** Aviso "antes de começar": avisos da missão + o que some nela. */
export default function MissableWarning({ mission, compact = false }) {
  const { catalog, state } = useProgress()
  const w = missableWarning(catalog, mission, state.collected)
  if (!w) return null
  const n = w.pending.length
  const doneCount = w.all.length - n

  let summary
  if (n > 0) summary = `${n} ${n === 1 ? 'coisa some' : 'coisas somem'} nesta missão`
  else if (w.all.length > 0) summary = 'Tudo resolvido aqui'
  else if (w.verified) summary = 'Nada perdível conhecido nesta missão'
  else summary = 'Ainda não sabemos se algo some aqui'

  return (
    <div className={`warning ${n > 0 || w.notes.some((x) => x.type !== 'carry') ? 'warning--alert' : ''} ${compact ? 'warning--compact' : ''}`}>
      {w.notes.map((note, i) => (
        <p key={i} className={`note note--${note.type}`}>
          <strong>{NOTE_LABEL[note.type]}:</strong> {note.text}
        </p>
      ))}
      <div className="warning__head">
        <span className="warning__summary">{summary}</span>
        {doneCount > 0 && n > 0 && <span className="chip">{doneCount} já feito(s)</span>}
        {!w.verified && <span className="badge badge--unverified">Não verificado</span>}
      </div>
      {n > 0 && (
        <Hidden id={`aviso:${mission.id}`} placeholder="Detalhes ocultos" inline={false}>
          {w.before.length > 0 && (
            <>
              {w.during.length > 0 && <p className="eyebrow">Resolva antes de começar</p>}
              <ul className="missables">{w.before.map((e) => <MissableRow key={e.id} entry={e} />)}</ul>
            </>
          )}
          {w.during.length > 0 && (
            <>
              <p className="eyebrow">Durante a missão</p>
              <ul className="missables">{w.during.map((e) => <MissableRow key={e.id} entry={e} />)}</ul>
            </>
          )}
        </Hidden>
      )}
    </div>
  )
}
