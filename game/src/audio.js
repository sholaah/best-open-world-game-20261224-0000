// Tiny WebAudio: whale bell, dock chime, storm drum, boost whoosh. No audio files.
let ctx = null;
function audioContext() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  const ac = audioContext(); if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t); osc.stop(t + dur + 0.05);
}
export const playWhaleBell = () => { tone(392, 1.4, "sine", 0.14); tone(588, 1.1, "sine", 0.07, null, 0.05); };
export const playDockChime = () => [523, 659, 784].forEach((f, i) => tone(f, 0.7, "triangle", 0.12, null, i * 0.13));
export const playStormDrum = () => { tone(90, 0.7, "sine", 0.3, 45); tone(75, 0.9, "sine", 0.26, 40, 0.28); };
export const playBoostWhoosh = () => tone(220, 0.8, "sawtooth", 0.035, 660);
export const playQuestFanfare = () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.9, "triangle", 0.13, null, i * 0.14));
