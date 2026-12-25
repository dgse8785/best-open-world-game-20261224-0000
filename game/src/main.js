// Ember Vale — game state, movement, quests and the main loop.
// Cross the open world on foot or by cart, gather the three Star
// Shards, relight the Sunspire and come home for the festival.

import { WORLD, LANDMARKS, QUESTS } from './config.js';
import { buildWorld, resolveCollisions, updateVillagers } from './world.js';
import { drawWorld, questTarget } from './render.js';
import {
  drawQuestPanel, drawMinimap, drawCompass, drawBottomBar,
  drawBannerAndToast, drawBigMap, drawTitle, drawWin, bigMapRect,
} from './hud.js';
import { initInput, moveVector, isDown, wasPressed, mouse, endFrameInput } from './input.js';
import { initAudio, sfx, updateMusic } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

let world;
let state;

function freshState() {
  return {
    mode: 'title',
    t: 0,
    elapsed: 0,
    day: 0.36, // morning
    darkness: 0,
    dusk: 0,
    rain: 0,
    player: {
      x: 560, y: 1830, vx: 0, vy: -1, dir: 1, phase: 0,
      moving: false, mounted: false, stamina: 1,
    },
    cart: { x: 665, y: 1845, dir: -1, phase: 0 },
    cam: { x: 560, y: 1780, zoom: 1 },
    quest: 0,
    shards: 0,
    coins: 0,
    discovered: new Set(['village']),
    banner: null,
    toast: null,
    prompt: null,
    mapOpen: false,
    waypoint: null,
    particles: [],
    stepTimer: 0,
    talkCooldown: 0,
  };
}

function reset() {
  world = buildWorld();
  state = freshState();
}

function banner(text, sub = '', seconds = 3.4) {
  state.banner = { text, sub, born: state.t - 1, until: state.t + seconds };
}

function toast(text, seconds = 4.2) {
  state.toast = { text, until: state.t + seconds };
}

function burst(x, y, color, n = 22, speed = 130) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 55,
      r: 2.4 + Math.random() * 3.6, color,
      life: 0.9 + Math.random() * 0.7, maxLife: 1.4,
    });
  }
}

function completeQuest() {
  const q = QUESTS[state.quest];
  if (!q) return;
  if (state.quest >= 1 && state.quest <= 3) {
    state.shards += 1;
    sfx.shard();
    burst(q.tx, q.ty - 60, '#aee6ff', 34, 170);
  } else if (state.quest === 4) {
    sfx.win();
    burst(2620, 420, '#ffd97a', 60, 240);
    burst(2620, 640, '#ff9d5c', 40, 180);
  } else {
    sfx.quest();
  }
  toast(q.done, 5.2);
  state.quest += 1;
  const next = QUESTS[state.quest];
  if (next) {
    banner(`✦ ${next.title}`, next.text, 3.8);
  } else {
    state.mode = 'win';
    sfx.win();
    for (let i = 0; i < 5; i++) {
      burst(360 + i * 100, 1700 + (i % 2) * 130, ['#ffd97a', '#ff9d5c', '#7fe8c9'][i % 3], 30, 200);
    }
  }
}

function nearestInteractable() {
  const p = state.player;
  const spots = [];
  if (state.quest === 0) spots.push({ kind: 'elder', x: world.elder.x, y: world.elder.y, label: 'E — Talk to Elder Mara' });
  else spots.push({ kind: 'elder', x: world.elder.x, y: world.elder.y, label: 'E — Talk to Elder Mara' });
  if (!p.mounted) spots.push({ kind: 'cart', x: state.cart.x, y: state.cart.y, label: 'E — Ride the cart 🐴' });
  else spots.push({ kind: 'cart', x: p.x, y: p.y, label: 'E — Step down from the cart' });
  for (const v of world.villagers) spots.push({ kind: 'villager', x: v.x, y: v.y, label: 'E — Chat', villager: v });
  let best = null;
  for (const s of spots) {
    const d = Math.hypot(s.x - p.x, s.y - p.y);
    // The cart wins ties so E reliably mounts; Mara wins only for her quest.
    const weight = s.kind === 'cart' ? 0.5
      : s.kind === 'elder' ? (state.quest === 0 ? 0.5 : 1.5) : 1.2;
    const score = d * weight;
    if (d < 104 && (!best || score < best.score)) best = { ...s, d, score };
  }
  return best;
}

