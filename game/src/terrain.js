// The dawn harbour: seeded islands, pine clusters, harbour town, lighthouse rock.
// Pure data plus ground-height queries; drawing lives in render-terrain.js.

import { WORLD } from './config.js';
import { makeRng } from './random.js';

// Island blobs are rings of points around a centre, each with a peak height.
// The home island is flattened where the runway and town sit.
function islandBlob(rng, cx, cy, radius, peak, flatten) {
  const points = [];
  const steps = 26;
  const wobble = [];
  for (let i = 0; i < steps; i++) wobble.push(rng.range(0.72, 1.18));
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const smooth = (wobble[(i + steps - 1) % steps] + wobble[i] * 2 + wobble[(i + 1) % steps]) / 4;
    points.push({ x: cx + Math.cos(a) * radius * smooth, y: cy + Math.sin(a) * radius * smooth * 0.82 });
  }
  return { cx, cy, radius, peak, points, flatten: flatten || 0 };
}

export function buildTerrain() {
  const rng = makeRng(WORLD.seed);
  const islands = [
    islandBlob(rng, 0, 120, 760, 34, 0.92),        // home island: runway + town
    islandBlob(rng, 980, 1180, 520, 88, 0),        // pine island under ring 2
    islandBlob(rng, 1620, 1900, 560, 110, 0),      // high island, rings 3-4
    islandBlob(rng, 1180, 2080, 300, 42, 0.35),    // lighthouse rock
    islandBlob(rng, 420, 2680, 620, 76, 0),        // far island past ring 5
    islandBlob(rng, -1150, 1500, 680, 96, 0),      // western headland
    islandBlob(rng, -700, -950, 720, 64, 0),       // behind home, for the turn home
    islandBlob(rng, 2300, 700, 760, 120, 0),       // eastern cliffs
    islandBlob(rng, 2400, 3100, 820, 90, 0),
    islandBlob(rng, -1500, 3300, 900, 130, 0),
  ];

  const pines = [];
  for (const isl of islands) {
    const count = Math.floor(isl.radius / 7);
    for (let i = 0; i < count; i++) {
      const a = rng.next() * Math.PI * 2;
      const r = Math.sqrt(rng.next()) * isl.radius * 0.78;
      const x = isl.cx + Math.cos(a) * r;
      const y = isl.cy + Math.sin(a) * r * 0.82;
      if (Math.abs(x) < 90 && y > -420 && y < 460) continue;      // keep runway clear
      if (Math.hypot(x - 330, y - 60) < 300) continue;            // keep town clear
      pines.push({ x, y, h: rng.range(16, 30), lean: rng.range(-0.06, 0.06) });
    }
  }

  // Harbour town east of the runway: warm walls, red roofs, lit windows.
  const houses = [];
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 7; col++) {
      if (rng.chance(0.18)) continue;
      houses.push({
        x: 210 + col * 62 + rng.range(-10, 10),
        y: -190 + row * 92 + rng.range(-14, 14),
        w: rng.range(30, 46), d: rng.range(30, 44), h: rng.range(16, 34),
        roof: rng.pick(['#a44a3f', '#c96a4e', '#8a4038', '#b85c46']),
        seed: rng.int(1, 99999),
      });
    }
  }
  // A second hamlet by the lighthouse drop zone.
  for (let i = 0; i < 16; i++) {
    houses.push({
      x: WORLD.dropZone.x + rng.range(-260, 260),
      y: WORLD.dropZone.y + rng.range(-230, 230),
      w: rng.range(28, 42), d: rng.range(28, 40), h: rng.range(14, 28),
      roof: rng.pick(['#a44a3f', '#c96a4e', '#b85c46']),
      seed: rng.int(1, 99999),
    });
  }

  const boats = [];
  for (let i = 0; i < 14; i++) {
    boats.push({
      x: rng.range(-900, 2100), y: rng.range(-500, 3000),
      heading: rng.next() * Math.PI * 2, bob: rng.next() * Math.PI * 2,
    });
  }

  return { islands, pines, houses, boats };
}

// Smooth island height at a point; 0 over open sea. Used for collisions and shadow.
export function groundHeight(terrain, x, y) {
  let best = 0;
  for (const isl of terrain.islands) {
    const dx = (x - isl.cx) / isl.radius;
    const dy = (y - isl.cy) / (isl.radius * 0.82);
    const d2 = dx * dx + dy * dy;
    if (d2 >= 1) continue;
    const dome = Math.pow(1 - d2, 1.35);
    let h = isl.peak * dome;
    if (isl.flatten) h *= 1 - isl.flatten * Math.min(1, dome * 2.2);
    if (h > best) best = h;
  }
  // Runway strip itself is dead flat.
  if (Math.abs(x - WORLD.runway.x) < 70 && Math.abs(y - WORLD.runway.y) < 330) return 2;
  return best;
}

export function overRunway(x, y) {
  return Math.abs(x - WORLD.runway.x) <= WORLD.runway.width / 2 + 6 &&
         Math.abs(y - WORLD.runway.y) <= WORLD.runway.length / 2;
}
