import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import {
  initial,
  legal,
  play,
  threats,
  strategy,
} from "../frontend/src/engine/game.ts";
import { best, Solver } from "../frontend/src/engine/solver.ts";
import { record } from "../frontend/src/engine/record.ts";
const solver = new Solver();
const games = JSON.parse(readFileSync(0, "utf8"));
let count = 0;
for (const { first, frames } of games) {
  let s = initial(first);
  const moves = [];
  for (const f of frames) {
    assert.deepEqual(
      [s.turn, s.ply, s.own, s.opposing, s.status, legal(s)],
      f.state,
    );
    const facts = record(moves, first);
    assert.deepEqual(facts.board, f.board);
    assert.deepEqual(facts.history, f.history);
    if (s.status !== "playing") continue;
    assert.deepEqual(threats(s.own, s.opposing), f.wins);
    assert.deepEqual(threats(s.opposing, s.own), f.blocks);
    assert.equal(strategy(s, "medium"), f.medium);
    assert.deepEqual(
      [0, 0.5, 0.69, 0.71, 0.99].map((n) => strategy(s, "easy", () => n)),
      f.easy,
    );
    const candidates = solver.evaluate(s);
    assert.deepEqual(
      candidates.map((r) => [r.move, r.outcome || 0, r.plies]),
      f.hard,
    );
    assert.equal(best(candidates).move, f.best);
    s = play(s, f.move);
    moves.push(f.move);
    count++;
  }
}
console.log(games.length, "complete games,", count, "moves matched");
const almostFinished = {
  turn: "O",
  ply: 13,
  own: [1, 2],
  opposing: [4, 5],
  status: "playing",
};
assert.equal(play(almostFinished, 3).status, "won");
assert.equal(play(almostFinished, 8).status, "draw");
assert.throws(() => play(almostFinished, 5), /invalid_move/);
assert.throws(() => play(play(almostFinished, 3), 8), /game_finished/);