function handleInteract() {
  const spot = nearestInteractable();
  if (!spot) return;
  if (spot.kind === 'cart') {
    state.player.mounted = !state.player.mounted;
    if (state.player.mounted) {
      state.player.x = state.cart.x;
      state.player.y = state.cart.y;
      toast('You climb aboard. The cart is twice as fast — hold Shift to gallop!');
    } else {
      state.player.x = state.cart.x + 30;
      state.player.y = state.cart.y + 46;
      toast('You step down. Whistle with F and the cart will find you.');
    }
    sfx.mount();
  } else if (spot.kind === 'elder') {
    if (state.quest === 0) completeQuest();
    else {
      sfx.talk();
      const q = QUESTS[state.quest];
      toast(q ? `Mara: "The road remembers you. Next: ${q.title.toLowerCase()}."` : 'Mara: "Cartographer of the Vale. It suits you."');
    }
  } else if (spot.kind === 'villager') {
    sfx.talk();
    toast(`“${spot.villager.line}”`);
  }
}

function screenToWorld(sx, sy) {
  return {
    x: state.cam.x + (sx - canvas.width / 2) / state.cam.zoom,
    y: state.cam.y + (sy - canvas.height / 2) / state.cam.zoom,
  };
}

function handleClick() {
  if (state.mode === 'title') { startJourney(); return; }
  if (state.mode === 'win') { reset(); state.mode = 'play'; banner('✦ The Elder\'s Request', QUESTS[0].text); return; }
  if (state.mapOpen) {
    const rect = bigMapRect(canvas);
    if (mouse.x >= rect.x && mouse.x <= rect.x + rect.w && mouse.y >= rect.y && mouse.y <= rect.y + rect.h) {
      const wx = ((mouse.x - rect.x) / rect.w) * WORLD.w;
      const wy = ((mouse.y - rect.y) / rect.h) * WORLD.h;
      state.waypoint = { x: wx, y: wy };
      const near = LANDMARKS.find((l) => Math.hypot(l.x - wx, l.y - wy) < 260);
      toast(near ? `Waypoint set: ${near.name}` : 'Waypoint set. Follow the blue marker.');
      sfx.coin();
    }
    return;
  }
  const w = screenToWorld(mouse.x, mouse.y);
  state.waypoint = { x: Math.max(40, Math.min(WORLD.w - 40, w.x)), y: Math.max(40, Math.min(WORLD.h - 40, w.y)) };
}

function startJourney() {
  state.mode = 'play';
  banner('✦ Ember Village', 'Speak with Elder Mara — follow the golden route', 3.6);
  sfx.quest();
}

