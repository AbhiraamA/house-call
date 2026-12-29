// Sound, all synthesized. Nothing plays until the first tap or key press.
let ac = null, out = null, bed = null, on = true, mood = 0, wave = 0, nextShout = 0, nextDrum = 0;

function noiseLoop(seconds) {
  const n = Math.ceil(ac.sampleRate * seconds), b = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }
  return b;
}
function setup(given) {
  if (ac && !given) return;
  ac = given ?? new (window.AudioContext || window.webkitAudioContext)();
  out = ac.createGain();
  out.gain.value = on ? 0.6 : 0;
  const limit = ac.createDynamicsCompressor();
  out.connect(limit).connect(ac.destination);
  // Thousands of people: noise shaped by the bands a voice makes
  const src = ac.createBufferSource();
  src.buffer = noiseLoop(4); src.loop = true;
  bed = ac.createGain(); bed.gain.value = 0;
  for (const [f, q, v] of [[320, 0.7, 0.7], [620, 1.1, 1], [1150, 1.2, 0.7], [2500, 1.4, 0.22]]) {
    const band = ac.createBiquadFilter(), g = ac.createGain();
    band.type = 'bandpass'; band.frequency.value = f; band.Q.value = q; g.gain.value = v;
    src.connect(band).connect(g).connect(bed);
  }
  bed.connect(out);
  src.start();
}
function tone(type, from, to, time, volume = 0.3, wait = 0) {
  const o = ac.createOscillator(), g = ac.createGain(), at = ac.currentTime + wait;
  o.type = type;
  o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + time);
  g.gain.setValueAtTime(volume, at); g.gain.exponentialRampToValueAtTime(0.001, at + time);
  o.connect(g).connect(out); o.start(at); o.stop(at + time);
}
let grit = null;
function noise(time, volume, cut, wait = 0, type = 'lowpass') {
  grit ??= noiseLoop(1);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), at = ac.currentTime + wait;
  s.buffer = grit; s.loop = true; f.type = type; f.frequency.value = cut;
  g.gain.setValueAtTime(volume, at); g.gain.exponentialRampToValueAtTime(0.001, at + time);
  s.connect(f).connect(g).connect(out); s.start(at, Math.random() * 0.5); s.stop(at + time);
}
// One fan: a voice sliding up and down through an "oh" or "ay"
function shout(volume, wait = 0, long = 1) {
  const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner?.();
  const at = ac.currentTime + wait, base = 130 + Math.random() * 230, time = (0.22 + Math.random() * 0.4) * long;
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(base, at); o.frequency.linearRampToValueAtTime(base * (1.25 + Math.random() * 0.5), at + time * 0.35); o.frequency.linearRampToValueAtTime(base * 0.9, at + time);
  f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(500 + Math.random() * 300, at); f.frequency.linearRampToValueAtTime(900 + Math.random() * 700, at + time * 0.5);
  g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(volume, at + time * 0.25); g.gain.linearRampToValueAtTime(0.0001, at + time);
  o.connect(f).connect(g);
  if (p) { p.pan.value = Math.random() * 1.8 - 0.9; g.connect(p).connect(out); } else g.connect(out);
  o.start(at); o.stop(at + time);
}
// The whole place reacts
function roar(size, time) {
  wave = Math.max(wave, size);
  for (let i = 0; i < size * 26; i++) shout(0.05 + Math.random() * 0.07, Math.random() * time * 0.7, 1.4);
  for (let i = 0; i < size * 40; i++) noise(0.03, 0.05 + Math.random() * 0.06, 1500, 0.15 + Math.random() * time, 'bandpass'); // claps
}
function gasp() { for (let i = 0; i < 9; i++) shout(0.08, Math.random() * 0.08, 1.7); wave = Math.max(wave, 0.35); }
function drums() {
  // A short marching beat from the band
  const step = 0.19;
  [1, 0, 2, 0, 1, 1, 2, 0, 1, 0, 2, 2, 1, 0, 2, 0].forEach((hit, i) => {
    if (hit === 1) tone('sine', 95, 48, 0.2, 0.34, i * step);
    if (hit === 2) noise(0.09, 0.14, 1900, i * step, 'highpass');
  });
}
const whistle = (wait, time) => { for (const w of [0, 0.02]) tone('square', 2300, 2250, time, 0.05, wait + w); };
const cues = {
  kickoff: () => { whistle(0.2, 0.35); roar(0.5, 1.6); },
  boot: () => { tone('sine', 170, 45, 0.2, 0.9); noise(0.09, 0.5, 2600); roar(0.8, 2); },
  catch: () => { tone('square', 300, 520, 0.08, 0.14); noise(0.05, 0.3, 1500); },
  spin: () => { tone('triangle', 260, 900, 0.26, 0.28); noise(0.25, 0.12, 2400, 0, 'highpass'); },
  juke: () => { noise(0.1, 0.35, 3000); tone('square', 520, 240, 0.09, 0.14); noise(0.08, 0.25, 2600, 0.09); },
  stiff: () => { noise(0.08, 0.3, 2000); tone('square', 200, 150, 0.09, 0.14); },
  hurdle: () => { tone('triangle', 220, 680, 0.34, 0.28); },
  land: () => { tone('sine', 120, 50, 0.12, 0.5); noise(0.08, 0.3, 900); },
  empty: () => tone('square', 130, 110, 0.07, 0.1),
  pip: () => tone('sine', 880, 1180, 0.07, 0.07),
  dive: () => noise(0.12, 0.2, 700),
  broke: () => { noise(0.16, 0.8, 1200); tone('square', 420, 840, 0.14, 0.15, 0.04); roar(0.7, 0.9); },
  shoved: () => { noise(0.14, 0.8, 900); tone('sine', 150, 60, 0.14, 0.6); roar(0.7, 0.9); },
  cleared: () => { tone('square', 520, 1040, 0.16, 0.13); roar(0.75, 1); },
  block: () => noise(0.07, 0.35, 900),
  pancake: () => { noise(0.16, 0.7, 700); tone('sine', 110, 45, 0.16, 0.5); roar(0.3, 0.5); },
  tackled: () => { noise(0.3, 1, 800); tone('sine', 130, 32, 0.32, 0.9); gasp(); whistle(0.55, 0.45); },
  touchdown: () => {
    [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone('square', f, f, i === 6 ? 0.5 : 0.14, 0.11, i * 0.12));
    for (const w of [0.95, 1.35, 1.6]) for (const f of [233, 294, 349]) tone('sawtooth', f, f * 0.98, 0.34, 0.07, w); // horn
    roar(1.2, 2.6);
  },
  ready: () => { [523, 659, 784].forEach((f, i) => tone('square', f, f, 0.14, 0.12, i * 0.1)); roar(0.6, 1); },
};
export const sound = {
  get on() { return on; },
  wake() { try { setup(); if (ac.state === 'suspended') ac.resume(); } catch { /* no audio here */ } },
  attach(context) { setup(context); },
  set(value) { on = value; if (out) out.gain.value = on ? 0.6 : 0; },
  play(type) { if (ac && on && cues[type]) cues[type](); },
  // Call every frame. heat is how exciting things are, 0 to 1.
  crowd(heat, dt) {
    if (!ac || !on) return;
    mood += (heat - mood) * Math.min(1, dt * 1.5);
    wave = Math.max(0, wave - dt * 0.55);
    const now = ac.currentTime, swell = 0.85 + Math.sin(now * 0.7) * 0.08 + Math.sin(now * 1.9) * 0.07;
    bed.gain.setTargetAtTime((0.16 + mood * 0.3 + wave * 0.5) * swell, now, 0.1);
    nextShout -= dt;
    if (nextShout <= 0) { shout(0.03 + mood * 0.05); nextShout = 0.05 + Math.random() * (0.45 - mood * 0.32); }
    nextDrum -= dt;
    if (nextDrum <= 0) { if (mood > 0.25) drums(); nextDrum = 9 + Math.random() * 6; }
  },
  quiet() { mood = wave = 0; if (bed) bed.gain.setTargetAtTime(0, ac.currentTime, 0.25); },
};
