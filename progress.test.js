import test from "node:test";
import assert from "node:assert/strict";
import { toggle, advance } from "./progress.js";
test("registro sequencial", () => {
  assert.equal(advance(0, 1), 0);
  assert.equal(advance(0, 0), 1);
  assert.equal(advance(1, 0), 0);
  assert.equal(advance(8, 8), 8);
});
test("coletar e desfazer", () =>
  assert.deepEqual(toggle(toggle([1], 2), 2), [1]));
