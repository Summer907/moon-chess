"""Run from the repository root with PYTHONPATH=backend and Node 24+."""
import json
import random
import subprocess
from app.ai.player import choose_medium
from app.ai.solver import HardSolver
from app.game import MoonChessGame, other_player, sorted_player_pieces

rng = random.Random(907)
games = []
for i in range(20):
    first = "X" if i % 2 == 0 else "O"
    game = MoonChessGame(first_player=first)
    frames = []
    while True:
        player = game.current_player
        opponent = other_player(player)
        queues = [[p.position for p in sorted_player_pieces(game.pieces, side)] for side in (player, opponent)]
        frame = {"state": [player, game.move_number, *queues, game.status, game.legal_moves()]}
        frames.append(frame)
        if game.status != "playing":
            break
        best, candidates = HardSolver().evaluate(game)
        move = best.move if i < 2 else rng.choice(game.legal_moves())
        frame.update(move=move, best=best.move, wins=game.winning_moves_for(player),
                     blocks=game.winning_moves_for(opponent), medium=choose_medium(game).move,
                     hard=[[c.move, {"win":1, "draw":0, "loss":-1}[c.outcome], c.plies] for c in candidates])
        game.move(move)
    games.append({"first": first, "frames": frames})
subprocess.run(["node", "scripts/check_engine.mjs"], input=json.dumps(games), text=True, check=True)
