// LAST COURSE renderer: one 1600x900 canvas, no sidebar. The table fills
// the frame; top bar carries the sweep clock and turn strip, the bottom
// bar carries the selected unit and its four orders. Every label is at
// least 16px so the board still reads as a thumbnail.
import { COLS, ROWS, COLORS } from './data.js';
import { terrainAt, hazardAtRound, voidColsAtRound, cooldownLeft, turnOrder } from './rules.js';

export const LAYOUT = { boardX: 60, boardY: 100, tileW: 148, tileH: 104, width: 1600, height: 900 };
export const tileCenter = (x, y) => ({
  cx: LAYOUT.boardX + x * LAYOUT.tileW + LAYOUT.tileW / 2,
  cy: LAYOUT.boardY + y * LAYOUT.tileH + LAYOUT.tileH / 2,
});
export const tileAtPoint = (px, py) => {
  const x = Math.floor((px - LAYOUT.boardX) / LAYOUT.tileW);
  const y = Math.floor((py - LAYOUT.boardY) / LAYOUT.tileH);
  return x >= 0 && x < COLS && y >= 0 && y < ROWS ? { x, y } : null;
};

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
function pill(ctx, s, cx, cy, bg, fg, size = 19) {
  ctx.font = `800 ${size}px Arial, Helvetica, sans-serif`;
  const w = ctx.measureText(s).width + 26;
  rr(ctx, cx - w / 2, cy - 17, w, 34, 17);
  ctx.fillStyle = bg; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = COLORS.ink; ctx.stroke();
  text(ctx, s, cx, cy + 1, size, fg);
  return w;
}

// ---- terrain -------------------------------------------------------------
function drawTile(ctx, x, y, state) {
  const px = LAYOUT.boardX + x * LAYOUT.tileW, py = LAYOUT.boardY + y * LAYOUT.tileH;
  const { tileW: w, tileH: h } = LAYOUT;
  const voidCol = voidColsAtRound(state.round).has(x);
  const hazard = hazardAtRound(state.round);
  const isHazard = hazard.cols.includes(x) && !voidCol;
  if (voidCol) {
    ctx.fillStyle = '#10182b'; ctx.fillRect(px, py, w, h);
    ctx.fillStyle = '#1b2745';
    for (let i = 0; i < 5; i++) ctx.fillRect(px + 14 + i * 28, py + 18 + (i % 3) * 26, 5, 5);
    text(ctx, 'VOID', px + w / 2, py + h / 2, 22, '#5f74a8');
  } else {
    ctx.fillStyle = (x + y) % 2 ? '#f3dfba' : '#f9ecd2';
    ctx.fillRect(px, py, w, h);
    // tablecloth weave
    ctx.strokeStyle = 'rgba(180,140,90,.18)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px, py + h / 2); ctx.lineTo(px + w, py + h / 2); ctx.stroke();
    const t = terrainAt(x, y);
    if (t === 'P') {
      ctx.beginPath(); ctx.ellipse(px + w / 2, py + h / 2, 52, 34, 0, 0, 7);
      ctx.fillStyle = '#fffdf6'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#c9a86a'; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(px + w / 2, py + h / 2, 36, 22, 0, 0, 7);
      ctx.strokeStyle = '#e3cf9f'; ctx.stroke();
      text(ctx, '+1 ATK/DEF', px + w / 2, py + h - 15, 16, '#8a6a2f');
    } else if (t === 'S') {
      ctx.beginPath(); ctx.ellipse(px + w / 2, py + h / 2 + 6, 56, 30, 0.2, 0, 7);
      ctx.fillStyle = 'rgba(122,63,160,.55)'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(px + w / 2 - 34, py + h / 2 - 16, 16, 9, 0, 0, 7); ctx.fill();
      text(ctx, 'SPILL · COST 2', px + w / 2, py + 16, 16, '#5e2b7d');
    } else if (t === 'G') {
      ctx.fillStyle = 'rgba(140,200,230,.75)';
      ctx.beginPath();
      ctx.moveTo(px + 48, py + 14); ctx.lineTo(px + 100, py + 14);
      ctx.lineTo(px + 92, py + 66); ctx.lineTo(px + 56, py + 66); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = '#4a7d99'; ctx.stroke();
      ctx.fillStyle = '#7a4a21'; ctx.fillRect(px + 70, py + 66, 8, 16);
      ctx.fillRect(px + 50, py + 82, 48, 6);
      text(ctx, 'GLASS', px + w / 2, py + h - 12, 16, '#35617d');
    } else if (t === 'K') {
      ctx.fillStyle = '#8a4b2a'; rr(ctx, px + 30, py + 44, 88, 40, 6); ctx.fill();
      ctx.fillStyle = '#f6c9d8'; rr(ctx, px + 30, py + 30, 88, 22, 8); ctx.fill();
      ctx.fillStyle = '#c2183f'; ctx.beginPath(); ctx.arc(px + w / 2, py + 24, 10, 0, 7); ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = COLORS.ink;
      rr(ctx, px + 30, py + 30, 88, 54, 6); ctx.stroke();
      text(ctx, 'CAKE', px + w / 2, py + h - 12, 16, '#7a3b1e');
    }
    if (isHazard) {
      ctx.save();
      ctx.beginPath(); ctx.rect(px, py, w, h); ctx.clip();
      ctx.fillStyle = 'rgba(242,169,0,.30)'; ctx.fillRect(px, py, w, h);
      ctx.strokeStyle = 'rgba(190,110,0,.65)'; ctx.lineWidth = 7;
      for (let i = -2; i < 7; i++) {
        ctx.beginPath();
        ctx.moveTo(px + i * 34, py + h + 6); ctx.lineTo(px + i * 34 + 44, py - 6); ctx.stroke();
      }
      ctx.restore();
    }
  }
  ctx.strokeStyle = 'rgba(23,35,59,.35)'; ctx.lineWidth = 2;
  ctx.strokeRect(px + 1, py + 1, w - 2, h - 2);
}

