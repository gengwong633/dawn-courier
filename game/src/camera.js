// Chase camera and world-to-screen projection.
// The camera trails the plane, lags in bank and pitch, and never fights the pilot.

import { VIEW, clamp, wrapAngle } from './config.js';

export function makeCamera(state, dt) {
  const p = state.plane;
  // Lag: the camera rolls and pitches a little after the plane does.
  state.camBank += (p.bank * 0.42 - state.camBank) * Math.min(1, dt * 2.6);
  state.camPitch += (p.pitch * 0.5 - state.camPitch) * Math.min(1, dt * 2.2);
  const back = state.camera === 'cockpit' ? 0 : 46;
  const up = state.camera === 'cockpit' ? 5 : 15;
  return {
    x: p.x - Math.sin(p.heading) * back,
    y: p.y - Math.cos(p.heading) * back,
    alt: p.alt + up,
    heading: p.heading,
    roll: state.camBank,
    pitch: state.camPitch,
    shakeX: state.shake > 0 ? (Math.random() - 0.5) * state.shake * 13 : 0,
    shakeY: state.shake > 0 ? (Math.random() - 0.5) * state.shake * 11 : 0,
  };
}

// Project a world point. Returns null behind the camera.
// depth is metres ahead; scale converts metres at that depth to pixels.
export function project(cam, x, y, alt) {
  const dx = x - cam.x;
  const dy = y - cam.y;
  const sinH = Math.sin(cam.heading);
  const cosH = Math.cos(cam.heading);
  const ahead = dx * sinH + dy * cosH;
  const right = dx * cosH - dy * sinH;
  if (ahead < 4) return null;
  const focal = VIEW.focal;
  let sx = VIEW.width / 2 + (right / ahead) * focal;
  let sy = VIEW.horizon - ((alt - cam.alt) / ahead) * focal + cam.pitch * 190;
  // Roll the whole world gently against the bank.
  const cx = VIEW.width / 2, cy = VIEW.height / 2;
  const rx = sx - cx, ry = sy - cy;
  const cosR = Math.cos(-cam.roll), sinR = Math.sin(-cam.roll);
  sx = cx + rx * cosR - ry * sinR + cam.shakeX;
  sy = cy + rx * sinR + ry * cosR + cam.shakeY;
  return { x: sx, y: sy, depth: ahead, scale: focal / ahead };
}

export function bearingTo(state, tx, ty) {
  const p = state.plane;
  return wrapAngle(Math.atan2(tx - p.x, ty - p.y) - p.heading);
}

export function screenClamp(value, lo, hi) { return clamp(value, lo, hi); }
