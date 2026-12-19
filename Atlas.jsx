import React, { useRef, useEffect, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
const points = [
  [430, 185],
  [330, 310],
  [202, 180],
  [395, 640],
  [110, 516],
  [240, 450],
  [475, 450],
  [200, 729],
  [319, 85],
  [98, 295],
  [310, 570],
  [160, 615],
];
export default function Atlas({ items, mark, busy }) {
  const ref = useRef(),
    map = useRef(),
    [selected, select] = useState(0),
    [hide, filter] = useState(false);
  useEffect(() => {
    const bounds = [
        [0, 0],
        [550, 860],
      ],
      m = (map.current = L.map(ref.current, {
        crs: L.CRS.Simple,
        minZoom: -2,
        maxZoom: 3,
        zoomSnap: 0.25,
        maxBounds: [
          [-300, -400],
          [850, 1260],
        ],
        attributionControl: false,
      }).fitBounds(bounds));
    L.imageOverlay("/atlas.svg", bounds).addTo(m);
    return () => m.remove();
  }, []);
  useEffect(() => {
    let group = L.layerGroup().addTo(map.current);
    points.forEach((p, i) => {
      const done = items.includes(i);
      if (hide && done) return;
      L.marker(p, {
        title: "Item " + (i + 1),
        icon: L.divIcon({
          className:
            "pin " + (done ? "done " : "") + (selected === i ? "chosen" : ""),
          iconSize: [30, 30],
          html: done ? "✓" : String(i + 1),
        }),
      })
        .on("click", () => select(i))
        .addTo(group);
    });
    return () => group.remove();
  }, [items, hide, selected]);
  return (
    <>
      <div className="row">
        <h2>{items.length} de 12 coletados</h2>
        <label>
          <input
            type="checkbox"
            checked={hide}
            onChange={() => filter(!hide)}
          />
          Só pendentes
        </label>
      </div>
      <div className="map" ref={ref} />
      <article className="row">
        <b>Item {selected + 1}</b>
        <button disabled={busy} onClick={() => mark(selected)}>
          {items.includes(selected)
            ? "Desfazer coleta"
            : "Marcar como coletado"}
        </button>
      </article>
    </>
  );
}
