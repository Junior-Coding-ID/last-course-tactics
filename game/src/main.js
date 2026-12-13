// LAST COURSE game flow: select a diner, move it, strike or skill, then
// END TURN hands the table to the pests. The sweep clock never stops:
// every two rounds two columns are cleared into the void, so the whole
// fight is a race right-to-left. Win by KO-ing the Baron; lose the squad
// (or survive to the round-8 final clear) and dinner is over.
import { PLAYER_DEFS, ENEMY_DEFS } from './data.js';
import { reachableTiles, damageOf, pushOutcome, skillReady, manhattan, hazardAtRound, isVoid, terrainAt } from './rules.js';
import { planEnemy, computeIntents } from './ai.js';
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
  const mk = (def, side) => ({
    ...def, side, maxHp: def.hp, alive: true, moved: false, acted: false,
    stunned: false, cdReadyRound: 1, crumbCalled: false,
  });
  return [...PLAYER_DEFS.map((d) => mk(d, 'player')), ...ENEMY_DEFS.map((d) => mk(d, 'enemy'))];
}

const state = {
  round: 1, phase: 'player', units: freshUnits(), selectedId: 'tine',
  actingId: null, mode: 'move', message: '', floaters: [],
  stats: { kos: 0, falls: 0, dealt: 0 }, over: false, winner: null,
};
const ui = { buttons: [], moveTiles: [], targetTiles: [], intents: [], badges: [], cursor: null, hover: null };

const unitById = (id) => state.units.find((u) => u.id === id);
const unitAt = (x, y) => state.units.find((u) => u.alive && u.x === x && u.y === y);
const selected = () => unitById(state.selectedId);

function say(msg) { state.message = msg; }
function float(x, y, text, color = '#fff') { state.floaters.push({ x, y, text, color, age: 0 }); }

function refreshUi() {
  const sel = selected();
  ui.moveTiles = [];
  ui.targetTiles = [];
  ui.badges = [];
  ui.intents = state.phase === 'player' && !state.over && state.mode === 'move' ? computeIntents(state.units, state.round) : [];
  if (!sel || !sel.alive || state.phase !== 'player' || state.over) return;
  if (state.mode === 'move' && !sel.moved) {
    ui.moveTiles = reachableTiles(sel, state.units, state.round)
      .filter((t) => !(t.x === sel.x && t.y === sel.y));
  }
  if ((state.mode === 'strike' && !sel.acted) || (state.mode === 'skill' && !sel.acted && skillReady(sel, state.round))) {
    const r = state.mode === 'skill' ? sel.skill : sel;
    for (let y = 0; y < 6; y++) for (let x = 0; x < 10; x++) {
      const d = manhattan(sel.x, sel.y, x, y);
      if (d < r.rngMin || d > r.rngMax || isVoid(x, y, state.round)) continue;
      if (state.mode === 'strike' && !(unitAt(x, y)?.side === 'enemy')) continue;
      if (state.mode === 'skill' && sel.id === 'tine' && !(unitAt(x, y)?.side === 'enemy')) continue;
      if (state.mode === 'skill' && sel.id === 'pin' && !(unitAt(x, y)?.side === 'enemy')) continue;
      ui.targetTiles.push({ x, y });
    }
  }
  if (ui.hover) previewAt(ui.hover.x, ui.hover.y);
}

