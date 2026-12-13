// LAST COURSE rules tests: run with `node tests/rules.test.mjs`.
// Imports the exact modules the browser game plays.
import assert from 'node:assert/strict';
import { damageOf, reachableTiles, pushOutcome, voidColsAtRound, hazardAtRound, skillReady, cooldownLeft, turnOrder, swarmBonus } from '../game/src/rules.js';
import { planEnemy, computeIntents } from '../game/src/ai.js';
import { PLAYER_DEFS, ENEMY_DEFS } from '../game/src/data.js';

let passed = 0;
const check = (name, fn) => { fn(); passed++; console.log('ok -', name); };
const mk = (def, side) => ({ ...def, side, maxHp: def.hp, alive: true, cdReadyRound: 1 });
const squad = () => [...PLAYER_DEFS.map((d) => mk(d, 'player')), ...ENEMY_DEFS.map((d) => mk(d, 'enemy'))];
const byId = (units, id) => units.find((u) => u.id === id);

check('damage formula with plate both ways, floor 1', () => {
  const units = squad();
  const tine = byId(units, 'tine'), baron = byId(units, 'baron');
  assert.equal(damageOf(tine, baron, 6), 4); // 6 - DEF2
  tine.x = 4; tine.y = 0; // plate
  assert.equal(damageOf(tine, baron, 6), 5); // +1 plate ATK
  baron.x = 6; baron.y = 4; // plate
  assert.equal(damageOf(tine, baron, 6), 4); // plate DEF cancels
  assert.equal(damageOf(tine, baron, 1), 1); // floor
});

check('sweep schedule: hazard telegraphs, void lands after even rounds', () => {
  assert.deepEqual([...voidColsAtRound(1)], [9]);
  assert.deepEqual(hazardAtRound(1), { cols: [7, 8], sweepRound: 2 });
  assert.deepEqual(hazardAtRound(2), { cols: [7, 8], sweepRound: 2 });
  assert.ok(voidColsAtRound(3).has(7) && voidColsAtRound(3).has(8));
  assert.deepEqual(hazardAtRound(5), { cols: [3, 4], sweepRound: 6 });
  assert.deepEqual(hazardAtRound(7), { cols: [0, 1, 2], sweepRound: 8 });
  assert.ok(voidColsAtRound(9).size === 10);
});

check('movement: spill costs 2, glass blocks, flyer ignores both', () => {
  const units = squad();
  const salt = byId(units, 'salt'); // (2,3) mov3, spill at (1,3)
  const tiles = reachableTiles(salt, units, 1);
  const spill = tiles.find((t) => t.x === 1 && t.y === 3);
  assert.equal(spill.cost, 2);
  assert.ok(!tiles.some((t) => t.x === 4 && t.y === 3), 'cake tile unreachable');
  assert.ok(!tiles.some((t) => t.x === 9), 'void unreachable');
  const wasp = byId(units, 'wasp');
  wasp.x = 6; wasp.y = 1;
  const wtiles = reachableTiles(wasp, units, 1);
  assert.ok(wtiles.some((t) => t.x === 7 && t.y === 0), 'flyer crosses glass tile (7,0)');
});

check('push: void is a fall, blocker crashes +3, Baron immune', () => {
  const units = squad();
  const pin = byId(units, 'pin'), beetle = byId(units, 'beetle'), baron = byId(units, 'baron');
  pin.x = 6; pin.y = 4; beetle.x = 7; beetle.y = 4;
  assert.equal(pushOutcome(beetle, pin.x, pin.y, 2, units, 2).fate, 'void'); // 8 then 9
  const ant = byId(units, 'ant1');
  ant.x = 4; ant.y = 5; // pushed left from (5,5): (3,5) spill then (2,5), both free
  assert.equal(pushOutcome(ant, 5, 5, 2, units, 1).fate, 'moved');
  ant.x = 2; ant.y = 0; // pushed left: (1,0) glass -> crash
  assert.equal(pushOutcome(ant, 3, 0, 2, units, 1).fate, 'crash');
  assert.equal(pushOutcome(baron, baron.x - 1, baron.y, 2, units, 1).fate, 'immune');
});

check('cooldowns: used R1 with CD2 is ready R3', () => {
  const u = { cdReadyRound: 1 + 2 };
  assert.equal(skillReady(u, 2), false);
  assert.equal(cooldownLeft(u, 2), 1);
  assert.equal(skillReady(u, 3), true);
});

check('turn order: SPD desc, player wins ties', () => {
  const order = turnOrder(squad()).map((u) => u.id);
  assert.equal(order[0], 'tine'); // SPD8
  assert.equal(order[1], 'wasp'); // SPD7
  assert.ok(order.indexOf('salt') < order.indexOf('baron')); // both SPD4
});

check('swarm: ant next to ant gets +1, alone gets 0', () => {
  const units = squad();
  assert.equal(swarmBonus(byId(units, 'ant1'), units), 1); // ant2 adjacent
  assert.equal(swarmBonus(byId(units, 'ant3'), units), 0);
});

check('AI is deterministic and never ends in this round sweep', () => {
  const units = squad();
  const a = planEnemy(byId(units, 'ant1'), units, 2);
  const b = planEnemy(byId(units, 'ant1'), units, 2);
  assert.deepEqual(a.dest, b.dest);
  const waspPlan = planEnemy(byId(units, 'wasp'), units, 2);
  assert.ok(![7, 8].includes(waspPlan.dest.x), 'wasp flees sweep columns in R2');
});

check('intents name a target and damage at t=0', () => {
  const intents = computeIntents(squad(), 1);
  assert.ok(intents.length >= 1);
  for (const it of intents) assert.match(it.label, /→.+ \d+ DMG/);
  console.log('   intents:', intents.map((i) => i.label).join(' | '));
});

console.log(`\n${passed} checks passed`);
