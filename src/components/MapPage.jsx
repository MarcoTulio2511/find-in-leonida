import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AttributionControl, MapContainer, Popup, TileLayer, ZoomControl, useMap } from 'react-leaflet'
import L from 'leaflet'
import { useProgress } from '../lib/ProgressContext.jsx'
import { itemState, nextMission } from '../lib/progress.js'
import Hidden from './Hidden.jsx'
import MissableWarning from './MissableWarning.jsx'

const FILTERS_KEY = 'diario-leonida:filtros-mapa'
const STYLE_KEY = 'diario-leonida:estilo-mapa'

// Dados em "unidades do mapa" (quadrado de 1024, y para baixo). No Leaflet CRS.Simple: [-y, x].
const toLatLng = (it) => [-it.y, it.x]

function focusFromHash() {
  return new URLSearchParams(location.hash.split('?')[1] ?? '').get('item')
}

function useStored(key, initial) {
  const [v, setV] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? initial
    } catch {
      return initial
    }
  })
  useEffect(() => localStorage.setItem(key, JSON.stringify(v)), [key, v])
  return [v, setV]
}

/** Desenha milhares de pins em canvas (bem mais leve que um componente React por pin). */
function PinLayer({ items, colors, warnIds, focusId, onSelect }) {
  const map = useMap()
  const renderer = useMemo(() => L.canvas({ padding: 0.5, tolerance: 4 }), [])
  const layerRef = useRef(null)

  useEffect(() => {
    const group = L.layerGroup().addTo(map)
    layerRef.current = group
    return () => group.remove()
  }, [map])

  useEffect(() => {
    const group = layerRef.current
    group.clearLayers()
    for (const it of items) {
      const color = colors[it.kind] ?? '#ffffff'
      const done = it.state === 'collected'
      const lost = it.state === 'lost'
      const ring = warnIds.has(it.id) || it.id === focusId
      L.circleMarker(toLatLng(it), {
        renderer,
        radius: it.id === focusId ? 9 : 6,
        color: ring ? '#ffffff' : '#120d1a',
        weight: ring ? 3 : 1,
        fillColor: lost ? '#6b6178' : color,
        fillOpacity: done || lost ? 0.3 : 0.95,
        bubblingMouseEvents: false,
      })
        .on('click', () => onSelect(it.id))
        .addTo(group)
    }
  }, [items, colors, warnIds, focusId, renderer, onSelect])

  return null
}

function FlyTo({ target }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.flyTo(toLatLng(target), Math.max(map.getZoom(), 3), { duration: 0.6 })
  }, [map, target])
  return null
}

function ItemPopup({ item, kind, onClose }) {
  const { catalog, toggleItem } = useProgress()
  const collected = item.state === 'collected'
  const lost = item.state === 'lost'
  const wide = window.matchMedia('(min-width: 1100px)').matches
  return (
    <Popup position={toLatLng(item)} eventHandlers={{ remove: onClose }} maxWidth={300}
      autoPanPaddingTopLeft={wide ? [320, 40] : [16, 16]}
      autoPanPaddingBottomRight={wide ? [300, 40] : [16, 16]}>
      <p className="eyebrow">
        {kind?.icon} {kind?.name ?? item.kind}
        {item.area && ` · ${item.area}`}
      </p>
      <p className="popup__title">
        <Hidden id={`item:${item.id}`} placeholder="Nome oculto">
          {item.title}
        </Hidden>
      </p>
      {(item.detail || item.screenshot) && (
        <Hidden id={`item-detalhe:${item.id}`} placeholder="Dica e foto ocultas" inline={false}>
          {item.type && <p className="muted small">{item.type}</p>}
          {item.detail && <p className="small">{item.detail}</p>}
          {item.screenshot && (
            <img className="popup__shot" src={catalog.map.screenshots + item.screenshot} alt="" loading="lazy" />
          )}
        </Hidden>
      )}
      {!item.confirmed && (
        <p>
          <span className="badge badge--unverified" title="Só uma fonte tem este ponto; nenhum segundo mapa confirmou">
            Não verificado
          </span>
        </p>
      )}
      {item.edition && <p className="small warn-text">Só em edição especial ({item.edition})</p>}
      {item.disappearsAfter && !collected && !lost && <p className="small warn-text">Pode sumir com o avanço da história</p>}
      {lost ? (
        <p className="small muted">Indisponível: a missão em que ele some já foi concluída.</p>
      ) : (
        <button className={`btn btn--small ${collected ? 'btn--ghost' : 'btn--primary'}`} onClick={() => toggleItem(item.id)}>
          {collected ? 'Desmarcar' : 'Marcar como encontrado'}
        </button>
      )}
    </Popup>
  )
}

