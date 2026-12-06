import type { Player } from "../types/game.ts";

export const cells = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const lines = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
  [1, 4, 7],
  [2, 5, 8],
  [3, 6, 9],
  [1, 5, 9],
  [3, 5, 7],
];
export interface Position {
  turn: Player;
  ply: number;
  own: number[];
  opposing: number[];
  status: "playing" | "won" | "draw";
}
export function initial(turn: Player = "X"): Position {
  return { turn, ply: 0, own: [], opposing: [], status: "playing" };
}
export function legal(s: Position) {
  return s.status === "playing"
    ? cells.filter((c) => !s.own.includes(c) && !s.opposing.includes(c))
    : [];
}
export function line(queue: number[]) {
  return lines.find((l) => l.every((c) => queue.includes(c)));
}
export function play(s: Position, cell: number): Position {
  if (s.status !== "playing") throw new Error("game_finished");
  if (!legal(s).includes(cell)) throw new Error("invalid_move");
  const own = [...s.own, cell];
  const ply = s.ply + 1;
  if (line(own)) return { ...s, own, ply, status: "won" };
  if (ply === 14) return { ...s, own, ply, status: "draw" };
  return {
    turn: s.turn === "X" ? "O" : "X",
    ply,
    own: s.opposing.slice(-2),
    opposing: own,
    status: "playing",
  };
}
export function replay(moves: number[], first: Player = "X") {
  return moves.reduce(play, initial(first));
}
export function threats(own: number[], opposing: number[]) {
  const retained = own.slice(-2);
  return cells.filter(
    (c) =>
      !opposing.includes(c) && !retained.includes(c) && line([...retained, c]),
  );
}
export function strategy(
  s: Position,
  level: "easy" | "medium",
  random = Math.random,
) {
  const moves = legal(s);
  if (!moves.length) throw new Error("game_finished");
  const wins = threats(s.own, s.opposing);
  const blocks = threats(s.opposing, s.own).filter((c) => moves.includes(c));
  if (level === "easy") {
    let pool = moves;
    if (wins.length && random() < 0.7) pool = wins;
    else if (blocks.length && random() < 0.6) pool = blocks;
    return pool[Math.floor(random() * pool.length)];
  }
  function score(c: number) {
    const next = play(s, c);
    const aligned = lines.some(
      (l) => l.includes(c) && s.own.some((p) => l.includes(p)),
    );
    const blocked = lines.some(
      (l) =>
        l.includes(c) &&
        s.opposing.slice(-2).filter((p) => l.includes(p)).length >= 2,
    );
    const future =
      next.status === "playing" && threats(next.opposing, next.own).length > 0;
    return (
      (c === 5 ? 20 : c % 2 ? 12 : 8) +
      50 * Number(future) +
      30 * Number(aligned) +
      25 * Number(blocked) +
      10 * Number(blocks.includes(c))
    );
  }
  const pool = wins.length ? wins : blocks.length ? blocks : moves;
  return pool.reduce((best, c) => (score(c) > score(best) ? c : best));
}
