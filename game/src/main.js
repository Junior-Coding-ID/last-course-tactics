// LAST COURSE v2 game flow: units activate one at a time in SPD order.
// A hero may MOVE (cyan tiles) then STRIKE (crimson reticle), or END
// UNIT; both highlights are visible at once. Enemies run the same
// deterministic AI the intent badge previews. The sweep clears columns
// at the end of R2/R4/R6/R8: a swept Baron is a LOSS — the only win is
// Baron HP 0 from a hero strike before the R8 final clear.
import { PLAYER_DEFS, ENEMY_DEFS } from './data.js';
import {
  reachableTiles, legalTargets, damageOf, activationOrder,
  endOfRoundOutcome, hazardAtRound, terrainAt,
} from './rules.js';
import { planEnemy, computeIntent } from './ai.js';
import { drawGame, tileAtPoint, LAYOUT } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let audio = null;
function beep(freq, dur = 0.09, type = 'triangle') {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.12, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination);
    o.start(); o.stop(audio.currentTime + dur);
  } catch { /* sound is garnish, never a blocker */ }
}

function freshUnits() {
  const mk = (def, side) => ({ ...def, side, maxHp: def.hp, alive: true });
  return [
    ...PLAYER_DEFS.map((d) => mk(d, 'player')),
    ...ENEMY_DEFS.map((d) => mk(d, 'enemy')),
  ];
}

const state = {
  round: 1, units: freshUnits(), queue: [], doneIds: [], activeId: null,
  moved: false, mode: 'move', message: '', floaters: [],
  stats: { kos: 0, falls: 0, dealt: 0 },
  over: false, winner: null, loseReason: null, busy: false,
};
const ui = { buttons: [], moveTiles: [], targetTiles: [], intent: null, badges: [], cursor: null, hover: null };
let generation = 0; // invalidates pending enemy timers after a reset

const unitById = (id) => state.units.find((u) => u.id === id);
const unitAt = (x, y) => state.units.find((u) => u.alive && u.x === x && u.y === y);
const active = () => unitById(state.activeId);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function say(msg) { state.message = msg; }
function float(x, y, text, color = '#fff') {
  state.floaters.push({ x, y, text, color, age: 0 });
}

function refreshUi() {
  ui.moveTiles = [];
  ui.targetTiles = [];
  ui.badges = [];
  ui.intent = state.over ? null : computeIntent(state.units, state.round, state.queue);
  const act = active();
  if (!act || !act.alive || act.side !== 'player' || state.over) return;
  // Dual highlight: cyan move fill and crimson strike reticles together.
  if (!state.moved) {
    ui.moveTiles = reachableTiles(act, state.units, state.round)
      .filter((t) => !(t.x === act.x && t.y === act.y));
  }
  ui.targetTiles = legalTargets(act, state.units);
  if (ui.hover) {
    const target = ui.targetTiles.find((u) => u.x === ui.hover.x && u.y === ui.hover.y);
    if (target) {
      const dmg = damageOf(act, target, act.atk);
      ui.badges.push({
        x: target.x, y: target.y,
        text: `-${dmg}${dmg >= target.hp ? ' KO' : ''}`,
        ko: dmg >= target.hp,
      });
    }
  }
}

function hurt(target, dmg, source) {
  target.hp -= dmg;
  if (source?.side === 'player') state.stats.dealt += dmg;
  float(target.x, target.y, `-${dmg}`, target.side === 'player' ? '#ff9d8a' : '#ffe1a1');
  if (target.hp > 0) return;
  target.hp = 0;
  target.alive = false;
  float(target.x, target.y, 'KO!', '#ffd166');
  if (target.side === 'enemy') state.stats.kos++;
  beep(320, 0.16, 'sawtooth');
  if (target.id === 'baron' && source?.side === 'player') {
    state.over = true;
    state.winner = 'player';
    say('');
  } else if (!state.units.some((u) => u.side === 'player' && u.alive)) {
    state.over = true;
    state.winner = 'enemy';
    state.loseReason = 'squad-down';
    say('');
  }
}

// ---- activation flow ------------------------------------------------------
function startRound() {
  state.queue = activationOrder(state.units).map((u) => u.id);
  state.doneIds = [];
  advance();
}

function advance() {
  if (state.over) { refreshUi(); return; }
  let next = null;
  while (state.queue.length) {
    const candidate = unitById(state.queue.shift());
    if (candidate && candidate.alive) { next = candidate; break; }
  }
  if (!next) { endRound(); return; }
  state.activeId = next.id;
  state.moved = false;
  state.mode = 'move';
  if (next.side === 'enemy') {
    say(`${next.name} acts (SPD ${next.spd})…`);
    refreshUi();
    enemyTurn(next, generation);
  } else {
    say(`${next.name} to act (SPD ${next.spd}): cyan move, crimson strike`);
    refreshUi();
  }
}

