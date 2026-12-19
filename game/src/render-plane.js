// The little brass-and-canvas mail plane, large in frame and banking visibly.
// Drawn from behind-above: biplane wings, tail feathers, spinning prop blur,
// mail sacks, scarf, and a ground shadow that tells the pilot their height.

import { VIEW, PALETTE, clamp } from './config.js';
import { project } from './camera.js';
import { groundHeight } from './terrain.js';

export function drawPlaneShadow(ctx, state, cam) {
  const p = state.plane;
  const ground = groundHeight(state.terrain, p.x, p.y);
  const pt = project(cam, p.x, p.y, ground + 1);
  if (!pt) return;
  const heightAbove = clamp(p.alt - ground, 0, 420);
  const size = clamp(120 - heightAbove * 0.16, 26, 120);
  ctx.fillStyle = 'rgba(16,12,40,' + clamp(0.42 - heightAbove * 0.0007, 0.08, 0.42).toFixed(2) + ')';
  ctx.beginPath();
  ctx.ellipse(pt.x, pt.y, size, size * 0.3, -state.camBank * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(pt.x, pt.y, size * 0.34, size * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawPlane(ctx, state) {
  const p = state.plane;
  if (state.camera === 'cockpit') return drawCockpitFrame(ctx, state);
  const cx = VIEW.width / 2 + Math.sin(state.clock * 1.3) * 3;
  const cy = 466 - p.pitch * 56 + (p.stalled ? Math.sin(state.clock * 31) * 3 : 0);
  const roll = -p.bank * 0.82;
  const s = 1.18; // plane scale: big in frame, always

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(roll);
  ctx.scale(s, s);

  // Propeller blur disc at the nose, ahead of the fuselage.
  const propSpin = state.clock * (14 + p.throttle * 46);
  ctx.fillStyle = 'rgba(240,220,180,0.16)';
  ctx.beginPath(); ctx.ellipse(0, -66, 58, 62, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,200,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, -66, 58, 62, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.save();
  ctx.translate(0, -66); ctx.rotate(propSpin);
  ctx.fillStyle = 'rgba(90,58,32,0.75)';
  ctx.fillRect(-4, -60, 8, 120);
  ctx.restore();

  // Lower wing, then struts, then the great upper wing with dawn rim light.
  wing(ctx, 0, 26, 300, 34, PALETTE.canvasShade, PALETTE.canvasWing);
  ctx.strokeStyle = '#7a5520'; ctx.lineWidth = 5;
  for (const sx of [-118, -58, 58, 118]) {
    ctx.beginPath(); ctx.moveTo(sx, 22); ctx.lineTo(sx * 1.08, -34); ctx.stroke();
  }
  wing(ctx, 0, -44, 356, 40, PALETTE.canvasWing, '#fff3d6');
  // Roundels and mail stripes on the upper wing.
  for (const sx of [-128, 128]) {
    ctx.fillStyle = PALETTE.hullRed;
    ctx.beginPath(); ctx.arc(sx, -44, 21, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.arc(sx, -44, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath(); ctx.arc(sx, -44, 5.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = PALETTE.hullRed;
  ctx.fillRect(-178, -50, 356, 7);

  // Fuselage: tapered brass-and-red body running nose to tail.
  const body = ctx.createLinearGradient(-30, 0, 30, 0);
  body.addColorStop(0, '#7e2f28');
  body.addColorStop(0.42, PALETTE.hullRed);
  body.addColorStop(0.62, '#c65a48');
  body.addColorStop(1, '#6e2a24');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -84);
  ctx.bezierCurveTo(27, -70, 31, -18, 24, 38);
  ctx.bezierCurveTo(19, 84, 11, 118, 0, 132);
  ctx.bezierCurveTo(-11, 118, -19, 84, -24, 38);
  ctx.bezierCurveTo(-31, -18, -27, -70, 0, -84);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,120,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(14, -72);
  ctx.bezierCurveTo(26, -30, 24, 40, 10, 112);
  ctx.stroke();

  // Engine cowling and exhaust stacks.
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath(); ctx.ellipse(0, -68, 25, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.brassLit;
  ctx.beginPath(); ctx.ellipse(7, -74, 12, 8, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a3428';
  ctx.fillRect(-33, -52, 9, 26);
  ctx.fillRect(24, -52, 9, 26);

  // Open cockpit: pilot, goggles, streaming scarf.
  ctx.fillStyle = '#33284f';
  ctx.beginPath(); ctx.ellipse(0, 6, 19, 27, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b088';
  ctx.beginPath(); ctx.arc(0, -2, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b4632';
  ctx.beginPath(); ctx.arc(0, -6, 13.5, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  ctx.fillStyle = '#2c4478';
  ctx.fillRect(-13, -8, 26, 6);
  ctx.fillStyle = '#cfe8ff';
  ctx.beginPath(); ctx.arc(-6, -5, 4.4, 0, Math.PI * 2); ctx.arc(6, -5, 4.4, 0, Math.PI * 2); ctx.fill();
  const scarfWave = Math.sin(state.clock * 9) * 7;
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath();
  ctx.moveTo(-8, 8);
  ctx.quadraticCurveTo(-30, 26 + scarfWave, -52, 44 + scarfWave * 1.6);
  ctx.quadraticCurveTo(-34, 40 + scarfWave, -12, 22);
  ctx.closePath(); ctx.fill();

  // Mail sacks strapped behind the cockpit, parcel visible until dropped.
  if (state.parcel.carried) {
    ctx.fillStyle = '#c9963c';
    ctx.beginPath(); ctx.ellipse(0, 46, 20, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7a5520'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-19, 40); ctx.lineTo(19, 52); ctx.stroke();
    ctx.fillStyle = '#fff6e0';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('✉', 0, 52);
  }

  // Tail feathers with red tips.
  wing(ctx, 0, 118, 158, 24, PALETTE.canvasWing, '#fff3d6');
  ctx.fillStyle = PALETTE.hullRed;
  ctx.fillRect(-79, 112, 30, 12);
  ctx.fillRect(49, 112, 30, 12);
  ctx.fillStyle = PALETTE.canvasShade;
  ctx.beginPath();
  ctx.moveTo(0, 82); ctx.lineTo(7, 132); ctx.lineTo(-7, 132);
  ctx.closePath(); ctx.fill();

  // Fixed landing gear with spats, compressing near the ground.
  const squash = p.onGround ? 6 : 0;
  ctx.strokeStyle = '#5a4030'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-16, 34); ctx.lineTo(-44, 78 - squash); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(16, 34); ctx.lineTo(44, 78 - squash); ctx.stroke();
  for (const sx of [-48, 48]) {
    ctx.fillStyle = '#2e2438';
    ctx.beginPath(); ctx.ellipse(sx, 86 - squash, 13, 19, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.brassLit;
    ctx.beginPath(); ctx.arc(sx, 86 - squash, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.hullRed;
    ctx.beginPath(); ctx.ellipse(sx, 74 - squash, 15, 8, 0, Math.PI, 0); ctx.fill();
  }
  ctx.restore();

  drawSpeedLines(ctx, state);
}

function wing(ctx, cx, cy, span, chord, fill, lit) {
  const grad = ctx.createLinearGradient(cx, cy - chord / 2, cx, cy + chord / 2);
  grad.addColorStop(0, lit);
  grad.addColorStop(0.35, fill);
  grad.addColorStop(1, '#9a7c50');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(cx - span / 2, cy + chord * 0.18);
  ctx.quadraticCurveTo(cx - span / 2, cy - chord / 2, cx - span / 2 + 26, cy - chord / 2);
  ctx.lineTo(cx + span / 2 - 26, cy - chord / 2);
  ctx.quadraticCurveTo(cx + span / 2, cy - chord / 2, cx + span / 2, cy + chord * 0.18);
  ctx.quadraticCurveTo(cx, cy + chord * 0.72, cx - span / 2, cy + chord * 0.18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(122,85,32,0.55)';
  ctx.lineWidth = 2;
  for (let i = -4; i <= 4; i++) {
    if (i === 0) continue;
    ctx.beginPath();
    ctx.moveTo(cx + i * span / 10, cy - chord / 2 + 3);
    ctx.lineTo(cx + i * span / 10, cy + chord * 0.34);
    ctx.stroke();
  }
}

function drawSpeedLines(ctx, state) {
  const p = state.plane;
  if (p.speed < 62 || p.onGround) return;
  const strength = clamp((p.speed - 62) / 40, 0, 1);
  ctx.strokeStyle = 'rgba(255,246,224,' + (strength * 0.4).toFixed(2) + ')';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? 1 : -1;
    const y = 90 + (i * 53 + state.clock * 620) % 440;
    const x = VIEW.width / 2 + side * (330 + (i * 37) % 240);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + side * 14, y + 52 + strength * 60);
    ctx.stroke();
  }
}

function drawCockpitFrame(ctx, state) {
  // Cockpit view: brass coaming, windscreen posts, prop blur ahead.
  const p = state.plane;
  ctx.fillStyle = 'rgba(240,220,180,0.13)';
  ctx.beginPath(); ctx.ellipse(640, 300, 150, 150, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,200,0.3)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(640, 300, 150, 150, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#4a3428';
  ctx.beginPath();
  ctx.moveTo(0, 720); ctx.lineTo(0, 560); ctx.quadraticCurveTo(640, 470, 1280, 560);
  ctx.lineTo(1280, 720); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(0, 560); ctx.quadraticCurveTo(640, 470, 1280, 560); ctx.stroke();
  ctx.strokeStyle = '#33284f'; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.moveTo(120, 720); ctx.lineTo(330, 120); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1160, 720); ctx.lineTo(950, 120); ctx.stroke();
  ctx.fillStyle = PALETTE.brassLit;
  ctx.beginPath(); ctx.ellipse(640, 545, 52, 26, 0, 0, Math.PI * 2); ctx.fill();
  if (p.stalled) {
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('STALL', 640, 170);
  }
}
