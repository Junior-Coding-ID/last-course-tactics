// LAST COURSE v2 rules tests: run with `node tests/rules.test.mjs`.
// Imports the exact modules the browser game plays.
import assert from 'node:assert/strict';
import {
  damageOf, reachableTiles, legalTargets, voidColsAtRound, hazardAtRound,
  activationOrder, endOfRoundOutcome, manhattan,
} from '../game/src/rules.js';
import { planEnemy, computeIntent } from '../game/src/ai.js';
import { PLAYER_DEFS, ENEMY_DEFS, MAP_ROWS } from '../game/src/data.js';
import { LAYOUT } from '../game/src/render.js';

let passed = 0;
const check = (name, fn) => { fn(); passed++; console.log('ok -', name); };
const mk = (def, side) => ({ ...def, side, maxHp: def.hp, alive: true });
const squad = () => [
  ...PLAYER_DEFS.map((d) => mk(d, 'player')),
  ...ENEMY_DEFS.map((d) => mk(d, 'enemy')),
];
const byId = (units, id) => units.find((u) => u.id === id);
const stats = (u) => [u.hp, u.atk, u.def, u.mov, u.rngMin, u.rngMax, u.spd, u.x, u.y];

check('locked v2 roster and map, exactly', () => {
  const units = squad();
  assert.deepEqual(stats(byId(units, 'tine')), [16, 6, 2, 4, 1, 2, 8, 3, 2]);
  assert.deepEqual(stats(byId(units, 'spoon')), [12, 5, 1, 3, 2, 4, 5, 1, 2]);
  assert.deepEqual(stats(byId(units, 'salt')), [12, 4, 1, 3, 1, 3, 4, 2, 3]);
  assert.deepEqual(stats(byId(units, 'pin')), [18, 5, 3, 3, 1, 1, 3, 3, 3]);
  assert.deepEqual(stats(byId(units, 'ant1')), [5, 3, 0, 4, 1, 1, 6, 4, 2]);
  assert.deepEqual(stats(byId(units, 'ant2')), [5, 3, 0, 4, 1, 1, 6, 5, 2]);
  assert.deepEqual(stats(byId(units, 'ant3')), [5, 3, 0, 4, 1, 1, 6, 5, 4]);
  assert.deepEqual(stats(byId(units, 'baron')), [32, 6, 2, 3, 1, 2, 4, 6, 2]);
  assert.deepEqual(stats(byId(units, 'beetle')), [12, 5, 2, 2, 1, 1, 2, 6, 4]);
  assert.deepEqual(stats(byId(units, 'wasp')), [7, 4, 0, 4, 1, 1, 7, 7, 1]);
  assert.deepEqual(MAP_ROWS, [
    '.G..P..G.V', '..P..S..PV', '.........V',
    '.S..K..S.V', '..P...P..V', '.G..S..G.V',
  ]);
});

check('layout: square 116 tiles, board x220-1380 y88-784', () => {
  assert.equal(LAYOUT.tile, 116);
  assert.equal(LAYOUT.boardX, 220);
  assert.equal(LAYOUT.boardY, 88);
  assert.equal(LAYOUT.boardX + 10 * LAYOUT.tile, 1380);
  assert.equal(LAYOUT.boardY + 6 * LAYOUT.tile, 784);
});

check('damage max(1, ATK+plate-DEF-plate); Spoon hits Baron for 3', () => {
  const units = squad();
  const spoon = byId(units, 'spoon'), baron = byId(units, 'baron');
  spoon.x = 2; spoon.y = 2;
  assert.equal(manhattan(spoon.x, spoon.y, baron.x, baron.y), 4);
  assert.equal(damageOf(spoon, baron), 3); // 5 - DEF2, no plates
  assert.equal(baron.hp - damageOf(spoon, baron), 29);
  const tine = byId(units, 'tine');
  tine.x = 4; tine.y = 0; // plate
  assert.equal(damageOf(tine, baron), 5); // 6 + 1 plate - DEF2
  baron.x = 6; baron.y = 4; // plate
  assert.equal(damageOf(tine, baron), 4); // plate DEF cancels
  assert.equal(damageOf(tine, baron, 1), 1); // floor
});

check('sweep schedule R2/R4/R6/R8 final', () => {
  assert.deepEqual([...voidColsAtRound(1)], [9]);
  assert.deepEqual(hazardAtRound(1), { cols: [7, 8], sweepRound: 2 });
  assert.deepEqual(hazardAtRound(3), { cols: [5, 6], sweepRound: 4 });
  assert.deepEqual(hazardAtRound(5), { cols: [3, 4], sweepRound: 6 });
  assert.deepEqual(hazardAtRound(7), { cols: [0, 1, 2], sweepRound: 8 });
  assert.ok(voidColsAtRound(3).has(7) && voidColsAtRound(3).has(8));
  assert.equal(voidColsAtRound(9).size, 10);
});