// Damage preview badges for the hovered target: exactly what the rules
// will deal, KO and FALLS OFF called out before you commit.
function previewAt(x, y) {
  const sel = selected();
  if (!sel || state.phase !== 'player' || state.over) return;
  const target = unitAt(x, y);
  if (state.mode === 'strike' && target?.side === 'enemy' && !sel.acted) {
    const dmg = damageOf(sel, target, sel.atk);
    ui.badges.push({ x, y, text: `-${dmg}${dmg >= target.hp ? ' KO' : ''}`, ko: dmg >= target.hp });
  }
  if (state.mode !== 'skill' || sel.acted || !skillReady(sel, state.round)) return;
  const sk = sel.skill;
  const d = manhattan(sel.x, sel.y, x, y);
  if (d < sk.rngMin || d > sk.rngMax) return;
  if (sel.id === 'tine' && target?.side === 'enemy') {
    const dmg = damageOf(sel, target, sk.power);
    ui.badges.push({ x, y, text: `-${dmg}${dmg >= target.hp ? ' KO' : ''}`, ko: dmg >= target.hp });
    const bx = x + Math.sign(x - sel.x), by = y + Math.sign(y - sel.y);
    const behind = unitAt(bx, by);
    if (behind?.side === 'enemy') {
      const d2 = damageOf(sel, behind, sk.piercePower);
      ui.badges.push({ x: bx, y: by, text: `-${d2}${d2 >= behind.hp ? ' KO' : ''}`, ko: d2 >= behind.hp });
    }
  } else if (sel.id === 'pin' && target?.side === 'enemy') {
    const dmg = damageOf(sel, target, sk.power);
    const push = pushOutcome(target, sel.x, sel.y, 2, state.units, state.round);
    if (push.fate === 'void' && dmg < target.hp) {
      ui.badges.push({ x, y, text: 'FALLS OFF — KO', ko: true });
    } else {
      const extra = push.fate === 'crash' ? 3 : 0;
      ui.badges.push({ x, y, text: `-${dmg + extra}${dmg + extra >= target.hp ? ' KO' : ''}${push.fate === 'immune' ? ' · NO PUSH' : ''}`, ko: dmg + extra >= target.hp });
    }
  } else if (sel.id === 'spoon' || sel.id === 'salt') {
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const u = unitAt(x + dx, y + dy);
      if (!u || u.id === sel.id) continue;
      const dmg = damageOf(sel, u, sk.power);
      ui.badges.push({ x: u.x, y: u.y, text: `-${dmg}${dmg >= u.hp ? ' KO' : ''}${sel.id === 'salt' && dx === 0 && dy === 0 && u.side === 'enemy' ? ' STUN' : ''}`, ko: dmg >= u.hp });
    }
  }
}

function hurt(target, dmg, source) {
  target.hp -= dmg;
  if (source?.side === 'player') state.stats.dealt += dmg;
  float(target.x, target.y, `-${dmg}`, target.side === 'player' ? '#ff9d8a' : '#ffe1a1');
  if (target.hp <= 0 && target.alive) kill(target, false);
  else if (target.id === 'baron' && target.hp <= 12 && !target.crumbCalled) crumbCall(target);
}

function kill(target, fell) {
  target.alive = false;
  target.hp = 0;
  float(target.x, target.y, fell ? 'FALLS OFF!' : 'KO!', '#ffd166');
  if (target.side === 'enemy') state.stats.kos++;
  if (fell) state.stats.falls++;
  beep(fell ? 180 : 320, 0.16, 'sawtooth');
  checkEnd();
}

function crumbCall(baron) {
  baron.crumbCalled = true;
  let summoned = 0;
  for (const [dx, dy] of [[0, 1], [0, -1], [-1, 0], [1, 0], [-1, 1], [-1, -1]]) {
    if (summoned >= 2) break;
    const x = baron.x + dx, y = baron.y + dy;
    if (isVoid(x, y, state.round) || unitAt(x, y)) continue;
    if (terrainAt(x, y) === 'G' || terrainAt(x, y) === 'K') continue;
    state.units.push({
      id: 'crumb' + summoned + '-' + state.round, name: 'ANT', kind: 'ant', side: 'enemy',
      x, y, hp: 5, maxHp: 5, atk: 3, def: 0, mov: 4, rngMin: 1, rngMax: 1, spd: 6,
      alive: true, moved: true, acted: true, stunned: false, cdReadyRound: 1,
    });
    summoned++;
  }
  say('CRUMB CALL! The Baron summons ants!');
  beep(140, 0.25, 'square');
}

function checkEnd() {
  if (state.over) return;
  const baron = unitById('baron');
  const squadAlive = state.units.some((u) => u.side === 'player' && u.alive);
  if (!baron.alive) { state.over = true; state.winner = 'player'; say(''); }
  else if (!squadAlive) { state.over = true; state.winner = 'enemy'; say(''); }
}

