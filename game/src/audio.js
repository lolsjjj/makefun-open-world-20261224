// Author: lolsjjj
// Lanternfall Vale — synthesized WebAudio: a soft vale theme (pentatonic pads
// and plucks that darken at night), plus footsteps, chimes, combat and shrine
// sounds. No audio files, no network.

let ctx = null;
let master = null;
let musicTimer = null;
let step = 0;
let nightMode = false;
let muted = false;

const DAY_SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
const NIGHT_SCALE = [220.0, 261.63, 311.13, 349.23, 392.0, 440.0, 523.25];
const CHORDS_DAY = [[130.81, 196.0, 261.63], [174.61, 261.63, 349.23], [196.0, 293.66, 392.0], [146.83, 220.0, 293.66]];
const CHORDS_NIGHT = [[110.0, 164.81, 220.0], [130.81, 196.0, 261.63], [98.0, 146.83, 196.0], [87.31, 130.81, 174.61]];

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startMusic();
}

export function setNightAudio(night) { nightMode = night; }
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freq, dur, { type = 'sine', gain = 0.12, attack = 0.02, slide = 0, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gain = 0.08, freq = 800) {
  if (!ctx || muted) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start();
}

function startMusic() {
  if (musicTimer) return;
  const tick = () => {
    if (!ctx) return;
    const chords = nightMode ? CHORDS_NIGHT : CHORDS_DAY;
    const scale = nightMode ? NIGHT_SCALE : DAY_SCALE;
    const bar = Math.floor(step / 8) % chords.length;
    if (step % 8 === 0) {
      for (const f of chords[bar]) tone(f, 4.6, { type: 'triangle', gain: 0.045, attack: 0.8 });
    }
    // Sparse plucked melody, deterministic-ish wandering.
    if (step % 2 === 0 && Math.random() < 0.72) {
      const note = scale[Math.floor(Math.random() * scale.length)];
      tone(note, 1.4, { type: 'sine', gain: 0.055, attack: 0.01 });
      tone(note * 2, 0.7, { type: 'sine', gain: 0.014, attack: 0.01 });
    }
    if (nightMode && step % 16 === 8) tone(1567.98, 2.2, { gain: 0.02, attack: 0.4 }); // distant bell
    step++;
    musicTimer = setTimeout(tick, nightMode ? 620 : 540);
  };
  tick();
}

export const sfx = {
  step() { noiseBurst(0.07, 0.025, 420 + Math.random() * 160); },
  pickup() { tone(880, 0.35, { gain: 0.07 }); tone(1318.5, 0.5, { gain: 0.05, delay: 0.07 }); },
  mote() { tone(1046.5, 0.6, { gain: 0.06 }); tone(1568, 0.8, { gain: 0.04, delay: 0.09 }); },
  swing() { noiseBurst(0.14, 0.06, 1600); },
  hit() { noiseBurst(0.12, 0.1, 500); tone(160, 0.18, { type: 'square', gain: 0.04, slide: -70 }); },
  hurt() { tone(220, 0.25, { type: 'sawtooth', gain: 0.05, slide: -90 }); },
  beastDie() { tone(392, 0.7, { type: 'triangle', gain: 0.07, slide: -260 }); noiseBurst(0.3, 0.05, 700); },
  talk() { tone(659.25, 0.18, { gain: 0.04 }); tone(783.99, 0.22, { gain: 0.035, delay: 0.08 }); },
  quest() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.7, { gain: 0.06, delay: i * 0.11 })); },
  shrine() { [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 1.6, { type: 'triangle', gain: 0.07, delay: i * 0.16, attack: 0.05 })); },
  beacon() { [261.63, 392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, 2.6, { type: 'triangle', gain: 0.08, delay: i * 0.22, attack: 0.06 })); },
  craft() { tone(740, 0.15, { type: 'square', gain: 0.03 }); tone(1108.7, 0.4, { gain: 0.05, delay: 0.1 }); },
  coin() { tone(1568, 0.16, { gain: 0.045 }); tone(2093, 0.3, { gain: 0.035, delay: 0.06 }); },
  level() { [440, 554.37, 659.25, 880].forEach((f, i) => tone(f, 0.9, { gain: 0.06, delay: i * 0.12 })); },
  cart() { noiseBurst(0.2, 0.05, 900); tone(330, 0.3, { type: 'triangle', gain: 0.04, slide: 120 }); },
  travel() { tone(523.25, 1.1, { type: 'sine', gain: 0.06, slide: 523 }); },
  ui() { tone(987.77, 0.1, { gain: 0.03 }); },
  thunder() { noiseBurst(0.9, 0.12, 140); },
  rain() { noiseBurst(0.5, 0.02, 2400); },
};
