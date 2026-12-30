// Rota de colecionáveis: escolha os tipos, veja o caminho pelo mapa e, ao marcar um item, a rota recomeça dele.
// Arquivo à parte. O app só expõe o mapa em window.__leonida (uma linha no bundle).
(() => {
  const BASE = new URL('.', document.currentScript.src).href
  const PROGRESS = 'diario-leonida:progresso' // onde o app guarda o que foi encontrado
  const CONFIG = 'diario-leonida:rota'
  const STOPS_SHOWN = 8 // paradas numeradas no mapa
  const LIST_SHOWN = 5 // paradas na lista do painel
  const BUDGET_MS = 500 // tempo máximo de refinamento da rota

  const read = (k) => {
    try {
      return JSON.parse(localStorage.getItem(k))
    } catch {
      return null
    }
  }
  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props)
    node.append(...children)
    return node
  }
  const collected = () => new Set(read(PROGRESS)?.collected ?? [])

  let data = null // { kinds, items }
  let cfg = { kinds: [], on: false, start: null, ...read(CONFIG) }
  let route = [] // itens, na ordem
  let seen = collected()
  let open = false
  let drawnMap = null
  let group = null
  const save = () => localStorage.setItem(CONFIG, JSON.stringify(cfg))

  // ---------- Cálculo da rota ----------
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

  // Vizinho mais próximo a partir do início + 2-opt (caminho aberto, início fixo).
  function plan(start, items) {
    const pts = [start, ...items]
    const n = pts.length
    const order = [0]
    const left = new Set(Array.from({ length: n - 1 }, (_, i) => i + 1))
    while (left.size) {
      const from = pts[order[order.length - 1]]
      let best = -1
      let bestD = Infinity
      for (const i of left) {
        const d = dist(from, pts[i])
        if (d < bestD) {
          bestD = d
          best = i
        }
      }
      order.push(best)
      left.delete(best)
    }
    const stop = performance.now() + BUDGET_MS
    const p = (i) => pts[order[i]]
    let improved = true
    while (improved && performance.now() < stop) {
      improved = false
      for (let i = 1; i < n - 1; i++) {
        for (let j = i + 1; j < n; j++) {
          const before = dist(p(i - 1), p(i)) + (j < n - 1 ? dist(p(j), p(j + 1)) : 0)
          const after = dist(p(i - 1), p(j)) + (j < n - 1 ? dist(p(i), p(j + 1)) : 0)
          if (after < before - 1e-9) {
            for (let a = i, b = j; a < b; a++, b--) [order[a], order[b]] = [order[b], order[a]]
            improved = true
          }
        }
        if (performance.now() > stop) break
      }
    }
    return order.slice(1).map((i) => pts[i])
  }

  const startPoint = () => {
    if (cfg.start) return cfg.start
    const c = window.__leonida?.map?.getCenter()
    return c ? { x: c.lng, y: -c.lat } : { x: 496, y: 480 }
  }

  function recalc() {
    if (!data || !cfg.on) return
    const done = collected()
    const wanted = new Set(cfg.kinds)
    const items = data.items.filter((i) => wanted.has(i.k) && !done.has(i.id))
    route = items.length ? plan(startPoint(), items) : []
    draw()
    render()
  }

  // ---------- Mapa ----------
  function draw() {
    const api = window.__leonida
    const map = api?.map
    if (!map || !map._container?.isConnected) return
    const L = api.L
    if (drawnMap !== map) {
      drawnMap = map
      group = null
    }
    if (!map.getPane('rota')) {
      const pane = map.createPane('rota')
      pane.style.zIndex = 450
      pane.style.pointerEvents = 'none'
    }
    if (group) group.remove()
    group = L.layerGroup().addTo(map)
    if (!cfg.on || !route.length) return
    const ll = (i) => [-i.y, i.x]
    const start = startPoint()
    L.polyline([ll(start), ...route.map(ll)], { pane: 'rota', color: '#f2726b', weight: 3, opacity: 0.85, interactive: false }).addTo(group)
    L.polyline([ll(start), ll(route[0])], { pane: 'rota', color: '#ffffff', weight: 4, dashArray: '2 8', interactive: false }).addTo(group)
    L.circleMarker(ll(start), { pane: 'rota', radius: 7, color: '#ffffff', weight: 3, fillOpacity: 0, interactive: false }).addTo(group)
    route.slice(0, STOPS_SHOWN).forEach((it, n) => {
      L.marker(ll(it), {
        pane: 'rota',
        interactive: false,
        keyboard: false,
        icon: L.divIcon({ className: 'rota-pin' + (n ? '' : ' rota-pin--next'), html: String(n + 1), iconSize: [22, 22] }),
      }).addTo(group)
    })
  }

  function fly(it) {
    const map = window.__leonida?.map
    if (map) map.flyTo([-it.y, it.x], Math.max(map.getZoom(), 3), { duration: 0.6 })
  }

  // ---------- Painel ----------
  document.head.append(
    el('style', {
      textContent: `
.rota-fab{position:fixed;z-index:1200;right:12px;bottom:calc(var(--nav-h,64px) + var(--safe-b,0px) + 76px);display:flex;align-items:center;gap:.4rem;padding:.6rem .9rem;border-radius:999px;border:1px solid var(--line,#3a2f4d);background:var(--surface,#1d1726);color:var(--text,#f3eef8);font:inherit;font-weight:600;box-shadow:0 4px 14px #0008;cursor:pointer}
.rota-fab--on{background:var(--accent,#f2726b);border-color:var(--accent,#f2726b);color:var(--accent-ink,#1a1220)}
.rota-panel{position:fixed;z-index:1300;right:12px;bottom:calc(var(--nav-h,64px) + var(--safe-b,0px) + 124px);width:min(340px,calc(100vw - 24px));max-height:min(62vh,560px);overflow:auto;padding:1rem;border-radius:var(--radius,16px);border:1px solid var(--line,#3a2f4d);background:var(--surface,#1d1726);color:var(--text,#f3eef8);box-shadow:0 10px 30px #000a;display:grid;gap:.7rem}
.rota-fab[hidden],.rota-panel[hidden]{display:none}
.rota-panel h3{margin:0;font-size:1.05rem}
.rota-panel p,.rota-panel small{margin:0;color:var(--muted,#a99db8)}
.rota-kinds{display:grid;gap:.15rem;max-height:210px;overflow:auto;padding-right:.3rem;border-top:1px solid var(--line,#3a2f4d);border-bottom:1px solid var(--line,#3a2f4d)}
.rota-kinds label{display:flex;align-items:center;gap:.5rem;padding:.35rem .2rem;cursor:pointer}
.rota-kinds label span:last-child{margin-left:auto;color:var(--muted,#a99db8);font-variant-numeric:tabular-nums}
.rota-actions{display:flex;gap:.5rem;flex-wrap:wrap}
.rota-panel button{font:inherit;font-weight:600;padding:.55rem .8rem;border-radius:10px;border:1px solid var(--line,#3a2f4d);background:var(--surface-2,#2a2138);color:inherit;cursor:pointer}
.rota-panel button.rota-go{background:var(--accent,#f2726b);border-color:var(--accent,#f2726b);color:var(--accent-ink,#1a1220)}
.rota-stops{display:grid;gap:.3rem;margin:0;padding:0;list-style:none}
.rota-stops li{display:flex;align-items:center;gap:.5rem}
.rota-stops li button{margin-left:auto;padding:.3rem .6rem}
.rota-pin{display:grid;place-items:center;border-radius:50%;background:#2a2138;border:2px solid #f2726b;color:#fff;font:700 12px/1 system-ui,sans-serif;box-shadow:0 1px 4px #000a}
.rota-pin--next{background:#f2726b;color:#1a1220;border-color:#fff}
`,
    }),
  )

  const fab = el('button', { className: 'rota-fab', type: 'button', hidden: true, onclick: () => ((open = !open), render()) })
  const panel = el('div', { className: 'rota-panel', hidden: true })
  document.body.append(fab, panel)

  function render() {
    const onMap = location.hash.startsWith('#/mapa')
    fab.hidden = !onMap
    fab.className = 'rota-fab' + (cfg.on ? ' rota-fab--on' : '')
    fab.textContent = '🧭 Rota' + (cfg.on && route.length ? ` · ${route.length}` : '')
    panel.hidden = !onMap || !open
    if (panel.hidden || !data) return

    const done = collected()
    const kinds = data.kinds.filter((k) => k.group === 'Colecionáveis')
    const chosen = new Set(cfg.kinds)
    const left = (key) => data.items.reduce((n, i) => n + (i.k === key && !done.has(i.id)), 0)

    const list = el('div', { className: 'rota-kinds' })
    for (const k of kinds) {
      const box = el('input', { type: 'checkbox', checked: chosen.has(k.key) })
      box.onchange = () => {
        box.checked ? chosen.add(k.key) : chosen.delete(k.key)
        cfg.kinds = [...chosen]
        save()
        if (cfg.on) recalc()
        else render()
      }
      list.append(el('label', {}, box, el('span', { textContent: k.icon }), el('span', { textContent: k.name }), el('span', { textContent: `${left(k.key)} faltam` })))
    }

    const go = el('button', {
      className: 'rota-go',
      type: 'button',
      textContent: cfg.on ? 'Recalcular' : 'Traçar rota',
      disabled: !cfg.kinds.length,
      onclick: () => {
        cfg.on = true
        save()
        recalc()
      },
    })
    const actions = el('div', { className: 'rota-actions' }, go)
    if (cfg.on) {
      actions.append(
        el('button', {
          type: 'button',
          textContent: 'Começar daqui',
          title: 'Usa o centro da tela como ponto de partida',
          onclick: () => {
            cfg.start = null
            save()
            recalc()
          },
        }),
        el('button', {
          type: 'button',
          textContent: 'Parar',
          onclick: () => {
            cfg.on = false
            route = []
            save()
            draw()
            render()
          },
        }),
      )
    }

    const status = el('p')
    const stops = el('ol', { className: 'rota-stops' })
    if (cfg.on) {
      status.textContent = route.length ? `${route.length} paradas. Marque um item e a rota recomeça dele.` : 'Nada faltando nesses tipos.'
      route.slice(0, LIST_SHOWN).forEach((it, n) => {
        const kind = data.kinds.find((k) => k.key === it.k)
        // Sem o nome do item, para não dar spoiler.
        const go = el('button', { type: 'button', textContent: 'Ver', onclick: () => fly(it) })
        stops.append(el('li', {}, el('span', { textContent: `${n + 1}.` }), el('span', { textContent: `${kind?.icon ?? ''} ${it.a || kind?.name || ''}` }), go))
      })
    } else {
      status.textContent = 'Escolha o que quer buscar. A rota passa por tudo que ainda falta.'
    }
    panel.replaceChildren(el('h3', { textContent: 'Rota de colecionáveis' }), status, stops, actions, list, el('small', { textContent: 'Distância em linha reta no mapa; não segue as ruas.' }))
  }

  // ---------- Reage ao progresso e ao mapa ----------
  function onProgress() {
    const now = collected()
    const added = [...now].filter((id) => !seen.has(id))
    seen = now
    if (!added.length || !data) return
    // O item marcado vira o novo ponto de partida.
    const it = data.items.find((i) => i.id === added[added.length - 1])
    if (it) {
      cfg.start = { x: it.x, y: it.y }
      save()
    }
    if (cfg.on) recalc()
  }
  const setItem = Storage.prototype.setItem
  Storage.prototype.setItem = function (key) {
    const r = setItem.apply(this, arguments)
    if (key === PROGRESS) setTimeout(onProgress, 0)
    return r
  }

  addEventListener('hashchange', render)
  setInterval(() => {
    const map = window.__leonida?.map
    // O mapa é recriado a cada visita à página; redesenha na nova instância.
    if (map && map._container?.isConnected && map !== drawnMap && data && cfg.on) {
      if (!route.length) recalc()
      else draw()
    }
  }, 500)

  fetch(BASE + 'data/leonida.json')
    .then((r) => r.json())
    .then((d) => {
      data = d
      render()
      if (cfg.on) recalc()
    })
    .catch(() => {})
  render()
})()
