// The three jobs of one sortie: thread five rings, drop the mail, land at home.
// Scoring, the falling parcel, and the debrief grade all live here.

import { WORLD, SCORE, clamp } from './config.js';
import { PHASE, SCREEN, say } from './state.js';
import { damage, lose } from './flight-model.js';

export function stepMissions(state, input, dt) {
  const events = [];
  const p = state.plane;

  if (state.phase === PHASE.RINGS && !p.onGround) {
    const ring = state.rings[state.ringIndex];
    if (ring) {
      const before = state._ringSide;
      const side = Math.sign((p.x - ring.x) * Math.sin(ringHeading(state)) +
                             (p.y - ring.y) * Math.cos(ringHeading(state))) || 1;
      const radial = Math.hypot(p.x - ring.x, p.y - ring.y, (p.alt - ring.alt) * 0.9);
      if (before !== undefined && before !== side && radial < ring.radius + 26) {
        if (radial <= ring.radius) {
          ring.passed = true;
          ring.centre = clamp(1 - radial / ring.radius, 0, 1);
          const bonus = Math.round(SCORE.ringCentreBonus * ring.centre);
          state.score += SCORE.ring + bonus;
          state.log.ringsHit += 1;
          state.ringIndex += 1;
          events.push('ring');
          if (state.ringIndex >= state.rings.length) {
            state.phase = PHASE.DROP;
            say(state, 'ALL RINGS THREADED — CARRY THE MAIL TO THE LIGHTHOUSE', 'good', 4.5);
          } else {
            say(state, 'RING ' + state.ringIndex + ' THREADED  +' + (SCORE.ring + bonus), 'good');
          }
        } else {
          damage(state, 7, 'Clipped the ring frame — canvas torn.');
          events.push('ring-clip');
          if (state.hull <= 0) events.push(...lose(state, 'WING TORN AWAY', 'The ring frame took the wing with it.'));
        }
      }
      state._ringSide = side;
    }
  }

  // Releasing the parcel: it keeps the plane's motion, then gravity argues.
  if (input.drop && state.parcel.carried && !p.onGround) {
    state.parcel = {
      carried: false, falling: true, landed: false, error: null,
      x: p.x, y: p.y, alt: p.alt - 3,
      vx: Math.sin(p.heading) * p.speed * 0.82, vy: Math.cos(p.heading) * p.speed * 0.82,
      vz: p.vspeed,
    };
    events.push('drop');
    say(state, 'PARCEL AWAY', 'info', 1.8);
  }
  const parcel = state.parcel;
  if (parcel.falling) {
    parcel.vz -= 22 * dt;
    parcel.vx *= (1 - dt * 0.55);
    parcel.vy *= (1 - dt * 0.55);
    parcel.x += parcel.vx * dt;
    parcel.y += parcel.vy * dt;
    parcel.alt += parcel.vz * dt;
    if (parcel.alt <= 4) {
      parcel.falling = false;
      parcel.landed = true;
      parcel.alt = 4;
      parcel.error = Math.round(Math.hypot(parcel.x - WORLD.dropZone.x, parcel.y - WORLD.dropZone.y));
      state.log.dropError = parcel.error;
      const points = Math.round(SCORE.dropMax * clamp(1 - parcel.error / (WORLD.dropZone.radius * 2.4), 0, 1));
      state.score += points;
      events.push('parcel-landed');
      if (state.phase === PHASE.DROP) state.phase = PHASE.RETURN;
      say(state, parcel.error <= WORLD.dropZone.radius
        ? 'MAIL DELIVERED — ' + parcel.error + ' M FROM THE MARK  +' + points
        : 'MAIL DOWN ' + parcel.error + ' M WIDE  +' + points + ' — HEAD HOME',
        parcel.error <= WORLD.dropZone.radius ? 'good' : 'info', 4.5);
    }
  }

  // Running dry far from home ends the story one way or another.
  if (state.fuel <= 0 && !p.onGround && p.alt < 26 && state.phase !== PHASE.DONE) {
    events.push(...lose(state, 'OUT OF FUEL, SHORT OF HOME',
      'The engine coughed, sighed, and left you gliding at the harbour.'));
  }

  if (state.phase === PHASE.DONE && p.onGround && p.speed < 4) {
    finishSortie(state);
    events.push('debrief');
  }
  return events;
}

function ringHeading(state) {
  const ring = state.rings[state.ringIndex];
  const prev = state.ringIndex === 0
    ? { x: WORLD.runway.x, y: WORLD.runway.y }
    : state.rings[state.ringIndex - 1];
  return Math.atan2(ring.x - prev.x, ring.y - prev.y);
}

export function finishSortie(state) {
  const fuelBonus = Math.round(state.fuel * SCORE.fuelPerPercent);
  const timeBonus = Math.round(SCORE.timeBonusMax * clamp(1 - state.time / SCORE.parSeconds, 0, 1));
  state.score += fuelBonus + timeBonus;
  state.log.fuelBonus = fuelBonus;
  state.log.timeBonus = timeBonus;
  state.screen = SCREEN.DEBRIEF;
}

export function gradeFor(state) {
  const s = state.score;
  if (s >= 5200) return 'S';
  if (s >= 4300) return 'A';
  if (s >= 3200) return 'B';
  if (s >= 2000) return 'C';
  return 'D';
}
