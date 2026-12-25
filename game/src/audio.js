// audio.js — tiny WebAudio ink sounds: brush strokes, splashes, quest chime. No files.
let ctx = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
}
export const sfx = {
  draw: () => tone(520, 0.12, 'triangle', 0.04, 260),
  splash: () => tone(240, 0.25, 'sine', 0.07, -140),
  step: () => tone(150, 0.06, 'triangle', 0.025),
  erase: () => tone(700, 0.16, 'sawtooth', 0.03, -420),
  denied: () => tone(140, 0.18, 'square', 0.04),
  quest: () => { tone(660, 0.16, 'triangle', 0.09); setTimeout(() => tone(880, 0.2, 'triangle', 0.09), 110); setTimeout(() => tone(1320, 0.32, 'triangle', 0.09), 230); },
};
