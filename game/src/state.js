// One sortie's whole state: plane, mission phase, score, log and screen.
// Everything mutable lives here so renderers stay pure readers.

import { WORLD, DIFFICULTY } from './config.js';
import { buildTerrain } from './terrain.js';

export const SCREEN = { TITLE: 'title', FLYING: 'flying', PAUSED: 'paused', DEBRIEF: 'debrief', LOST: 'lost' };
export const PHASE = { TAKEOFF: 'takeoff', RINGS: 'rings', DROP: 'drop', RETURN: 'return', DONE: 'done' };

export function newSortie(difficultyKey) {
  const diff = DIFFICULTY[difficultyKey] || DIFFICULTY.calm;
  return {
    screen: SCREEN.TITLE,
    phase: PHASE.TAKEOFF,
    difficulty: difficultyKey || 'calm',
    terrain: buildTerrain(),
    time: 0,            // sortie clock, seconds
    clock: 0,           // always-running animation clock
    plane: {
      x: WORLD.runway.x, y: WORLD.runway.y - 210, alt: 3,
      heading: 0, speed: 0, throttle: 0,
      bank: 0, pitch: 0, vspeed: 0,
      onGround: true, gearDown: true, stalled: false, buffet: 0,
    },
    fuel: 100, hull: 100,
    wind: { speed: diff.windSpeed, dir: diff.windDir, gust: diff.gust, now: diff.windSpeed },
    rings: WORLD.rings.map((r) => ({ ...r, passed: false, centre: 0 })),
    ringIndex: 0,
    parcel: { carried: true, falling: false, x: 0, y: 0, alt: 0, vx: 0, vy: 0, landed: false, error: null },
    score: 0,
    log: { maxAlt: 0, topSpeed: 0, ringsHit: 0, dropError: null, landing: null, airtime: 0 },
    message: '', messageUntil: 0, messageKind: 'info',
    lostReason: '', lostTitle: '',
    camera: 'chase', muted: false,
    shake: 0, flash: 0, dust: [],
    camBank: 0, camPitch: 0,
    banner: null,
  };
}

export function say(state, text, kind, seconds) {
  state.message = text;
  state.messageKind = kind || 'info';
  state.messageUntil = state.clock + (seconds || 3.2);
}

export function currentTarget(state) {
  if (state.phase === PHASE.RINGS && state.ringIndex < state.rings.length) {
    const r = state.rings[state.ringIndex];
    return { x: r.x, y: r.y, alt: r.alt, label: 'RING ' + (state.ringIndex + 1) + ' / ' + state.rings.length };
  }
  if (state.phase === PHASE.DROP) {
    return { x: WORLD.dropZone.x, y: WORLD.dropZone.y, alt: 120, label: 'MAIL DROP — SPACE' };
  }
  if (state.phase === PHASE.RETURN) {
    return { x: WORLD.runway.x, y: WORLD.runway.y - 120, alt: 60, label: 'LAND AT HOME STRIP' };
  }
  return null;
}
