import {Solver} from "./solver.ts";
import type {Position} from "./game.ts";

const solver = new Solver();
self.onmessage = (e: MessageEvent<Position>) => self.postMessage(solver.evaluate(e.data));
