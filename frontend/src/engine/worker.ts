import { Solver } from "./solver.ts";
import type { Position } from "./game.ts";

const solver = new Solver();
self.onmessage = (e: MessageEvent<{ id: number; state: Position }>) =>
  self.postMessage({ id: e.data.id, results: solver.evaluate(e.data.state) });
