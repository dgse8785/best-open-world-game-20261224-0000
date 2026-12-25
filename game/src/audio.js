// Synthesised sound: soft wind, footsteps, cart wheels, chimes and a
// little pentatonic pluck melody. No audio files, all WebAudio.

let ctx = null;
let master = null;
let melodyTimer = 0;
const SCALE = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3];
let noteIndex = 2;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startWind();
  } catch { ctx = null; }
}

function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, filterFreq) {
  if (!ctx) return;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(master);
  src.start();
}

function startWind() {
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
    data[i] = last * 3;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 480;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 180;
  lfo.connect(lfoGain).connect(filter.frequency);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  lfo.start();
}

export const sfx = {
  step: () => noiseBurst(0.07, 0.05, 700),
  wheel: () => noiseBurst(0.1, 0.04, 420),
  coin: () => { tone(1318, 0.16, 'sine', 0.12); tone(1760, 0.22, 'sine', 0.1, null, 0.06); },
  herb: () => tone(660, 0.25, 'triangle', 0.12, 990),
  shard: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, 'sine', 0.14, null, i * 0.11)),
  quest: () => { tone(392, 0.3, 'triangle', 0.14); tone(587, 0.45, 'triangle', 0.14, null, 0.14); },
  discover: () => { tone(440, 0.35, 'triangle', 0.12); tone(880, 0.5, 'sine', 0.1, null, 0.16); },
  mount: () => tone(330, 0.18, 'triangle', 0.12, 440),
  whistle: () => tone(1560, 0.28, 'sine', 0.1, 2090),
  win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.7, 'triangle', 0.15, null, i * 0.16)),
  talk: () => tone(520 + Math.random() * 120, 0.09, 'square', 0.03),
};

// Gentle wandering plucks while exploring; silent on the title screen.
export function updateMusic(dt, playing) {
  if (!ctx || !playing) return;
  melodyTimer -= dt;
  if (melodyTimer <= 0) {
    melodyTimer = 1.6 + Math.random() * 2.4;
    noteIndex = Math.max(0, Math.min(SCALE.length - 1, noteIndex + (Math.random() > 0.5 ? 1 : -1) * (Math.random() > 0.8 ? 2 : 1)));
    tone(SCALE[noteIndex], 1.1, 'triangle', 0.045);
    if (Math.random() > 0.72) tone(SCALE[noteIndex] / 2, 1.6, 'sine', 0.04);
  }
}
