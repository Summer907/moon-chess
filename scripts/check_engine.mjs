import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {initial, legal, play, threats, strategy} from '../frontend/src/engine/game.ts';
import {best, Solver} from '../frontend/src/engine/solver.ts';
const solver = new Solver();
const games = JSON.parse(readFileSync(0,'utf8'));
let count = 0;
for (const {first, frames} of games) {
  let s = initial(first);
  for (const f of frames) {
    assert.deepEqual([s.turn,s.ply,s.own,s.opposing,s.status,legal(s)],f.state);
    if (s.status !== 'playing') continue;
    assert.deepEqual(threats(s.own,s.opposing),f.wins);
    assert.deepEqual(threats(s.opposing,s.own),f.blocks);
    assert.equal(strategy(s,'medium'),f.medium);
    for (const n of [0,.5,.69,.71,.99]) {
      const move = strategy(s,'easy',()=>n);
      const pool = f.wins.length && n < .7 ? f.wins : f.blocks.filter(c=>legal(s).includes(c));
      assert.ok((pool.length && (n < .6 || (f.wins.length && n < .7)) ? pool : legal(s)).includes(move));
    }
    const candidates = solver.evaluate(s);
    assert.deepEqual(candidates.map(r=>[r.move,r.outcome || 0,r.plies]),f.hard);
    assert.equal(best(candidates).move,f.best);
    s = play(s,f.move);
    count++;
  }
}
console.log(games.length,'complete games,',count,'moves matched');
