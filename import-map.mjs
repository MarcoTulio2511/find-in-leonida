import fs from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const ensure = process.argv[2] === "--ensure";
if (ensure && fs.existsSync("catalog.json")) process.exit(0);
const ref = "c5c39b949773a9adee8bb496129a606ef9fb0255";
async function read(name) {
  const path = name + ".json";
  if (!ensure && process.argv[2])
    return JSON.parse(fs.readFileSync(process.argv[2] + "/" + path, "utf8"));
  const res = await fetch(
    "https://raw.githubusercontent.com/fbritoferreira/gta6/" +
      ref +
      "/public/data/" +
      path,
  );
  if (!res.ok) throw Error("Falha na importação");
  return res.json();
}
const [categories, locations, pt] = await Promise.all(
  ["categories", "locations", "l10n-pt-BR"].map(read),
);
const groups = categories.kinds.filter((k) => k.group === "Collectibles");
const names = [],
  points = [];
for (const group of groups) {
  const entries = locations.filter((x) => x.kind === group.key);
  if (!entries.length) continue;
  const g = names.length;
  names.push(pt.kinds[group.key] || group.name);
  for (const { id, x, y, name } of entries) {
    assert(
      id &&
        Number.isFinite(x) &&
        Number.isFinite(y) &&
        x >= 0 &&
        y >= 0 &&
        x < 1024 &&
        y < 1024,
    );
    points.push({
      id: createHash("sha256").update(id).digest("hex").slice(0, 20),
      x,
      y,
      g,
      name: pt.names[name] || name || names[g],
    });
  }
}
assert(
  points.length && new Set(points.map((p) => p.id)).size === points.length,
);
assert(
  [...names, ...points.map((p) => p.name)].every((s) => typeof s === "string"),
);
fs.writeFileSync(
  "catalog.json",
  JSON.stringify({ names, points }, null, 1) + "\n",
);
