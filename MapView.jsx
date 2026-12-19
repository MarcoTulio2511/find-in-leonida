import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { points, names } from "./catalog.json";
function MapLayer({ list, selected, pick, items }) {
  const ref = useRef(),
    map = useRef(),
    [failed, error] = useState(false);
  useEffect(() => {
    const bounds = [
      [-1024, 0],
      [0, 1024],
    ];
    const m = (map.current = L.map(ref.current, {
      crs: L.CRS.Simple,
      minZoom: -2,
      maxZoom: 7,
      maxBounds: bounds,
      preferCanvas: true,
    }).fitBounds(bounds));
    L.tileLayer(
      "https://gta6.fbritoferreira.com/tiles/night/{z}/{z},{y},{x}.webp",
      {
        tileSize: 256,
        minNativeZoom: 0,
        maxNativeZoom: 5,
        noWrap: true,
        bounds,
        attribution: "Open GTA 6 Map",
      },
    )
      .on("tileerror", () => error(true))
      .addTo(m);
    const observer = new ResizeObserver(() => m.invalidateSize());
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      m.remove();
    };
  }, []);
  useEffect(() => {
    const group = L.layerGroup().addTo(map.current);
    for (const p of list) {
      const active = p === selected;
      const dot = L.circleMarker([-p.y, p.x], {
        radius: active ? 10 : 6,
        color: active ? "white" : "#24142c",
        weight: 2,
        fillOpacity: 1,
        fillColor: items.includes(p.id) ? "#6ae8bf" : "#ff8279",
      })
        .on("click", () => pick(p))
        .addTo(group);
      if (active) dot.bringToFront();
    }
    return () => group.remove();
  }, [list, selected, items]);
  useEffect(() => {
    if (selected)
      map.current.setView(
        [-selected.y, selected.x],
        Math.max(3, map.current.getZoom()),
      );
  }, [selected]);
  return (
    <>
      {failed && (
        <p role="alert">
          Algumas partes do mapa não carregaram. Confira a conexão ou use a
          lista.
        </p>
      )}
      <div className="map" ref={ref} />
    </>
  );
}
export default function Atlas({ items, mark, busy }) {
  const [visible, set] = useState(false),
    [namesOn, reveal] = useState(false),
    [group, filter] = useState(""),
    [pending, hide] = useState(false),
    [current, select] = useState(null),
    [detail, show] = useState(false),
    [page, move] = useState(0);
  const list = points.filter(
    (p) =>
      (!group || String(p.g) === group) && (!pending || !items.includes(p.id)),
  );
  const selected = list.includes(current) ? current : null;
  const start = Math.min(
    page,
    Math.max(0, Math.floor((list.length - 1) / 10) * 10),
  );
  function pick(p) {
    select(p);
    show(false);
    move(p ? Math.floor(list.indexOf(p) / 10) * 10 : 0);
  }
  return (
    <section className="atlas">
      <article>
        <div className="row">
          <strong>
            {items.length} de {points.length} coletados
          </strong>
          <button onClick={() => set(!visible)}>
            {visible ? "Ocultar mapa" : "Revelar mapa"}
          </button>
        </div>
        {!visible && (
          <p>
            O mapa revela a geografia e os pontos filtrados. Você pode usar só a
            lista numerada.
          </p>
        )}
        <div className="row">
          <select
            aria-label="Categoria"
            value={group}
            onChange={(e) => {
              filter(e.target.value);
              pick(null);
            }}
          >
            <option value="">Todas as categorias</option>
            {names.map((name, i) => (
              <option key={i} value={i}>
                {namesOn ? name : "Grupo " + (i + 1)}
              </option>
            ))}
          </select>
          <button className="ghost" onClick={() => reveal(!namesOn)}>
            {namesOn ? "Ocultar categorias" : "Revelar categorias"}
          </button>
          <label>
            <input
              type="checkbox"
              checked={pending}
              onChange={() => {
                hide(!pending);
                pick(null);
              }}
            />
            Só pendentes
          </label>
        </div>
      </article>
      {visible && <MapLayer {...{ list, selected, pick, items }} />}
      {selected && (
        <article>
          <div className="row">
            <strong>Item {points.indexOf(selected) + 1}</strong>
            <button className="ghost" onClick={() => show(!detail)}>
              {detail ? "Ocultar nome" : "Revelar nome"}
            </button>
            <button disabled={busy} onClick={() => mark(selected.id)}>
              {items.includes(selected.id)
                ? "Desfazer coleta"
                : "Marcar como coletado"}
            </button>
          </div>
          {detail && (
            <p>
              {names[selected.g]} · {selected.name}
            </p>
          )}
        </article>
      )}
      <article>
        <div className="row">
          <b>{list.length} itens no filtro</b>
          <button
            className="ghost"
            disabled={!start}
            onClick={() => move(start - 10)}
          >
            Anterior
          </button>
          <button
            className="ghost"
            disabled={start + 10 >= list.length}
            onClick={() => move(start + 10)}
          >
            Próxima
          </button>
        </div>
        <div className="choices">
          {list.slice(start, start + 10).map((p) => (
            <button
              key={p.id}
              aria-pressed={selected === p}
              onClick={() => pick(p)}
            >
              {items.includes(p.id) ? "✓ " : ""}Item {points.indexOf(p) + 1}
            </button>
          ))}
        </div>
      </article>
      <p>
        Mapa e dados adaptados de{" "}
        <a
          href="https://github.com/fbritoferreira/gta6"
          target="_blank"
          rel="noreferrer"
        >
          Open GTA 6 Map
        </a>{" "}
        por fbritoferreira e colaboradores ·{" "}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
        Dados comunitários sujeitos a revisão.
      </p>
    </section>
  );
}
