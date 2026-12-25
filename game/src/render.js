// Painting Ember Vale on Canvas 2D: terrain, roads, water, buildings,
// trees, people, the cart, the golden quest route and the day/night tint.
// Everything is drawn in code — no image assets.

import { WORLD, LANDMARKS, ROADS, REGIONS, LAKE, SEA, QUESTS } from './config.js';
import { hash2 } from './world.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function shadow(ctx, x, y, rx, ry) {
  ellipse(ctx, x, y, rx, ry, 'rgba(30,45,25,0.28)');
}

export function labelPill(ctx, x, y, text, opts = {}) {
  const size = opts.size || 15;
  ctx.font = `700 ${size}px system-ui, sans-serif`;
  const w = ctx.measureText(text).width + 22;
  const h = size + 13;
  ctx.fillStyle = opts.bg || 'rgba(24,34,24,0.78)';
  roundRect(ctx, x - w / 2, y - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,235,190,0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = opts.fg || '#fff3d6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
  return w;
}

// ---- terrain -------------------------------------------------------------

function drawTerrain(ctx, view) {
  ctx.fillStyle = '#6f9e4e';
  ctx.fillRect(view.x, view.y, view.w, view.h);
  for (const r of REGIONS) {
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.scale(1, r.ry / r.rx);
    const grad = ctx.createRadialGradient(0, 0, 40, 0, 0, r.rx);
    grad.addColorStop(0, r.color);
    grad.addColorStop(0.78, r.color);
    grad.addColorStop(1, 'rgba(111,158,78,0)');
    ctx.beginPath();
    ctx.arc(0, 0, r.rx, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
  }
  // Ploughed field stripes in the south.
  ctx.save();
  ctx.globalAlpha = 0.16;
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#8a6a35' : '#d9c26a';
    ctx.fillRect(1150 + i * 130, 2020, 62, 330);
  }
  ctx.restore();
  // Ground speckle, stable per cell so it never shimmers.
  const cell = 52;
  const x0 = Math.floor(view.x / cell) * cell, y0 = Math.floor(view.y / cell) * cell;
  for (let gx = x0; gx < view.x + view.w; gx += cell) {
    for (let gy = y0; gy < view.y + view.h; gy += cell) {
      const h = hash2(gx, gy);
      if (h > 0.45) {
        ctx.fillStyle = h > 0.8 ? 'rgba(255,255,230,0.10)' : 'rgba(35,60,30,0.12)';
        ctx.beginPath();
        ctx.ellipse(gx + h * 40, gy + (h * 97 % 1) * 40, 9 + h * 14, 5 + h * 7, h * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Dune arcs in the amber east.
  ctx.strokeStyle = 'rgba(190,145,70,0.5)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 14; i++) {
    const dx = 2250 + hash2(i, 7) * 1000, dy = 180 + hash2(3, i) * 950;
    if (dx < view.x - 160 || dx > view.x + view.w + 160 || dy < view.y - 80 || dy > view.y + view.h + 80) continue;
    ctx.beginPath();
    ctx.arc(dx, dy, 60 + hash2(i, i) * 70, Math.PI * 1.08, Math.PI * 1.72);
    ctx.stroke();
  }
}

function drawRoads(ctx) {
  for (const road of ROADS) {
    for (const [width, color] of [[34, '#b99a62'], [26, '#d9bd85']]) {
      ctx.beginPath();
      road.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.beginPath();
    road.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = 'rgba(255,246,220,0.65)';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 22]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawWater(ctx, state) {
  for (const [e, deep, shallow] of [[LAKE, '#2e7fa8', '#7fc8dd'], [SEA, '#256f96', '#5fb3c9']]) {
    ellipse(ctx, e.x, e.y, e.rx + 22, e.ry + 18, '#e6d29a'); // sandy shore
    const grad = ctx.createRadialGradient(e.x - 60, e.y - 50, 40, e.x, e.y, e.rx);
    grad.addColorStop(0, shallow);
    grad.addColorStop(1, deep);
    ctx.beginPath();
    ctx.ellipse(e.x, e.y, e.rx, e.ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    // Animated sparkles.
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 26; i++) {
      const a = hash2(i, 11) * Math.PI * 2;
      const rr = 0.25 + hash2(5, i) * 0.65;
      const sx = e.x + Math.cos(a) * e.rx * rr;
      const sy = e.y + Math.sin(a) * e.ry * rr + Math.sin(state.t * 1.6 + i) * 3;
      const len = 12 + hash2(i, i) * 20;
      ctx.beginPath();
      ctx.moveTo(sx - len / 2, sy);
      ctx.quadraticCurveTo(sx, sy - 4, sx + len / 2, sy);
      ctx.stroke();
    }
  }
  // The Mirror Lake dock, where the second shard waits.
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(1340, 1562, 180, 36);
  ctx.fillStyle = '#a87c48';
  for (let i = 0; i < 9; i++) ctx.fillRect(1346 + i * 20, 1564, 15, 32);
  ctx.fillStyle = '#6e4e2a';
  for (const px of [1352, 1430, 1506]) { ctx.fillRect(px, 1554, 9, 52); }
  // Gullhaven boats bobbing at the shore.
  for (let i = 0; i < 4; i++) {
    const bx = 3060 + i * 66, by = 1830 + (i % 2) * 190 + Math.sin(state.t * 1.3 + i * 2) * 4;
    shadow(ctx, bx, by + 16, 40, 10);
    ctx.fillStyle = ['#b5533c', '#3f7d8c', '#c9a44a', '#5da85d'][i];
    ctx.beginPath();
    ctx.moveTo(bx - 42, by);
    ctx.quadraticCurveTo(bx, by + 30, bx + 42, by);
    ctx.lineTo(bx + 30, by - 12);
    ctx.lineTo(bx - 30, by - 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#6e4e2a';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(bx, by - 10); ctx.lineTo(bx, by - 62); ctx.stroke();
    ctx.fillStyle = '#fff6e0';
    ctx.beginPath();
    ctx.moveTo(bx + 3, by - 60); ctx.lineTo(bx + 34, by - 16); ctx.lineTo(bx + 3, by - 16);
    ctx.closePath(); ctx.fill();
  }
}

// ---- scenery pieces ------------------------------------------------------

function drawPine(ctx, t) {
  const { x, y, s } = t;
  shadow(ctx, x + 8 * s, y + 6 * s, 30 * s, 11 * s);
  ctx.fillStyle = '#6e4e2a';
  ctx.fillRect(x - 4 * s, y - 16 * s, 8 * s, 20 * s);
  const tiers = [[46, 0, '#2e6b3e'], [36, -34, '#35804a'], [25, -64, '#3f9455']];
  for (const [w, dy, color] of tiers) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - w * s, y + dy * s);
    ctx.lineTo(x, y + (dy - 52) * s);
    ctx.lineTo(x + w * s, y + dy * s);
    ctx.quadraticCurveTo(x, y + (dy + 14) * s, x - w * s, y + dy * s);
    ctx.fill();
  }
  if (y < 620) { // snow dusting near Frostpeak
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.moveTo(x - 13 * s, y - 92 * s);
    ctx.lineTo(x, y - 116 * s);
    ctx.lineTo(x + 13 * s, y - 92 * s);
    ctx.quadraticCurveTo(x, y - 84 * s, x - 13 * s, y - 92 * s);
    ctx.fill();
  }
}

function drawOak(ctx, t) {
  const { x, y, s, v } = t;
  shadow(ctx, x + 10 * s, y + 8 * s, 38 * s, 13 * s);
  ctx.fillStyle = '#7a5636';
  ctx.fillRect(x - 6 * s, y - 30 * s, 12 * s, 36 * s);
  const greens = ['#4d8f43', '#5da34e', '#6fb45a'];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + v * 3;
    ellipse(ctx, x + Math.cos(a) * 24 * s, y - 52 * s + Math.sin(a) * 15 * s,
      (30 - i * 2) * s, (24 - i * 2) * s, greens[i % 3]);
  }
  ellipse(ctx, x, y - 66 * s, 30 * s, 24 * s, '#79bd63');
  if (v > 0.72) { // apples
    ctx.fillStyle = '#d94f3d';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(x + (hash2(i, x) - 0.5) * 70 * s, y - 40 * s - hash2(y, i) * 44 * s, 4.4 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPalm(ctx, t, time) {
  const { x, y, s } = t;
  shadow(ctx, x + 14 * s, y + 6 * s, 34 * s, 10 * s);
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 9 * s;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 12 * s, y - 46 * s, x + 26 * s, y - 78 * s);
  ctx.stroke();
  ctx.strokeStyle = '#3f9455';
  ctx.lineWidth = 6 * s;
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + Math.sin(time * 0.8 + x) * 0.05;
    ctx.beginPath();
    ctx.moveTo(x + 26 * s, y - 78 * s);
    ctx.quadraticCurveTo(
      x + 26 * s + Math.cos(a) * 34 * s, y - 78 * s + Math.sin(a) * 18 * s - 14 * s,
      x + 26 * s + Math.cos(a) * 58 * s, y - 78 * s + Math.sin(a) * 30 * s + 8 * s);
    ctx.stroke();
  }
}

function drawCactus(ctx, t) {
  const { x, y, s } = t;
  shadow(ctx, x + 8 * s, y + 5 * s, 24 * s, 8 * s);
  ctx.fillStyle = '#4d8f5a';
  roundRect(ctx, x - 11 * s, y - 74 * s, 22 * s, 78 * s, 11 * s); ctx.fill();
  roundRect(ctx, x - 34 * s, y - 52 * s, 15 * s, 34 * s, 7 * s); ctx.fill();
  roundRect(ctx, x - 34 * s, y - 34 * s, 26 * s, 13 * s, 6 * s); ctx.fill();
  roundRect(ctx, x + 20 * s, y - 62 * s, 15 * s, 40 * s, 7 * s); ctx.fill();
  roundRect(ctx, x + 8 * s, y - 40 * s, 26 * s, 13 * s, 6 * s); ctx.fill();
  ctx.fillStyle = '#e87fa0';
  ctx.beginPath(); ctx.arc(x, y - 78 * s, 7 * s, 0, Math.PI * 2); ctx.fill();
}

function drawRock(ctx, t) {
  const { x, y, s, v } = t;
  shadow(ctx, x + 6 * s, y + 6 * s, 26 * s, 9 * s);
  ctx.fillStyle = v > 0.5 ? '#9aa0a4' : '#868e94';
  ctx.beginPath();
  ctx.moveTo(x - 28 * s, y + 6 * s);
  ctx.lineTo(x - 14 * s, y - 24 * s);
  ctx.lineTo(x + 10 * s, y - 34 * s);
  ctx.lineTo(x + 30 * s, y - 6 * s);
  ctx.lineTo(x + 22 * s, y + 8 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.moveTo(x - 14 * s, y - 24 * s);
  ctx.lineTo(x + 10 * s, y - 34 * s);
  ctx.lineTo(x + 8 * s, y - 8 * s);
  ctx.lineTo(x - 10 * s, y - 4 * s);
  ctx.closePath();
  ctx.fill();
}

function drawHouse(ctx, h, state) {
  const { x, y, w } = h;
  const wallH = h.h;
  shadow(ctx, x + 14, y + wallH * 0.42, w * 0.62, 16);
  ctx.fillStyle = '#f2e3c2';
  ctx.fillRect(x - w / 2, y - wallH / 2, w, wallH);
  ctx.fillStyle = 'rgba(160,120,70,0.35)';
  ctx.fillRect(x - w / 2, y + wallH / 2 - 10, w, 10);
  // Roof with ridge and overhang.
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 14, y - wallH / 2 + 6);
  ctx.lineTo(x, y - wallH / 2 - w * 0.46);
  ctx.lineTo(x + w / 2 + 14, y - wallH / 2 + 6);
  ctx.lineTo(x + w / 2 - 4, y - wallH / 2 + 18);
  ctx.lineTo(x - w / 2 + 4, y - wallH / 2 + 18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 14, y - wallH / 2 + 6);
  ctx.lineTo(x, y - wallH / 2 - w * 0.46);
  ctx.lineTo(x + w / 2 + 14, y - wallH / 2 + 6);
  ctx.stroke();
  // Door, windows, chimney smoke.
  ctx.fillStyle = '#7a4e2a';
  roundRect(ctx, x - 11, y + wallH / 2 - 38, 22, 38, 9); ctx.fill();
  ctx.fillStyle = state.darkness > 0.25 ? '#ffd97a' : '#9fd4e8';
  for (const dx of [-w / 3.2, w / 3.2]) {
    ctx.fillRect(x + dx - 10, y - 8, 20, 20);
    ctx.strokeStyle = '#7a4e2a'; ctx.lineWidth = 3;
    ctx.strokeRect(x + dx - 10, y - 8, 20, 20);
  }
  ctx.fillStyle = '#9a8a7a';
  ctx.fillRect(x + w * 0.26, y - wallH / 2 - w * 0.34, 16, 30);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 3; i++) {
    const puff = (state.t * 0.35 + i / 3 + hash2(x, y)) % 1;
    ctx.beginPath();
    ctx.arc(x + w * 0.26 + 8 + puff * 22, y - wallH / 2 - w * 0.34 - 8 - puff * 42, 6 + puff * 11, 0, Math.PI * 2);
    ctx.fill();
  }
  if (h.lamp) drawLamp(ctx, x + w / 2 + 16, y + wallH / 2 - 6, state);
}

export function drawLamp(ctx, x, y, state) {
  ctx.strokeStyle = '#4a3a28';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 44); ctx.stroke();
  const glow = 0.35 + state.darkness * 0.65;
  const grad = ctx.createRadialGradient(x, y - 50, 2, x, y - 50, 46);
  grad.addColorStop(0, `rgba(255,205,110,${0.75 * glow})`);
  grad.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(x, y - 50, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffdf9a';
  roundRect(ctx, x - 7, y - 58, 14, 17, 4); ctx.fill();
  ctx.strokeStyle = '#4a3a28'; ctx.lineWidth = 2;
  roundRect(ctx, x - 7, y - 58, 14, 17, 4); ctx.stroke();
}

function drawMountains(ctx, view) {
  for (let i = 0; i < 16; i++) {
    const mx = 180 + i * 92 + hash2(i, 21) * 50;
    const my = 300 + Math.sin(i * 1.7) * 90 + hash2(9, i) * 70;
    if (mx < view.x - 220 || mx > view.x + view.w + 220 || my < view.y - 260 || my > view.y + view.h + 120) continue;
    const w = 190 + hash2(i, i) * 110, h = 210 + hash2(i, 4) * 130;
    ctx.fillStyle = '#7e93a6';
    ctx.beginPath();
    ctx.moveTo(mx - w / 2, my + 60);
    ctx.lineTo(mx, my - h);
    ctx.lineTo(mx + w / 2, my + 60);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#93aabd';
    ctx.beginPath();
    ctx.moveTo(mx, my - h);
    ctx.lineTo(mx + w / 2, my + 60);
    ctx.lineTo(mx + 12, my + 60);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(mx - w * 0.17, my - h * 0.72);
    ctx.lineTo(mx, my - h);
    ctx.lineTo(mx + w * 0.17, my - h * 0.72);
    ctx.lineTo(mx + w * 0.07, my - h * 0.62);
    ctx.lineTo(mx, my - h * 0.7);
    ctx.lineTo(mx - w * 0.07, my - h * 0.62);
    ctx.closePath(); ctx.fill();
  }
}

function drawSunspire(ctx, world, state) {
  // Broken tower.
  shadow(ctx, 2640, 668, 86, 22);
  ctx.fillStyle = '#d9bd85';
  ctx.beginPath();
  ctx.moveTo(2572, 660); ctx.lineTo(2592, 420); ctx.lineTo(2628, 392);
  ctx.lineTo(2652, 440); ctx.lineTo(2670, 660);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c4a56e';
  ctx.beginPath();
  ctx.moveTo(2628, 392); ctx.lineTo(2652, 440); ctx.lineTo(2670, 660); ctx.lineTo(2636, 660);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a6f42';
  for (let i = 0; i < 5; i++) ctx.fillRect(2596 + (i % 2) * 26, 470 + i * 38, 18, 26);
  const lit = state.quest >= 5;
  if (lit) {
    const grad = ctx.createRadialGradient(2622, 400, 4, 2622, 400, 190);
    grad.addColorStop(0, 'rgba(255,225,150,0.9)');
    grad.addColorStop(1, 'rgba(255,225,150,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(2622, 400, 190, 0, Math.PI * 2); ctx.fill();
  }
  // Shrine circle of pillars with the shard altar.
  for (const p of world.pillars) {
    shadow(ctx, p.x + 6, p.y + 8, 22, 8);
    ctx.fillStyle = '#e2c892';
    const ph = p.broken ? 44 : 96;
    ctx.fillRect(p.x - 13, p.y - ph, 26, ph);
    ctx.fillStyle = '#cdb078';
    ctx.fillRect(p.x - 18, p.y - ph - 10, 36, 12);
    ctx.fillRect(p.x - 18, p.y - 8, 36, 10);
  }
  shadow(ctx, 2620, 652, 52, 14);
  ctx.fillStyle = '#b99a62';
  ctx.fillRect(2578, 612, 84, 40);
  ctx.fillStyle = '#e8d29a';
  ctx.fillRect(2568, 600, 104, 16);
  if (state.quest >= 5) drawShard(ctx, 2620, 566, state.t, 1.15);
}

export function drawShard(ctx, x, y, t, scale = 1) {
  const bob = Math.sin(t * 2.4 + x) * 7;
  const grad = ctx.createRadialGradient(x, y + bob, 2, x, y + bob, 64 * scale);
  grad.addColorStop(0, 'rgba(160,225,255,0.85)');
  grad.addColorStop(1, 'rgba(160,225,255,0)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(x, y + bob, 64 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#bfeaff';
  ctx.beginPath();
  ctx.moveTo(0, -34); ctx.lineTo(17, -4); ctx.lineTo(0, 38); ctx.lineTo(-17, -4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6fc3e8';
  ctx.beginPath();
  ctx.moveTo(0, -34); ctx.lineTo(17, -4); ctx.lineTo(0, 38);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, 38); ctx.stroke();
  ctx.restore();
  // Sparkles.
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 5; i++) {
    const a = t * 1.8 + (i / 5) * Math.PI * 2;
    const sx = x + Math.cos(a) * 40 * scale, sy = y + bob + Math.sin(a) * 26 * scale;
    ctx.beginPath(); ctx.arc(sx, sy, 3, 0, Math.PI * 2); ctx.fill();
  }
}

// ---- people and the cart -------------------------------------------------

export function drawPerson(ctx, x, y, opts) {
  const { coat, dir = 1, phase = 0, moving = false, player = false, elder = false } = opts;
  const bob = moving ? Math.abs(Math.sin(phase)) * 5 : Math.sin(phase * 0.4) * 1.2;
  shadow(ctx, x, y + 4, 19, 7);
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(dir, 1);
  // Legs.
  ctx.strokeStyle = '#4a3a52';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  const swing = moving ? Math.sin(phase) * 11 : 3;
  ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(swing, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(-swing, 0); ctx.stroke();
  // Coat / cloak.
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-13, -14);
  ctx.quadraticCurveTo(-16, -46, 0, -50);
  ctx.quadraticCurveTo(16, -46, 13, -14);
  ctx.quadraticCurveTo(0, -7, -13, -14);
  ctx.fill();
  if (player) { // map tube + satchel: the cartographer's kit
    ctx.fillStyle = '#8a6238';
    roundRect(ctx, -19, -44, 13, 22, 5); ctx.fill();
    ctx.fillStyle = '#f2e3c2';
    ctx.fillRect(-17, -48, 9, 7);
    ctx.strokeStyle = '#5d4020'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-8, -48); ctx.lineTo(12, -24); ctx.stroke();
  }
  // Arm.
  ctx.strokeStyle = coat;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(8, -42);
  ctx.lineTo(15, -26 + (moving ? Math.sin(phase) * 6 : 0));
  ctx.stroke();
  // Head, hair or hood.
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(2, -60, 12, 0, Math.PI * 2); ctx.fill();
  if (player) {
    ctx.fillStyle = '#2e7d6b';
    ctx.beginPath();
    ctx.arc(0, -62, 14, Math.PI * 0.85, Math.PI * 2.05);
    ctx.quadraticCurveTo(-16, -44, -8, -42);
    ctx.quadraticCurveTo(-4, -54, 2, -56);
    ctx.closePath(); ctx.fill();
    // Scarf fluttering behind.
    ctx.strokeStyle = '#e8a04c';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-6, -50);
    ctx.quadraticCurveTo(-24, -46 + Math.sin(phase * 1.4) * 4, -34, -38 + Math.sin(phase * 1.4 + 1) * 6);
    ctx.stroke();
  } else if (elder) {
    ctx.fillStyle = '#e8e4da';
    ctx.beginPath(); ctx.arc(-1, -64, 13, Math.PI, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(6, -52, 7, 0, Math.PI * 2); ctx.fill(); // beard
    ctx.strokeStyle = '#7a4e2a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(16, -58); ctx.lineTo(18, 0); ctx.stroke();
  } else {
    ctx.fillStyle = ['#5d4020', '#2e2a26', '#8a6238', '#b5533c'][Math.abs(Math.floor(x + y)) % 4];
    ctx.beginPath(); ctx.arc(0, -64, 12.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  }
  ctx.fillStyle = '#2e2a26';
  ctx.beginPath(); ctx.arc(8, -60, 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawCart(ctx, cart, state, withDriver) {
  const { x, y, dir, phase } = cart;
  shadow(ctx, x + dir * 10, y + 12, 96, 20);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  const bounce = Math.abs(Math.sin(phase)) * 3;
  ctx.translate(0, -bounce);
  // Horse.
  const legSwing = Math.sin(phase * 1.6) * 12;
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  for (const [lx, ph] of [[52, 0], [66, Math.PI], [92, Math.PI], [104, 0]]) {
    ctx.beginPath();
    ctx.moveTo(lx, -34);
    ctx.lineTo(lx + Math.sin(phase * 1.6 + ph) * (state.player.mounted && state.player.moving ? 13 : 2), 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#96683c';
  ellipse(ctx, 78, -48, 42, 24, '#96683c');
  ctx.beginPath(); // arched neck
  ctx.moveTo(100, -66);
  ctx.quadraticCurveTo(122, -92, 136, -90);
  ctx.quadraticCurveTo(128, -62, 118, -42);
  ctx.quadraticCurveTo(106, -46, 100, -66);
  ctx.fill();
  ctx.save(); // head with muzzle and ear
  ctx.translate(140, -84);
  ctx.rotate(0.5);
  ellipse(ctx, 0, 0, 21, 11, '#96683c');
  ellipse(ctx, 16, 3, 10, 8, '#a87c48');
  ctx.fillStyle = '#7a5230';
  ctx.beginPath();
  ctx.moveTo(-14, -8); ctx.lineTo(-9, -22); ctx.lineTo(-3, -9);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2e2a26';
  ctx.beginPath(); ctx.arc(20, 4, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#7a5230';
  ctx.beginPath(); // mane
  ctx.moveTo(102, -66); ctx.lineTo(130, -94); ctx.lineTo(122, -58); ctx.lineTo(108, -48);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); // tail
  ctx.moveTo(38, -58);
  ctx.quadraticCurveTo(22, -34, 30, -8 + Math.sin(phase * 2) * 4);
  ctx.lineTo(42, -12);
  ctx.quadraticCurveTo(42, -36, 48, -52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2e2a26';
  ctx.beginPath(); ctx.arc(136, -80, 3, 0, Math.PI * 2); ctx.fill();
  // Shafts to the cart.
  ctx.strokeStyle = '#6e4e2a';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(44, -40); ctx.lineTo(-6, -34); ctx.stroke();
  // Cart bed, canopy, cargo.
  ctx.fillStyle = '#a87c48';
  roundRect(ctx, -88, -58, 92, 34, 6); ctx.fill();
  ctx.fillStyle = '#8a6238';
  for (let i = 0; i < 4; i++) ctx.fillRect(-84 + i * 23, -56, 4, 30);
  ctx.fillStyle = '#c95d4a';
  ctx.beginPath();
  ctx.arc(-42, -58, 46, Math.PI, Math.PI * 2);
  ctx.lineTo(4, -58);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.arc(-42, -58, 46, Math.PI * 1.12, Math.PI * 1.5);
  ctx.lineTo(-42, -58);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8c87a'; // rolled maps + crates
  roundRect(ctx, -78, -70, 30, 16, 4); ctx.fill();
  ctx.fillStyle = '#7fc4b5';
  roundRect(ctx, -40, -68, 24, 14, 4); ctx.fill();
  // Wheels with spokes.
  for (const wx of [-64, -14]) {
    ctx.save();
    ctx.translate(wx, -8);
    ctx.rotate(phase * 0.9);
    ctx.strokeStyle = '#5d4020';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -19, Math.sin(a) * -19);
      ctx.lineTo(Math.cos(a) * 19, Math.sin(a) * 19);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#c9a44a';
    ctx.beginPath(); ctx.arc(wx, -8, 6, 0, Math.PI * 2); ctx.fill();
  }
  drawLamp(ctx, 8, -18, state);
  ctx.restore();
  if (withDriver) {
    drawPerson(ctx, x - dir * 34, y - 58, {
      coat: '#2e7d6b', dir, phase: state.player.phase, moving: false, player: true,
    });
  }
}

// ---- route guide ---------------------------------------------------------

export function questTarget(state) {
  const q = QUESTS[state.quest];
  return q ? { x: q.tx, y: q.ty, name: q.title } : null;
}

function drawRoute(ctx, state) {
  const target = questTarget(state);
  if (!target) return;
  const p = state.player;
  const mx = (p.x + target.x) / 2, my = (p.y + target.y) / 2 - Math.hypot(target.x - p.x, target.y - p.y) * 0.12;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,205,80,0.95)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.setLineDash([2, 20]);
  ctx.lineDashOffset = -state.t * 46;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 8);
  ctx.quadraticCurveTo(mx, my, target.x, target.y - 10);
  ctx.stroke();
  ctx.setLineDash([]);
  // Beacon pillar at the objective.
  const grad = ctx.createLinearGradient(target.x, target.y - 300, target.x, target.y);
  grad.addColorStop(0, 'rgba(255,220,120,0)');
  grad.addColorStop(1, 'rgba(255,220,120,0.5)');
  ctx.fillStyle = grad;
  ctx.fillRect(target.x - 15, target.y - 300, 30, 300);
  const bobY = target.y - 118 + Math.sin(state.t * 3) * 9;
  ctx.fillStyle = '#ffcf4d';
  ctx.save();
  ctx.translate(target.x, bobY);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-14, -14, 28, 28);
  ctx.restore();
  ctx.fillStyle = '#7a4e00';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', target.x, bobY + 1);
  ctx.restore();
}

function drawWaypoint(ctx, state) {
  const wp = state.waypoint;
  if (!wp) return;
  ctx.strokeStyle = '#7fe8ff';
  ctx.lineWidth = 3.5;
  const r = 16 + Math.sin(state.t * 5) * 4;
  ctx.beginPath(); ctx.arc(wp.x, wp.y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(wp.x, wp.y, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#7fe8ff'; ctx.fill();
}

// ---- whole scene ---------------------------------------------------------

export function drawWorld(ctx, canvas, state, world) {
  const { cam } = state;
  const view = {
    x: cam.x - canvas.width / 2 / cam.zoom,
    y: cam.y - canvas.height / 2 / cam.zoom,
    w: canvas.width / cam.zoom,
    h: canvas.height / cam.zoom,
  };
  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);

  drawTerrain(ctx, view);
  drawRoads(ctx);
  drawWater(ctx, state);
  drawMountains(ctx, view);

  const inView = (x, y, pad = 170) =>
    x > view.x - pad && x < view.x + view.w + pad && y > view.y - pad && y < view.y + view.h + pad;

  // Ground dressing.
  for (const f of world.flowers) {
    if (!inView(f.x, f.y, 30)) continue;
    ctx.fillStyle = ['#ff9db0', '#ffd97a', '#ffffff', '#c9a4ff'][Math.floor(f.v * 4)];
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(f.x + (hash2(i, f.x) - 0.5) * 22, f.y + (hash2(f.y, i) - 0.5) * 14, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(60,110,50,0.55)';
  ctx.lineWidth = 2.4;
  for (const g of world.grassTufts) {
    if (!inView(g.x, g.y, 30)) continue;
    ctx.beginPath();
    ctx.moveTo(g.x - 5, g.y);
    ctx.quadraticCurveTo(g.x - 6, g.y - 12 * g.s, g.x - 9, g.y - 16 * g.s);
    ctx.moveTo(g.x, g.y);
    ctx.quadraticCurveTo(g.x, g.y - 14 * g.s, g.x + 2, g.y - 19 * g.s);
    ctx.moveTo(g.x + 5, g.y);
    ctx.quadraticCurveTo(g.x + 7, g.y - 11 * g.s, g.x + 10, g.y - 15 * g.s);
    ctx.stroke();
  }

  // Collectibles.
  for (const c of world.coins) {
    if (c.taken || !inView(c.x, c.y, 60)) continue;
    const bob = Math.sin(state.t * 3 + c.x) * 4;
    shadow(ctx, c.x, c.y + 8, 13, 5);
    ctx.fillStyle = '#ffcf4d';
    ctx.beginPath(); ctx.arc(c.x, c.y - 14 + bob, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c9920e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(c.x, c.y - 14 + bob, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#c9920e';
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('✦', c.x, c.y - 13 + bob);
  }
  for (const herb of world.herbs) {
    if (herb.taken || !inView(herb.x, herb.y, 60)) continue;
    ctx.fillStyle = '#3fae6a';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ellipse(ctx, herb.x + Math.cos(a) * 9, herb.y - 8 + Math.sin(a) * 5, 9, 5, '#3fae6a');
    }
    ctx.fillStyle = '#b8ffd0';
    ctx.beginPath(); ctx.arc(herb.x, herb.y - 10, 5, 0, Math.PI * 2); ctx.fill();
  }

  drawWaypoint(ctx, state);

  // Y-sorted standing things so the world has depth.
  const standing = [];
  for (const t of world.pines) if (inView(t.x, t.y)) standing.push({ y: t.y, draw: () => drawPine(ctx, t) });
  for (const t of world.oaks) if (inView(t.x, t.y)) standing.push({ y: t.y, draw: () => drawOak(ctx, t) });
  for (const t of world.palms) if (inView(t.x, t.y)) standing.push({ y: t.y, draw: () => drawPalm(ctx, t, state.t) });
  for (const t of world.cacti) if (inView(t.x, t.y)) standing.push({ y: t.y, draw: () => drawCactus(ctx, t) });
  for (const t of world.rocks) if (inView(t.x, t.y)) standing.push({ y: t.y, draw: () => drawRock(ctx, t) });
  for (const h of world.houses) if (inView(h.x, h.y, 240)) standing.push({ y: h.y + 30, draw: () => drawHouse(ctx, h, state) });
  if (inView(2620, 640, 420)) standing.push({ y: 700, draw: () => drawSunspire(ctx, world, state) });
  for (const v of world.villagers) {
    if (inView(v.x, v.y)) standing.push({ y: v.y, draw: () => drawPerson(ctx, v.x, v.y, v) });
  }
  standing.push({
    y: world.elder.y,
    draw: () => {
      drawPerson(ctx, world.elder.x, world.elder.y, { ...world.elder, elder: true, phase: state.t });
      labelPill(ctx, world.elder.x, world.elder.y - 96, 'Elder Mara', { size: 14 });
    },
  });
  // Shard pedestals for the three collection stages.
  const shardSpots = [[980, 960], [1460, 1580], [760, 470]];
  shardSpots.forEach(([sx, sy], i) => {
    if (state.quest > i + 1 || !inView(sx, sy, 260)) return;
    standing.push({
      y: sy + 20,
      draw: () => {
        shadow(ctx, sx, sy + 16, 40, 12);
        ctx.fillStyle = '#8a94a0';
        ctx.fillRect(sx - 26, sy - 6, 52, 24);
        ctx.fillStyle = '#aab4c0';
        ctx.fillRect(sx - 32, sy - 16, 64, 13);
        drawShard(ctx, sx, sy - 58, state.t, 1);
      },
    });
  });
  // Prayer flags at Frostpeak.
  if (inView(760, 470, 380)) {
    standing.push({
      y: 520,
      draw: () => {
        ctx.strokeStyle = '#6e4e2a'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(640, 540); ctx.lineTo(640, 420); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(880, 540); ctx.lineTo(880, 420); ctx.stroke();
        ctx.strokeStyle = 'rgba(90,70,50,0.8)'; ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(640, 424);
        ctx.quadraticCurveTo(760, 478, 880, 424);
        ctx.stroke();
        const flagColors = ['#4a7dc9', '#ffffff', '#d94f3d', '#5da85d', '#ffcf4d'];
        for (let i = 0; i < 12; i++) {
          const fx = 652 + i * 19;
          const fy = 428 + Math.sin((i / 11) * Math.PI) * 26 + Math.sin(state.t * 4 + i) * 2;
          ctx.fillStyle = flagColors[i % 5];
          ctx.fillRect(fx, fy, 15, 19);
        }
      },
    });
  }
  // Festival lanterns strung over the village green (always pretty).
  if (inView(560, 1780, 520)) {
    standing.push({
      y: 2050,
      draw: () => {
        for (const [x1, y1, x2, y2] of [[360, 1660, 760, 1660], [380, 1900, 740, 1900]]) {
          ctx.strokeStyle = 'rgba(90,70,50,0.75)'; ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.quadraticCurveTo((x1 + x2) / 2, y1 + 70, x2, y2);
          ctx.stroke();
          for (let i = 0; i < 11; i++) {
            const u = (i + 0.5) / 11;
            const lx = x1 + (x2 - x1) * u;
            const ly = y1 + Math.sin(u * Math.PI) * 52 + 8;
            const colors = ['#ff9d5c', '#ffd97a', '#ff7f9d', '#7fe8c9'];
            const glow = 0.4 + state.darkness * 0.6;
            const grad = ctx.createRadialGradient(lx, ly, 2, lx, ly, 34);
            grad.addColorStop(0, `rgba(255,205,110,${0.55 * glow})`);
            grad.addColorStop(1, 'rgba(255,205,110,0)');
            ctx.fillStyle = grad;
            ctx.beginPath(); ctx.arc(lx, ly, 34, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = colors[i % 4];
            ellipse(ctx, lx, ly, 10, 13, colors[i % 4]);
          }
        }
      },
    });
  }

  const p = state.player;
  standing.push({
    y: state.cart.y + 14,
    draw: () => drawCart(ctx, state.cart, state, p.mounted),
  });
  if (!p.mounted) {
    standing.push({
      y: p.y,
      draw: () => drawPerson(ctx, p.x, p.y, {
        coat: '#2e7d6b', dir: p.dir, phase: p.phase, moving: p.moving, player: true,
      }),
    });
  }
  standing.sort((a, b) => a.y - b.y);
  for (const s of standing) s.draw();
  // The golden route floats over the canopy so it can always be followed.
  drawRoute(ctx, state);

  // Landmark nameplates when close enough to read.
  for (const l of LANDMARKS) {
    if (Math.hypot(p.x - l.x, p.y - l.y) < 760 && inView(l.x, l.y - 190, 80)) {
      labelPill(ctx, l.x, l.y - 196, `${l.icon}  ${l.name}`, { size: 17 });
    }
  }

  // Particles (pickup sparkles, shrine light).
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.restore();

  // Day / dusk / night tint over the world, under the HUD.
  if (state.darkness > 0.02) {
    ctx.fillStyle = `rgba(12,18,52,${state.darkness * 0.52})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  if (state.dusk > 0.02) {
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, `rgba(255,140,70,${state.dusk * 0.2})`);
    grad.addColorStop(1, `rgba(255,90,90,${state.dusk * 0.1})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  // Rain.
  if (state.rain > 0.03) {
    ctx.strokeStyle = `rgba(190,220,255,${state.rain * 0.55})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const rx = (hash2(i, 31) * canvas.width + state.t * 260) % canvas.width;
      const ry = (hash2(17, i) * canvas.height + state.t * 720) % canvas.height;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 17);
    }
    ctx.stroke();
  }
  // Soft vignette.
  const vg = ctx.createRadialGradient(
    canvas.width / 2, canvas.height / 2, canvas.height * 0.42,
    canvas.width / 2, canvas.height / 2, canvas.height * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(10,20,12,0.34)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

export { WORLD };