check('movement: Dijkstra orthogonal, units block, spill 2, glass/cake block', () => {
  const units = squad();
  const tine = byId(units, 'tine'); // (3,2) MOV4, ant1 blocks (4,2)
  const tiles = reachableTiles(tine, units, 1);
  assert.ok(!tiles.some((t) => t.x === 4 && t.y === 2), 'unit tile blocked');
  assert.ok(!tiles.some((t) => t.x === 5 && t.y === 2), 'cannot pass through units to ant2');
  assert.ok(!tiles.some((t) => t.x === 4 && t.y === 3), 'cake blocked');
  assert.ok(!tiles.some((t) => t.x === 9), 'void unreachable');
  const salt = byId(units, 'salt'); // (2,3), spill at (1,3)
  const spill = reachableTiles(salt, units, 1).find((t) => t.x === 1 && t.y === 3);
  assert.equal(spill.cost, 2);
  for (const t of tiles) assert.ok(t.cost <= tine.mov);
});

check('legal targets: Manhattan band only (Spoon min range 2)', () => {
  const units = squad();
  const tine = byId(units, 'tine');
  assert.deepEqual(legalTargets(tine, units).map((u) => u.id), ['ant1', 'ant2']);
  const spoon = byId(units, 'spoon');
  spoon.x = 3; spoon.y = 2; // ant1 at (4,2) is distance 1: too close
  assert.ok(!legalTargets(spoon, units).some((u) => u.id === 'ant1'));
  assert.ok(legalTargets(spoon, units).some((u) => u.id === 'ant2')); // dist 2
});

check('activation order is SPD order, heroes win ties', () => {
  const order = activationOrder(squad()).map((u) => u.id);
  assert.deepEqual(order, [
    'tine', 'wasp', 'ant1', 'ant2', 'ant3',
    'spoon', 'salt', 'baron', 'pin', 'beetle',
  ]);
});

check('AI deterministic, escapes sweep first, strikes lowest HP', () => {
  const units = squad();
  const a = planEnemy(byId(units, 'ant1'), units, 1);
  const b = planEnemy(byId(units, 'ant1'), units, 1);
  assert.deepEqual(a.dest, b.dest);
  assert.equal(a.bite.target.hp, 12); // Spoon/Salt are the softest heroes
  // Wasp starts in hazard col 7: in R2 it must end outside cols 7-8.
  const waspPlan = planEnemy(byId(units, 'wasp'), units, 2);
  assert.ok(![7, 8].includes(waspPlan.dest.x), 'wasp escapes sweep');
  // Baron in hazard col 6 in R4 must escape, never suicide into sweep.
  const units2 = squad();
  const baron = byId(units2, 'baron');
  // Clear his own ants out of the escape lane first (as play would).
  byId(units2, 'ant1').x = 3; byId(units2, 'ant1').y = 0;
  byId(units2, 'ant2').x = 3; byId(units2, 'ant2').y = 1;
  byId(units2, 'ant3').x = 3; byId(units2, 'ant3').y = 4;
  byId(units2, 'beetle').x = 6; byId(units2, 'beetle').y = 5;
  const baronPlan = planEnemy(baron, units2, 4);
  assert.ok(![5, 6].includes(baronPlan.dest.x), 'baron escapes cols 5-6');
  // Even with a kill available inside the sweep, escape wins.
  const units3 = squad();
  const wasp = byId(units3, 'wasp'), spoon = byId(units3, 'spoon');
  spoon.x = 7; spoon.y = 2; spoon.hp = 1;
  const p = planEnemy(wasp, units3, 2);
  assert.ok(![7, 8].includes(p.dest.x), 'escape beats a sweep-zone kill');
});

check('intent badge: at most one, from the real AI plan', () => {
  const units = squad();
  const pending = activationOrder(units).map((u) => u.id)
    .filter((id) => id !== 'tine');
  const intent = computeIntent(units, 1, pending);
  assert.ok(intent);
  assert.match(intent.label, /→ .+ · \d+ DMG/);
  const enemy = byId(units, intent.enemyId);
  const plan = planEnemy(enemy, units, 1);
  assert.equal(plan.bite.target.name, intent.label.split(' → ')[1].split(' · ')[0]);
  console.log('   intent:', intent.label);
});

check('end of round: swept Baron LOSES, final clear LOSES', () => {
  const units = squad();
  const baron = byId(units, 'baron');
  baron.x = 7; baron.y = 2; // in cols 7-8 at end of R2
  const swept = endOfRoundOutcome(units, 2);
  assert.equal(swept.winner, 'enemy');
  assert.equal(swept.reason, 'baron-swept');
  const units2 = squad();
  assert.deepEqual(endOfRoundOutcome(units2, 1),
    { sweptIds: [], winner: null, reason: null });
  const final = endOfRoundOutcome(units2, 8);
  assert.equal(final.winner, 'enemy'); // Baron alive at final clear
  const units3 = squad();
  for (const u of units3) if (u.side === 'player') u.x = 7;
  const squadSwept = endOfRoundOutcome(units3, 2);
  assert.equal(squadSwept.reason, 'squad-swept');
});

console.log(`\n${passed} checks passed`);
