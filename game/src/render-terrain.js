// Islands, cliffs, pines, harbour town, lighthouse, boats and the home runway.
// Everything is projected from the same world the flight model flies through,
// painter-sorted far to near so the harbour reads at a glance.

import { WORLD, PALETTE, clamp } from './config.js';
import { project } from './camera.js';
import { groundHeight } from './terrain.js';
import { hash2 } from './random.js';

export function drawTerrain(ctx, state, cam) {
  const drawables = [];
  const add = (x, y, fn) => {
    const dx = x - cam.x, dy = y - cam.y;
    const depth = dx * Math.sin(cam.heading) + dy * Math.cos(cam.heading);
    if (depth > -500) drawables.push({ depth, fn });
  };

  for (const isl of state.terrain.islands) add(isl.cx, isl.cy, () => drawIsland(ctx, cam, isl));
  add(WORLD.runway.x, WORLD.runway.y, () => drawRunway(ctx, state, cam));
  add(WORLD.dropZone.x, WORLD.dropZone.y, () => drawDropZone(ctx, state, cam));
  for (const boat of state.terrain.boats) add(boat.x, boat.y, () => drawBoat(ctx, state, cam, boat));
  for (const house of state.terrain.houses) add(house.x, house.y, () => drawHouse(ctx, cam, house, state));
  for (const pine of state.terrain.pines) add(pine.x, pine.y, () => drawPine(ctx, cam, pine, state));
  add(WORLD.lighthouse.x, WORLD.lighthouse.y, () => drawLighthouse(ctx, state, cam));

  drawables.sort((a, b) => b.depth - a.depth);
  for (const d of drawables) d.fn();
}

function poly(ctx, points, fill) {
  if (points.length < 3) return;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath();
  ctx.fill();
}

function drawIsland(ctx, cam, isl) {
  const base = [], sand = [], top = [];
  for (const pt of isl.points) {
    const b = project(cam, pt.x, pt.y, 0);
    if (b) base.push(b);
    const sx = isl.cx + (pt.x - isl.cx) * 0.9;
    const sy = isl.cy + (pt.y - isl.cy) * 0.9;
    const s = project(cam, sx, sy, isl.peak * 0.16);
    if (s) sand.push(s);
    const tx = isl.cx + (pt.x - isl.cx) * 0.68;
    const ty = isl.cy + (pt.y - isl.cy) * 0.68;
    const t = project(cam, tx, ty, isl.peak * (isl.flatten ? 0.3 : 0.78));
    if (t) top.push(t);
  }
  if (base.length < 6) return;
  poly(ctx, base, PALETTE.cliff);
  poly(ctx, sand, PALETTE.sand);
  poly(ctx, top, PALETTE.grass);
  // A lit ridge toward the dawn side so hills look modelled, not flat.
  const ridge = [];
  for (let i = 0; i < isl.points.length; i++) {
    const pt = isl.points[i];
    const rx = isl.cx + (pt.x - isl.cx) * 0.4 + isl.radius * 0.16;
    const ry = isl.cy + (pt.y - isl.cy) * 0.4;
    const r = project(cam, rx, ry, isl.peak * (isl.flatten ? 0.34 : 0.92));
    if (r) ridge.push(r);
  }
  poly(ctx, ridge, PALETTE.grassDark);
}

