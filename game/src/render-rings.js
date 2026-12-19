// Glowing target rings, the falling parcel, and dust from the wheels.
// The next ring is huge and pulsing; finished rings turn green and quiet down.

import { WORLD, PALETTE, clamp } from './config.js';
import { project } from './camera.js';

function ringFrame(state, index) {
  const ring = state.rings[index];
  const prev = index === 0 ? { x: WORLD.runway.x, y: WORLD.runway.y } : state.rings[index - 1];
  const heading = Math.atan2(ring.x - prev.x, ring.y - prev.y);
  return { ring, rightX: Math.cos(heading), rightY: -Math.sin(heading) };
}

export function drawRings(ctx, state, cam) {
  // Faint route line joining the rings so the course reads as a course.
  ctx.strokeStyle = 'rgba(255,211,77,0.28)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 14]);
  ctx.beginPath();
  let started = false;
  for (let i = 0; i < state.rings.length; i++) {
    const r = state.rings[i];
    const pt = project(cam, r.x, r.y, r.alt);
    if (!pt) { started = false; continue; }
    if (!started) { ctx.moveTo(pt.x, pt.y); started = true; } else ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  for (let i = state.rings.length - 1; i >= 0; i--) {
    const { ring, rightX, rightY } = ringFrame(state, i);
    const isNext = i === state.ringIndex && state.phase === 'rings';
    const pulse = isNext ? 1 + Math.sin(state.clock * 4.2) * 0.045 : 1;
    const points = [];
    for (let s = 0; s <= 40; s++) {
      const a = (s / 40) * Math.PI * 2;
      const off = Math.cos(a) * ring.radius * pulse;
      const pt = project(cam,
        ring.x + rightX * off, ring.y + rightY * off,
        ring.alt + Math.sin(a) * ring.radius * pulse);
      if (pt) points.push(pt);
    }
    if (points.length < 12) continue;
    const colour = ring.passed ? 'rgba(126,226,160,0.4)' : isNext ? PALETTE.ringNext : PALETTE.ringLater;
    if (isNext) {
      ctx.strokeStyle = 'rgba(255,179,92,0.35)';
      ctx.lineWidth = 17;
      trace(ctx, points);
    }
    ctx.strokeStyle = colour;
    ctx.lineWidth = isNext ? 8 : 4;
    trace(ctx, points);
    // Lanterns around the rim.
    for (let s = 0; s < 8; s++) {
      const pt = points[Math.floor(s * points.length / 8)];
      if (!pt) continue;
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, isNext ? 6 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    const centre = project(cam, ring.x, ring.y, ring.alt);
    if (centre && isNext) {
      ctx.fillStyle = '#fff6e0';
      ctx.font = 'bold 30px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), centre.x, centre.y - ring.radius * centre.scale - 16);
    }
  }
}

function trace(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (const pt of points) ctx.lineTo(pt.x, pt.y);
  ctx.stroke();
}

export function drawParcelAndDust(ctx, state, cam, dt) {
  const parcel = state.parcel;
  if (parcel.falling || parcel.landed) {
    const pt = project(cam, parcel.x, parcel.y, parcel.alt);
    if (pt) {
      const s = clamp(pt.scale * 13, 5, 30);
      ctx.fillStyle = '#c9963c';
      ctx.fillRect(pt.x - s / 2, pt.y - s / 2, s, s * 0.8);
      ctx.strokeStyle = '#7a5520'; ctx.lineWidth = 2;
      ctx.strokeRect(pt.x - s / 2, pt.y - s / 2, s, s * 0.8);
      if (parcel.falling) {
        ctx.fillStyle = 'rgba(255,243,214,0.9)';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y - s * 1.15, s * 0.85, Math.PI, 0);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,246,224,0.8)'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pt.x - s * 0.85, pt.y - s * 1.15); ctx.lineTo(pt.x, pt.y - s * 0.4);
        ctx.moveTo(pt.x + s * 0.85, pt.y - s * 1.15); ctx.lineTo(pt.x, pt.y - s * 0.4);
        ctx.stroke();
      }
    }
  }
  // Wheel dust, updated here because it is pure decoration.
  state.dust = state.dust.filter((d) => d.life > 0);
  for (const d of state.dust) {
    d.life -= dt * 0.8;
    d.x += d.vx * dt; d.y += d.vy * dt; d.alt += dt * 3;
    const pt = project(cam, d.x, d.y, d.alt);
    if (!pt) continue;
    ctx.fillStyle = 'rgba(232,201,160,' + (d.life * 0.5).toFixed(2) + ')';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, clamp(pt.scale * 12 * (1.6 - d.life), 3, 42), 0, Math.PI * 2);
    ctx.fill();
  }
}
