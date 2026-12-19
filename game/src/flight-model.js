// The flight model: throttle, pitch and bank trading speed for height.
// Discipline is rewarded — banked turns bleed speed, dives buffet, stalls drop the nose.

import { FLIGHT, WORLD, clamp, wrapAngle } from './config.js';
import { groundHeight, overRunway } from './terrain.js';
import { PHASE, SCREEN, say } from './state.js';

export function stepFlight(state, input, dt) {
  const p = state.plane;
  const events = [];

  // Wind breathes around its mean; gusts matter most on final approach.
  state.wind.now = Math.max(0, state.wind.speed +
    Math.sin(state.clock * 0.7) * state.wind.gust * 0.6 +
    Math.sin(state.clock * 2.3 + 1.7) * state.wind.gust * 0.4);
  const windX = Math.sin(state.wind.dir) * state.wind.now;
  const windY = Math.cos(state.wind.dir) * state.wind.now;

  // Throttle answers W/S and the wheel; fuel burns faster wide open.
  if (input.throttleUp) p.throttle = clamp(p.throttle + dt * 0.55, 0, 1);
  if (input.throttleDown) p.throttle = clamp(p.throttle - dt * 0.7, 0, 1);
  if (input.wheel) p.throttle = clamp(p.throttle + input.wheel * 0.06, 0, 1);
  if (state.fuel > 0 && p.throttle > 0.02) {
    state.fuel = Math.max(0, state.fuel - dt * (100 / FLIGHT.fuelSeconds) * (0.35 + p.throttle * 1.15));
  }
  const power = state.fuel > 0 ? p.throttle : 0;

  // Controls ease toward the pilot's ask; authority grows with airspeed.
  const authority = clamp(p.speed / 46, 0.25, 1.15);
  const wantBank = clamp(input.bank, -1, 1) * FLIGHT.bankMax;
  const wantPitch = clamp(input.pitch, -1, 1) * FLIGHT.pitchMax;
  p.bank += (wantBank - p.bank) * Math.min(1, dt * 3.4);
  p.pitch += (wantPitch - p.pitch) * Math.min(1, dt * 2.8);

  if (p.onGround) {
    // Rolling: engine pushes, drag and brakes hold back, steering is gentle.
    const accel = power * 10 - p.speed * 0.06 - (input.brake ? 9 : 0);
    p.speed = Math.max(0, p.speed + accel * dt);
    p.heading += input.bank * dt * clamp(p.speed / 40, 0, 0.35);
    p.vspeed = 0;
    p.alt = groundHeight(state.terrain, p.x, p.y) + 3;
    if (p.speed >= FLIGHT.rotateSpeed && input.pitch > 0.25) {
      p.onGround = false;
      p.vspeed = 4;
      events.push('liftoff');
      say(state, 'AIRBORNE — CLIMB TO RING 1', 'good');
      if (state.phase === PHASE.TAKEOFF) state.phase = PHASE.RINGS;
    }
  } else {
    // Energy: thrust adds speed, climbing and turning spend it, diving gains it.
    const thrust = power * 10.5;
    const drag = 2.6 + p.speed * 0.085 + Math.abs(p.bank) * 5.2;
    const gravityTrade = -Math.sin(p.pitch) * 13;
    p.speed = clamp(p.speed + (thrust - drag + gravityTrade) * dt, 6, 118);

    p.stalled = p.speed < FLIGHT.stallSpeed;
    if (p.stalled) {
      p.pitch += (-0.42 - p.pitch) * Math.min(1, dt * 2.2); // nose drops on its own
      state.shake = Math.max(state.shake, 0.35);
      if (!state._stallWarned || state.clock - state._stallWarned > 4) {
        state._stallWarned = state.clock;
        say(state, 'STALL — NOSE DOWN, ADD POWER', 'danger', 2.2);
        events.push('stall');
      }
    }
    p.buffet = p.speed > FLIGHT.maxSpeed ? clamp((p.speed - FLIGHT.maxSpeed) / 26, 0, 1) : 0;
    if (p.buffet > 0.4) state.shake = Math.max(state.shake, p.buffet * 0.3);

    // Turn rate comes from bank, but a slow wing turns reluctantly.
    p.heading = wrapAngle(p.heading + Math.sin(p.bank) * FLIGHT.turnRate * authority * dt * 0.95);

    const lift = clamp((p.speed - 18) / 30, 0, 1.25);
    let climb = Math.sin(p.pitch) * FLIGHT.climbRate * lift * 1.25;
    climb -= Math.abs(Math.sin(p.bank)) * 3.4;                 // banked turns sink
    if (p.stalled) climb = -13;
    if (p.alt > FLIGHT.ceiling) climb = Math.min(climb, 0);   // soft ceiling
    p.vspeed += (climb - p.vspeed) * Math.min(1, dt * 2.4);
    p.alt += p.vspeed * dt;
  }

  // Move through the air, then let the wind have its say.
  p.x += (Math.sin(p.heading) * p.speed + windX * (p.onGround ? 0.15 : 1)) * dt;
  p.y += (Math.cos(p.heading) * p.speed + windY * (p.onGround ? 0.15 : 1)) * dt;
  p.x = clamp(p.x, -3400, 4200);
  p.y = clamp(p.y, -2600, 4800);

  state.log.maxAlt = Math.max(state.log.maxAlt, Math.round(p.alt));
  state.log.topSpeed = Math.max(state.log.topSpeed, Math.round(p.speed * 3.6));

  // Ground contact: landing, scrape or crash, judged by sink, speed and place.
  const ground = groundHeight(state.terrain, p.x, p.y);
  if (!p.onGround && p.alt <= ground + 3 && p.vspeed < 1) {
    p.alt = ground + 3;
    events.push(...touchdown(state, ground));
  }
  return events;
}

