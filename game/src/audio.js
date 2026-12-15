// Twin Town — tiny synthesized sound. No audio files: every chime, thud
// and fanfare is a few oscillators, so the game stays a handful of text
// files and plays offline. Sound starts on the first click (browser
// autoplay rules) and M mutes it.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensure() {
  if (muted) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type = 'sine', gain = 0.16, slideTo = null) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + at;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// A find rings brighter as the combo climbs: the pitch ladder is the
// streak you can hear.
export function sfxFind(streak) {
  const base = 660 * Math.pow(2, Math.min(streak, 8) / 12);
  tone(base, 0, 0.22, 'sine', 0.2);
  tone(base * 1.5, 0.07, 0.3, 'sine', 0.16);
  tone(base * 2, 0.14, 0.36, 'triangle', 0.1);
}

export function sfxMiss() {
  tone(180, 0, 0.2, 'triangle', 0.18, 120);
  tone(90, 0.02, 0.24, 'sine', 0.14, 70);
}

export function sfxHint() {
  tone(880, 0, 0.4, 'sine', 0.12, 1320);
  tone(1174, 0.12, 0.45, 'sine', 0.09, 1568);
}

export function sfxClick() {
  tone(520, 0, 0.08, 'triangle', 0.1);
}

export function sfxTick() {
  tone(1046, 0, 0.07, 'square', 0.045);
}

export function sfxClear() {
  const notes = [523, 659, 784, 1046, 1318];
  notes.forEach((f, i) => tone(f, i * 0.11, 0.42, 'triangle', 0.16));
  tone(1568, 0.58, 0.6, 'sine', 0.12);
}

export function sfxFail() {
  const notes = [392, 330, 262, 196];
  notes.forEach((f, i) => tone(f, i * 0.16, 0.4, 'triangle', 0.14));
}

// A soft music-box loop under the hunt: a slow pentatonic wander, quiet
// enough to think over. Scheduled a bar at a time from the main loop.
const MELODY = [523, 587, 659, 784, 659, 587, 523, 440, 523, 659, 784, 880, 784, 659, 587, 523];
let melodyAt = 0;
let melodyStep = 0;

export function musicTick(now) {
  const ac = ensure();
  if (!ac) return;
  if (now < melodyAt) return;
  melodyAt = now + 0.46;
  const note = MELODY[melodyStep % MELODY.length];
  melodyStep++;
  tone(note, 0, 0.85, 'sine', 0.035);
  if (melodyStep % 4 === 0) tone(note / 2, 0, 1.6, 'triangle', 0.028);
}
