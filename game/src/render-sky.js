// Dawn sky, sun, clouds and the glittering sea the harbour floats on.

import { VIEW, PALETTE, clamp } from './config.js';
import { hash2 } from './random.js';
import { project } from './camera.js';

export function drawSky(ctx, state, cam) {
  const horizonY = VIEW.horizon + cam.pitch * 190 + cam.shakeY;
  const grad = ctx.createLinearGradient(0, 0, 0, Math.max(horizonY, 80));
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.45, PALETTE.skyMid);
  grad.addColorStop(0.78, PALETTE.skyLow);
  grad.addColorStop(1, PALETTE.skyGlow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Stars fading out near the top of the sky.
  ctx.fillStyle = 'rgba(255,246,224,0.8)';
  for (let i = 0; i < 70; i++) {
    const sx = hash2(i, 7) * VIEW.width;
    const sy = hash2(i, 13) * horizonY * 0.42;
    ctx.globalAlpha = 0.25 + hash2(i, 21) * 0.6 * (1 - sy / (horizonY * 0.5));
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // The sun sits low in the east; it swings across the sky as you turn.
  const sunBearing = 1.25; // east of north
  let rel = sunBearing - cam.heading;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  if (Math.abs(rel) < 1.35) {
    const sx = VIEW.width / 2 + Math.tan(rel) * VIEW.focal;
    const sy = horizonY - 52;
    const halo = ctx.createRadialGradient(sx, sy, 8, sx, sy, 240);
    halo.addColorStop(0, PALETTE.sunHalo);
    halo.addColorStop(1, 'rgba(255,179,92,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sx - 240, sy - 240, 480, 480);
    ctx.fillStyle = PALETTE.sunCore;
    ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,214,140,0.85)';
    ctx.beginPath(); ctx.arc(sx, sy, 46, 0, Math.PI * 2); ctx.globalAlpha = 0.35; ctx.fill();
    ctx.globalAlpha = 1;
  }

  drawClouds(ctx, state, cam, horizonY);
  drawSea(ctx, state, cam, horizonY);
}

function drawClouds(ctx, state, cam, horizonY) {
  // Long dawn cloud bands, drifting slowly, tinted by the sun.
  for (let i = 0; i < 16; i++) {
    const seedA = hash2(i, 31);
    const bearing = seedA * Math.PI * 2;
    let rel = bearing - cam.heading;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    if (Math.abs(rel) > 1.2) continue;
    const cx = VIEW.width / 2 + Math.tan(rel) * VIEW.focal + Math.sin(state.clock * 0.02 + i) * 14;
    const cy = horizonY * (0.24 + hash2(i, 37) * 0.55);
    const w = 90 + hash2(i, 41) * 170;
    const h = 13 + hash2(i, 43) * 20;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,170,120,0.34)' : 'rgba(88,62,130,0.38)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, w, h, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - w * 0.4, cy + h * 0.5, w * 0.55, h * 0.8, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + w * 0.42, cy + h * 0.45, w * 0.5, h * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,205,150,0.45)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + h * 0.75, w * 0.92, h * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSea(ctx, state, cam, horizonY) {
  const grad = ctx.createLinearGradient(0, horizonY, 0, VIEW.height);
  grad.addColorStop(0, '#7a4a72');
  grad.addColorStop(0.14, PALETTE.seaMid);
  grad.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, horizonY, VIEW.width, VIEW.height - horizonY);

  // Sun glitter: short bright dashes on a world grid, denser toward the sun.
  ctx.strokeStyle = PALETTE.seaGlitter;
  ctx.lineCap = 'round';
  const cell = 90;
  const gx = Math.floor(cam.x / cell), gy = Math.floor(cam.y / cell);
  for (let i = -16; i <= 16; i++) {
    for (let j = -2; j <= 30; j++) {
      const wx = (gx + i) * cell + hash2(gx + i, gy + j) * cell;
      const wy = (gy + j) * cell + hash2(gy + j, gx + i) * cell;
      const pt = project(cam, wx, wy, 0);
      if (!pt || pt.y < horizonY || pt.y > VIEW.height + 10) continue;
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(state.clock * 1.7 + hash2(i, j) * 9));
      ctx.globalAlpha = clamp(twinkle * (pt.depth < 2600 ? 0.75 : 0.3), 0, 0.85);
      ctx.lineWidth = clamp(pt.scale * 2.4, 1, 4);
      const len = clamp(pt.scale * 26, 3, 44);
      ctx.beginPath();
      ctx.moveTo(pt.x - len / 2, pt.y);
      ctx.lineTo(pt.x + len / 2, pt.y);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}
