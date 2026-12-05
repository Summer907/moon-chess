"""Enumerate the reference solver's reachable graph and export all optimal moves."""
import json
import sys
from solve_moon_chess import apply_move, legal_moves, choose_optimal, solve

seen = set()
stack = [(0, "X", (), ())]
while stack:
    s = stack.pop()
    if s in seen:
        continue
    seen.add(s)
    for move in legal_moves(s):
        child = apply_move(s, move)[1]
        if child is not None:
            stack.append(child)
    ply, turn, x, o = s
    own, opposing = (x, o) if turn == "X" else (o, x)
    key = f"{ply}:" + "".join(map(str, own)) + "/" + "".join(map(str, opposing))
    outcome, plies = solve(s)
    move = choose_optimal(s)[0]
    print(json.dumps([key, move, outcome if turn == "X" else -outcome, plies]))
print(len(seen), "reference states", file=sys.stderr)
