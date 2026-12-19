// Staged screenshot states (#shot1..#shot4): real sorties posed mid-action
// through the game's own state, so every screenshot is a true render.

import { PHASE, SCREEN, say } from './state.js';

export function applyShot(state, name) {
  const p = state.plane;
  if (name === 'shot1') {
    // Mid ring-run, banked toward ring 2, lighthouse and islands ahead.
    state.screen = SCREEN.FLYING;
    state.phase = PHASE.RINGS;
    state.ringIndex = 1;
    state.rings[0].passed = true;
    state.score = 1240;
    state.time = 74;
    state.fuel = 78;
    state.hull = 100;
    p.x = 430; p.y = 1420; p.alt = 185;
    p.heading = 0.62; p.speed = 57; p.throttle = 0.82;
    p.bank = 0.44; p.pitch = 0.08; p.vspeed = 3.2; p.onGround = false;
    say(state, 'RING 1 THREADED  +540', 'good', 99);
  } else if (name === 'shot2') {
    // Final approach: strip centred ahead, town to the right, wind showing.
    state.screen = SCREEN.FLYING;
    state.phase = PHASE.RETURN;
    state.ringIndex = 5;
    state.rings.forEach((r) => { r.passed = true; });
    state.parcel.carried = false;
    state.parcel.landed = true;
    state.parcel.error = 42;
    state.score = 4380;
    state.time = 236;
    state.fuel = 34;
    state.hull = 92;
    p.x = 96; p.y = -720; p.alt = 60;
    p.heading = -0.07; p.speed = 39; p.throttle = 0.34;
    p.bank = 0.05; p.pitch = -0.1; p.vspeed = -3.4; p.onGround = false;
    say(state, 'FINAL — WATCH THE CROSSWIND', 'info', 99);
  } else if (name === 'shot3') {
    // Title over the harbour, plane posed on the strip at dawn.
    state.screen = SCREEN.TITLE;
    p.x = -260; p.y = -620; p.alt = 130;
    p.heading = 0.34; p.speed = 52; p.throttle = 0.7;
    p.bank = 0.18; p.pitch = 0.06; p.onGround = false;
  } else if (name === 'shot4') {
    // Debrief after a greased landing, dawn harbour behind the panel.
    state.screen = SCREEN.DEBRIEF;
    state.phase = PHASE.DONE;
    state.ringIndex = 5;
    state.rings.forEach((r) => { r.passed = true; });
    state.parcel.carried = false;
    state.parcel.landed = true;
    state.parcel.error = 42;
    state.score = 5412;
    state.time = 248;
    state.fuel = 31;
    state.hull = 92;
    state.log = {
      maxAlt: 286, topSpeed: 238, ringsHit: 5, dropError: 42,
      landing: 'GREASED', airtime: 248, fuelBonus: 186, timeBonus: 104,
    };
    p.x = -420; p.y = -820; p.alt = 150;
    p.heading = 0.42; p.speed = 48; p.throttle = 0.6;
    p.bank = 0.14; p.pitch = 0.05; p.onGround = false;
  } else {
    return false;
  }
  state.clock = 12.4; // fixed animation phase: beam, glitter and pulse posed
  state.messageUntil = state.clock + 99;
  return true;
}