// ---- unit silhouettes: one readable shape per class ----------------------
function silhouette(ctx, u, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.lineWidth = 3; ctx.strokeStyle = COLORS.ink; ctx.lineJoin = 'round';
  const body = u.side === 'player' ? '#12a5b4' : '#c94f30';
  const dark = u.side === 'player' ? '#0b5e6b' : '#7e2a18';
  if (u.kind === 'fork') {
    ctx.fillStyle = '#dfe7ee';
    for (const dx of [-16, 0, 16]) { rr(ctx, dx - 5, -46, 10, 34, 5); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-21, -16); ctx.lineTo(21, -16); ctx.lineTo(8, 2); ctx.lineTo(-8, 2); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = body; rr(ctx, -8, 0, 16, 42, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = COLORS.gold; ctx.beginPath(); ctx.arc(0, 14, 6, 0, 7); ctx.fill(); ctx.stroke();
  } else if (u.kind === 'spoon') {
    ctx.fillStyle = '#eef3f7';
    ctx.beginPath(); ctx.ellipse(0, -24, 24, 30, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -24, 14, 20, 0, 0, 7); ctx.fillStyle = '#c7d6e2'; ctx.fill();
    ctx.fillStyle = body; rr(ctx, -7, 2, 14, 42, 7); ctx.fill(); ctx.stroke();
  } else if (u.kind === 'salt') {
    ctx.fillStyle = '#f4f6f8'; rr(ctx, -24, -34, 48, 74, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#9fb2c4'; rr(ctx, -24, -46, 48, 16, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = COLORS.ink;
    for (const [dx, dy] of [[-12, -38], [0, -38], [12, -38]]) { ctx.beginPath(); ctx.arc(dx, dy, 3.4, 0, 7); ctx.fill(); }
    ctx.fillStyle = body; rr(ctx, -24, 2, 48, 24, 4); ctx.fill(); ctx.stroke();
    text(ctx, 'S', 0, 15, 20, '#fff');
  } else if (u.kind === 'pin') {
    ctx.fillStyle = '#e8b06a'; rr(ctx, -46, -20, 92, 42, 20); ctx.fill(); ctx.stroke();
    ctx.fillStyle = dark; rr(ctx, -62, -9, 18, 20, 8); ctx.fill(); ctx.stroke();
    rr(ctx, 44, -9, 18, 20, 8); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(23,35,59,.5)'; ctx.lineWidth = 3;
    for (const dx of [-24, 0, 24]) { ctx.beginPath(); ctx.moveTo(dx, -18); ctx.lineTo(dx, 20); ctx.stroke(); }
  } else if (u.kind === 'ant') {
    ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 4;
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
    ctx.moveTo(-24, -38); ctx.lineTo(-24, -58); ctx.lineTo(-10, -44); ctx.lineTo(0, -62);
    ctx.lineTo(12, -44); ctx.lineTo(24, -58); ctx.lineTo(24, -38); ctx.closePath(); ctx.fill(); ctx.stroke();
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
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-11, -30, 5.5, 0, 7); ctx.arc(11, -30, 5.5, 0, 7); ctx.fill();
    ctx.fillStyle = COLORS.ink; ctx.beginPath(); ctx.arc(-11, -30, 2.8, 0, 7); ctx.arc(11, -30, 2.8, 0, 7); ctx.fill();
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
    ctx.beginPath(); ctx.moveTo(-7, 40); ctx.lineTo(7, 40); ctx.lineTo(0, 60); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(-10, -30, 6, 0, 7); ctx.arc(10, -30, 6, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawUnit(ctx, u, state, ui) {
  const { cx, cy } = tileCenter(u.x, u.y);
  const lift = u.fly ? -10 : 0;
  // contact shadow + side ring
  ctx.beginPath(); ctx.ellipse(cx, cy + 40, 46, 12, 0, 0, 7);
  ctx.fillStyle = 'rgba(23,35,59,.28)'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx, cy + 38, 52, 15, 0, 0, 7);
  ctx.lineWidth = 5;
  ctx.strokeStyle = u.side === 'player' ? '#0e7c86' : '#b5341f';
  ctx.stroke();
  if (state.selectedId === u.id) {
    ctx.beginPath(); ctx.ellipse(cx, cy + 38, 62, 19, 0, 0, 7);
    ctx.lineWidth = 5; ctx.strokeStyle = COLORS.gold; ctx.stroke();
  }
  const scale = u.kind === 'baron' ? 1.02 : u.kind === 'pin' ? 0.92 : 0.86;
  silhouette(ctx, u, cx, cy - 4 + lift, scale);
  if (u.stunned) pill(ctx, 'STUNNED', cx, cy - 62, '#5e2b7d', '#fff', 17);
  // name + HP plate
  const label = `${u.name} ${Math.max(0, u.hp)}/${u.maxHp}`;
  ctx.font = '800 18px Arial, Helvetica, sans-serif';
  const w = Math.max(104, ctx.measureText(label).width + 22);
  rr(ctx, cx - w / 2, cy + 44, w, 26, 8);
  ctx.fillStyle = u.side === 'player' ? '#0b3d4a' : '#571f14'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.stroke();
  text(ctx, label, cx, cy + 58, 18, '#fff');
  // HP bar above the plate
  const bw = 92, frac = Math.max(0, u.hp / u.maxHp);
  rr(ctx, cx - bw / 2, cy + 36, bw, 8, 4); ctx.fillStyle = 'rgba(23,35,59,.65)'; ctx.fill();
  if (frac > 0) { rr(ctx, cx - bw / 2, cy + 36, bw * frac, 8, 4); ctx.fillStyle = frac > 0.35 ? '#37c978' : '#e0483a'; ctx.fill(); }
  void ui;
}

// ---- chrome: top bar, turn strip, bottom orders --------------------------
function drawTopBar(ctx, state, ui) {
  ctx.fillStyle = COLORS.navy; ctx.fillRect(0, 0, 1600, 64);
  text(ctx, 'LAST COURSE', 28, 33, 30, '#fff', 'left');
  text(ctx, '10×6 · 4 vs 6 · sweep 2/2', 252, 34, 18, '#b9c8e8', 'left', 700);
  const hz = hazardAtRound(state.round);
  const sweepLabel = state.over ? 'TABLE SETTLED'
    : hz.cols.length ? `ROUND ${state.round} · SWEEP R${hz.sweepRound}` : `ROUND ${state.round}`;
  pill(ctx, sweepLabel, 588, 32, COLORS.hazard, COLORS.ink, 20);
  // turn strip: speed order, active unit enlarged with a gold border
  const order = turnOrder(state.units);
  const chip = 46, gap = 6, total = order.length * (chip + gap) - gap;
  let x = 960 - total / 2;
  for (const u of order) {
    const active = state.selectedId === u.id || state.actingId === u.id;
    const s = active ? 56 : chip, y = 32 - s / 2;
    rr(ctx, x - (s - chip) / 2, y, s, s, 12);
    ctx.fillStyle = u.side === 'player' ? '#0e7c86' : '#8c3320';
    ctx.fill();
    ctx.lineWidth = active ? 4 : 2;
    ctx.strokeStyle = active ? COLORS.gold : 'rgba(255,255,255,.55)';
    ctx.stroke();
    text(ctx, u.name.slice(0, 2), x + chip / 2, 24, 18, '#fff');
    text(ctx, String(u.spd), x + chip / 2, 44, 16, '#ffe1a1');
    x += chip + gap;
  }
  text(ctx, 'KO THE BARON', 1330, 33, 20, '#ffd166');
  const rb = { x: 1452, y: 10, w: 128, h: 44, id: 'reset' };
  rr(ctx, rb.x, rb.y, rb.w, rb.h, 12); ctx.fillStyle = '#24365e'; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#7f97c4'; ctx.stroke();
  text(ctx, 'RESET', rb.x + rb.w / 2, 33, 20, '#fff');
  ui.buttons.push(rb);
}

function drawOverlays(ctx, state, ui) {
  const { tileW: w, tileH: h } = LAYOUT;
  for (const t of ui.moveTiles) {
    const px = LAYOUT.boardX + t.x * w, py = LAYOUT.boardY + t.y * h;
    ctx.fillStyle = 'rgba(0,134,201,.27)'; ctx.fillRect(px + 3, py + 3, w - 6, h - 6);
    ctx.lineWidth = 3.5; ctx.strokeStyle = COLORS.moveBlue; ctx.strokeRect(px + 4, py + 4, w - 8, h - 8);
    ctx.beginPath(); ctx.arc(px + w / 2, py + h / 2, 9, 0, 7);
    ctx.fillStyle = '#dff2ff'; ctx.fill(); ctx.stroke();
  }
  for (const t of ui.targetTiles) {
    const px = LAYOUT.boardX + t.x * w, py = LAYOUT.boardY + t.y * h;
    ctx.fillStyle = 'rgba(217,67,38,.30)'; ctx.fillRect(px + 3, py + 3, w - 6, h - 6);
    ctx.save();
    ctx.setLineDash([12, 8]); ctx.lineWidth = 4; ctx.strokeStyle = COLORS.strikeRed;
    ctx.strokeRect(px + 5, py + 5, w - 10, h - 10);
    ctx.restore();
    const { cx, cy } = tileCenter(t.x, t.y);
    ctx.beginPath(); ctx.arc(cx, cy, 20, 0, 7);
    ctx.lineWidth = 3.5; ctx.strokeStyle = COLORS.strikeRed; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 30, cy); ctx.lineTo(cx - 12, cy); ctx.moveTo(cx + 12, cy); ctx.lineTo(cx + 30, cy);
    ctx.moveTo(cx, cy - 30); ctx.lineTo(cx, cy - 12); ctx.moveTo(cx, cy + 12); ctx.lineTo(cx, cy + 30);
    ctx.stroke();
  }
  // hazard warning pills over the telegraphed columns
  const hz = hazardAtRound(state.round);
  const voids = voidColsAtRound(state.round);
  if (hz.cols.length && !state.over) {
    const midX = LAYOUT.boardX + (Math.min(...hz.cols) + Math.max(...hz.cols) + 1) / 2 * w;
    pill(ctx, `SWEEP R${hz.sweepRound} — CLEAR OUT`, midX, LAYOUT.boardY + 24, COLORS.hazard, COLORS.ink, 20);
  }
  void voids;
  // enemy intent: arrow + damage badge, the plan before it happens
  for (const it of ui.intents) {
    const a = tileCenter(it.from.x, it.from.y), b = tileCenter(it.to.x, it.to.y);
    ctx.save();
    ctx.strokeStyle = 'rgba(217,67,38,.85)'; ctx.lineWidth = 4; ctx.setLineDash([9, 7]);
    ctx.beginPath(); ctx.moveTo(a.cx, a.cy - 46);
    ctx.quadraticCurveTo((a.cx + b.cx) / 2, Math.min(a.cy, b.cy) - 92, b.cx, b.cy - 46);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = COLORS.strikeRed;
    ctx.beginPath();
    ctx.moveTo(b.cx, b.cy - 34); ctx.lineTo(b.cx - 10, b.cy - 52); ctx.lineTo(b.cx + 10, b.cy - 52);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    pill(ctx, it.label, a.cx, a.cy - 66, '#571f14', '#ffd9cf', 17);
  }
  // hover preview badges (damage / KO / FALLS OFF) from the rules engine
  for (const b of ui.badges) {
    const { cx, cy } = tileCenter(b.x, b.y);
    pill(ctx, b.text, cx, cy - 66, b.ko ? COLORS.strikeRed : COLORS.ink, '#fff', 20);
  }
  if (ui.cursor) {
    const px = LAYOUT.boardX + ui.cursor.x * w, py = LAYOUT.boardY + ui.cursor.y * h;
    ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.strokeRect(px + 7, py + 7, w - 14, h - 14);
    ctx.lineWidth = 2; ctx.strokeStyle = COLORS.ink; ctx.strokeRect(px + 11, py + 11, w - 22, h - 22);
  }
}

function drawBottomBar(ctx, state, ui) {
  ctx.fillStyle = COLORS.navy; ctx.fillRect(0, 756, 1600, 144);
  const sel = state.units.find((u) => u.id === state.selectedId);
  // selected unit card
  rr(ctx, 24, 772, 330, 112, 16); ctx.fillStyle = '#1d2f52'; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#41598a'; ctx.stroke();
  if (sel) {
    silhouette(ctx, sel, 84, 828, 0.78);
    text(ctx, sel.name, 138, 796, 26, '#fff', 'left');
    text(ctx, `HP ${Math.max(0, sel.hp)}/${sel.maxHp} ATK ${sel.atk} DEF ${sel.def}`, 138, 828, 19, '#b9c8e8', 'left', 700);
    text(ctx, `MOV ${sel.mov} RNG ${sel.rngMin}-${sel.rngMax} SPD ${sel.spd}`, 138, 856, 19, '#b9c8e8', 'left', 700);
  } else {
    text(ctx, state.phase === 'enemy' ? 'ENEMY TURN…' : 'PICK A UNIT', 189, 828, 24, '#b9c8e8');
  }
  const cd = sel && sel.skill ? cooldownLeft(sel, state.round) : 0;
  const orders = [
    { id: 'move', label: 'MOVE', sub: sel ? (sel.moved ? 'done' : `${sel.mov} tiles`) : '', on: state.mode === 'move', off: !sel || sel.moved },
    { id: 'strike', label: 'STRIKE', sub: sel ? `rng ${sel.rngMin}-${sel.rngMax}` : '', on: state.mode === 'strike', off: !sel || sel.acted },
    { id: 'skill', label: sel && sel.skill ? sel.skill.name : 'SKILL', sub: sel && sel.skill ? (cd ? `ready R${sel.cdReadyRound}` : sel.skill.blurb) : '', on: state.mode === 'skill', off: !sel || sel.acted || cd > 0 },
    { id: 'wait', label: 'WAIT', sub: 'end unit', on: false, off: !sel || (sel.moved && sel.acted) },
  ];
  let x = 374;
  for (const o of orders) {
    const b = { x, y: 772, w: 196, h: 112, id: o.id };
    rr(ctx, b.x, b.y, b.w, b.h, 16);
    ctx.fillStyle = o.off ? '#26334f' : o.on ? COLORS.moveBlue : '#2c4470';
    ctx.fill();
    ctx.lineWidth = o.on ? 4.5 : 2.5;
    ctx.strokeStyle = o.on ? '#bfe6ff' : '#41598a'; ctx.stroke();
    text(ctx, o.label, x + 98, 812, 25, o.off ? '#7d8fb3' : '#fff');
    // shrink long skill blurbs to fit the card, never below 16px
    let size = 17;
    ctx.font = `700 ${size}px Arial, Helvetica, sans-serif`;
    while (ctx.measureText(o.sub).width > 182 && size > 16) { size--; ctx.font = `700 ${size}px Arial, Helvetica, sans-serif`; }
    text(ctx, o.sub, x + 98, 848, size, o.off ? '#64769c' : '#cfe0ff', 'center', 700);
    ui.buttons.push(b);
    x += 212;
  }
  const eb = { x: 1232, y: 772, w: 344, h: 112, id: 'end' };
  rr(ctx, eb.x, eb.y, eb.w, eb.h, 16);
  ctx.fillStyle = state.phase === 'player' && !state.over ? COLORS.hazard : '#5a4a22';
  ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = COLORS.ink; ctx.stroke();
  text(ctx, 'END TURN ▸', eb.x + eb.w / 2, 818, 32, COLORS.ink);
  text(ctx, 'Space · Tab cycles units', eb.x + eb.w / 2, 852, 17, '#5a3d00', 'center', 700);
  ui.buttons.push(eb);
}

function drawModal(ctx, state, ui) {
  if (!state.over) return;
  ctx.fillStyle = 'rgba(10,16,32,.55)'; ctx.fillRect(0, 0, 1600, 900);
  rr(ctx, 430, 250, 740, 400, 28);
  ctx.fillStyle = 'rgba(20,33,61,.96)'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = COLORS.gold; ctx.stroke();
  const win = state.winner === 'player';
  text(ctx, win ? 'THE TABLE IS YOURS' : 'CLEARED AWAY', 800, 330, 54, win ? '#ffd166' : '#ff9d8a');
  text(ctx, win ? 'The Baron is off the menu. Dinner survives.' : 'The sweep took the last course.', 800, 382, 22, '#d7e2f7', 'center', 700);
  const s = state.stats;
  text(ctx, `Rounds ${state.round} · KOs ${s.kos} · Falls ${s.falls} · Damage dealt ${s.dealt}`, 800, 440, 23, '#fff');
  text(ctx, `Squad standing: ${state.units.filter((u) => u.side === 'player' && u.alive).length}/4`, 800, 478, 21, '#b9c8e8', 'center', 700);
  const b = { x: 620, y: 522, w: 360, h: 88, id: 'again' };
  rr(ctx, b.x, b.y, b.w, b.h, 18); ctx.fillStyle = COLORS.hazard; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = COLORS.ink; ctx.stroke();
  text(ctx, 'PLAY AGAIN', 800, 567, 32, COLORS.ink);
  ui.buttons.push(b);
}

export function drawGame(ctx, state, ui) {
  ui.buttons = [];
  // room backdrop + table edge
  ctx.fillStyle = '#241a33'; ctx.fillRect(0, 0, 1600, 900);
  ctx.fillStyle = '#3a2a4d'; ctx.fillRect(0, 64, 1600, 692);
  rr(ctx, 40, 82, 1520, 660, 24); ctx.fillStyle = '#6b4423'; ctx.fill();
  rr(ctx, 48, 90, 1504, 644, 18); ctx.fillStyle = '#8a5a2e'; ctx.fill();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTile(ctx, x, y, state);
  drawOverlays(ctx, state, ui);
  const sorted = state.units.filter((u) => u.alive).slice().sort((a, b) => a.y - b.y);
  for (const u of sorted) drawUnit(ctx, u, state, ui);
  // floating combat text
  for (const f of state.floaters) {
    const { cx, cy } = tileCenter(f.x, f.y);
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1100);
    text(ctx, f.text, cx, cy - 78 - f.age / 22, 27, f.color);
    ctx.globalAlpha = 1;
  }
  if (state.message) pill(ctx, state.message, 800, 738, COLORS.ink, '#ffe9b8', 20);
  drawTopBar(ctx, state, ui);
  drawBottomBar(ctx, state, ui);
  drawModal(ctx, state, ui);
}