export function drawRunway(ctx, state, cam) {
  const r = WORLD.runway;
  const hw = r.width / 2, hl = r.length / 2;
  const corners = [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]]
    .map(([x, y]) => project(cam, r.x + x, r.y + y, 2.4));
  if (corners.some((c) => !c)) return;
  poly(ctx, corners, '#3d3a4d');
  // Threshold stripes, centreline dashes and edge lights.
  ctx.fillStyle = '#fff6e0';
  for (let i = -2; i <= 2; i++) {
    const a = project(cam, r.x + i * 8 - 2.4, r.y - hl + 6, 2.6);
    const b = project(cam, r.x + i * 8 + 2.4, r.y - hl + 44, 2.6);
    if (a && b) ctx.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y),
      Math.max(2, Math.abs(b.x - a.x)), Math.max(2, Math.abs(b.y - a.y)));
  }
  for (let d = -hl + 70; d < hl - 40; d += 64) {
    const a = project(cam, r.x - 1.6, r.y + d, 2.6);
    const b = project(cam, r.x + 1.6, r.y + d + 34, 2.6);
    if (a && b) poly(ctx, [a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }], 'rgba(255,246,224,0.9)');
  }
  for (let d = -hl; d <= hl; d += 52) {
    for (const side of [-1, 1]) {
      const pt = project(cam, r.x + side * (hw + 5), r.y + d, 4);
      if (!pt) continue;
      const pulse = 0.65 + 0.35 * Math.sin(state.clock * 3 - d * 0.02);
      ctx.fillStyle = 'rgba(255,211,77,' + pulse.toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(pt.x, pt.y, clamp(pt.scale * 2.6, 1.6, 7), 0, Math.PI * 2); ctx.fill();
    }
  }
  // Approach lights marching out over the water to the south.
  for (let i = 1; i <= 6; i++) {
    const pt = project(cam, r.x, r.y - hl - i * 58, 5);
    if (!pt) continue;
    ctx.fillStyle = i % 2 ? '#7ee2a0' : '#ffd34d';
    ctx.beginPath(); ctx.arc(pt.x, pt.y, clamp(pt.scale * 3, 2, 8), 0, Math.PI * 2); ctx.fill();
  }
  // Windsock by the threshold, streaming with the crosswind.
  const sockBase = project(cam, r.x + hw + 26, r.y - hl + 30, 3);
  const sockTop = project(cam, r.x + hw + 26, r.y - hl + 30, 30);
  if (sockBase && sockTop) {
    ctx.strokeStyle = '#e8d9b0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(sockBase.x, sockBase.y); ctx.lineTo(sockTop.x, sockTop.y); ctx.stroke();
    const wx = Math.sin(state.wind.dir) * 30, wy = Math.cos(state.wind.dir) * 30;
    const tip = project(cam, r.x + hw + 26 + wx, r.y - hl + 30 + wy, 27);
    if (tip) {
      ctx.fillStyle = '#ff8a4d';
      ctx.beginPath();
      ctx.moveTo(sockTop.x, sockTop.y - 5); ctx.lineTo(tip.x, tip.y); ctx.lineTo(sockTop.x, sockTop.y + 5);
      ctx.closePath(); ctx.fill();
    }
  }
}

function drawDropZone(ctx, state, cam) {
  const z = WORLD.dropZone;
  const ground = groundHeight(state.terrain, z.x, z.y) + 3;
  const ring = [];
  for (let i = 0; i <= 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const pt = project(cam, z.x + Math.cos(a) * z.radius, z.y + Math.sin(a) * z.radius, ground);
    if (pt) ring.push(pt);
  }
  if (ring.length < 10) return;
  ctx.strokeStyle = state.phase === 'drop' ? PALETTE.ringNext : 'rgba(255,211,77,0.5)';
  ctx.lineWidth = 5;
  ctx.setLineDash([16, 10]);
  ctx.beginPath();
  ctx.moveTo(ring[0].x, ring[0].y);
  for (const pt of ring) ctx.lineTo(pt.x, pt.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const centre = project(cam, z.x, z.y, ground + 2);
  if (centre) {
    ctx.fillStyle = '#fff6e0';
    ctx.font = 'bold ' + clamp(centre.scale * 44, 12, 44) + 'px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('✉', centre.x, centre.y);
  }
}

function drawHouse(ctx, cam, house, state) {
  const baseAlt = groundHeight(state.terrain, house.x, house.y);
  const c = project(cam, house.x, house.y, baseAlt);
  if (!c || c.depth > 4200) return;
  const w = house.w * c.scale, h = house.h * c.scale;
  if (w < 2) return;
  ctx.fillStyle = PALETTE.wallShade;
  ctx.fillRect(c.x - w / 2, c.y - h, w, h);
  ctx.fillStyle = PALETTE.wall;
  ctx.fillRect(c.x - w / 2, c.y - h, w * 0.62, h);
  // Pitched roof with a dawn-lit slope.
  ctx.fillStyle = house.roof;
  ctx.beginPath();
  ctx.moveTo(c.x - w * 0.62, c.y - h);
  ctx.lineTo(c.x, c.y - h - w * 0.42);
  ctx.lineTo(c.x + w * 0.62, c.y - h);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,190,120,0.55)';
  ctx.beginPath();
  ctx.moveTo(c.x, c.y - h - w * 0.42);
  ctx.lineTo(c.x + w * 0.62, c.y - h);
  ctx.lineTo(c.x, c.y - h);
  ctx.closePath(); ctx.fill();
  // Lit windows: the town is just waking up.
  if (w > 14) {
    ctx.fillStyle = '#ffd98a';
    for (let i = 0; i < 4; i++) {
      if (hash2(house.seed, i) < 0.35) continue;
      const wx = c.x - w * 0.34 + (i % 2) * w * 0.4;
      const wy = c.y - h * 0.72 + Math.floor(i / 2) * h * 0.38;
      ctx.fillRect(wx, wy, Math.max(2, w * 0.13), Math.max(2, h * 0.18));
    }
  }
}

