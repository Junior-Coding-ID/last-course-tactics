// LAST COURSE v2 renderer: one 1600x900 canvas, warm mahogany/brass
// dining room. Square 116px tiles, board x220-1380 y88-784, crew panel
// left, enemy panel + sweep timeline + one intent badge right, header
// objective + SPD turn strip + Baron HP, bottom MOVE/STRIKE/END UNIT.
// Dual highlight: cyan move fill and crimson attack reticles show at
// the same time. No terrain text on tiles, no cryptic codes.
import { COLS, ROWS, COLORS, SWEEP_PLAN } from './data.js';
import { terrainAt, hazardAtRound, voidColsAtRound } from './rules.js';

export const LAYOUT = {
  boardX: 220, boardY: 88, tile: 116, tileW: 116, tileH: 116,
  width: 1600, height: 900,
};
export const tileCenter = (x, y) => ({
  cx: LAYOUT.boardX + x * LAYOUT.tile + LAYOUT.tile / 2,
  cy: LAYOUT.boardY + y * LAYOUT.tile + LAYOUT.tile / 2,
});
export const tileAtPoint = (px, py) => {
  const x = Math.floor((px - LAYOUT.boardX) / LAYOUT.tile);
  const y = Math.floor((py - LAYOUT.boardY) / LAYOUT.tile);
  return x >= 0 && x < COLS && y >= 0 && y < ROWS ? { x, y } : null;
};

const MAHOGANY = '#2a140d';
const PANEL = '#3d1f12';
const PANEL2 = '#4a2817';
const BRASS = '#c9973f';
const CREAM = '#f7ead2';
const CYAN = '#00b8d9';
const CRIMSON = '#d90429';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function text(ctx, s, x, y, size, color, align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px Arial, Helvetica, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}
function fitText(ctx, s, x, y, size, color, maxW, align = 'center', weight = 800) {
  let s2 = size;
  ctx.font = `${weight} ${s2}px Arial, Helvetica, sans-serif`;
  while (ctx.measureText(s).width > maxW && s2 > 11) {
    s2 -= 1;
    ctx.font = `${weight} ${s2}px Arial, Helvetica, sans-serif`;
  }
  text(ctx, s, x, y, s2, color, align, weight);
}
function hpBar(ctx, x, y, w, h, unit) {
  const frac = Math.max(0, Math.min(1, unit.hp / unit.maxHp));
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(20,8,4,.75)'; ctx.fill();
  if (frac > 0) {
    rr(ctx, x, y, Math.max(h, w * frac), h, h / 2);
    ctx.fillStyle = frac > 0.35 ? '#3ecf6e' : '#e0483a'; ctx.fill();
  }
  ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(247,234,210,.8)';
  rr(ctx, x, y, w, h, h / 2); ctx.stroke();
}