function endActivation() {
  if (state.activeId) state.doneIds.push(state.activeId);
  state.activeId = null;
  advance();
}

async function enemyTurn(enemy, gen) {
  state.busy = true;
  await sleep(620);
  if (gen !== generation || state.over || !enemy.alive) { state.busy = false; return; }
  const plan = planEnemy(enemy, state.units, state.round);
  if (plan && (plan.dest.x !== enemy.x || plan.dest.y !== enemy.y)) {
    enemy.x = plan.dest.x;
    enemy.y = plan.dest.y;
    beep(300, 0.06);
    refreshUi();
    await sleep(460);
    if (gen !== generation || state.over) { state.busy = false; return; }
  }
  if (plan?.bite && plan.bite.target.alive) {
    say(`${enemy.name} strikes ${plan.bite.target.name} for ${plan.bite.dmg}`);
    beep(200, 0.1, 'square');
    hurt(plan.bite.target, plan.bite.dmg, enemy);
    refreshUi();
    await sleep(560);
    if (gen !== generation) { state.busy = false; return; }
  }
  state.busy = false;
  if (!state.over) endActivation();
  else refreshUi();
}

function endRound() {
  const outcome = endOfRoundOutcome(state.units, state.round);
  if (outcome.sweptIds.length) {
    for (const id of outcome.sweptIds) {
      const u = unitById(id);
      u.alive = false;
      u.hp = 0;
      state.stats.falls++;
      float(u.x, u.y, 'SWEPT!', '#ffd166');
    }
    beep(120, 0.3, 'sawtooth');
  }
  if (outcome.winner) {
    state.over = true;
    state.winner = outcome.winner;
    state.loseReason = outcome.reason;
    say('');
    refreshUi();
    return;
  }
  const sweptNote = outcome.sweptIds.length
    ? `Sweep cleared ${outcome.sweptIds.length} unit(s). ` : '';
  state.round++;
  startRound();
  const hz = hazardAtRound(state.round);
  if (!state.over && hz.cols.length) {
    say(`${sweptNote}Round ${state.round}: cols ${hz.cols[0]}-${hz.cols[hz.cols.length - 1]} sweep at end of R${hz.sweepRound}`);
    refreshUi();
  }
}

function resetGame() {
  generation++;
  state.round = 1;
  state.units = freshUnits();
  state.floaters = [];
  state.stats = { kos: 0, falls: 0, dealt: 0 };
  state.over = false;
  state.winner = null;
  state.loseReason = null;
  state.busy = false;
  startRound();
}

// ---- hero actions ---------------------------------------------------------
function doMove(unit, x, y) {
  unit.x = x;
  unit.y = y;
  state.moved = true;
  state.mode = 'strike';
  beep(520, 0.07);
  say(terrainAt(x, y) === 'P'
    ? `${unit.name} takes the plate: +1 ATK/DEF — now strike`
    : `${unit.name} moved — strike a crimson target or END UNIT`);
  refreshUi();
}

function doStrike(unit, target) {
  const dmg = damageOf(unit, target, unit.atk);
  say(`${unit.name} strikes ${target.name} for ${dmg}`);
  beep(240, 0.1, 'square');
  hurt(target, dmg, unit);
  if (state.over) { refreshUi(); return; }
  endActivation();
}

function pressButton(id) {
  if (id === 'reset' || id === 'again') { resetGame(); return; }
  const act = active();
  if (state.over || state.busy || !act || act.side !== 'player') return;
  if (id === 'move' && !state.moved) state.mode = 'move';
  if (id === 'strike') state.mode = 'strike';
  if (id === 'end') { say(`${act.name} ends its activation`); endActivation(); return; }
  refreshUi();
}

function pressTile(x, y) {
  const act = active();
  if (state.over || state.busy || !act || act.side !== 'player') return;
  const target = ui.targetTiles.find((u) => u.x === x && u.y === y);
  if (target) { doStrike(act, target); return; }
  if (!state.moved && ui.moveTiles.some((t) => t.x === x && t.y === y)) {
    doMove(act, x, y);
  }
}

