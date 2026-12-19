// Dawn Courier — shared constants: canvas, palette, flight envelope, scoring.
// One dawn palette drives sky, sea, terrain, aircraft and instruments alike.

export const VIEW = { width: 1280, height: 720, horizon: 318, focal: 620 };

export const PALETTE = {
  skyTop: '#1d1a4d', skyMid: '#5a3a7d', skyLow: '#c65f6e', skyGlow: '#ffb35c',
  sunCore: '#fff3c9', sunHalo: 'rgba(255,179,92,0.55)',
  seaDeep: '#1c2a5e', seaMid: '#2c4478', seaGlitter: '#ffd98a',
  sand: '#e8b877', grass: '#5d7d4a', grassDark: '#43603a', cliff: '#8a5a44',
  pine: '#2e4d33', pineLit: '#4a7048', roof: '#a44a3f', roofLit: '#c96a4e',
  wall: '#f2d8a7', wallShade: '#c9a06b', brass: '#c9963c', brassLit: '#f4c96a',
  canvasWing: '#e8d9b0', canvasShade: '#b89a68', hullRed: '#9e3b32',
  ink: '#fff6e0', inkDim: 'rgba(255,246,224,0.72)', panel: 'rgba(24,18,48,0.86)',
  ringNext: '#ffd34d', ringDone: '#7ee2a0', ringLater: 'rgba(160,200,255,0.55)',
  danger: '#ff5a4d', good: '#7ee2a0', amber: '#ffb35c',
};

export const FLIGHT = {
  stallSpeed: 24,        // m/s — below this in the air the nose drops
  rotateSpeed: 30,       // m/s — runway speed needed to lift off
  cruiseSpeed: 58,       // m/s
  maxSpeed: 92,          // m/s — dive buffet above this
  maxThrottle: 1,
  climbRate: 16,         // m/s at full pitch and cruise
  sinkRate: 20,
  turnRate: 0.62,        // rad/s at full bank
  bankMax: 0.95,         // rad
  pitchMax: 0.52,        // rad of visual / climb pitch
  fuelSeconds: 300,      // full tank at cruise throttle
  ceiling: 620,          // metres — soft ceiling, climb fades out
};

export const WORLD = {
  seed: 19122026,
  runway: { x: 0, y: 0, heading: 0, length: 520, width: 46 }, // heading 0 = north (+y)
  dropZone: { x: 1450, y: 2350, radius: 190 },
  lighthouse: { x: 1180, y: 2050 },
  rings: [
    { x: 120, y: 1150, alt: 150, radius: 62 },
    { x: 760, y: 1650, alt: 190, radius: 58 },
    { x: 1350, y: 1500, alt: 230, radius: 54 },
    { x: 1750, y: 2250, alt: 200, radius: 54 },
    { x: 1150, y: 2750, alt: 165, radius: 58 },
  ],
};

export const SCORE = {
  ring: 400, ringCentreBonus: 200,
  dropMax: 1200, landingGreased: 900, landingFirm: 550, landingHard: 200,
  fuelPerPercent: 6, timeBonusMax: 600, parSeconds: 300,
};

export const DIFFICULTY = {
  calm: { label: 'CALM', windSpeed: 2.2, windDir: 0.7, gust: 0.4 },
  gusty: { label: 'GUSTY', windSpeed: 6.5, windDir: 0.7, gust: 2.6 },
};

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const wrapAngle = (a) => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};
export const dist2d = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export const headingDeg = (rad) => ((Math.round(rad * 180 / Math.PI) % 360) + 360) % 360;
export const compassName = (deg) => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8];
