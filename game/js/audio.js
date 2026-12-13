// Reel Dawn — procedural WebAudio: water, cast, splash, bite, reel and
// the little fanfare when a catch lands. No audio files, all oscillators
// and filtered noise, created lazily on the first user gesture.

let ctx = null;
let master = null;
let muted = false;
let ambienceNodes = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  startAmbience();
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.55;
  return muted;
}
export const isMuted = () => muted;

function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

// Gentle lapping water: looped noise through a slow-breathing lowpass.
function startAmbience() {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(3);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  const gain = ctx.createGain(); gain.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 160;
  lfo.connect(lfoGain); lfoGain.connect(filter.frequency);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(); lfo.start();
  ambienceNodes = { src, lfo };
}

function tone(freq, { type = 'sine', dur = 0.18, vol = 0.2, slideTo = null, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function splashNoise({ dur = 0.35, vol = 0.25, freq = 1400, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(dur + 0.1);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.Q.value = 0.8;
  filter.frequency.setValueAtTime(freq, t0);
  filter.frequency.exponentialRampToValueAtTime(freq * 0.35, t0 + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(t0); src.stop(t0 + dur + 0.1);
}

export const sfx = {
  castCharge() { tone(220, { type: 'triangle', dur: 0.1, vol: 0.06, slideTo: 330 }); },
  castWhoosh() { splashNoise({ dur: 0.4, vol: 0.12, freq: 900 }); },
  plop() { tone(340, { dur: 0.16, vol: 0.22, slideTo: 90 }); splashNoise({ dur: 0.22, vol: 0.14, freq: 1800 }); },
  nibble() { tone(880, { type: 'triangle', dur: 0.07, vol: 0.1 }); tone(1174, { type: 'triangle', dur: 0.07, vol: 0.08, delay: 0.09 }); },
  bite() { tone(1318, { type: 'square', dur: 0.12, vol: 0.12 }); tone(1760, { type: 'square', dur: 0.16, vol: 0.12, delay: 0.1 }); splashNoise({ dur: 0.3, vol: 0.2, freq: 2200 }); },
  hookSet() { tone(523, { type: 'triangle', dur: 0.14, vol: 0.2, slideTo: 784 }); },
  reelTick() { tone(1900 + Math.random() * 500, { type: 'square', dur: 0.03, vol: 0.035 }); },
  surge() { splashNoise({ dur: 0.5, vol: 0.28, freq: 1100 }); tone(196, { type: 'sawtooth', dur: 0.3, vol: 0.05, slideTo: 147 }); },
  snap() { tone(2400, { type: 'sawtooth', dur: 0.09, vol: 0.16, slideTo: 300 }); splashNoise({ dur: 0.4, vol: 0.2, freq: 700, delay: 0.05 }); },
  escape() { tone(392, { type: 'triangle', dur: 0.35, vol: 0.14, slideTo: 196 }); },
  coin() { tone(1568, { type: 'square', dur: 0.08, vol: 0.07 }); tone(2093, { type: 'square', dur: 0.14, vol: 0.07, delay: 0.07 }); },
  buy() { sfx.coin(); tone(1046, { type: 'triangle', dur: 0.2, vol: 0.14, delay: 0.05 }); },
  denied() { tone(220, { type: 'square', dur: 0.16, vol: 0.08 }); tone(185, { type: 'square', dur: 0.2, vol: 0.08, delay: 0.13 }); },
  fanfare(rarity) {
    const base = rarity === 'legendary' ? [523, 659, 784, 1046, 1318]
      : rarity === 'epic' ? [523, 659, 784, 1046]
      : rarity === 'rare' ? [523, 659, 784] : [523, 659];
    base.forEach((f, i) => tone(f, { type: 'triangle', dur: 0.34, vol: 0.18, delay: i * 0.11 }));
    splashNoise({ dur: 0.45, vol: 0.18, freq: 1500 });
  },
};