function update(dt) {
  state.t += dt;
  // Day cycle: a full day in about four minutes.
  state.day = (state.day + dt / 240) % 1;
  const sun = Math.sin((state.day - 0.25) * Math.PI * 2);
  state.darkness = Math.max(0, Math.min(1, -sun * 1.5 + 0.12));
  state.dusk = Math.max(0, 1 - Math.abs(sun) * 3.2) * (state.day > 0.5 ? 1 : 0.55);
  // Passing rain showers.
  const rainTarget = (Math.sin(state.t / 47) > 0.72 && state.mode === 'play') ? 1 : 0;
  state.rain += (rainTarget - state.rain) * Math.min(1, dt * 0.5);

  updateVillagers(world, dt, state.t);
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 190 * dt;
    pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);

  if (state.mode !== 'play') {
    // Title / win: slow cinematic drift over the village.
    state.cam.x = 560 + Math.sin(state.t * 0.11) * 130;
    state.cam.y = 1760 + Math.cos(state.t * 0.09) * 70;
    state.cam.zoom += (0.92 - state.cam.zoom) * dt;
    if (wasPressed('enter', ' ', 'e')) {
      if (state.mode === 'title') startJourney();
      else { reset(); state.mode = 'play'; }
    }
    if (mouse.clicked) handleClick();
    return;
  }

  state.elapsed += dt;
  if (wasPressed('m')) state.mapOpen = !state.mapOpen;
  if (wasPressed('escape')) state.mapOpen = false;
  if (wasPressed('r')) { reset(); state.mode = 'play'; banner('✦ A New Journey', QUESTS[0].text); return; }
  if (mouse.clicked) handleClick();
  if (mouse.wheel) {
    state.cam.zoom = Math.max(0.55, Math.min(1.7, state.cam.zoom - mouse.wheel * 0.12));
  }
  if (wasPressed('e')) handleInteract();
  if (wasPressed('f') && !state.player.mounted) {
    state.cart.x = state.player.x + 70;
    state.cart.y = state.player.y + 26;
    state.cart.dir = state.player.dir;
    sfx.whistle();
    toast('You whistle — hooves answer. The cart rolls up beside you.');
  }

  // Movement: keys win; otherwise walk toward a clicked waypoint.
  const p = state.player;
  let mv = moveVector();
  if (mv.x === 0 && mv.y === 0 && state.waypoint && !state.mapOpen) {
    const dx = state.waypoint.x - p.x, dy = state.waypoint.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 26) state.waypoint = null;
    else mv = { x: dx / d, y: dy / d };
  } else if (mv.x !== 0 || mv.y !== 0) {
    state.waypoint = null;
  }
  const running = isDown('shift');
  let speed;
  if (p.mounted) speed = running ? 560 : 400;
  else if (running && p.stamina > 0.02) { speed = 315; p.stamina = Math.max(0, p.stamina - dt * 0.32); }
  else { speed = 198; p.stamina = Math.min(1, p.stamina + dt * 0.22); }

  p.moving = (mv.x !== 0 || mv.y !== 0) && !state.mapOpen;
  if (p.moving) {
    p.x += mv.x * speed * dt;
    p.y += mv.y * speed * dt;
    p.vx = mv.x; p.vy = mv.y;
    if (mv.x !== 0) p.dir = mv.x > 0 ? 1 : -1;
    p.phase += dt * (p.mounted ? 9 : running ? 13 : 10);
    resolveCollisions(world, p, p.mounted ? 34 : 17);
    state.stepTimer -= dt;
    if (state.stepTimer <= 0) {
      state.stepTimer = p.mounted ? 0.34 : running ? 0.26 : 0.36;
      if (p.mounted) sfx.wheel(); else sfx.step();
    }
  }
  if (p.mounted) {
    state.cart.x = p.x;
    state.cart.y = p.y;
    state.cart.dir = p.dir;
    state.cart.phase = p.phase;
  }

  // Camera follows with a look-ahead toward travel.
  const lookX = p.x + (p.vx || 0) * 90;
  const lookY = p.y + (p.vy || 0) * 60;
  state.cam.x += (lookX - state.cam.x) * Math.min(1, dt * 4.2);
  state.cam.y += (lookY - state.cam.y) * Math.min(1, dt * 4.2);
  const halfW = canvas.width / 2 / state.cam.zoom;
  const halfH = canvas.height / 2 / state.cam.zoom;
  state.cam.x = Math.max(halfW * 0.55, Math.min(WORLD.w - halfW * 0.55, state.cam.x));
  state.cam.y = Math.max(halfH * 0.55, Math.min(WORLD.h - halfH * 0.55, state.cam.y));

  // Discovery.
  for (const l of LANDMARKS) {
    if (!state.discovered.has(l.id) && Math.hypot(p.x - l.x, p.y - l.y) < l.r) {
      state.discovered.add(l.id);
      banner(`✦ Discovered — ${l.name}`, l.blurb, 3.6);
      sfx.discover();
      burst(p.x, p.y - 50, '#ffd97a', 18, 110);
    }
  }

  // Pickups.
  for (const c of world.coins) {
    if (!c.taken && Math.hypot(p.x - c.x, p.y - c.y) < 44) {
      c.taken = true;
      state.coins += 1;
      sfx.coin();
      burst(c.x, c.y - 16, '#ffcf4d', 10, 80);
    }
  }
  for (const herb of world.herbs) {
    if (!herb.taken && Math.hypot(p.x - herb.x, herb.y - herb.y) < 44) {
      herb.taken = true;
      p.stamina = 1;
      sfx.herb();
      toast('Sweet herb — stamina restored.');
      burst(herb.x, herb.y - 14, '#7fe8a8', 12, 80);
    }
  }

  // Quest arrival (elder stage needs the E talk instead).
  const target = questTarget(state);
  if (target && state.quest > 0 && Math.hypot(p.x - target.x, p.y - target.y) < 78) {
    completeQuest();
  }

  const spot = nearestInteractable();
  state.prompt = spot && state.quest !== 0 || (spot && spot.kind === 'elder') ? spot.label : (spot ? spot.label : null);
  updateMusic(dt, true);
}

