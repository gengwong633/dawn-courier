// Heads-up layer: mission banner, target arrow with distance, score and warnings.
// Big type only — if it cannot be read shrunk, it does not belong here.

import { VIEW, PALETTE, clamp } from './config.js';
import { currentTarget } from './state.js';
import { bearingTo } from './camera.js';
import { roundRect } from './instruments.js';

const PHASE_TEXT = {
  takeoff: '① TAKE OFF — W FOR POWER, ↑ AT 108 km/h',
  rings: '① RING RUN — THREAD THE GOLD RINGS',
  drop: '② MAIL DROP — SPACE OVER THE ✉ MARK',
  return: '③ COME HOME — LAND GENTLY ON THE STRIP',
  done: 'DELIVERED — ROLL TO A STOP',
};

export function drawHud(ctx, state) {
  const p = state.plane;
  // Mission banner, top centre.
  ctx.textAlign = 'center';
  const banner = PHASE_TEXT[state.phase] || '';
  ctx.font = 'bold 30px Georgia, serif';
  const bw = ctx.measureText(banner).width + 56;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, VIEW.width / 2 - bw / 2, 16, bw, 52, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(201,150,60,0.9)'; ctx.lineWidth = 2.5;
  roundRect(ctx, VIEW.width / 2 - bw / 2, 16, bw, 52, 16); ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(banner, VIEW.width / 2, 52);

  // Ring pips and parcel state, top left.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 18, 16, 252, 96, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(201,150,60,0.7)'; ctx.lineWidth = 2;
  roundRect(ctx, 18, 16, 252, 96, 16); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.inkDim;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('RINGS', 36, 42);
  for (let i = 0; i < state.rings.length; i++) {
    const x = 108 + i * 32;
    ctx.strokeStyle = state.rings[i].passed ? PALETTE.ringDone
      : i === state.ringIndex ? PALETTE.ringNext : 'rgba(255,246,224,0.4)';
    ctx.lineWidth = i === state.ringIndex ? 5 : 3.5;
    ctx.beginPath(); ctx.arc(x, 36, 11, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = state.parcel.carried ? PALETTE.ringNext : PALETTE.good;
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText(state.parcel.carried ? '✉ MAIL ABOARD' : '✉ MAIL DELIVERED', 36, 76);
  ctx.fillStyle = PALETTE.inkDim;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(formatTime(state.time) + '  ·  ' + state.difficulty.toUpperCase(), 36, 100);

  // Score, top right.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, VIEW.width - 270, 16, 252, 96, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(201,150,60,0.7)';
  roundRect(ctx, VIEW.width - 270, 16, 252, 96, 16); ctx.stroke();
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.inkDim;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('SCORE', VIEW.width - 36, 42);
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText(String(state.score), VIEW.width - 36, 88);

  drawTargetArrow(ctx, state);
  drawWarnings(ctx, state);

  // Centre message toast.
  if (state.message && state.clock < state.messageUntil) {
    const fade = clamp((state.messageUntil - state.clock) / 0.5, 0, 1);
    ctx.globalAlpha = fade;
    ctx.font = 'bold 32px Georgia, serif';
    const mw = ctx.measureText(state.message).width + 64;
    ctx.fillStyle = state.messageKind === 'danger' ? 'rgba(120,26,22,0.92)'
      : state.messageKind === 'good' ? 'rgba(24,74,44,0.92)' : PALETTE.panel;
    roundRect(ctx, VIEW.width / 2 - mw / 2, 150, mw, 58, 18); ctx.fill();
    ctx.strokeStyle = PALETTE.brassLit; ctx.lineWidth = 2.5;
    roundRect(ctx, VIEW.width / 2 - mw / 2, 150, mw, 58, 18); ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.textAlign = 'center';
    ctx.fillText(state.message, VIEW.width / 2, 189);
    ctx.globalAlpha = 1;
  }

  // Takeoff speed cue, right where the pilot is looking.
  if (p.onGround && state.phase === 'takeoff') {
    const kmh = Math.round(p.speed * 3.6);
    ctx.textAlign = 'center';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.fillStyle = kmh >= 108 ? PALETTE.good : '#ffd98a';
    ctx.fillText(kmh >= 108 ? 'ROTATE — PULL ↑' : kmh + ' km/h · ROTATE AT 108', VIEW.width / 2, 250);
  }
}

function drawTargetArrow(ctx, state) {
  const target = currentTarget(state);
  if (!target || state.plane.onGround) return;
  const p = state.plane;
  const dist = Math.round(Math.hypot(target.x - p.x, target.y - p.y));
  const rel = bearingTo(state, target.x, target.y);
  const cx = VIEW.width / 2, cy = 118;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rel);
  ctx.fillStyle = PALETTE.ringNext;
  ctx.strokeStyle = 'rgba(60,36,8,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -30); ctx.lineTo(17, 16); ctx.lineTo(0, 5); ctx.lineTo(-17, 16);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, cx + 44, cy - 27, 218, 56, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(201,150,60,0.8)'; ctx.lineWidth = 2;
  roundRect(ctx, cx + 44, cy - 27, 218, 56, 14); ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 27px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(dist + ' m', cx + 62, cy + 3);
  ctx.fillStyle = PALETTE.ringNext;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText(target.label, cx + 62, cy + 23);
}

function drawWarnings(ctx, state) {
  const p = state.plane;
  const warnings = [];
  if (p.stalled && !p.onGround) warnings.push('STALL');
  if (p.buffet > 0.35) warnings.push('OVERSPEED');
  if (state.fuel < 18 && state.fuel > 0) warnings.push('LOW FUEL');
  if (state.fuel <= 0 && !p.onGround) warnings.push('ENGINE OUT');
  if (state.hull < 35) warnings.push('HULL CRITICAL');
  if (!warnings.length) return;
  if (Math.floor(state.clock * 2.4) % 2 === 0) return; // blink
  ctx.textAlign = 'center';
  ctx.font = 'bold 36px Georgia, serif';
  const text = '⚠ ' + warnings.join(' · ') + ' ⚠';
  const w = ctx.measureText(text).width + 56;
  ctx.fillStyle = 'rgba(120,26,22,0.92)';
  roundRect(ctx, VIEW.width / 2 - w / 2, 222, w, 56, 16); ctx.fill();
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText(text, VIEW.width / 2, 261);
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return m + ':' + String(s).padStart(2, '0');
}
