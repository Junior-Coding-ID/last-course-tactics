// LAST COURSE pure rules: terrain, sweep timing, damage, movement search,
// push resolution and cooldowns. No DOM here, so the Node test suite
// imports this file directly and checks the same maths the game plays.
import { COLS, ROWS, MAP_ROWS, SWEEP_PLAN } from './data.js';

export const key = (x, y) => x + ',' + y;
export const inBoard = (x, y) => x >= 0 && x < COLS && y >= 0 && y < ROWS;
export const manhattan = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);
export const terrainAt = (x, y) => (inBoard(x, y) ? MAP_ROWS[y][x] : 'V');

// Columns already swept into void at the START of `round` (column 9 is void
// from the first frame; each plan step lands at its even round's end).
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

// The one damage formula, plate bonuses included, floor of 1.
export function damageOf(attacker, defender, power) {
  const plateAtk = onPlate(attacker) ? 1 : 0;
  const plateDef = onPlate(defender) ? 1 : 0;
  return Math.max(1, power + plateAtk - defender.def - plateDef);
}

// Ants fight harder shoulder to shoulder: +1 power next to another ant.
export function swarmBonus(unit, units) {
  if (unit.kind !== 'ant') return 0;
  const near = units.some((u) => u.alive && u.id !== unit.id && u.kind === 'ant'
    && manhattan(u.x, u.y, unit.x, unit.y) === 1);
  return near ? 1 : 0;
}

// Dijkstra over the table: spill costs 2, glass/cake block, void is death,
// other units block (allies may be passed, never landed on). Flyers ignore
// spill and blockers but still cannot land on void or a unit.
export function reachableTiles(unit, units, round) {
  const occupied = new Map(units.filter((u) => u.alive && u.id !== unit.id).map((u) => [key(u.x, u.y), u]));
  const cost = new Map([[key(unit.x, unit.y), 0]]);
  const queue = [{ x: unit.x, y: unit.y, c: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.c - b.c);
    const cur = queue.shift();
    if (cur.c > cost.get(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBoard(nx, ny) || isVoid(nx, ny, round)) continue;
      const occ = occupied.get(key(nx, ny));
      if (occ && occ.side !== unit.side) continue;
      if (!unit.fly && isBlocker(nx, ny)) continue;
      const step = !unit.fly && terrainAt(nx, ny) === 'S' ? 2 : 1;
      const nc = cur.c + step;
      if (nc > unit.mov) continue;
      if (nc < (cost.get(key(nx, ny)) ?? Infinity)) {
        cost.set(key(nx, ny), nc);
        queue.push({ x: nx, y: ny, c: nc });
      }
    }
  }
  const tiles = [];
  for (const [k, c] of cost) {
    const [x, y] = k.split(',').map(Number);
    if (occupied.has(k)) continue; // pass through allies, never share a tile
    tiles.push({ x, y, cost: c });
  }
  return tiles;
}

// Push `target` up to `dist` tiles away from (fromX, fromY). Returns the
// landing tile plus fate: 'void' (instant KO), 'crash' (+3 true damage
// against a blocker/unit/edge that is not void), or 'moved'.
export function pushOutcome(target, fromX, fromY, dist, units, round) {
  if (target.pushImmune) return { x: target.x, y: target.y, fate: 'immune', steps: 0 };
  const dx = Math.sign(target.x - fromX), dy = Math.sign(target.y - fromY);
  let x = target.x, y = target.y, steps = 0;
  for (let i = 0; i < dist; i++) {
    const nx = x + dx, ny = y + dy;
    if (isVoid(nx, ny, round)) return { x: nx, y: ny, fate: 'void', steps: steps + 1 };
    const blocked = isBlocker(nx, ny)
      || units.some((u) => u.alive && u.id !== target.id && u.x === nx && u.y === ny);
    if (blocked) return { x, y, fate: 'crash', steps };
    x = nx; y = ny; steps++;
  }
  return { x, y, fate: 'moved', steps };
}

// A skill used in round R with cooldown n is ready again in round R + n.
export const skillReady = (unit, round) => round >= (unit.cdReadyRound ?? 1);
export const cooldownLeft = (unit, round) => Math.max(0, (unit.cdReadyRound ?? 1) - round);

// Turn strip order: speed descending, the player's squad wins ties.
export function turnOrder(units) {
  return units.filter((u) => u.alive).slice().sort((a, b) =>
    b.spd - a.spd || (a.side === b.side ? a.name.localeCompare(b.name) : a.side === 'player' ? -1 : 1));
}