function afterAction(unit) {
  unit.acted = true;
  checkEnd();
  refreshUi();
  if (!state.over && state.units.filter((u) => u.side === 'player' && u.alive).every((u) => u.moved && u.acted)) {
    say('All diners done — END TURN when ready');
  }
}

function doMove(unit, x, y) {
  unit.x = x; unit.y = y; unit.moved = true;
  beep(520, 0.07);
  say(terrainAt(x, y) === 'P' ? `${unit.name} takes the plate: +1 ATK/DEF` : '');
  state.mode = unit.acted ? 'move' : 'strike';
  refreshUi();
}

function doStrike(unit, target) {
  const dmg = damageOf(unit, target, unit.atk);
  say(`${unit.name} strikes ${target.name} for ${dmg}`);
  beep(240, 0.1, 'square');
  hurt(target, dmg, unit);
  afterAction(unit);
}

function doSkill(unit, x, y) {
  const sk = unit.skill;
  const target = unitAt(x, y);
  unit.cdReadyRound = state.round + sk.cd;
  beep(660, 0.12);
  if (unit.id === 'tine' && target) {
    say(`SKEWER! ${target.name} pierced`);
    hurt(target, damageOf(unit, target, sk.power), unit);
    const behind = unitAt(x + Math.sign(x - unit.x), y + Math.sign(y - unit.y));
    if (behind?.side === 'enemy' && behind.alive) hurt(behind, damageOf(unit, behind, sk.piercePower), unit);
  } else if (unit.id === 'pin' && target) {
    const dmg = damageOf(unit, target, sk.power);
    say(`ROLLOUT! ${target.name} is shoved`);
    hurt(target, dmg, unit);
    if (target.alive) {
      const push = pushOutcome(target, unit.x, unit.y, 2, state.units, state.round);
      if (push.fate === 'void') { target.x = push.x; target.y = push.y; kill(target, true); }
      else {
        target.x = push.x; target.y = push.y;
        if (push.fate === 'crash') hurt(target, 3, unit);
        if (push.fate === 'immune') say('The Baron cannot be pushed!');
      }
    }
  } else if (unit.id === 'spoon' || unit.id === 'salt') {
    say(unit.id === 'spoon' ? 'SPLASH! Soup everywhere' : 'SNEEZE! Pepper blast');
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const u = unitAt(x + dx, y + dy);
      if (!u || u.id === unit.id || !u.alive) continue;
      hurt(u, damageOf(unit, u, sk.power), unit);
      if (unit.id === 'salt' && dx === 0 && dy === 0 && u.side === 'enemy' && u.alive) {
        u.stunned = true;
        float(u.x, u.y, 'STUNNED', '#d9b8ff');
      }
    }
  }
  afterAction(unit);
}

// ---- enemy phase, sweep, round flow --------------------------------------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function enemyPhase() {
  state.phase = 'enemy';
  state.selectedId = null;
  say('The pests move…');
  refreshUi();
  const order = state.units.filter((u) => u.side === 'enemy' && u.alive)
    .sort((a, b) => b.spd - a.spd);
  for (const enemy of order) {
    if (state.over || !enemy.alive) continue;
    state.actingId = enemy.id;
    if (enemy.stunned) {
      enemy.stunned = false;
      float(enemy.x, enemy.y, 'STUNNED — SKIPS', '#d9b8ff');
      say(`${enemy.name} is stunned and skips`);
      await sleep(650);
      continue;
    }
    const plan = planEnemy(enemy, state.units, state.round);
    if (plan && (plan.dest.x !== enemy.x || plan.dest.y !== enemy.y)) {
      enemy.x = plan.dest.x; enemy.y = plan.dest.y;
      beep(300, 0.06);
      await sleep(420);
    }
    if (plan?.bite && plan.bite.target.alive) {
      say(`${enemy.name} bites ${plan.bite.target.name} for ${plan.bite.dmg}`);
      beep(200, 0.1, 'square');
      hurt(plan.bite.target, plan.bite.dmg, enemy);
      await sleep(560);
    }
    refreshUi();
  }
  state.actingId = null;
  if (!state.over) endRound();
}