function touchdown(state, ground) {
  const p = state.plane;
  const sink = -p.vspeed;
  const onStrip = overRunway(p.x, p.y);
  const aligned = Math.abs(wrapAngle(p.heading)) < 0.35 || Math.abs(wrapAngle(p.heading - Math.PI)) < 0.35;
  const events = [];

  if (ground <= 1 && !onStrip) {
    return lose(state, 'DITCHED IN THE HARBOUR',
      'The mail plane settled onto the dawn sea. The parcel floats — the sortie does not.');
  }
  if (sink > 11 || p.speed > 74 || Math.abs(p.bank) > 0.62) {
    return lose(state, 'CRASHED ON TOUCHDOWN',
      'Too fast, too steep, or too banked. The little plane cartwheeled in the grass.');
  }
  p.onGround = true;
  p.vspeed = 0;
  p.bank *= 0.3;
  state.shake = Math.max(state.shake, 0.25);
  for (let i = 0; i < 16; i++) {
    state.dust.push({
      x: p.x + (Math.random() - 0.5) * 22, y: p.y + (Math.random() - 0.5) * 22,
      alt: p.alt + Math.random() * 4, life: 1, vx: (Math.random() - 0.5) * 9, vy: -6 - Math.random() * 8,
    });
  }

  if (onStrip && state.phase === PHASE.RETURN) {
    let grade, points;
    if (sink <= 3.2 && aligned && p.speed <= 46) { grade = 'GREASED'; points = 900; }
    else if (sink <= 6.5 && p.speed <= 58) { grade = 'FIRM'; points = 550; }
    else { grade = 'HARD'; points = 200; damage(state, 18, 'Hard arrival — gear bent, hull scraped.'); }
    state.log.landing = grade;
    state.score += points;
    state.phase = PHASE.DONE;
    events.push('landed-home');
    say(state, grade + ' LANDING  +' + points, 'good', 4);
  } else if (onStrip) {
    say(state, 'TOUCHED DOWN — THROTTLE UP AND GO AROUND', 'info');
    events.push('touchdown');
  } else {
    damage(state, sink > 6 ? 22 : 10, 'Rough field landing — the hull took a knock.');
    say(state, 'DOWN IN A FIELD — POWER UP TO CLIMB AWAY', 'danger');
    events.push('touchdown');
  }
  if (state.hull <= 0) return lose(state, 'AIRFRAME GAVE UP', 'One knock too many. The wings folded on the grass.');
  return events;
}

export function damage(state, amount, why) {
  state.hull = Math.max(0, state.hull - amount);
  state.flash = 0.55;
  state.shake = Math.max(state.shake, 0.5);
  if (why) say(state, why.toUpperCase(), 'danger', 3);
}

export function lose(state, title, reason) {
  state.screen = SCREEN.LOST;
  state.lostTitle = title;
  state.lostReason = reason;
  state.shake = 1;
  return ['lost'];
}