function drawPine(ctx, cam, pine, state) {
  const baseAlt = groundHeight(state.terrain, pine.x, pine.y);
  const c = project(cam, pine.x, pine.y, baseAlt);
  if (!c || c.depth > 3600) return;
  const h = pine.h * c.scale;
  if (h < 3) return;
  const w = h * 0.42;
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(c.x - Math.max(1, w * 0.06), c.y - h * 0.22, Math.max(2, w * 0.12), h * 0.22);
  for (let tier = 0; tier < 3; tier++) {
    const ty = c.y - h * (0.18 + tier * 0.27);
    const tw = w * (1 - tier * 0.26);
    ctx.fillStyle = tier === 2 ? PALETTE.pineLit : PALETTE.pine;
    ctx.beginPath();
    ctx.moveTo(c.x - tw / 2 + pine.lean * h, ty);
    ctx.lineTo(c.x + pine.lean * h, ty - h * 0.42);
    ctx.lineTo(c.x + tw / 2 + pine.lean * h, ty);
    ctx.closePath(); ctx.fill();
  }
}

function drawLighthouse(ctx, state, cam) {
  const l = WORLD.lighthouse;
  const baseAlt = groundHeight(state.terrain, l.x, l.y);
  const base = project(cam, l.x, l.y, baseAlt);
  const top = project(cam, l.x, l.y, baseAlt + 92);
  if (!base || !top) return;
  const w = clamp(base.scale * 30, 4, 90);
  // Rotating beam first, so the tower stands in front of it.
  const beamA = state.clock * 0.55;
  for (const dir of [beamA, beamA + Math.PI]) {
    const tip = project(cam, l.x + Math.sin(dir) * 620, l.y + Math.cos(dir) * 620, baseAlt + 84);
    if (!tip) continue;
    const grad = ctx.createLinearGradient(top.x, top.y, tip.x, tip.y);
    grad.addColorStop(0, 'rgba(255,240,180,0.5)');
    grad.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(tip.x, tip.y - 26);
    ctx.lineTo(tip.x, tip.y + 26);
    ctx.closePath(); ctx.fill();
  }
  // Striped tower, gallery and lamp room.
  const bands = 5;
  for (let i = 0; i < bands; i++) {
    const y0 = base.y + (top.y - base.y) * (i / bands);
    const y1 = base.y + (top.y - base.y) * ((i + 1) / bands);
    const w0 = w * (1 - i * 0.09), w1 = w * (1 - (i + 1) * 0.09);
    ctx.fillStyle = i % 2 ? '#f2e4c4' : '#b8433a';
    ctx.beginPath();
    ctx.moveTo(base.x - w0 / 2, y0); ctx.lineTo(base.x + w0 / 2, y0);
    ctx.lineTo(base.x + w1 / 2, y1); ctx.lineTo(base.x - w1 / 2, y1);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#33284f';
  ctx.fillRect(top.x - w * 0.34, top.y - w * 0.3, w * 0.68, w * 0.34);
  ctx.fillStyle = '#fff3c9';
  ctx.beginPath(); ctx.arc(top.x, top.y - w * 0.13, Math.max(3, w * 0.17), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9e3b32';
  ctx.beginPath();
  ctx.moveTo(top.x - w * 0.42, top.y - w * 0.3);
  ctx.lineTo(top.x, top.y - w * 0.72);
  ctx.lineTo(top.x + w * 0.42, top.y - w * 0.3);
  ctx.closePath(); ctx.fill();
}

function drawBoat(ctx, state, cam, boat) {
  const c = project(cam, boat.x, boat.y, 1 + Math.sin(state.clock * 1.3 + boat.bob) * 0.8);
  if (!c || c.depth > 3200) return;
  const w = clamp(c.scale * 34, 3, 70);
  ctx.fillStyle = '#6b4632';
  ctx.beginPath();
  ctx.moveTo(c.x - w / 2, c.y); ctx.lineTo(c.x + w / 2, c.y);
  ctx.lineTo(c.x + w * 0.32, c.y + w * 0.2); ctx.lineTo(c.x - w * 0.32, c.y + w * 0.2);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#e8d9b0'; ctx.lineWidth = Math.max(1, w * 0.04);
  ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x, c.y - w * 0.95); ctx.stroke();
  ctx.fillStyle = 'rgba(255,243,214,0.92)';
  ctx.beginPath();
  ctx.moveTo(c.x, c.y - w * 0.95); ctx.lineTo(c.x, c.y - w * 0.08); ctx.lineTo(c.x + w * 0.44, c.y - w * 0.08);
  ctx.closePath(); ctx.fill();
}
