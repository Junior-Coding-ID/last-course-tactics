// LAST COURSE v2 pure rules: terrain, sweep timing, damage, movement
// search, activation order and end-of-round outcome. No DOM here, so the
// Node test suite imports this file directly and checks the same maths
// the game plays.
import { COLS, ROWS, MAP_ROWS, SWEEP_PLAN } from './data.js';

export const key = (x, y) => x + ',' + y;
export const inBoard = (x, y) => x >= 0 && x < COLS && y >= 0 && y < ROWS;
export const manhattan = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);
export const terrainAt = (x, y) => (inBoard(x, y) ? MAP_ROWS[y][x] : 'V');

// Columns already swept into void at the START of `round` (column 9 is
// void from the first frame; each plan step lands at its even round end).
export function voidColsAtRound(round) {
  const cols = new Set([9]);
  for (const step of SWEEP_PLAN) {
    if (round > step.sweepAtEndOfRound) for (const c of step.cols) cols.add(c);
  }
  return cols;
}

// Columns flashing hazard during `round`, and the round they are swept.
export function hazardAtRound(round) {
  for (const step of SWEEP_PLAN) {
    if (round >= step.hazardFromRound && round <= step.sweepAtEndOfRound) {
      return { cols: step.cols, sweepRound: step.sweepAtEndOfRound };
    }
  }
  return { cols: [], sweepRound: 0 };
}

export const isVoid = (x, y, round) => !inBoard(x, y) || voidColsAtRound(round).has(x);
export const isBlocker = (x, y) => terrainAt(x, y) === 'G' || terrainAt(x, y) === 'K';
export const onPlate = (unit) => terrainAt(unit.x, unit.y) === 'P';

// The one damage formula, plate bonuses included, floor of 1:
// max(1, ATK + plate - DEF - plate).
export function damageOf(attacker, defender, power = attacker.atk) {
  const plateAtk = onPlate(attacker) ? 1 : 0;
  const plateDef = onPlate(defender) ? 1 : 0;
  return Math.max(1, power + plateAtk - defender.def - plateDef);
}

// Dijkstra, orthogonal only. Spill costs 2 to enter, glass/cake block,
// void is death, and every living unit blocks both passing and landing.
export function reachableTiles(unit, units, round) {
  const occupied = new Set(
    units.filter((u) => u.alive && u.id !== unit.id).map((u) => key(u.x, u.y)),
  );
  const cost = new Map([[key(unit.x, unit.y), 0]]);
  const queue = [{ x: unit.x, y: unit.y, c: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.c - b.c);
    const cur = queue.shift();
    if (cur.c > cost.get(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBoard(nx, ny) || isVoid(nx, ny, round)) continue;
      if (occupied.has(key(nx, ny)) || isBlocker(nx, ny)) continue;
      const nc = cur.c + (terrainAt(nx, ny) === 'S' ? 2 : 1);
      if (nc > unit.mov) continue;
      if (nc < (cost.get(key(nx, ny)) ?? Infinity)) {
        cost.set(key(nx, ny), nc);
        queue.push({ x: nx, y: ny, c: nc });
      }
    }
  }
  return [...cost].map(([k, c]) => {
    const [x, y] = k.split(',').map(Number);
    return { x, y, cost: c };
  });
}

// Enemies `unit` could strike from where it stands: Manhattan distance
// inside its [rngMin, rngMax] band. Only target tiles get a reticle.
export function legalTargets(unit, units) {
  return units.filter((u) => {
    if (!u.alive || u.side === unit.side) return false;
    const d = manhattan(unit.x, unit.y, u.x, u.y);
    return d >= unit.rngMin && d <= unit.rngMax;
  });
}

// Activation order for one round: SPD descending, heroes win ties,
// then name, then id — fully deterministic for the three ants.
export function activationOrder(units) {
  return units.filter((u) => u.alive).slice().sort((a, b) =>
    b.spd - a.spd
    || (a.side === b.side ? 0 : a.side === 'player' ? -1 : 1)
    || a.name.localeCompare(b.name)
    || a.id.localeCompare(b.id));
}
export const turnOrder = activationOrder;

// Pure end-of-round resolution. The sweep lands first: anyone standing
// in this round's sweep columns is cleared. A swept Baron is a LOSS,
// never a win — the only win is Baron HP 0 from a hero strike, which
// the caller checks before this. Surviving to the end of R8 with the
// Baron alive is also a loss (final clear).
export function endOfRoundOutcome(units, round) {
  const hz = hazardAtRound(round);
  const swept = hz.sweepRound === round && hz.cols.length
    ? units.filter((u) => u.alive && hz.cols.includes(u.x))
    : [];
  const sweptIds = swept.map((u) => u.id);
  const baron = units.find((u) => u.id === 'baron');
  if (sweptIds.includes('baron')) {
    return { sweptIds, winner: 'enemy', reason: 'baron-swept' };
  }
  const heroesLeft = units.some(
    (u) => u.side === 'player' && u.alive && !sweptIds.includes(u.id),
  );
  if (!heroesLeft) return { sweptIds, winner: 'enemy', reason: 'squad-swept' };
  if (round >= 8 && baron && baron.alive) {
    return { sweptIds, winner: 'enemy', reason: 'final-clear' };
  }
  return { sweptIds, winner: null, reason: null };
}