// ---- input ----------------------------------------------------------------
function canvasPoint(ev) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - r.left) * LAYOUT.width / r.width,
    y: (ev.clientY - r.top) * LAYOUT.height / r.height,
  };
}
canvas.addEventListener('pointermove', (ev) => {
  const p = canvasPoint(ev);
  ui.hover = tileAtPoint(p.x, p.y);
  ui.cursor = ui.hover;
  refreshUi();
});
canvas.addEventListener('pointerdown', (ev) => {
  const p = canvasPoint(ev);
  const btn = ui.buttons.find(
    (b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h,
  );
  if (btn) { pressButton(btn.id); return; }
  const t = tileAtPoint(p.x, p.y);
  if (t) pressTile(t.x, t.y);
});
window.addEventListener('keydown', (ev) => {
  const k = ev.key;
  if (k === ' ' || k === 'Spacebar') {
    ev.preventDefault();
    if (state.over) resetGame(); else pressButton('end');
  } else if (k === 'Enter' && ui.cursor) {
    pressTile(ui.cursor.x, ui.cursor.y);
  } else if (k.startsWith('Arrow')) {
    ev.preventDefault();
    const c = ui.cursor || { x: active()?.x ?? 0, y: active()?.y ?? 0 };
    ui.cursor = {
      x: Math.min(9, Math.max(0, c.x + (k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0))),
      y: Math.min(5, Math.max(0, c.y + (k === 'ArrowDown' ? 1 : k === 'ArrowUp' ? -1 : 0))),
    };
    ui.hover = ui.cursor;
    refreshUi();
  } else if (k === 'm' || k === 'M') pressButton('move');
  else if (k === 's' || k === 'S') pressButton('strike');
  else if (k === 'r' || k === 'R') resetGame();
});

// ---- screenshot scenes: real game states, set up honestly -----------------
// A scene freezes timers and floaters so captures are deterministic.
const scene = new URLSearchParams(location.search).get('scene');
function setupScene(name) {
  const order = activationOrder(state.units).map((u) => u.id);
  if (name === '2') {
    // Spoon has just struck the Baron: 32 - 3 = 29, crimson reticles up.
    const spoon = unitById('spoon'), baron = unitById('baron');
    spoon.x = 2; spoon.y = 2;
    baron.hp = 29;
    state.doneIds = ['tine', 'wasp', 'ant1', 'ant2', 'ant3'];
    state.activeId = 'spoon';
    state.queue = order.filter((id) => !state.doneIds.includes(id) && id !== 'spoon');
    state.moved = true;
    state.mode = 'strike';
    state.stats.dealt = 3;
    float(baron.x, baron.y, '-3', '#ffe1a1');
    say('SPOON strikes BARON for 3 — 29/32 left');
  } else if (name === '3') {
    // Round 3: cols 7-9 are void, cols 5-6 flash amber for end of R4.
    state.round = 3;
    const pos = {
      tine: [3, 2], spoon: [2, 2], salt: [2, 3], pin: [3, 3],
      ant1: [4, 2], ant2: [5, 3], ant3: [4, 4],
      baron: [6, 2], beetle: [5, 4], wasp: [4, 0],
    };
    for (const [id, [x, y]] of Object.entries(pos)) {
      const u = unitById(id);
      u.x = x; u.y = y;
    }
    unitById('baron').hp = 21;
    unitById('tine').hp = 13;
    state.doneIds = [];
    state.activeId = 'tine';
    state.queue = order.filter((id) => id !== 'tine');
    state.moved = false;
    state.mode = 'move';
    say('ROUND 3: cols 5-6 sweep at end of R4 — clear out!');
  } else if (name === '4') {
    // Victory: Baron KO by hero strikes, full board + HUD still visible.
    state.round = 5;
    const pos = {
      tine: [1, 2], spoon: [2, 1], salt: [1, 3], pin: [2, 4],
      ant3: [4, 1], beetle: [4, 4],
    };
    for (const [id, [x, y]] of Object.entries(pos)) {
      const u = unitById(id);
      u.x = x; u.y = y;
    }
    for (const id of ['baron', 'ant1', 'ant2', 'wasp']) {
      const u = unitById(id);
      u.alive = false; u.hp = 0;
    }
    unitById('tine').hp = 9;
    unitById('spoon').hp = 7;
    state.doneIds = order.slice();
    state.activeId = 'tine';
    state.queue = [];
    state.stats = { kos: 4, falls: 1, dealt: 38 };
    state.over = true;
    state.winner = 'player';
    say('');
  } else {
    // Scene 1 / cover: round 1, Tine to act, dual highlight on.
    state.doneIds = [];
    state.activeId = 'tine';
    state.queue = order.filter((id) => id !== 'tine');
    state.moved = false;
    state.mode = 'move';
    say('TINE to act (SPD 8): cyan move, crimson strike');
  }
  refreshUi();
}

if (scene) setupScene(scene);
else startRound();

let last = performance.now();
function frame(now) {
  const dt = now - last;
  last = now;
  if (!scene) {
    for (const f of state.floaters) f.age += dt;
    state.floaters = state.floaters.filter((f) => f.age < 1400);
  }
  drawGame(ctx, state, ui);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
