"""Run from the repository root with PYTHONPATH=backend and Node 24+."""
import json
import random
import subprocess
from unittest.mock import patch
from app.ai.player import choose_medium, choose_easy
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
        frame["board"] = game.state().model_dump()["board"]
        frame["history"] = game.state().model_dump()["history"]
        frames.append(frame)
        if game.status != "playing":
            break
        best, candidates = HardSolver().evaluate(game)
        move = best.move if i < 2 else rng.choice(game.legal_moves())
        easy = []
        for fraction in (0, .5, .69, .71, .99):
            with patch("app.ai.player.random.Random") as source:
                source.return_value.random.return_value = fraction
                source.return_value.choice.side_effect = lambda pool: pool[int(fraction * len(pool))]
                easy.append(choose_easy(game).move)
        frame.update(easy=easy, move=move, best=best.move, wins=game.winning_moves_for(player),
                     blocks=game.winning_moves_for(opponent), medium=choose_medium(game).move,
                     hard=[[c.move, {"win":1, "draw":0, "loss":-1}[c.outcome], c.plies] for c in candidates])
        game.move(move)
    games.append({"first": first, "frames": frames})
subprocess.run(["node", "scripts/check_engine.mjs"], input=json.dumps(games), text=True, check=True)