export default function MapPage() {
  const { catalog, missions, state } = useProgress()
  const { kinds, groups, map: mapInfo, source } = catalog
  const b = mapInfo.bounds
  const bounds = useMemo(() => L.latLngBounds([-b.maxY, b.minX], [-b.minY, b.maxX]), [b])

  const [enabled, setEnabled] = useStored(FILTERS_KEY, [])
  const [showFound, setShowFound] = useStored(FILTERS_KEY + ':encontrados', false)
  const [style, setStyle] = useStored(STYLE_KEY, 'night')
  const narrow = () => window.matchMedia('(max-width: 760px)').matches
  const [panelOpen, setPanelOpen] = useState(() => !narrow())
  const [openGroups, setOpenGroups] = useState(() => new Set([groups[0]]))
  const [selectedId, setSelectedId] = useState(focusFromHash)

  useEffect(() => {
    const on = () => setSelectedId(focusFromHash())
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])

  const next = nextMission(missions, state.lastMissionId)
  const warnIds = useMemo(
    () => new Set(catalog.items.filter((i) => next && i.disappearsAfter === next.id).map((i) => i.id)),
    [catalog, next],
  )
  const colors = useMemo(() => Object.fromEntries(kinds.map((k) => [k.key, k.color])), [kinds])
  const enabledSet = useMemo(() => new Set(enabled), [enabled])

  const counts = useMemo(() => {
    const c = {}
    for (const it of catalog.items) {
      const k = (c[it.kind] ??= { total: 0, done: 0 })
      k.total++
      if (state.collected.has(it.id)) k.done++
    }
    return c
  }, [catalog, state.collected])

  const withState = useMemo(
    () => catalog.items.map((it) => ({ ...it, state: itemState(missions, it, state.lastMissionId, state.collected) })),
    [catalog, missions, state.lastMissionId, state.collected],
  )
  const visible = useMemo(
    () =>
      withState.filter(
        (it) =>
          it.id === selectedId ||
          (enabledSet.has(it.kind) && it.state !== 'locked' && (showFound || it.state !== 'collected')),
      ),
    [withState, enabledSet, showFound, selectedId],
  )
  const selected = selectedId ? withState.find((i) => i.id === selectedId) : null
  // No celular o painel cobre o mapa: fecha ao escolher um pin.
  const selectPin = useCallback((id) => {
    setSelectedId(id)
    if (narrow()) setPanelOpen(false)
  }, [])

  const toggleKind = (key) => setEnabled((e) => (e.includes(key) ? e.filter((k) => k !== key) : [...e, key]))
  const setGroup = (group, on) => {
    const keys = kinds.filter((k) => k.group === group).map((k) => k.key)
    setEnabled((e) => (on ? [...new Set([...e, ...keys])] : e.filter((k) => !keys.includes(k))))
  }

  return (
    <div className="map-page">
      <MapContainer
        crs={L.CRS.Simple}
        bounds={bounds}
        maxBounds={bounds.pad(0.25)}
        minZoom={0}
        maxZoom={7}
        zoomSnap={0.5}
        className="map"
        attributionControl={false}
        zoomControl={false}
      >
        <ZoomControl position="bottomright" />
        <TileLayer
          key={style}
          url={mapInfo.tiles.replace('{style}', style)}
          tileSize={256}
          maxNativeZoom={mapInfo.maxNativeZoom}
          maxZoom={7}
          noWrap
          bounds={bounds}
        />
        <AttributionControl
          position="bottomleft"
          prefix={`Mapa e dados: <a href="${source.url}" target="_blank" rel="noreferrer">${source.name}</a> (${source.license}, adaptado) · GTA © Rockstar Games`}
        />
        <PinLayer items={visible} colors={colors} warnIds={warnIds} focusId={selectedId} onSelect={selectPin} />
        <FlyTo target={focusFromHash() === selectedId ? selected : null} />
        {selected && (
          <ItemPopup key={selected.id} item={selected} kind={catalog.kindByKey[selected.kind]} onClose={() => setSelectedId((cur) => (cur === selected.id ? null : cur))} />
        )}
      </MapContainer>

      <div className={`map-panel map-panel--filters ${panelOpen ? 'is-open' : ''}`}>
        <button className="map-panel__toggle" onClick={() => setPanelOpen((o) => !o)} aria-expanded={panelOpen}>
          <span>
            Filtros {enabled.length > 0 && <span className="chip">{enabled.length}</span>}
          </span>
          <span aria-hidden="true">{panelOpen ? '▴' : '▾'}</span>
        </button>
        {panelOpen && (
          <div className="map-panel__body">
            <div className="row row--tight">
              <label className="check">
                <input type="checkbox" checked={showFound} onChange={(e) => setShowFound(e.target.checked)} />
                Mostrar encontrados
              </label>
              <button className="link link--small" onClick={() => setStyle(style === 'night' ? 'day' : 'night')}>
                {style === 'night' ? 'Mapa de dia' : 'Mapa de noite'}
              </button>
            </div>
            {enabled.length === 0 && <p className="small muted">Escolha o que mostrar no mapa.</p>}
            {groups.map((g) => {
              const gk = kinds.filter((k) => k.group === g)
              const on = gk.filter((k) => enabledSet.has(k.key)).length
              const open = openGroups.has(g)
              return (
                <section key={g} className="filter-group">
                  <div className="filter-group__head">
                    <button
                      className="filter-group__name"
                      aria-expanded={open}
                      onClick={() =>
                        setOpenGroups((s) => {
                          const n = new Set(s)
                          n.has(g) ? n.delete(g) : n.add(g)
                          return n
                        })
                      }
                    >
                      {open ? '▾' : '▸'} {g} <span className="muted small">{on > 0 && `${on}/${gk.length}`}</span>
                    </button>
                    <button className="link link--small" onClick={() => setGroup(g, on < gk.length)}>
                      {on < gk.length ? 'Todos' : 'Nenhum'}
                    </button>
                  </div>
                  {open &&
                    gk.map((k) => (
                      <label key={k.key} className="check check--kind">
                        <input type="checkbox" checked={enabledSet.has(k.key)} onChange={() => toggleKind(k.key)} />
                        <span className="dot" style={{ background: k.color }} />
                        <span className="check__label">{k.name}</span>
                        <span className="muted small">
                          {counts[k.key]?.done ?? 0}/{counts[k.key]?.total ?? 0}
                        </span>
                      </label>
                    ))}
                </section>
              )
            })}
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
