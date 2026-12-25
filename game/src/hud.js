// Heads-up display: quest panel, minimap, compass, bottom bar,
// the full parchment map, title screen and the festival ending.

import { WORLD, LANDMARKS, ROADS, LAKE, SEA, QUESTS } from './config.js';
import { roundRect, labelPill, questTarget } from './render.js';

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(22,32,24,${alpha})`;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,150,0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

export function drawQuestPanel(ctx, state) {
  const q = QUESTS[state.quest];
  panel(ctx, 18, 18, 372, q ? 142 : 92);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffcf4d';
  ctx.font = '900 13px system-ui, sans-serif';
  ctx.fillText(q ? `✦ QUEST ${state.quest + 1} OF ${QUESTS.length}` : '✦ THE VALE IS LIT', 36, 44);
  ctx.fillStyle = '#fff6e0';
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText(q ? q.title : 'Cartographer of Ember Vale', 36, 72);
  ctx.fillStyle = '#e8e0c8';
  ctx.font = '500 15px system-ui, sans-serif';
  if (q) {
    wrapText(ctx, q.text, 36, 96, 338, 19);
    const target = questTarget(state);
    const dist = Math.round(Math.hypot(target.x - state.player.x, target.y - state.player.y) / 10);
    ctx.fillStyle = '#ffd97a';
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillText(`◆ ${dist} m  ·  follow the golden route`, 36, 146);
  } else {
    ctx.fillText('Free-roam the Vale, or press R to play again.', 36, 96);
  }
}

// Shared mini/full map painter. `rect` is where the world is fitted.
function paintMap(ctx, state, rect, detailed) {
  const sx = rect.w / WORLD.w, sy = rect.h / WORLD.h;
  const px = (x) => rect.x + x * sx;
  const py = (y) => rect.y + y * sy;
  ctx.save();
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, detailed ? 18 : 12);
  ctx.clip();
  ctx.fillStyle = detailed ? '#e9dcb4' : '#7fae56';
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  const blobs = [
    [950, 950, 780, 700, detailed ? '#b9cf9a' : '#5d9450'],
    [760, 420, 760, 520, detailed ? '#f4f8fa' : '#cfe0e8'],
    [2680, 650, 820, 640, detailed ? '#ecd29a' : '#e3c07a'],
    [2950, 2050, 700, 560, detailed ? '#f0dfae' : '#e8d49a'],
  ];
  for (const [x, y, rx, ry, color] of blobs) {
    ctx.beginPath();
    ctx.ellipse(px(x), py(y), rx * sx, ry * sy, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  for (const e of [LAKE, SEA]) {
    ctx.beginPath();
    ctx.ellipse(px(e.x), py(e.y), e.rx * sx, e.ry * sy, 0, 0, Math.PI * 2);
    ctx.fillStyle = detailed ? '#8fc6d8' : '#4fa8c9';
    ctx.fill();
  }
  // Roads.
  ctx.strokeStyle = detailed ? '#a87c48' : 'rgba(255,246,220,0.85)';
  ctx.lineWidth = detailed ? 3.4 : 2.2;
  ctx.lineJoin = 'round';
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([x, y], i) => (i ? ctx.lineTo(px(x), py(y)) : ctx.moveTo(px(x), py(y))));
    ctx.stroke();
  }
  // Golden quest route on the map too.
  const target = questTarget(state);
  if (target) {
    ctx.strokeStyle = '#e8a00c';
    ctx.lineWidth = detailed ? 4 : 3;
    ctx.setLineDash([2, detailed ? 12 : 8]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px(state.player.x), py(state.player.y));
    ctx.quadraticCurveTo(
      px((state.player.x + target.x) / 2), py((state.player.y + target.y) / 2 - 160),
      px(target.x), py(target.y));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (state.waypoint) {
    ctx.fillStyle = '#1b8fb5';
    ctx.beginPath();
    ctx.arc(px(state.waypoint.x), py(state.waypoint.y), detailed ? 7 : 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Landmarks.
  for (const l of LANDMARKS) {
    const found = state.discovered.has(l.id);
    ctx.beginPath();
    ctx.arc(px(l.x), py(l.y), detailed ? 13 : 9, 0, Math.PI * 2);
    ctx.fillStyle = found ? '#fff6e0' : 'rgba(255,246,224,0.55)';
    ctx.fill();
    ctx.strokeStyle = '#7a5a30';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#4a3a20';
    ctx.font = `900 ${detailed ? 15 : 11}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(found ? l.icon : '?', px(l.x), py(l.y) + 1);
    if (detailed) {
      ctx.font = '700 16px Georgia, serif';
      ctx.fillStyle = '#4a3a20';
      ctx.fillText(found ? l.name : 'Undiscovered', px(l.x), py(l.y) + 30);
    }
  }
  // Quest star on top of the landmark medallions.
  if (target) {
    ctx.fillStyle = '#e8a00c';
    ctx.strokeStyle = '#fff6e0';
    ctx.lineWidth = 2;
    ctx.font = `900 ${detailed ? 30 : 21}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText('★', px(target.x) + (detailed ? 16 : 11), py(target.y) - (detailed ? 16 : 11));
    ctx.fillText('★', px(target.x) + (detailed ? 16 : 11), py(target.y) - (detailed ? 16 : 11));
  }
  if (detailed) {
    // Parchment texture: forest dots, snow peaks, dune ticks, compass rose.
    ctx.fillStyle = 'rgba(90,130,70,0.5)';
    for (let i = 0; i < 90; i++) {
      const fx = 420 + ((i * 137) % 1150), fy = 420 + ((i * 211) % 950);
      ctx.beginPath(); ctx.arc(px(fx), py(fy), 3.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(120,145,165,0.75)';
    for (let i = 0; i < 8; i++) {
      const mx = px(300 + i * 125), my = py(300 + (i % 3) * 60);
      ctx.beginPath();
      ctx.moveTo(mx - 17, my + 14); ctx.lineTo(mx, my - 20); ctx.lineTo(mx + 17, my + 14);
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(180,135,60,0.65)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 10; i++) {
      const dx = px(2280 + (i * 173) % 950), dy = py(260 + (i * 149) % 800);
      ctx.beginPath(); ctx.arc(dx, dy, 15, Math.PI * 1.1, Math.PI * 1.7); ctx.stroke();
    }
    const roseX = rect.x + rect.w - 64, roseY = rect.y + 64;
    ctx.fillStyle = '#7a5a30';
    ctx.font = '900 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', roseX, roseY - 30);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(roseX + Math.cos(a) * 24, roseY + Math.sin(a) * 24);
      ctx.lineTo(roseX + Math.cos(a + 0.42) * 8, roseY + Math.sin(a + 0.42) * 8);
      ctx.lineTo(roseX + Math.cos(a - 0.42) * 8, roseY + Math.sin(a - 0.42) * 8);
      ctx.closePath(); ctx.fill();
    }
  }
  // Player arrow.
  const p = state.player;
  ctx.save();
  ctx.translate(px(p.x), py(p.y));
  ctx.rotate(Math.atan2(p.vy || -1, p.vx || 0) + Math.PI / 2);
  ctx.fillStyle = '#d94f3d';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, detailed ? -13 : -10);
  ctx.lineTo(detailed ? 9 : 7, detailed ? 10 : 8);
  ctx.lineTo(0, detailed ? 5 : 4);
  ctx.lineTo(detailed ? -9 : -7, detailed ? 10 : 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = detailed ? '#7a5a30' : 'rgba(255,220,150,0.65)';
  ctx.lineWidth = detailed ? 3 : 2;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, detailed ? 18 : 12);
  ctx.stroke();
}

export function minimapRect(canvas) {
  return { x: canvas.width - 262, y: 18, w: 244, h: 180 };
}

export function drawMinimap(ctx, canvas, state) {
  const rect = minimapRect(canvas);
  panel(ctx, rect.x - 8, rect.y - 8, rect.w + 16, rect.h + 42, 0.75);
  paintMap(ctx, state, rect, false);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const clock = dayClock(state.day);
  ctx.fillText(`✦ EMBER VALE  ${clock.icon} ${clock.label}${state.rain > 0.2 ? ' · rain' : ''}`, rect.x + 2, rect.y + rect.h + 17);
  ctx.textAlign = 'right';
  ctx.fillText('M — map', rect.x + rect.w - 2, rect.y + rect.h + 17);
}

export function dayClock(day) {
  if (day < 0.22 || day > 0.86) return { icon: '🌙', label: 'Night' };
  if (day < 0.34) return { icon: '🌅', label: 'Morning' };
  if (day < 0.62) return { icon: '☀️', label: 'Midday' };
  if (day < 0.78) return { icon: '🌇', label: 'Dusk' };
  return { icon: '🌆', label: 'Evening' };
}

export function drawCompass(ctx, canvas, state) {
  const cx = canvas.width / 2;
  panel(ctx, cx - 150, 18, 300, 38, 0.62);
  const target = questTarget(state);
  ctx.textBaseline = 'middle';
  ctx.font = '800 15px system-ui, sans-serif';
  const dirs = [['W', -118], ['NW', -72], ['N', 0], ['NE', 72], ['E', 118]];
  for (const [label, dx] of dirs) {
    ctx.fillStyle = label === 'N' ? '#ffcf4d' : '#e8e0c8';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx + dx, 38);
  }
  if (target) {
    const ang = Math.atan2(target.x - state.player.x, -(target.y - state.player.y));
    const dx = Math.max(-132, Math.min(132, Math.sin(ang) * 132));
    ctx.fillStyle = '#ffcf4d';
    ctx.beginPath();
    ctx.moveTo(cx + dx, 28);
    ctx.lineTo(cx + dx - 7, 46);
    ctx.lineTo(cx + dx + 7, 46);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawBottomBar(ctx, canvas, state) {
  const w = Math.min(880, canvas.width - 36);
  const x = (canvas.width - w) / 2, y = canvas.height - 58;
  panel(ctx, x, y, w, 42, 0.78);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = '#fff3d6';
  const mode = state.player.mounted ? '🐴 Riding the cart' : '🚶 On foot';
  ctx.fillText(
    `${mode}   ✦ Shards ${state.shards}/3   🪙 ${state.coins}   Places ${state.discovered.size}/${LANDMARKS.length}`,
    x + 18, y + 22);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#d8cfae';
  ctx.font = '600 13.5px system-ui, sans-serif';
  ctx.fillText('WASD move · Shift run · E talk/ride · F whistle · M map', x + w - 16, y + 22);
  // Stamina.
  if (!state.player.mounted && state.player.stamina < 0.99) {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, x + 18, y - 14, 150, 8, 4); ctx.fill();
    ctx.fillStyle = '#7fe8a8';
    roundRect(ctx, x + 18, y - 14, 150 * state.player.stamina, 8, 4); ctx.fill();
  }
}

export function drawBannerAndToast(ctx, canvas, state) {
  if (state.banner && state.t < state.banner.until) {
    const remain = state.banner.until - state.t;
    const age = state.t - (state.banner.born ?? state.t);
    ctx.globalAlpha = Math.max(0, Math.min(1, remain / 0.6, age / 0.35));
    labelPill(ctx, canvas.width / 2, 108, state.banner.text, { size: 24, bg: 'rgba(24,34,24,0.85)' });
    if (state.banner.sub) {
      ctx.fillStyle = '#fff3d6';
      ctx.font = '600 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.banner.sub, canvas.width / 2, 146);
    }
    ctx.globalAlpha = 1;
  }
  if (state.toast && state.t < state.toast.until) {
    panel(ctx, canvas.width / 2 - 330, canvas.height - 132, 660, 52, 0.88);
    ctx.fillStyle = '#fff6e0';
    ctx.font = '600 16.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    wrapTextCentered(ctx, state.toast.text, canvas.width / 2, canvas.height - 106, 620, 20);
  }
  if (state.prompt) {
    labelPill(ctx, canvas.width / 2, canvas.height - 168, state.prompt, { size: 17, bg: 'rgba(90,60,10,0.9)' });
  }
}

function wrapTextCentered(ctx, text, cx, cy, maxWidth, lineHeight) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l, cx, cy + (i - (lines.length - 1) / 2) * lineHeight));
}

export function bigMapRect(canvas) {
  const w = Math.min(980, canvas.width - 80);
  const h = Math.min(660, canvas.height - 110);
  return { x: (canvas.width - w) / 2, y: (canvas.height - h) / 2 + 18, w, h };
}

export function drawBigMap(ctx, canvas, state) {
  ctx.fillStyle = 'rgba(10,16,12,0.62)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const rect = bigMapRect(canvas);
  panel(ctx, rect.x - 18, rect.y - 62, rect.w + 36, rect.h + 104, 0.94);
  ctx.fillStyle = '#ffcf4d';
  ctx.font = '700 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('✦  Map of Ember Vale  ✦', canvas.width / 2, rect.y - 32);
  paintMap(ctx, state, rect, true);
  ctx.fillStyle = '#e8e0c8';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText('★ quest target · golden route · click a place to set a waypoint · M or Esc to close',
    canvas.width / 2, rect.y + rect.h + 24);
}

export function drawTitle(ctx, canvas, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, 'rgba(14,26,20,0.42)');
  grad.addColorStop(0.55, 'rgba(14,26,20,0.18)');
  grad.addColorStop(1, 'rgba(14,26,20,0.66)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const cx = canvas.width / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd97a';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText('✦  AN OPEN-WORLD CARTOGRAPHER\'S TALE  ✦', cx, canvas.height * 0.2);
  ctx.font = '700 84px Georgia, serif';
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillText('EMBER VALE', cx + 3, canvas.height * 0.2 + 63);
  ctx.fillStyle = '#fff6e0';
  ctx.fillText('EMBER VALE', cx, canvas.height * 0.2 + 60);
  ctx.font = 'italic 600 27px Georgia, serif';
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText('The Cartographer\'s Road', cx, canvas.height * 0.2 + 112);
  ctx.font = '500 18px system-ui, sans-serif';
  ctx.fillStyle = '#f4ecd4';
  ctx.fillText('Cross pine forest, mirror lake, snowfields and amber dunes — on foot or by cart.', cx, canvas.height * 0.2 + 152);
  ctx.fillText('Gather the three fallen Star Shards and relight the Sunspire.', cx, canvas.height * 0.2 + 180);
  const pulse = 1 + Math.sin(state.t * 3.2) * 0.03;
  ctx.save();
  ctx.translate(cx, canvas.height * 0.78);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e8a04c';
  roundRect(ctx, -190, -34, 380, 68, 34);
  ctx.fill();
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#3a2408';
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.fillText('▶  BEGIN THE JOURNEY', 0, 2);
  ctx.restore();
  ctx.fillStyle = '#e8e0c8';
  ctx.font = '600 15.5px system-ui, sans-serif';
  ctx.fillText('WASD / arrows move · Shift run · E talk & ride the cart · F whistle · mouse click waypoint · wheel zoom · M map',
    cx, canvas.height * 0.78 + 66);
}

export function drawWin(ctx, canvas, state) {
  ctx.fillStyle = 'rgba(16,22,34,0.55)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const cx = canvas.width / 2, cy = canvas.height / 2;
  panel(ctx, cx - 360, cy - 210, 720, 420, 0.92);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '64px system-ui, sans-serif';
  ctx.fillText('🏮', cx, cy - 138);
  ctx.fillStyle = '#ffd97a';
  ctx.font = '700 46px Georgia, serif';
  ctx.fillText('The Vale Is Lit Again', cx, cy - 66);
  ctx.fillStyle = '#f4ecd4';
  ctx.font = '500 19px system-ui, sans-serif';
  ctx.fillText('Three shards home, the Sunspire shining,', cx, cy - 16);
  ctx.fillText('and every lantern in Ember Village answering.', cx, cy + 12);
  const mins = Math.floor(state.elapsed / 60);
  const secs = Math.floor(state.elapsed % 60).toString().padStart(2, '0');
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillStyle = '#fff6e0';
  ctx.fillText(`Journey ${mins}:${secs}   ·   🪙 ${state.coins} coins   ·   ✦ ${state.discovered.size} of ${LANDMARKS.length} places found`, cx, cy + 66);
  ctx.fillStyle = '#e8a04c';
  roundRect(ctx, cx - 170, cy + 104, 340, 58, 29);
  ctx.fill();
  ctx.fillStyle = '#3a2408';
  ctx.font = '900 21px system-ui, sans-serif';
  ctx.fillText('↻  JOURNEY AGAIN  (R)', cx, cy + 134);
}
