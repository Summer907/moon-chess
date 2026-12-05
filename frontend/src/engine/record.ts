import type { MoveEvent, Piece, Player } from "../types/game";
import { initial, line, play } from "./game.ts";

/** Rebuild identities and removal events from the portable list of board positions. */
export function record(moves: number[], first: Player = "X") {
  let state = initial(first);
  const board: (Piece | null)[] = Array(9).fill(null);
  const history: MoveEvent[] = [];
  for (const position of moves) {
    const next = play(state, position);
    const player = state.turn;
    const order = Math.floor(state.ply / 2) + 1;
    const placed_piece = { id: player + order, player, position, order };
    const removing =
      next.status === "playing" && state.opposing.length === 3
        ? state.opposing[0]
        : null;
    const removed_piece = removing === null ? null : board[removing - 1];
    if (removing !== null) board[removing - 1] = null;
    board[position - 1] = placed_piece;
    history.push({
      move_number: next.ply,
      player,
      removed_piece,
      placed_piece,
      position,
      winner: next.status === "won" ? player : null,
      line: next.status === "won" ? line(next.own)! : null,
      removal_phase: removed_piece ? "after_move" : null,
    });
    state = next;
  }
  return { history, board, state };
}
