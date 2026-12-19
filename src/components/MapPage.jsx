import { useEffect, useMemo, useState } from 'react'
import { CircleMarker, ImageOverlay, MapContainer, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import { useProgress } from '../lib/ProgressContext.jsx'
import { itemState, missionStatus, nextMission } from '../lib/progress.js'
import Hidden from './Hidden.jsx'
import MissableWarning from './MissableWarning.jsx'

// Fundo neutro (grade) até ligarmos o mapa real — nem o desenho da cidade vaza nada.
function neutralBackground(w, h) {
  const step = 50
  let lines = ''
  for (let x = 0; x <= w; x += step) lines += `<line x1="${x}" y1="0" x2="${x}" y2="${h}" stroke-width="${x % 250 ? 1 : 2}"/>`
  for (let y = 0; y <= h; y += step) lines += `<line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke-width="${y % 250 ? 1 : 2}"/>`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="#241b33"/><g stroke="#3a2d52">${lines}</g></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

const COLORS = {
  colecionavel: '#f2726b',
  atividade: '#7dd3c0',
  missao: '#f5c26b',
}

const FILTERS = [
  ['missao', 'Missões'],
  ['colecionavel', 'Colecionáveis'],
  ['atividade', 'Atividades'],
  ['coletados', 'Mostrar coletados'],
]

function focusFromHash() {
  return new URLSearchParams(location.hash.split('?')[1] ?? '').get('item')
}

function FlyTo({ target }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.flyTo([target.y, target.x], 1, { duration: 0.6 })
  }, [map, target])
  return null
}

export default function MapPage() {
  const { catalog, missions, state, toggleItem } = useProgress()
  const { width, height } = catalog.map
  const bounds = useMemo(() => [[0, 0], [height, width]], [width, height])
  const bg = useMemo(() => neutralBackground(width, height), [width, height])
  const [filters, setFilters] = useState({ missao: true, colecionavel: true, atividade: false, coletados: false })
  const [filtersOpen, setFiltersOpen] = useState(true)
  const [focusId, setFocusId] = useState(focusFromHash)
  const next = nextMission(missions, state.lastMissionId)
  const warnIds = new Set(catalog.items.filter((i) => next && i.disappearsAfter === next.id).map((i) => i.id))

  useEffect(() => {
    const on = () => setFocusId(focusFromHash())
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  const focus = catalog.items.find((i) => i.id === focusId)

  const items = catalog.items
    .map((it) => ({ ...it, state: itemState(missions, it, state.lastMissionId, state.collected) }))
    .filter((it) => filters[it.category] && it.state !== 'locked')
    .filter((it) => filters.coletados || it.state !== 'collected' || it.id === focusId)

  // Só mostra pins de missões já feitas e da próxima (posições futuras também são spoiler).
  const missionPins = filters.missao
    ? missions.filter((m) => m.x != null && missionStatus(missions, m, state.lastMissionId) !== 'future')
    : []

  return (
    <div className="map-page">
      <MapContainer
        crs={L.CRS.Simple}
        bounds={bounds}
        maxBounds={[[-200, -200], [height + 200, width + 200]]}
        minZoom={-2}
        maxZoom={2}
        zoomSnap={0.25}
        className="map"
        attributionControl={false}
      >
        <ImageOverlay url={bg} bounds={bounds} />
        <FlyTo target={focus} />

        {missionPins.map((m) => {
          const st = missionStatus(missions, m, state.lastMissionId)
          return (
            <CircleMarker
              key={m.id}
              center={[m.y, m.x]}
              radius={st === 'next' ? 11 : 7}
              pathOptions={{ color: COLORS.missao, fillColor: COLORS.missao, fillOpacity: st === 'next' ? 0.9 : 0.35, weight: 2 }}
            >
              <Popup>
                <p className="eyebrow">{st === 'next' ? 'Próxima missão' : 'Missão concluída'}</p>
                <strong>
                  {st === 'done' ? m.title : <Hidden id={`missao:${m.id}`} placeholder="Próxima missão">{m.title}</Hidden>}
                </strong>
              </Popup>
            </CircleMarker>
          )
        })}

        {items.map((it) => {
          const color = COLORS[it.category]
          const collected = it.state === 'collected'
          const lost = it.state === 'lost'
          const warn = warnIds.has(it.id) && !collected
          return (
            <CircleMarker
              key={it.id}
              center={[it.y, it.x]}
              radius={it.id === focusId ? 10 : 7}
              pathOptions={{
                color: warn || it.id === focusId ? '#ffffff' : color,
                weight: warn || it.id === focusId ? 3 : 1.5,
                fillColor: lost ? '#6b6178' : color,
                fillOpacity: collected || lost ? 0.25 : 0.9,
                dashArray: lost ? '3 3' : undefined,
              }}
            >
              <Popup>
                <p className="eyebrow">
                  {it.category === 'atividade' ? 'Atividade' : 'Colecionável'}
                  {collected && ' · coletado'}
                  {lost && ' · indisponível'}
                </p>
                <p>
                  <strong>
                    <Hidden id={`item:${it.id}`} placeholder="Item oculto">
                      {it.title}
                    </Hidden>
                  </strong>
                </p>
                <Hidden id={`item-detalhe:${it.id}`} placeholder="Detalhe oculto" inline={false}>
                  <p className="muted small">{it.detail}</p>
                </Hidden>
                {warn && <p className="warn-text small">Some depois da próxima missão</p>}
                {!lost && (
                  <button className={`btn btn--small ${collected ? 'btn--ghost' : 'btn--primary'}`} onClick={() => toggleItem(it.id)}>
                    {collected ? 'Desmarcar' : 'Marcar como coletado'}
                  </button>
                )}
              </Popup>
            </CircleMarker>
          )
        })}
      </MapContainer>

      <div className="map-panel map-panel--filters">
        <button className="map-panel__toggle" onClick={() => setFiltersOpen((o) => !o)} aria-expanded={filtersOpen}>
          <span>Filtros</span>
          <span aria-hidden="true">{filtersOpen ? '▴' : '▾'}</span>
        </button>
        {filtersOpen && (
          <div className="map-panel__body">
            {FILTERS.map(([key, label]) => (
              <label key={key} className="check">
                <input type="checkbox" checked={filters[key]} onChange={(e) => setFilters((f) => ({ ...f, [key]: e.target.checked }))} />
                {key !== 'coletados' && <span className="dot" style={{ background: COLORS[key] }} />}
                {label}
              </label>
            ))}
          </div>
        )}
      </div>

      {next && (
        <aside className="map-panel map-panel--next">
          <h2 className="map-panel__title">Antes da próxima missão</h2>
          <MissableWarning mission={next} compact />
        </aside>
      )}
    </div>
  )
}
