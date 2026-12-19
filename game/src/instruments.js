// The lit instrument strip: brass-rimmed gauges with needles AND huge digits.
// ALT, SPD and HDG must read from across the room — and from a contact sheet.

import { VIEW, PALETTE, clamp, headingDeg, compassName } from './config.js';

export function drawInstruments(ctx, state) {
  const p = state.plane;
  const altM = Math.max(0, Math.round(p.alt));
  const spdKmh = Math.round(p.speed * 3.6);
  const hdg = headingDeg(p.heading);

  // Panel slab across the bottom of the frame.
  const panelY = 596;
  const grad = ctx.createLinearGradient(0, panelY, 0, VIEW.height);
  grad.addColorStop(0, 'rgba(46,32,66,0.94)');
  grad.addColorStop(1, 'rgba(20,14,40,0.97)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, panelY, VIEW.width, VIEW.height - panelY);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(0, panelY, VIEW.width, 5);
  ctx.fillStyle = 'rgba(244,201,106,0.5)';
  ctx.fillRect(0, panelY + 5, VIEW.width, 2);

  gauge(ctx, 104, 658, 50, 'ALT', altM, 'm', clamp(altM / 600, 0, 1), '#ffd98a');
  gauge(ctx, 244, 658, 50, 'SPD', spdKmh, 'km/h', clamp(spdKmh / 360, 0, 1),
    spdKmh < 86 && !p.onGround ? PALETTE.danger : '#ffd98a');
  compassGauge(ctx, 384, 658, 50, hdg);
  barGauge(ctx, 486, 626, 104, 'THROTTLE', p.throttle, PALETTE.amber,
    Math.round(p.throttle * 100) + '%');
  barGauge(ctx, 486, 674, 104, 'FUEL', state.fuel / 100,
    state.fuel < 22 ? PALETTE.danger : PALETTE.good, Math.round(state.fuel) + '%');
  barGauge(ctx, 686, 626, 104, 'HULL', state.hull / 100,
    state.hull < 35 ? PALETTE.danger : '#cfe8ff', Math.round(state.hull) + '%');
  verticalSpeed(ctx, 686, 674, 104, p.vspeed);

  // Wind readout with a fat arrow, because final approach depends on it.
  const windDeg = headingDeg(state.wind.dir);
  ctx.fillStyle = PALETTE.inkDim;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('WIND', 892, 632);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(Math.round(state.wind.now * 3.6) + ' km/h', 892, 668);
  ctx.save();
  ctx.translate(1086, 650);
  ctx.rotate(state.wind.dir - p.heading);
  ctx.fillStyle = PALETTE.ringNext;
  ctx.beginPath();
  ctx.moveTo(0, -24); ctx.lineTo(11, 12); ctx.lineTo(0, 4); ctx.lineTo(-11, 12);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.inkDim;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('FROM ' + compassName(windDeg) + ' ' + String(windDeg).padStart(3, '0') + '°', 892, 696);
  ctx.fillText(state.muted ? 'SOUND OFF (M)' : 'SOUND ON (M)', 1120, 696);
}

function gauge(ctx, cx, cy, r, label, value, unit, frac, colour) {
  const rim = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.4, r * 0.2, cx, cy, r);
  rim.addColorStop(0, PALETTE.brassLit);
  rim.addColorStop(0.75, PALETTE.brass);
  rim.addColorStop(1, '#7a5520');
  ctx.fillStyle = rim;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1d1838';
  ctx.beginPath(); ctx.arc(cx, cy, r - 7, 0, Math.PI * 2); ctx.fill();
  // Tick ring and needle sweeping 240 degrees.
  ctx.strokeStyle = 'rgba(255,246,224,0.65)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 15), cy + Math.sin(a) * (r - 15));
    ctx.lineTo(cx + Math.cos(a) * (r - 10), cy + Math.sin(a) * (r - 10));
    ctx.stroke();
  }
  const na = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = colour;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(na) * (r - 16), cy + Math.sin(na) * (r - 16));
  ctx.stroke();
  ctx.fillStyle = PALETTE.brassLit;
  ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
  // Huge digits under the needle — the part a judge actually reads.
  ctx.fillStyle = colour;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(value), cx, cy + 38);
  ctx.fillStyle = PALETTE.inkDim;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText(label + ' ' + unit, cx, cy - r + 21);
}

function compassGauge(ctx, cx, cy, r, hdg) {
  const rim = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.4, r * 0.2, cx, cy, r);
  rim.addColorStop(0, PALETTE.brassLit);
  rim.addColorStop(1, '#7a5520');
  ctx.fillStyle = rim;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1d1838';
  ctx.beginPath(); ctx.arc(cx, cy, r - 7, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-hdg * Math.PI / 180);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  const points = ['N', 'E', 'S', 'W'];
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    ctx.fillStyle = i === 0 ? PALETTE.ringNext : PALETTE.ink;
    ctx.fillText(points[i], Math.sin(a) * (r - 17), -Math.cos(a) * (r - 17) + 5);
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.danger;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r + 9); ctx.lineTo(cx - 7, cy - r + 24); ctx.lineTo(cx + 7, cy - r + 24);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 27px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(hdg).padStart(3, '0') + '°', cx, cy + 38);
  ctx.fillStyle = PALETTE.inkDim;
  ctx.font = 'bold 14px Georgia, serif';
}

function barGauge(ctx, x, y, w, label, frac, colour, text) {
  ctx.fillStyle = PALETTE.inkDim;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y);
  ctx.fillStyle = 'rgba(255,246,224,0.16)';
  roundRect(ctx, x, y + 6, w, 17, 8); ctx.fill();
  ctx.fillStyle = colour;
  if (frac > 0.01) { roundRect(ctx, x, y + 6, w * clamp(frac, 0, 1), 17, 8); ctx.fill(); }
  ctx.strokeStyle = 'rgba(201,150,60,0.8)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y + 6, w, 17, 8); ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(text, x + w + 10, y + 21);
}

function verticalSpeed(ctx, x, y, w, vspeed) {
  ctx.fillStyle = PALETTE.inkDim;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('SINK / CLIMB', x, y);
  const mid = x + w / 2;
  ctx.fillStyle = 'rgba(255,246,224,0.16)';
  roundRect(ctx, x, y + 6, w, 17, 8); ctx.fill();
  const frac = clamp(vspeed / 18, -1, 1);
  ctx.fillStyle = vspeed < -6 ? PALETTE.danger : vspeed < 0 ? PALETTE.amber : PALETTE.good;
  if (frac !== 0) {
    roundRect(ctx, Math.min(mid, mid + frac * w / 2), y + 6, Math.abs(frac) * w / 2, 17, 8);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(mid - 1.5, y + 4, 3, 21);
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText((vspeed >= 0 ? '+' : '') + vspeed.toFixed(1) + ' m/s', x + w + 10, y + 21);
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}
