// LAST COURSE enemy brain: deterministic BFS-greedy. Every enemy scores
// every tile it can reach by the best bite it could take from there —
// a kill first, then raw damage, a bonus for chewing the fragile casters,
// a plate bonus, a heavy penalty for ending inside next sweep, and a
// small pull toward the nearest diner. Same board, same plan, always.
import { reachableTiles, damageOf, swarmBonus, hazardAtRound, manhattan, terrainAt } from './rules.js';

function bestBiteFrom(enemy, dest, units) {
  let best = null;
  for (const target of units) {
    if (!target.alive || target.side !== 'player') continue;
    const d = manhattan(dest.x, dest.y, target.x, target.y);
    if (d < enemy.rngMin || d > enemy.rngMax) continue;
    const ghost = { ...enemy, x: dest.x, y: dest.y };
    const dmg = damageOf(ghost, target, enemy.atk + swarmBonus(enemy, units));
    const kill = dmg >= target.hp;
    const score = (kill ? 1000 : 0) + dmg * 10
      + (target.id === 'spoon' || target.id === 'salt' ? 25 : 0);
    if (!best || score > best.score) best = { target, dmg, kill, score };
  }
  return best;
}

export function planEnemy(enemy, units, round) {
  const hazard = hazardAtRound(round);
  const sweepsThisRoundEnd = hazard.sweepRound === round;
  const players = units.filter((u) => u.alive && u.side === 'player');
  let best = null;
  for (const dest of reachableTiles(enemy, units, round)) {
    const bite = bestBiteFrom(enemy, dest, units);
    let score = bite ? bite.score : 0;
    if (terrainAt(dest.x, dest.y) === 'P') score += 8;
    if (hazard.cols.includes(dest.x)) score -= sweepsThisRoundEnd ? 10000 : 25;
    const nearest = Math.min(...players.map((p) => manhattan(dest.x, dest.y, p.x, p.y)));
    score -= nearest * 2;
    if (dest.x === enemy.x && dest.y === enemy.y) score += 1; // prefer holding
    if (!best || score > best.score) best = { dest, bite, score };
  }
  return best;
}

// Intent badges for the player's turn: what each enemy would do right now.
export function computeIntents(units, round) {
  const intents = [];
  for (const enemy of units) {
    if (!enemy.alive || enemy.side !== 'enemy' || enemy.stunned) continue;
    const plan = planEnemy(enemy, units, round);
    if (plan && plan.bite) {
      intents.push({
        from: { x: enemy.x, y: enemy.y },
        to: { x: plan.bite.target.x, y: plan.bite.target.y },
        label: `${enemy.name}→${plan.bite.target.name} ${plan.bite.dmg} DMG${plan.bite.kill ? ' KO' : ''}`,
      });
    }
  }
  return intents;
}
