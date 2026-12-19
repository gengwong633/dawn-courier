// Dawn Courier entry point: wires input, flight, missions, audio and drawing.
// One requestAnimationFrame loop; fixed-step simulation under a variable render.

import { newSortie, SCREEN } from './state.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stepFlight } from './flight-model.js';
import { stepMissions } from './missions.js';
import { makeCamera } from './camera.js';
import { drawSky } from './render-sky.js';
import { drawTerrain } from './render-terrain.js';
import { drawRings, drawParcelAndDust } from './render-rings.js';
import { drawPlane, drawPlaneShadow } from './render-plane.js';
import { drawInstruments } from './instruments.js';
import { drawHud } from './hud.js';
import { drawTitle, drawPause, drawDebrief, drawLost } from './screens.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
if (!ctx) document.getElementById('fallback').style.display = 'flex';

const input = createInput(canvas);
const audio = createAudio();
let state = newSortie('calm');
let difficulty = 'calm';

// Screenshot staging: #shot1..#shot4 pose a real sortie and freeze the clock.
const shotName = (location.hash || '').replace('#', '');
const staged = applyShot(state, shotName);

function restart() {
  const muted = state.muted;
  state = newSortie(difficulty);
  state.muted = muted;
  state.screen = SCREEN.FLYING;
}

let last = performance.now();
let accumulator = 0;
const STEP = 1 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const snap = input.snapshot();

  if (snap.anyKey) audio.unlock();
  if (snap.mute) { state.muted = !state.muted; audio.setMuted(state.muted); }
  if (snap.calm && state.screen === SCREEN.TITLE) { difficulty = 'calm'; state.difficulty = 'calm'; }
  if (snap.gusty && state.screen === SCREEN.TITLE) { difficulty = 'gusty'; state.difficulty = 'gusty'; }

  if (!staged) {
    if (state.screen === SCREEN.TITLE && snap.start) {
      audio.unlock();
      restart();
    } else if ((state.screen === SCREEN.DEBRIEF || state.screen === SCREEN.LOST) &&
               (snap.restart || snap.start)) {
      restart();
    } else if (snap.restart && state.screen !== SCREEN.TITLE) {
      restart();
    } else if (snap.pause && state.screen === SCREEN.FLYING) {
      state.screen = SCREEN.PAUSED;
    } else if (snap.pause && state.screen === SCREEN.PAUSED) {
      state.screen = SCREEN.FLYING;
    }
    if (snap.camera) state.camera = state.camera === 'chase' ? 'cockpit' : 'chase';

    if (state.screen === SCREEN.FLYING) {
      accumulator += dt;
      let first = true;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        state.clock += STEP;
        state.time += STEP;
        const stepInput = first ? snap : { ...snap, drop: false, wheel: 0 };
        first = false;
        const events = [...stepFlight(state, stepInput, STEP),
                        ...stepMissions(state, stepInput, STEP)];
        for (const event of events) audio.play(event);
        if (state.screen !== SCREEN.FLYING) break;
      }
    } else {
      state.clock += dt;
    }
    state.shake = Math.max(0, state.shake - dt * 1.7);
    state.flash = Math.max(0, state.flash - dt * 1.6);
  }

  audio.update(state.plane.throttle, state.plane.speed,
    state.screen === SCREEN.FLYING && !state.muted);

  const cam = makeCamera(state, staged ? 0 : dt);
  if (staged) { state.camBank = state.plane.bank * 0.42; state.camPitch = state.plane.pitch * 0.5; }
  drawSky(ctx, state, cam);
  drawTerrain(ctx, state, cam);
  drawRings(ctx, state, cam);
  drawParcelAndDust(ctx, state, cam, staged ? 0 : dt);
  drawPlaneShadow(ctx, state, cam);
  drawPlane(ctx, state);

  if (state.flash > 0) {
    ctx.fillStyle = 'rgba(255,60,40,' + (state.flash * 0.32).toFixed(2) + ')';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  if (state.screen === SCREEN.TITLE) drawTitle(ctx, state);
  else if (state.screen === SCREEN.DEBRIEF) drawDebrief(ctx, state);
  else if (state.screen === SCREEN.LOST) drawLost(ctx, state);
  else {
    drawHud(ctx, state);
    drawInstruments(ctx, state);
    if (state.screen === SCREEN.PAUSED) drawPause(ctx, state);
  }
}

requestAnimationFrame(frame);