function endRound() {
  const hz = hazardAtRound(state.round);
  if (hz.sweepRound === state.round && hz.cols.length) {
    let swept = 0;
    for (const u of state.units) {
      if (u.alive && hz.cols.includes(u.x)) { kill(u, true); swept++; }
    }
    say(swept ? `SWEEP! ${swept} swept off the table` : 'SWEEP! Two columns cleared');
    beep(120, 0.3, 'sawtooth');
  }
  if (state.round >= 8 && !state.over) {
    state.over = true; state.winner = 'enemy';
    say('');
    refreshUi();
    return;
  }
  state.round++;
  state.phase = 'player';
  for (const u of state.units) { u.moved = false; u.acted = false; }
  const first = state.units.find((u) => u.side === 'player' && u.alive);
  state.selectedId = first?.id ?? null;
  state.mode = 'move';
  if (!state.over) {
    const next = hazardAtRound(state.round);
    say(next.cols.length ? `Round ${state.round} — sweep R${next.sweepRound}: clear columns ${next.cols[0] + 1}-${next.cols[next.cols.length - 1] + 1}` : `Round ${state.round}`);
  }
  refreshUi();
}

function resetGame() {
  state.round = 1; state.phase = 'player'; state.units = freshUnits();
  state.selectedId = 'tine'; state.actingId = null; state.mode = 'move';
  state.floaters = []; state.stats = { kos: 0, falls: 0, dealt: 0 };
  state.over = false; state.winner = null;
  say('TINE selected — blue tiles are moves. KO the Baron before R8!');
  refreshUi();
}

// ---- input: mouse + keyboard ---------------------------------------------
function canvasPoint(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * LAYOUT.width / r.width, y: (ev.clientY - r.top) * LAYOUT.height / r.height };
}

function pressButton(id) {
  const sel = selected();
  if (id === 'reset' || id === 'again') { resetGame(); return; }
  if (state.over || state.phase !== 'player') return;
  if (id === 'end') { enemyPhase(); return; }
  if (!sel) return;
  if (id === 'move' && !sel.moved) state.mode = 'move';
  if (id === 'strike' && !sel.acted) state.mode = 'strike';
  if (id === 'skill' && !sel.acted && skillReady(sel, state.round)) state.mode = 'skill';
  if (id === 'wait') {
    sel.moved = true; sel.acted = true;
    const next = state.units.find((u) => u.side === 'player' && u.alive && !(u.moved && u.acted));
    if (next) { state.selectedId = next.id; state.mode = next.moved ? 'strike' : 'move'; }
    say(`${sel.name} waits`);
  }
  refreshUi();
}

function pressTile(x, y) {
  if (state.over || state.phase !== 'player') return;
  const clicked = unitAt(x, y);
  const sel = selected();
  if (clicked?.side === 'player' && clicked.id !== state.selectedId) {
    state.selectedId = clicked.id;
    state.mode = clicked.moved ? 'strike' : 'move';
    say(`${clicked.name} selected`);
    refreshUi();
    return;
  }
  if (!sel || !sel.alive) return;
  if (state.mode === 'move' && !sel.moved && ui.moveTiles.some((t) => t.x === x && t.y === y)) {
    doMove(sel, x, y);
  } else if (state.mode === 'strike' && !sel.acted && clicked?.side === 'enemy'
    && ui.targetTiles.some((t) => t.x === x && t.y === y)) {
    doStrike(sel, clicked);
  } else if (state.mode === 'skill' && !sel.acted && skillReady(sel, state.round)
    && ui.targetTiles.some((t) => t.x === x && t.y === y)) {
    doSkill(sel, x, y);
  }
}

canvas.addEventListener('pointermove', (ev) => {
  const p = canvasPoint(ev);
  const t = tileAtPoint(p.x, p.y);
  ui.hover = t;
  ui.cursor = t;
  refreshUi();
});
canvas.addEventListener('pointerdown', (ev) => {
  const p = canvasPoint(ev);
  const btn = ui.buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (btn) { pressButton(btn.id); return; }
  const t = tileAtPoint(p.x, p.y);
  if (t) pressTile(t.x, t.y);
});

