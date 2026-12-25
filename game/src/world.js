// Procedural dressing of Ember Vale: trees, rocks, flowers, houses,
// collectibles and villagers, all placed by a seeded generator so the
// world is the same on every load. Also owns collision queries.

import { WORLD, LANDMARKS, LAKE, SEA, NPC_LINES } from './config.js';

// Small deterministic PRNG (mulberry32) — same Vale every visit.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Stable per-point hash for ground speckle that never flickers.
export function hash2(x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const inEllipse = (x, y, e, pad = 0) =>
  ((x - e.x) / (e.rx + pad)) ** 2 + ((y - e.y) / (e.ry + pad)) ** 2 < 1;

export const inLake = (x, y, pad = 0) => inEllipse(x, y, LAKE, pad);
export const inSea = (x, y, pad = 0) => inEllipse(x, y, SEA, pad);

function scatter(rng, count, accept) {
  const out = [];
  let guard = count * 30;
  while (out.length < count && guard-- > 0) {
    const x = 60 + rng() * (WORLD.w - 120);
    const y = 60 + rng() * (WORLD.h - 120);
    if (accept(x, y)) out.push({ x, y, s: 0.75 + rng() * 0.7, v: rng() });
  }
  return out;
}

const nearLandmark = (x, y, pad) =>
  LANDMARKS.some((l) => Math.hypot(x - l.x, y - l.y) < pad);

export function buildWorld() {
  const rng = makeRng(20261224);

  // Pines crowd the north-west, round trees dot the meadows, palms the shore.
  const pines = scatter(rng, 370, (x, y) =>
    x < 1750 && y < 1500 && !inLake(x, y, 30) && !nearLandmark(x, y, 175));
  const oaks = scatter(rng, 195, (x, y) =>
    y > 800 && x < 2600 && !(x > 2050 && y < 1250) &&
    !inLake(x, y, 30) && !inSea(x, y, 10) && !nearLandmark(x, y, 205));
  const palms = scatter(rng, 46, (x, y) =>
    x > 2450 && y > 1500 && !inSea(x, y, 6) && !nearLandmark(x, y, 120));
  const cacti = scatter(rng, 60, (x, y) =>
    x > 2150 && y < 1150 && !nearLandmark(x, y, 150));
  const rocks = scatter(rng, 170, (x, y) => !inLake(x, y, 10) && !inSea(x, y, 0));
  const flowers = scatter(rng, 520, (x, y) =>
    y > 650 && x < 2500 && !inLake(x, y, 8) && !inSea(x, y, 0));
  const grassTufts = scatter(rng, 700, (x, y) =>
    !inLake(x, y, 4) && !inSea(x, y, 0) && !(x > 2100 && y < 1200) && y > 560);

  // Houses ring the village, camp, port; ruins and shrines stand alone.
  const houses = [];
  const houseRing = (cx, cy, n, radius, roof) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rng() * 0.5;
      houses.push({
        x: cx + Math.cos(a) * radius * (0.8 + rng() * 0.45),
        y: cy + Math.sin(a) * radius * (0.62 + rng() * 0.4),
        w: 74 + rng() * 40, h: 58 + rng() * 26, roof,
        flip: rng() > 0.5, lamp: rng() > 0.35,
      });
    }
  };
  houseRing(560, 1780, 9, 215, '#b5533c');
  houseRing(980, 1020, 5, 165, '#7a5230');
  houseRing(2880, 1980, 7, 200, '#3f7d8c');
  houseRing(1460, 1330, 3, 110, '#8c6a3f'); // lake cabins

  const pillars = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    pillars.push({ x: 2620 + Math.cos(a) * 150, y: 680 + Math.sin(a) * 108, broken: i % 3 === 0 });
  }

  // Ember coins reward leaving the road; herbs restore stamina.
  const coins = scatter(rng, 42, (x, y) => !inLake(x, y, 16) && !inSea(x, y, 4))
    .map((c) => ({ ...c, taken: false }));
  const herbs = scatter(rng, 18, (x, y) => !inLake(x, y, 16) && y > 600)
    .map((c) => ({ ...c, taken: false }));

  const villagerSpots = [
    [470, 1720], [650, 1850], [540, 1900], [700, 1700], [420, 1840],
    [920, 980], [1040, 1080], [2820, 1920], [2950, 2050], [1500, 1400],
  ];
  const coatColors = ['#c95d4a', '#4a7dc9', '#5da85d', '#c9a44a', '#8a5dc9', '#4ab5a8'];
  const villagers = villagerSpots.map(([x, y], i) => ({
    x, y, homeX: x, homeY: y, tx: x, ty: y, wait: rng() * 3,
    coat: coatColors[i % coatColors.length],
    line: NPC_LINES[i % NPC_LINES.length], phase: rng() * 6.28, dir: 1,
  }));

  const elder = { x: 560, y: 1700, coat: '#7a3f8c', name: 'Elder Mara' };

  // Round colliders: houses, pillars, the tower, big rocks.
  const colliders = [
    ...houses.map((h) => ({ x: h.x, y: h.y, r: h.w * 0.42 })),
    ...pillars.map((p) => ({ x: p.x, y: p.y, r: 20 })),
    { x: 2620, y: 600, r: 62 },
    ...rocks.filter((r) => r.s > 1.25).map((r) => ({ x: r.x, y: r.y, r: 22 * r.s })),
  ];

  return { pines, oaks, palms, cacti, rocks, flowers, grassTufts, houses, pillars, coins, herbs, villagers, elder, colliders };
}

// Push a moving circle out of water, colliders and the world edge.
export function resolveCollisions(world, body, radius) {
  body.x = Math.max(40, Math.min(WORLD.w - 40, body.x));
  body.y = Math.max(40, Math.min(WORLD.h - 40, body.y));
  for (const e of [LAKE, SEA]) {
    if (inEllipse(body.x, body.y, e, -radius * 0.4)) {
      // Dock exception: the lake's west pier is walkable.
      const onDock = e === LAKE && body.x > 1330 && body.x < 1520 && Math.abs(body.y - 1580) < 34;
      if (!onDock) {
        const dx = (body.x - e.x) / e.rx, dy = (body.y - e.y) / e.ry;
        const d = Math.hypot(dx, dy) || 0.001;
        body.x = e.x + (dx / d) * (e.rx + radius * 0.4);
        body.y = e.y + (dy / d) * (e.ry + radius * 0.4);
      }
    }
  }
  for (const c of world.colliders) {
    const dx = body.x - c.x, dy = body.y - c.y;
    const d = Math.hypot(dx, dy), min = c.r + radius;
    if (d > 0.01 && d < min) {
      body.x = c.x + (dx / d) * min;
      body.y = c.y + (dy / d) * min;
    }
  }
}

export function updateVillagers(world, dt, t) {
  for (const v of world.villagers) {
    v.wait -= dt;
    const dx = v.tx - v.x, dy = v.ty - v.y;
    const d = Math.hypot(dx, dy);
    if (d < 6) {
      if (v.wait <= 0) {
        v.tx = v.homeX + (hash2(v.homeX, Math.floor(t)) - 0.5) * 260;
        v.ty = v.homeY + (hash2(Math.floor(t), v.homeY) - 0.5) * 180;
        v.wait = 2 + hash2(v.x, v.y) * 4;
      }
    } else {
      v.x += (dx / d) * 42 * dt;
      v.y += (dy / d) * 42 * dt;
      v.dir = dx >= 0 ? 1 : -1;
      v.phase += dt * 7;
    }
  }
}