// ---- terrain: shapes only, never words on a tile ------------------------
function drawTile(ctx, x, y, state) {
  const px = LAYOUT.boardX + x * LAYOUT.tile;
  const py = LAYOUT.boardY + y * LAYOUT.tile;
  const t = LAYOUT.tile;
  const voidCol = voidColsAtRound(state.round).has(x);
  const hazard = hazardAtRound(state.round);
  const isHazard = hazard.cols.includes(x) && !voidCol;
  if (voidCol) {
    ctx.fillStyle = '#150a06'; ctx.fillRect(px, py, t, t);
    ctx.fillStyle = '#4a2c17';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(px + 18 + (i * 37) % 84, py + 20 + (i * 29) % 78, 3, 0, 7);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = (x + y) % 2 ? '#eed3a3' : '#f6e3bd';
    ctx.fillRect(px, py, t, t);
    const terr = terrainAt(x, y);
    if (terr === 'P') {
      ctx.beginPath(); ctx.arc(px + 58, py + 58, 42, 0, 7);
      ctx.fillStyle = '#fffdf6'; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = BRASS; ctx.stroke();
      ctx.beginPath(); ctx.arc(px + 58, py + 58, 29, 0, 7);
      ctx.lineWidth = 2.5; ctx.strokeStyle = '#e3cf9f'; ctx.stroke();
    } else if (terr === 'S') {
      ctx.beginPath(); ctx.ellipse(px + 58, py + 62, 44, 30, 0.2, 0, 7);
      ctx.fillStyle = 'rgba(122,63,160,.55)'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(px + 30, py + 38, 15, 10, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(px + 86, py + 84, 12, 8, 0, 0, 7); ctx.fill();
    } else if (terr === 'G') {
      ctx.fillStyle = 'rgba(140,200,230,.8)';
      ctx.beginPath();
      ctx.moveTo(px + 32, py + 16); ctx.lineTo(px + 84, py + 16);
      ctx.lineTo(px + 76, py + 68); ctx.lineTo(px + 40, py + 68);
      ctx.closePath(); ctx.fill();
      ctx.lineWidth = 3.5; ctx.strokeStyle = '#4a7d99'; ctx.stroke();
      ctx.fillStyle = '#7a4a21';
      ctx.fillRect(px + 54, py + 68, 8, 18);
      ctx.fillRect(px + 34, py + 86, 48, 7);
    } else if (terr === 'K') {
      ctx.fillStyle = '#8a4b2a'; rr(ctx, px + 18, py + 52, 80, 38, 6); ctx.fill();
      ctx.fillStyle = '#f6c9d8'; rr(ctx, px + 18, py + 36, 80, 22, 8); ctx.fill();
      ctx.fillStyle = '#c2183f';
      ctx.beginPath(); ctx.arc(px + 58, py + 28, 11, 0, 7); ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = COLORS.ink;
      rr(ctx, px + 18, py + 36, 80, 54, 6); ctx.stroke();
    }
    if (isHazard) {
      // Amber border + corner hatch only — no full-tile fill, so the
      // unit and terrain underneath stay readable.
      ctx.lineWidth = 6; ctx.strokeStyle = COLORS.hazard;
      ctx.strokeRect(px + 5, py + 5, t - 10, t - 10);
      ctx.save();
      ctx.beginPath(); ctx.rect(px + 5, py + 5, t - 10, t - 10); ctx.clip();
      ctx.strokeStyle = 'rgba(214,120,0,.9)'; ctx.lineWidth = 5;
      for (const [ox, oy, sx, sy] of [[0, 0, 1, 1], [t, 0, -1, 1], [0, t, 1, -1], [t, t, -1, -1]]) {
        for (let i = 1; i <= 3; i++) {
          ctx.beginPath();
          ctx.moveTo(px + ox + sx * i * 13, py + oy);
          ctx.lineTo(px + ox, py + oy + sy * i * 13);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }
  ctx.strokeStyle = 'rgba(90,50,20,.45)'; ctx.lineWidth = 2;
  ctx.strokeRect(px + 1, py + 1, t - 2, t - 2);
}

// ---- unit silhouettes: one readable shape per class ---------------------
// Hero sprites render 72-80px, enemies 68-76px, the Baron 84-88px.
const SPRITE_SCALE = {
  fork: 0.84, spoon: 0.78, salt: 0.9, pin: 0.66,
  ant: 0.6, wasp: 0.74, beetle: 0.68, baron: 0.7,
};
function silhouette(ctx, u, cx, cy) {
  const s = SPRITE_SCALE[u.kind] ?? 0.8;
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.lineWidth = 3.5; ctx.strokeStyle = COLORS.ink; ctx.lineJoin = 'round';
  const body = u.side === 'player' ? '#12a5b4' : '#c94f30';
  const dark = u.side === 'player' ? '#0b5e6b' : '#7e2a18';
  if (u.kind === 'fork') {
    ctx.fillStyle = '#dfe7ee';
    for (const dx of [-16, 0, 16]) { rr(ctx, dx - 5, -46, 10, 34, 5); ctx.fill(); ctx.stroke(); }
    ctx.beginPath();
    ctx.moveTo(-21, -16); ctx.lineTo(21, -16); ctx.lineTo(8, 2); ctx.lineTo(-8, 2);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = body; rr(ctx, -8, 0, 16, 42, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath(); ctx.arc(0, 14, 6, 0, 7); ctx.fill(); ctx.stroke();
  } else if (u.kind === 'spoon') {
    ctx.fillStyle = '#eef3f7';
    ctx.beginPath(); ctx.ellipse(0, -24, 24, 30, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -24, 14, 20, 0, 0, 7);
    ctx.fillStyle = '#c7d6e2'; ctx.fill();
    ctx.fillStyle = body; rr(ctx, -7, 2, 14, 42, 7); ctx.fill(); ctx.stroke();
  } else if (u.kind === 'salt') {
    ctx.fillStyle = '#f4f6f8'; rr(ctx, -24, -34, 48, 74, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#9fb2c4'; rr(ctx, -24, -46, 48, 16, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = COLORS.ink;
    for (const dx of [-12, 0, 12]) { ctx.beginPath(); ctx.arc(dx, -38, 3.4, 0, 7); ctx.fill(); }
    ctx.fillStyle = body; rr(ctx, -24, 2, 48, 24, 4); ctx.fill(); ctx.stroke();
    text(ctx, 'SALT', 0, 15, 17, '#fff');
  } else if (u.kind === 'pin') {
    ctx.fillStyle = '#e8b06a'; rr(ctx, -46, -20, 92, 42, 20); ctx.fill(); ctx.stroke();
    ctx.fillStyle = dark;
    rr(ctx, -62, -9, 18, 20, 8); ctx.fill(); ctx.stroke();
    rr(ctx, 44, -9, 18, 20, 8); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(23,35,59,.5)'; ctx.lineWidth = 3;
    for (const dx of [-24, 0, 24]) {
      ctx.beginPath(); ctx.moveTo(dx, -18); ctx.lineTo(dx, 20); ctx.stroke();
    }
  } else if (u.kind === 'ant') {
    ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 4.5;
    for (const dx of [-22, 0, 22]) for (const sgn of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(dx, 14); ctx.lineTo(dx + sgn * 14, 38); ctx.stroke();
    }
    ctx.fillStyle = body;
    for (const [dx, r] of [[-30, 19], [0, 15], [28, 16]]) {
      ctx.beginPath(); ctx.arc(dx, 0, r, 0, 7); ctx.fill(); ctx.stroke();
    }
    ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(38, -12); ctx.quadraticCurveTo(52, -34, 62, -30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(34, -14); ctx.quadraticCurveTo(40, -38, 52, -40); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(33, -4, 5, 0, 7); ctx.fill();
    ctx.fillStyle = COLORS.ink; ctx.beginPath(); ctx.arc(35, -4, 2.6, 0, 7); ctx.fill();
  } else if (u.kind === 'baron') {
    ctx.fillStyle = '#a86a35';
    ctx.beginPath();
    ctx.moveTo(-44, 38); ctx.quadraticCurveTo(-52, -18, -24, -30);
    ctx.quadraticCurveTo(-8, -48, 14, -40); ctx.quadraticCurveTo(48, -34, 46, 6);
    ctx.quadraticCurveTo(50, 34, 30, 38); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7e4c20';
    for (const [dx, dy, r] of [[-26, 8, 7], [18, 18, 8], [28, -14, 6], [-8, -20, 6]]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, 7); ctx.fill();
    }
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath();
    ctx.moveTo(-24, -38); ctx.lineTo(-24, -58); ctx.lineTo(-10, -44);
    ctx.lineTo(0, -62); ctx.lineTo(12, -44); ctx.lineTo(24, -58);
    ctx.lineTo(24, -38); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-13, -6, 7, 0, 7); ctx.arc(15, -6, 7, 0, 7); ctx.fill();
    ctx.fillStyle = COLORS.ink;
    ctx.beginPath(); ctx.arc(-15, -6, 3.4, 0, 7); ctx.arc(13, -6, 3.4, 0, 7); ctx.fill();
    ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-16, 16); ctx.quadraticCurveTo(0, 8, 18, 16); ctx.stroke();
  } else if (u.kind === 'beetle') {
    ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 4.5;
    for (const dy of [-16, 4, 24]) for (const sgn of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(sgn * 34, dy); ctx.lineTo(sgn * 56, dy + 14); ctx.stroke();
    }
    ctx.fillStyle = '#4b3a8f';
    ctx.beginPath(); ctx.ellipse(0, 2, 40, 42, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -38); ctx.lineTo(0, 42); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-18, 0, 13, 30, 0.15, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(18, 0, 13, 30, -0.15, 0, 7); ctx.stroke();
    ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, -40); ctx.quadraticCurveTo(4, -62, 20, -66); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-11, -30, 5.5, 0, 7); ctx.arc(11, -30, 5.5, 0, 7); ctx.fill();
    ctx.fillStyle = COLORS.ink;
    ctx.beginPath(); ctx.arc(-11, -30, 2.8, 0, 7); ctx.arc(11, -30, 2.8, 0, 7); ctx.fill();
  } else if (u.kind === 'wasp') {
    ctx.fillStyle = 'rgba(220,240,255,.85)';
    ctx.beginPath(); ctx.ellipse(-26, -30, 30, 13, -0.6, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(26, -30, 30, 13, 0.6, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f5c518';
    ctx.beginPath(); ctx.ellipse(0, 4, 26, 40, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, 4, 26, 40, 0, 0, 7); ctx.clip();
    ctx.fillStyle = COLORS.ink;
    for (const dy of [-12, 8, 26]) ctx.fillRect(-28, dy, 56, 11);
    ctx.restore();
    ctx.fillStyle = COLORS.ink;
    ctx.beginPath();
    ctx.moveTo(-7, 40); ctx.lineTo(7, 40); ctx.lineTo(0, 60);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(-10, -30, 6, 0, 7); ctx.arc(10, -30, 6, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawUnit(ctx, u, state) {
  const { cx, cy } = tileCenter(u.x, u.y);
  ctx.beginPath(); ctx.ellipse(cx, cy + 14, 40, 10, 0, 0, 7);
  ctx.fillStyle = 'rgba(42,20,13,.3)'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx, cy + 13, 46, 12, 0, 0, 7);
  ctx.lineWidth = 5;
  ctx.strokeStyle = u.side === 'player' ? '#0e7c86' : '#b5341f';
  ctx.stroke();
  if (state.activeId === u.id && !state.over) {
    ctx.beginPath(); ctx.ellipse(cx, cy + 13, 54, 15, 0, 0, 7);
    ctx.lineWidth = 5; ctx.strokeStyle = COLORS.gold; ctx.stroke();
  }
  silhouette(ctx, u, cx, cy - 22);
  // HP bar + number on every unit, on the board itself.
  hpBar(ctx, cx - 48, cy + 18, 96, 10, u);
  const label = `${u.name} ${Math.max(0, u.hp)}`;
  rr(ctx, cx - 56, cy + 30, 112, 27, 8);
  ctx.fillStyle = u.side === 'player' ? '#0b3d4a' : '#571f14'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(247,234,210,.85)'; ctx.stroke();
  fitText(ctx, label, cx, cy + 44, 20, '#fff', 106);
}

// ---- overlays: dual highlight, intent arrow, preview --------------------
function drawOverlays(ctx, state, ui) {
  const t = LAYOUT.tile;
  // MOVE: cyan transparent fill on legal tiles only.
  for (const tile of ui.moveTiles) {
    const px = LAYOUT.boardX + tile.x * t, py = LAYOUT.boardY + tile.y * t;
    ctx.fillStyle = 'rgba(0,184,217,.38)';
    ctx.fillRect(px + 3, py + 3, t - 6, t - 6);
    ctx.beginPath(); ctx.arc(px + t / 2, py + t / 2, 9, 0, 7);
    ctx.fillStyle = '#e6fbff'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = CYAN; ctx.stroke();
  }
  // ATTACK: crimson dashed border + reticle on in-range targets only,
  // shown at the same time as the move fill.
  for (const target of ui.targetTiles) {
    const px = LAYOUT.boardX + target.x * t, py = LAYOUT.boardY + target.y * t;
    ctx.save();
    ctx.setLineDash([13, 9]); ctx.lineWidth = 5; ctx.strokeStyle = CRIMSON;
    ctx.strokeRect(px + 6, py + 6, t - 12, t - 12);
    ctx.restore();
    const { cx, cy } = tileCenter(target.x, target.y);
    ctx.beginPath(); ctx.arc(cx, cy - 22, 34, 0, 7);
    ctx.lineWidth = 4; ctx.strokeStyle = CRIMSON; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 48, cy - 22); ctx.lineTo(cx - 40, cy - 22);
    ctx.moveTo(cx + 40, cy - 22); ctx.lineTo(cx + 48, cy - 22);
    ctx.moveTo(cx, cy - 70); ctx.lineTo(cx, cy - 62);
    ctx.moveTo(cx, cy + 18); ctx.lineTo(cx, cy + 10);
    ctx.stroke();
  }
  // The one intent: purple dashed arrow from the enemy that will strike
  // to its actual planned target (badge lives in the right panel).
  if (ui.intent && !state.over) {
    const a = tileCenter(ui.intent.from.x, ui.intent.from.y);
    const b = tileCenter(ui.intent.to.x, ui.intent.to.y);
    ctx.save();
    ctx.strokeStyle = 'rgba(150,60,180,.95)'; ctx.lineWidth = 5;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(a.cx, a.cy - 72);
    ctx.quadraticCurveTo((a.cx + b.cx) / 2, Math.max(104, Math.min(a.cy, b.cy) - 132), b.cx, b.cy - 72);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#963cb4';
    ctx.beginPath();
    ctx.moveTo(b.cx, b.cy - 56);
    ctx.lineTo(b.cx - 11, b.cy - 80);
    ctx.lineTo(b.cx + 11, b.cy - 80);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  for (const badge of ui.badges) {
    const { cx, cy } = tileCenter(badge.x, badge.y);
    ctx.font = '800 24px Arial, Helvetica, sans-serif';
    const w = ctx.measureText(badge.text).width + 28;
    rr(ctx, cx - w / 2, cy - 92, w, 38, 12);
    ctx.fillStyle = badge.ko ? CRIMSON : COLORS.ink; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = CREAM; ctx.stroke();
    text(ctx, badge.text, cx, cy - 72, 24, '#fff');
  }
  if (ui.cursor && !state.over) {
    const px = LAYOUT.boardX + ui.cursor.x * t, py = LAYOUT.boardY + ui.cursor.y * t;
    ctx.lineWidth = 4; ctx.strokeStyle = '#fff';
    ctx.strokeRect(px + 10, py + 10, t - 20, t - 20);
  }
}

// ---- header: objective, turn strip, Baron HP ----------------------------
function drawHeader(ctx, state) {
  ctx.fillStyle = '#341a0f'; ctx.fillRect(0, 0, 1600, 88);
  ctx.fillStyle = BRASS; ctx.fillRect(0, 86, 1600, 2);
  text(ctx, 'KO BARON BEFORE', 18, 27, 30, CREAM, 'left');
  text(ctx, 'FINAL CLEAR', 18, 61, 30, '#ffd166', 'left');
  // Turn strip: 10 chips 80x56, full name (no cryptic codes) + SPD,
  // gold outline on the unit activating now.
  const order = state.units.slice().sort((a, b) =>
    b.spd - a.spd
    || (a.side === b.side ? 0 : a.side === 'player' ? -1 : 1)
    || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  let x = 348;
  for (const u of order) {
    const active = state.activeId === u.id && !state.over;
    const done = state.doneIds.includes(u.id);
    rr(ctx, x, 16, 80, 56, 12);
    ctx.fillStyle = !u.alive ? '#4a4038'
      : u.side === 'player' ? '#0e7c86' : '#8c3320';
    ctx.fill();
    if (done && u.alive) {
      ctx.fillStyle = 'rgba(20,8,4,.45)';
      rr(ctx, x, 16, 80, 56, 12); ctx.fill();
    }
    ctx.lineWidth = active ? 5 : 2;
    ctx.strokeStyle = active ? COLORS.gold : 'rgba(247,234,210,.5)';
    rr(ctx, x, 16, 80, 56, 12); ctx.stroke();
    fitText(ctx, u.name, x + 40, 34, 19, u.alive ? '#fff' : '#b8a894', 74);
    text(ctx, `SPD ${u.spd}`, x + 40, 58, 19, '#ffe1a1');
    x += 86;
  }
  // Baron HP + win/lose readable at the same time as the objective.
  const baron = state.units.find((u) => u.id === 'baron');
  text(ctx, `BARON HP ${Math.max(0, baron.hp)}/${baron.maxHp}`, 1403, 25, 29, '#ffd166');
  hpBar(ctx, 1230, 42, 346, 13, baron);
  text(ctx, 'WIN: BARON KO · LOSE: R8 SWEEP', 1403, 72, 20, '#ffb59d');
}

// ---- side panels ---------------------------------------------------------
function panelBox(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 16);
  ctx.fillStyle = PANEL; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = BRASS; ctx.stroke();
}
function drawLeftPanel(ctx, state) {
  panelBox(ctx, 10, 88, 200, 696);
  text(ctx, 'YOUR CREW', 110, 114, 27, CREAM);
  text(ctx, `ROUND ${state.round} / 8`, 110, 142, 21, '#ffd166');
  const heroes = state.units.filter((u) => u.side === 'player');
  let y = 158;
  for (const u of heroes) {
    const active = state.activeId === u.id && !state.over;
    rr(ctx, 20, y, 180, 148, 14);
    ctx.fillStyle = active ? '#5a3418' : PANEL2; ctx.fill();
    ctx.lineWidth = active ? 4.5 : 2;
    ctx.strokeStyle = active ? COLORS.gold : 'rgba(201,151,63,.55)';
    rr(ctx, 20, y, 180, 148, 14); ctx.stroke();
    if (!u.alive) {
      ctx.fillStyle = 'rgba(20,8,4,.55)';
      rr(ctx, 20, y, 180, 148, 14); ctx.fill();
    }
    fitText(ctx, u.name, 32, y + 26, 27, '#fff', 86, 'left');
    const status = !u.alive ? 'KO' : active ? 'ACTIVE'
      : state.doneIds.includes(u.id) ? 'DONE' : 'READY';
    text(ctx, status, 188, y + 26, 17,
      status === 'ACTIVE' ? '#ffd166' : status === 'KO' ? '#ff9d8a' : '#d8c49a', 'right');
    hpBar(ctx, 32, y + 44, 156, 15, u);
    text(ctx, `HP ${Math.max(0, u.hp)}/${u.maxHp}`, 32, y + 78, 22, CREAM, 'left');
    fitText(ctx, `ATK ${u.atk} · DEF ${u.def}`, 32, y + 106, 20, '#e8d5ae', 156, 'left', 700);
    fitText(ctx, `MOV ${u.mov} · RNG ${u.rngMin}-${u.rngMax} · SPD ${u.spd}`,
      32, y + 132, 19, '#e8d5ae', 156, 'left', 700);
    y += 156;
  }
}
function drawRightPanel(ctx, state, ui) {
  panelBox(ctx, 1390, 88, 200, 696);
  text(ctx, 'ENEMY FORCE', 1490, 112, 25, CREAM);
  const enemies = state.units.filter((u) => u.side === 'enemy');
  let y = 128;
  for (const u of enemies) {
    const active = state.activeId === u.id && !state.over;
    rr(ctx, 1400, y, 180, 62, 12);
    ctx.fillStyle = active ? '#5a3418' : PANEL2; ctx.fill();
    ctx.lineWidth = active || u.id === 'baron' ? 3.5 : 2;
    ctx.strokeStyle = active ? COLORS.gold
      : u.id === 'baron' ? BRASS : 'rgba(201,151,63,.55)';
    rr(ctx, 1400, y, 180, 62, 12); ctx.stroke();
    if (!u.alive) {
      ctx.fillStyle = 'rgba(20,8,4,.55)';
      rr(ctx, 1400, y, 180, 62, 12); ctx.fill();
    }
    text(ctx, u.name, 1412, y + 19, 22, '#fff', 'left');
    text(ctx, `${Math.max(0, u.hp)}/${u.maxHp}`, 1568, y + 19, 20, CREAM, 'right');
    hpBar(ctx, 1412, y + 34, 156, 11, u);
    fitText(ctx, `ATK ${u.atk}  DEF ${u.def}  MOV ${u.mov}  SPD ${u.spd}`,
      1412, y + 55, 16, '#e8d5ae', 156, 'left', 700);
    y += 68;
  }
  // Sweep timeline.
  fitText(ctx, 'SWEEP TIMELINE', 1490, y + 8, 21, '#ffd166', 162);
  y += 24;
  const hz = hazardAtRound(state.round);
  for (const step of SWEEP_PLAN) {
    const swept = state.round > step.sweepAtEndOfRound;
    const current = hz.sweepRound === step.sweepAtEndOfRound && !state.over;
    if (current) {
      rr(ctx, 1400, y - 13, 180, 27, 8);
      ctx.fillStyle = 'rgba(242,169,0,.85)'; ctx.fill();
    }
    const label = step.sweepAtEndOfRound === 8
      ? 'R8 FINAL · LOSE'
      : `END R${step.sweepAtEndOfRound} · COLS ${step.cols[0]}-${step.cols[1]}`;
    text(ctx, label, 1490, y + 1, 19,
      current ? COLORS.ink : swept ? '#8a7355' : CREAM, 'center', 800);
    y += 29;
  }
  // Exactly one intent badge, purple, from the real AI plan.
  rr(ctx, 1400, y + 4, 180, 96, 14);
  ctx.fillStyle = '#4a1459'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#c77dff'; ctx.stroke();
  text(ctx, 'ENEMY INTENT', 1490, y + 26, 18, '#e0aaff');
  if (ui.intent && !state.over) {
    const [who, dmg] = ui.intent.label.split(' · ');
    fitText(ctx, who, 1490, y + 56, 23, '#fff', 170);
    text(ctx, dmg, 1490, y + 82, 22, '#ffd6ff');
  } else {
    fitText(ctx, state.over ? 'TABLE SETTLED' : 'NO STRIKE PLANNED',
      1490, y + 64, 20, '#e0aaff', 170);
  }
}

// ---- bottom HUD: MOVE / STRIKE / END UNIT --------------------------------
function drawBottom(ctx, state, ui) {
  ctx.fillStyle = '#341a0f'; ctx.fillRect(0, 784, 1600, 116);
  ctx.fillStyle = BRASS; ctx.fillRect(0, 784, 1600, 2);
  const active = state.units.find((u) => u.id === state.activeId);
  if (active && !state.over) {
    text(ctx, `${active.name} — ${active.side === 'player' ? 'YOUR MOVE' : 'ENEMY ACTING'}`,
      18, 814, 29, '#fff', 'left');
    text(ctx, `HP ${Math.max(0, active.hp)}/${active.maxHp} · ATK ${active.atk} · DEF ${active.def} · MOV ${active.mov} · RNG ${active.rngMin}-${active.rngMax}`,
      18, 846, 20, '#e8d5ae', 'left', 700);
  } else {
    text(ctx, state.over ? 'TABLE SETTLED' : 'LAST COURSE', 18, 814, 29, '#fff', 'left');
    text(ctx, 'Cyan = move · crimson = strike', 18, 846, 20, '#e8d5ae', 'left', 700);
  }
  if (state.message) {
    fitText(ctx, state.message, 18, 878, 20, '#ffd166', 440, 'left', 700);
  }
  const heroTurn = active && active.side === 'player' && !state.over;
  const orders = [
    { id: 'move', label: 'MOVE', sub: 'cyan tiles', on: state.mode === 'move', off: !heroTurn || state.moved },
    { id: 'strike', label: 'STRIKE', sub: 'crimson reticle', on: state.mode === 'strike', off: !heroTurn },
    { id: 'end', label: 'END UNIT', sub: 'next by SPD', on: false, off: !heroTurn },
  ];
  let x = 472;
  for (const o of orders) {
    const b = { x, y: 800, w: 316, h: 84, id: o.id };
    rr(ctx, b.x, b.y, b.w, b.h, 16);
    ctx.fillStyle = o.off ? '#4a3423' : o.on ? '#0e7c86' : '#6b4423';
    ctx.fill();
    ctx.lineWidth = o.on && !o.off ? 4.5 : 2.5;
    ctx.strokeStyle = o.on && !o.off ? '#bfe6ff' : BRASS;
    rr(ctx, b.x, b.y, b.w, b.h, 16); ctx.stroke();
    text(ctx, o.label, x + 158, 832, 31, o.off ? '#a68d68' : '#fff');
    text(ctx, o.sub, x + 158, 864, 19, o.off ? '#8a7355' : '#ffe1a1', 'center', 700);
    ui.buttons.push(b);
    x += 332;
  }
  const rb = { x: 1492, y: 800, w: 92, h: 84, id: 'reset' };
  rr(ctx, rb.x, rb.y, rb.w, rb.h, 14);
  ctx.fillStyle = '#4a2817'; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = BRASS; ctx.stroke();
  text(ctx, 'RESET', rb.x + 46, 843, 20, CREAM);
  ui.buttons.push(rb);
}

function drawModal(ctx, state, ui) {
  if (!state.over) return;
  // Dim the board only: panels and bottom HUD stay fully readable.
  ctx.fillStyle = 'rgba(21,10,6,.55)';
  ctx.fillRect(LAYOUT.boardX, LAYOUT.boardY, COLS * LAYOUT.tile, ROWS * LAYOUT.tile);
  rr(ctx, 490, 292, 620, 300, 28);
  ctx.fillStyle = 'rgba(52,26,15,.97)'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = COLORS.gold; ctx.stroke();
  const win = state.winner === 'player';
  text(ctx, win ? 'BARON KO — YOU WIN' : 'CLEARED AWAY — YOU LOSE',
    800, 348, 44, win ? '#ffd166' : '#ff9d8a');
  const sub = win
    ? 'The Baron is off the menu. Dinner survives.'
    : state.loseReason === 'baron-swept'
      ? 'The sweep took the Baron — that is a loss, not a win.'
      : state.loseReason === 'final-clear'
        ? 'Round 8 final clear: the Baron still stands.'
        : 'Your whole crew was cleared from the table.';
  fitText(ctx, sub, 800, 392, 23, CREAM, 580, 'center', 700);
  const s = state.stats;
  text(ctx, `Rounds ${state.round} · KOs ${s.kos} · Swept ${s.falls} · Damage dealt ${s.dealt}`,
    800, 436, 24, '#fff');
  text(ctx, `Crew standing: ${state.units.filter((u) => u.side === 'player' && u.alive).length}/4`,
    800, 468, 22, '#e8d5ae', 'center', 700);
  const b = { x: 630, y: 492, w: 340, h: 76, id: 'again' };
  rr(ctx, b.x, b.y, b.w, b.h, 18);
  ctx.fillStyle = COLORS.hazard; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = COLORS.ink; ctx.stroke();
  text(ctx, 'PLAY AGAIN', 800, 531, 32, COLORS.ink);
  ui.buttons.push(b);
}

export function drawGame(ctx, state, ui) {
  ui.buttons = [];
  ctx.fillStyle = MAHOGANY; ctx.fillRect(0, 0, 1600, 900);
  // Wooden table frame around the board.
  rr(ctx, 212, 80, 1176, 712, 18);
  ctx.fillStyle = '#5a3418'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = BRASS; ctx.stroke();
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) drawTile(ctx, x, y, state);
  }
  drawOverlays(ctx, state, ui);
  const sorted = state.units.filter((u) => u.alive)
    .slice().sort((a, b) => a.y - b.y);
  for (const u of sorted) drawUnit(ctx, u, state);
  for (const f of state.floaters) {
    const { cx, cy } = tileCenter(f.x, f.y);
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1400);
    ctx.font = '800 38px Arial, Helvetica, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(21,10,6,.85)';
    const fy = cy - 84 - f.age / 28;
    ctx.strokeText(f.text, cx, fy);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, cx, fy);
    ctx.globalAlpha = 1;
  }
  drawHeader(ctx, state);
  drawLeftPanel(ctx, state);
  drawRightPanel(ctx, state, ui);
  drawBottom(ctx, state, ui);
  drawModal(ctx, state, ui);
}
