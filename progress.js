export const missions = Array.from("ABCDEFGH", (x) => "Missão " + x);
export function toggle(items, id) {
  return items.includes(id) ? items.filter((x) => x !== id) : [...items, id];
}
export function advance(n, index) {
  return index === n && n < missions.length
    ? n + 1
    : index === n - 1 && n > 0
      ? n - 1
      : n;
}