window.addEventListener('keydown', (ev) => {
  const k = ev.key;
  if (k === 'Tab') {
    ev.preventDefault();
    const squad = state.units.filter((u) => u.side === 'player' && u.alive);
    const i = squad.findIndex((u) => u.id === state.selectedId);
    const next = squad[(i + 1) % squad.length];
    if (next) { state.selectedId = next.id; state.mode = next.moved ? 'strike' : 'move'; refreshUi(); }
  } else if (k === ' ' || k === 'Spacebar') {
    ev.preventDefault();
    if (state.over) resetGame(); else pressButton('end');
  } else if (k === 'Escape') {
    state.mode = 'move'; refreshUi();
  } else if (k === 'Enter' && ui.cursor) {
    pressTile(ui.cursor.x, ui.cursor.y);
  } else if (k.startsWith('Arrow')) {
    ev.preventDefault();
    const c = ui.cursor || { x: selected()?.x ?? 0, y: selected()?.y ?? 0 };
    ui.cursor = {
      x: Math.min(9, Math.max(0, c.x + (k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0))),
      y: Math.min(5, Math.max(0, c.y + (k === 'ArrowDown' ? 1 : k === 'ArrowUp' ? -1 : 0))),
    };
    ui.hover = ui.cursor;
    refreshUi();
  } else if (['1', '2', '3', '4'].includes(k)) {
    const squad = state.units.filter((u) => u.side === 'player' && u.alive);
    const u = squad[Number(k) - 1];
    if (u) { state.selectedId = u.id; state.mode = u.moved ? 'strike' : 'move'; refreshUi(); }
  } else if (k === 'm' || k === 'M') pressButton('move');
  else if (k === 's' || k === 'S') pressButton('strike');
  else if (k === 'k' || k === 'K') pressButton('skill');
  else if (k === 'w' || k === 'W') pressButton('wait');
});

// ---- screenshot scenes: real game states, set up honestly -----------------
function applyScene(scene) {
  if (scene === '2') {
    // Tine lines up SKEWER through two wounded ants: -6 KO, -5 KO.
    state.round = 2;
    const tine = unitById('tine'), a1 = unitById('ant1'), a2 = unitById('ant2');
    tine.x = 3; tine.y = 2; a1.x = 4; a1.y = 2; a1.hp = 5; a2.x = 5; a2.y = 2; a2.hp = 4;
    state.selectedId = 'tine'; state.mode = 'skill';
    ui.hover = { x: 4, y: 2 }; ui.cursor = { x: 4, y: 2 };
    say('SKEWER preview: pierce both ants — click to fire');
  } else if (scene === '3') {
    // Pin shoves a beetle toward the void: FALLS OFF preview.
    state.round = 2;
    const pin = unitById('pin'), beetle = unitById('beetle');
    pin.x = 6; pin.y = 4; beetle.x = 7; beetle.y = 4; beetle.hp = 9;
    state.selectedId = 'pin'; state.mode = 'skill';
    ui.hover = { x: 7, y: 4 }; ui.cursor = { x: 7, y: 4 };
    say('ROLLOUT preview: push 2 into the void');
  } else if (scene === '4') {
    // The Baron falls: win modal over the settled table.
    state.round = 4;
    const baron = unitById('baron');
    baron.hp = 0; baron.alive = false;
    for (const id of ['ant1', 'ant2', 'wasp']) { const u = unitById(id); u.alive = false; u.hp = 0; }
    state.stats = { kos: 4, falls: 1, dealt: 47 };
    state.over = true; state.winner = 'player'; state.selectedId = 'tine';
    say('');
  } else {
    say('TINE selected — blue tiles are moves. KO the Baron before R8!');
  }
  refreshUi();
}

const scene = new URLSearchParams(location.search).get('scene');
applyScene(scene);

let last = performance.now();
function frame(now) {
  const dt = now - last;
  last = now;
  for (const f of state.floaters) f.age += dt;
  state.floaters = state.floaters.filter((f) => f.age < 1100);
  // DPR-crisp: backing store matches the 1600x900 design exactly.
  drawGame(ctx, state, ui);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
