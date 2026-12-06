import { legal, play, type Position } from "./game.ts";

export interface Result {
  move: number;
  outcome: number;
  plies: number;
}
export function key(s: Position) {
  // Relative colours are interchangeable. The delimiter preserves the queue boundary.
  return s.ply + ":" + s.own.join("") + "/" + s.opposing.join("");
}
export function best(results: Result[]) {
  function rank(r: Result) {
    return r.outcome * (20 - r.plies);
  }
  return results.reduce((a, b) => (rank(a) >= rank(b) ? a : b));
}
export class Solver {
  memo = new Map<string, Result>();
  evaluate(s: Position): Result[] {
    return legal(s).map((move) => {
      const next = play(s, move);
      if (next.status !== "playing")
        return { move, outcome: Number(next.status === "won"), plies: 1 };
      const child = this.solve(next);
      return { move, outcome: -child.outcome || 0, plies: child.plies + 1 };
    });
  }
  solve(s: Position): Result {
    const id = key(s);
    const cached = this.memo.get(id);
    if (cached) return cached;
    const result = best(this.evaluate(s));
    this.memo.set(id, result);
    return result;
  }
}
