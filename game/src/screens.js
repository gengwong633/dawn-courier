// Title, pause/help, debrief and loss screens over the living harbour.
// Each screen says what happened, what it scored, and how to fly again.

import { VIEW, PALETTE } from './config.js';
import { roundRect } from './instruments.js';
import { formatTime } from './hud.js';
import { gradeFor } from './missions.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(22,16,46,0.88)';
  roundRect(ctx, x, y, w, h, 26); ctx.fill();
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 26); ctx.stroke();
  ctx.strokeStyle = 'rgba(244,201,106,0.45)'; ctx.lineWidth = 1.5;
  roundRect(ctx, x + 9, y + 9, w - 18, h - 18, 20); ctx.stroke();
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(18,12,42,0.34)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(60,36,8,0.65)';
  ctx.font = 'bold 96px Georgia, serif';
  ctx.fillText('DAWN COURIER', 644, 132);
  ctx.fillStyle = '#fff3d6';
  ctx.fillText('DAWN COURIER', 640, 126);
  ctx.fillStyle = PALETTE.ringNext;
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText('黎 明 信 使', 640, 182);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'italic 25px Georgia, serif';
  ctx.fillText('Deliver the dawn post before the harbour town wakes.', 640, 222);

  const cards = [
    { icon: '◎', title: '1 · RING RUN', lines: ['Thread 5 gold rings', 'in order. Centre hits', 'pay a bonus.'] },
    { icon: '✉', title: '2 · MAIL DROP', lines: ['Carry the parcel to', 'the lighthouse mark.', 'SPACE releases it.'] },
    { icon: '✈', title: '3 · COME HOME', lines: ['Land on the home strip:', 'aligned, gentle, slow.', 'Greased pays best.'] },
  ];
  cards.forEach((card, i) => {
    const x = 196 + i * 308;
    panel(ctx, x, 248, 284, 204);
    ctx.fillStyle = PALETTE.ringNext;
    ctx.font = 'bold 58px Georgia, serif';
    ctx.fillText(card.icon, x + 142, 316);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 27px Georgia, serif';
    ctx.fillText(card.title, x + 142, 354);
    ctx.fillStyle = PALETTE.inkDim;
    ctx.font = '20px Georgia, serif';
    card.lines.forEach((line, j) => ctx.fillText(line, x + 142, 384 + j * 26));
  });

  panel(ctx, 316, 468, 648, 118);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 23px Georgia, serif';
  ctx.fillText('W/S throttle · ↑↓ pitch · ←→ / A D bank · mouse steers · wheel throttle', 640, 506);
  ctx.fillText('SPACE drop mail · B brake · C camera · M mute · P pause · R restart', 640, 540);
  ctx.fillStyle = PALETTE.ringNext;
  ctx.font = 'bold 24px Georgia, serif';
  const windText = state.difficulty === 'gusty'
    ? 'WIND:  [1] CALM    [2] GUSTY ●'
    : 'WIND:  [1] CALM ●    [2] GUSTY';
  ctx.fillText(windText, 640, 574);

  const pulse = 0.72 + 0.28 * Math.sin(state.clock * 3.2);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 38px Georgia, serif';
  ctx.fillText('PRESS ENTER OR CLICK TO FLY', 640, 652);
  ctx.globalAlpha = 1;
}

export function drawPause(ctx, state) {
  ctx.fillStyle = 'rgba(16,10,38,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 340, 128, 600, 452);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText('PAUSED', 640, 196);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '24px Georgia, serif';
  const lines = [
    'W / S — throttle up and down (or mouse wheel)',
    '↑ / ↓ — pitch      ← / → or A / D — bank and turn',
    'Mouse — steer toward the cursor',
    'SPACE — release the mail parcel',
    'B — wheel brake      C — chase / cockpit camera',
    'M — mute      P — pause      R — restart sortie',
    '',
    'Slow and steep stalls. Fast and steep buffets.',
    'Banked turns sink unless you add power.',
    'Watch the wind arrow on final approach.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 242 + i * 31));
  ctx.fillStyle = PALETTE.ringNext;
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText('P TO RESUME', 640, 562);
}

export function drawDebrief(ctx, state) {
  ctx.fillStyle = 'rgba(18,12,42,0.4)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 290, 52, 700, 576);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ringNext;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('✉  THE TOWN WAKES TO ITS MAIL  ✉', 640, 118);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('DELIVERED!', 640, 182);

  // Grade medallion.
  const grade = gradeFor(state);
  const rim = ctx.createRadialGradient(472, 232, 8, 500, 262, 58);
  rim.addColorStop(0, PALETTE.brassLit);
  rim.addColorStop(1, '#7a5520');
  ctx.fillStyle = rim;
  ctx.beginPath(); ctx.arc(500, 262, 56, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#33284f';
  ctx.beginPath(); ctx.arc(500, 262, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.ringNext;
  ctx.font = 'bold 62px Georgia, serif';
  ctx.fillText(grade, 500, 284);
  ctx.fillStyle = PALETTE.inkDim;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('GRADE', 500, 338);

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.inkDim;
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('FINAL SCORE', 596, 240);
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 66px Georgia, serif';
  ctx.fillText(String(state.score), 594, 304);
  ctx.fillStyle = PALETTE.inkDim;
  ctx.font = '20px Georgia, serif';
  ctx.fillText('fuel bonus +' + (state.log.fuelBonus || 0) +
    '   ·   time bonus +' + (state.log.timeBonus || 0), 596, 338);

  const rows = [
    ['Rings threaded', state.log.ringsHit + ' / ' + state.rings.length],
    ['Mail drop error', state.log.dropError === null ? '—' : state.log.dropError + ' m from the mark'],
    ['Landing', state.log.landing || '—'],
    ['Flight time', formatTime(state.time)],
    ['Highest point', state.log.maxAlt + ' m'],
    ['Top speed', state.log.topSpeed + ' km/h'],
    ['Fuel remaining', Math.round(state.fuel) + '%'],
    ['Hull remaining', Math.round(state.hull) + '%'],
  ];
  rows.forEach(([label, value], i) => {
    const y = 384 + i * 27;
    ctx.fillStyle = PALETTE.inkDim;
    ctx.font = '21px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, 380, y);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 21px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(value, 900, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ringNext;
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('R OR ENTER — FLY ANOTHER DAWN', 640, 606);
}

export function drawLost(ctx, state) {
  ctx.fillStyle = 'rgba(30,8,16,0.52)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 290, 150, 700, 400);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText(state.lostTitle || 'SORTIE LOST', 640, 238);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '24px Georgia, serif';
  wrapText(ctx, state.lostReason, 640, 292, 600, 34);
  ctx.fillStyle = PALETTE.inkDim;
  ctx.font = '22px Georgia, serif';
  ctx.fillText('Rings ' + state.log.ringsHit + ' / ' + state.rings.length +
    '   ·   Score ' + state.score + '   ·   ' + formatTime(state.time), 640, 420);
  ctx.fillStyle = PALETTE.ringNext;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('R OR ENTER — TRY AGAIN AT DAWN', 640, 492);
}

function wrapText(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = String(text || '').split(' ');
  let line = '';
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, cx, y);
      y += lineHeight;
      line = word;
    } else line = trial;
  }
  if (line) ctx.fillText(line, cx, y);
}
