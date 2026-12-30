// Pins do jogo no mapa, no lugar das bolinhas coloridas.
// Os pins vêm do Open GTA 6 Map (fbritoferreira, CC BY 4.0); os ícones dos emblemas são da Lucide (ISC).
// O app chama window.leonidaPin(L) ao desenhar cada ponto (uma linha no bundle).
(() => {
  const BASE = new URL('.', document.currentScript.src).href
  const PIN_W = 56
  const PIN_H = 64
  const KIND_SIZE = 96

  let pairs = null // "tipo|categoria" -> nome do pin, ou null
  fetch(BASE + 'data/pins.json')
    .then((r) => r.json())
    .then((d) => {
      pairs = d
      for (const m of waiting.splice(0)) m.redraw()
    })
    .catch(() => {})

  const waiting = [] // pontos desenhados antes de pins.json chegar
  const images = new Map() // url -> { img, ready, waiting }
  function image(url) {
    let e = images.get(url)
    if (!e) {
      e = { img: new Image(), ready: false, waiting: new Set() }
      images.set(url, e)
      e.img.onload = () => {
        e.ready = true
        for (const m of e.waiting) m.redraw()
        e.waiting.clear()
      }
      e.img.src = url
    }
    return e
  }

  // Emblema (categoria sem pin): o SVG da Lucide, branco, rasterizado grande e desenhado pequeno.
  const badges = new Map()
  function badge(kind) {
    let e = badges.get(kind)
    if (!e) {
      e = { img: new Image(), ready: false, waiting: new Set() }
      badges.set(kind, e)
      fetch(BASE + 'icons/kinds/' + kind + '.svg')
        .then((r) => (r.ok ? r.text() : Promise.reject()))
        .then((svg) => {
          const fixed = svg
            .replace(/currentColor/g, '#fff')
            .replace(/stroke-width="2"/, 'stroke-width="2.25"')
            .replace(/width="24"/, `width="${KIND_SIZE}"`)
            .replace(/height="24"/, `height="${KIND_SIZE}"`)
          e.img.onload = () => {
            e.ready = true
            for (const m of e.waiting) m.redraw()
            e.waiting.clear()
          }
          e.img.src = URL.createObjectURL(new Blob([fixed], { type: 'image/svg+xml' }))
        })
        .catch(() => {})
    }
    return e
  }

  const typeOf = (id) => id.replace(/-\d+$/, '')
  let Marker = null

  window.leonidaPin = (L) => {
    if (!Marker) Marker = make(L)
    return (latlng, options) => new Marker(latlng, options)
  }

  function make(L) {
    return L.CircleMarker.extend({
      // O raio define a área que o canvas limpa e redesenha; o clique usa a forma do pin.
      initialize(latlng, options) {
        this._focus = options.radius > 6 // o app usa raio maior no ponto em foco
        L.CircleMarker.prototype.initialize.call(this, latlng, { ...options, radius: 36 })
      },
      _box() {
        const it = this.options.item
        const z = this._map ? this._map.getZoom() : 3
        const s = Math.max(16, Math.min(30, 12 + z * 3)) * (this._focus ? 1.25 : 1)
        const pin = it && pairs && pairs[typeOf(it.id) + '|' + it.kind]
        if (pin) return { w: s * (PIN_W / PIN_H), h: s, pin, it }
        return { w: s * 0.8, h: s * 0.8, it }
      },
      _containsPoint(p) {
        const b = this._box()
        const c = this._point
        return b.pin
          ? Math.abs(p.x - c.x) <= b.w / 2 + 2 && p.y <= c.y + 3 && p.y >= c.y - b.h - 3
          : p.distanceTo(c.subtract([0, b.w / 2])) <= Math.max(10, b.w / 2 + 3)
      },
      _updatePath() {
        if (this._empty()) return
        const ctx = this._renderer._ctx
        const { x, y } = this._point.round()
        const o = this.options
        const b = this._box()
        const it = b.it
        if (!pairs) waiting.push(this)
        const done = it && it.state === 'collected'
        const lost = it && it.state === 'lost'
        const ring = o.color === '#ffffff'
        ctx.save()
        ctx.globalAlpha = done || lost ? 0.4 : 1
        if (lost) ctx.filter = 'grayscale(1)'
        if (ring) {
          ctx.shadowColor = '#fff'
          ctx.shadowBlur = 10
        }
        if (b.pin) {
          const e = image(BASE + 'icons/pins/' + b.pin + '.webp')
          if (e.ready) ctx.drawImage(e.img, x - b.w / 2, y - b.h, b.w, b.h)
          else {
            e.waiting.add(this)
            this._fallback(ctx, x, y - b.h / 2, b.h * 0.3)
          }
        } else {
          // Emblema: círculo da cor da categoria com o ícone da Lucide.
          const r = b.w / 2
          const cy = y - r
          ctx.beginPath()
          ctx.arc(x, cy, r, 0, Math.PI * 2)
          ctx.fillStyle = lost ? '#6b6178' : o.fillColor
          ctx.fill()
          ctx.shadowBlur = 0
          ctx.lineWidth = 2
          ctx.strokeStyle = '#120d1a'
          ctx.stroke()
          const bd = it && badge(it.kind)
          if (bd && bd.ready) ctx.drawImage(bd.img, x - r * 0.62, cy - r * 0.62, r * 1.24, r * 1.24)
          else if (bd) bd.waiting.add(this)
        }
        ctx.restore()
      },
      _fallback(ctx, x, y, r) {
        ctx.beginPath()
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.fillStyle = this.options.fillColor
        ctx.fill()
      },
    })
  }
})()
