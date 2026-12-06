// Node 24+. Measure complete cold solve, cached moves and a gzip JSON table.
import { gzipSync, gunzipSync } from "node:zlib";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { initial, play } from "../frontend/src/engine/game.ts";
import { Solver, key } from "../frontend/src/engine/solver.ts";
const root = initial();
const solver = new Solver();
const start = performance.now();
solver.solve(root);
const searchMs = performance.now() - start;
const table = [...solver.memo].sort(([a], [b]) => a.localeCompare(b));
const bytes = gzipSync(JSON.stringify(table));
if (process.env.MOON_BENCH_TABLE) writeFileSync(process.env.MOON_BENCH_TABLE, bytes);
const load = performance.now();
const restored = new Map(JSON.parse(gunzipSync(bytes).toString()));
const loadMs = performance.now() - load;
for (const [id, r] of solver.memo) assert.deepEqual(restored.get(id), r);
let state = root;
const timings = [];
while (state.status === "playing") {
  const start = performance.now();
  const r = restored.get(key(state));
  const lookup = performance.now() - start;
  const cached = performance.now();
  assert.equal(solver.solve(state).move, r.move);
  timings.push([lookup, performance.now() - cached]);
  state = play(state, r.move);
}
console.log({
  states: table.length,
  gzipBytes: bytes.length,
  searchMs,
  loadMs,
  timings,
});
if (process.argv[2]) {
  const { readFileSync } = await import("node:fs");
  for (const row of readFileSync(process.argv[2], "utf8").trim().split("\n")) {
    const [id, move, outcome, plies] = JSON.parse(row);
    assert.deepEqual(restored.get(id), { move, outcome, plies });
    restored.delete(id);
  }
  assert.equal(restored.size, 0);
  console.log(
    "All reachable table entries match the independent Python solver.",
  );
}