function draw() {
  drawWorld(ctx, canvas, state, world);
  if (state.mode === 'title') {
    drawTitle(ctx, canvas, state);
    return;
  }
  drawQuestPanel(ctx, state);
  drawMinimap(ctx, canvas, state);
  drawCompass(ctx, canvas, state);
  drawBottomBar(ctx, canvas, state);
  drawBannerAndToast(ctx, canvas, state);
  if (state.mapOpen) drawBigMap(ctx, canvas, state);
  if (state.mode === 'win') drawWin(ctx, canvas, state);
}

// Deterministic scenes for screenshots: ?shot=1..4 poses the world.
function applyShot(n) {
  state.mode = 'play';
  if (n === 1) { // Village morning, elder quest, cart beside you.
    state.quest = 1; state.day = 0.38;
    state.player.x = 470; state.player.y = 1885; state.player.dir = 1;
    state.cart.x = 735; state.cart.y = 1815; state.cart.dir = -1;
    state.cam.x = 600; state.cam.y = 1760; state.cam.zoom = 1;
    banner('✦ Shard of the Pines', 'Follow the golden route north to Pinewatch Camp', 60);
  } else if (n === 2) { // Riding the cart along Mirror Lake at midday.
    state.quest = 2; state.shards = 1; state.day = 0.5; state.coins = 7;
    state.discovered = new Set(['village', 'pinewatch', 'lake']);
    state.player.mounted = true;
    state.player.x = 1240; state.player.y = 1500; state.player.dir = 1; state.player.moving = true;
    state.player.vx = 1; state.player.vy = 0.2;
    state.cart.x = 1240; state.cart.y = 1500; state.cart.dir = 1;
    state.cam.x = 1330; state.cam.y = 1520; state.cam.zoom = 1;
    banner('✦ Discovered — Mirror Lake', 'Still water that keeps the sky.', 60);
  } else if (n === 3) { // The parchment map, mid-journey.
    state.quest = 3; state.shards = 2; state.day = 0.44; state.coins = 13;
    state.discovered = new Set(['village', 'pinewatch', 'lake']);
    state.player.x = 1450; state.player.y = 1200;
    state.cart.x = 1520; state.cart.y = 1230;
    state.cam.x = 1450; state.cam.y = 1200;
    state.mapOpen = true;
  } else if (n === 4) { // Sunspire at dusk, shards in hand.
    state.quest = 4; state.shards = 3; state.day = 0.74; state.coins = 19;
    state.discovered = new Set(['village', 'pinewatch', 'lake', 'frostpeak', 'sunspire']);
    state.player.x = 2620; state.player.y = 875; state.player.dir = 1;
    state.cart.x = 2405; state.cart.y = 905; state.cart.dir = 1;
    state.cam.x = 2555; state.cam.y = 715; state.cam.zoom = 1;
    banner('✦ The Sunspire Rite', 'Set the three shards in the shrine', 60);
  }
  const sun = Math.sin((state.day - 0.25) * Math.PI * 2);
  state.darkness = Math.max(0, Math.min(1, -sun * 1.5 + 0.12));
  state.dusk = Math.max(0, 1 - Math.abs(sun) * 3.2) * (state.day > 0.5 ? 1 : 0.55);
}

reset();
const shotParam = new URLSearchParams(location.search).get('shot');
if (shotParam) applyShot(Number(shotParam));

initInput(canvas, initAudio);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotParam) update(dt);
  else state.t += dt; // keep water, flags and beacons alive in shot scenes
  draw();
  endFrameInput();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
