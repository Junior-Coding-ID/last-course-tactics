// LAST COURSE v2 enemy brain: deterministic, one activation at a time.
// Priorities, in order: (1) escape the sweep — never end an activation
// in columns swept at this round's end, and leave telegraphed columns
// before anything else; the Baron never suicides into the sweep.
// (2) strike the lowest-HP hero reachable in range. (3) otherwise move
// toward the lowest-HP hero. Same board, same plan, always.
import { reachableTiles, damageOf, hazardAtRound, manhattan, terrainAt } from './rules.js';

function bestBiteFrom(enemy, dest, units) {
  let best = null;
  for (const target of units) {
    if (!target.alive || target.side !== 'player') continue;
    const d = manhattan(dest.x, dest.y, target.x, target.y);
    if (d < enemy.rngMin || d > enemy.rngMax) continue;
    const ghost = { ...enemy, x: dest.x, y: dest.y };
    const dmg = damageOf(ghost, target, enemy.atk);
    // Lowest HP first, then most damage, then name/id for determinism.
    const rank = [-target.hp, dmg];
    if (!best
      || rank[0] > best.rank[0]
      || (rank[0] === best.rank[0] && rank[1] > best.rank[1])
      || (rank[0] === best.rank[0] && rank[1] === best.rank[1]
        && target.id < best.target.id)) {
      best = { target, dmg, kill: dmg >= target.hp, rank };
    }
  }
  return best;
}

export function planEnemy(enemy, units, round) {
  const hazard = hazardAtRound(round);
  const sweepsThisRoundEnd = hazard.sweepRound === round;
  const inHazardNow = hazard.cols.includes(enemy.x);
  const players = units.filter((u) => u.alive && u.side === 'player');
  if (!players.length) return null;
  const prey = players.slice().sort((a, b) =>
    a.hp - b.hp || a.id.localeCompare(b.id))[0];

  let best = null;
  for (const dest of reachableTiles(enemy, units, round)) {
    const inHazard = hazard.cols.includes(dest.x);
    // Hard rule: never move into (or stay in) columns swept tonight if
    // any tile outside them is reachable. The Baron obeys this too —
    // a swept Baron would hand the player a loss, not a win, and the
    // AI must not suicide into the sweep either way.
    const suicidal = sweepsThisRoundEnd && inHazard;
    const bite = bestBiteFrom(enemy, dest, units);
    // Lexicographic score, bigger is better at every position.
    const score = [
      suicidal ? 0 : 1,                       // survive tonight's sweep
      inHazardNow && !inHazard ? 1 : 0,       // escape telegraphed cols
      bite ? 1 : 0,                           // strike if possible
      bite ? -bite.target.hp : 0,             // lowest-HP hero
      bite ? bite.dmg : 0,                    // then hardest hit
      inHazard ? 0 : 1,                       // prefer safe ground
      -manhattan(dest.x, dest.y, prey.x, prey.y), // close on the prey
      terrainAt(dest.x, dest.y) === 'P' ? 1 : 0,  // plate bonus
      -dest.cost,                             // then cheapest move
      -dest.y, -dest.x,                       // stable final tie-break
    ];
    if (!best || compareScore(score, best.score) > 0) best = { dest, bite, score };
  }
  return best;
}

function compareScore(a, b) {
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

// The single intent badge: the first enemy still to act this round
// (activation order) whose real plan right now ends in a strike.
// At most one badge is ever shown.
export function computeIntent(units, round, pendingIds) {
  for (const id of pendingIds) {
    const enemy = units.find((u) => u.id === id);
    if (!enemy || !enemy.alive || enemy.side !== 'enemy') continue;
    const plan = planEnemy(enemy, units, round);
    if (plan && plan.bite) {
      return {
        enemyId: enemy.id,
        from: { x: enemy.x, y: enemy.y },
        to: { x: plan.bite.target.x, y: plan.bite.target.y },
        label: `${enemy.name} → ${plan.bite.target.name} · ${plan.bite.dmg} DMG${plan.bite.kill ? ' KO' : ''}`,
      };
    }
  }
  return null;
}
