// DAWNWALKER — tiny WebAudio dawn sounds. No audio files, no network.
// Browsers require a user gesture before audio; everything here no-ops
// until the first key press or click creates the context.

let ctx = null;

export function unlockAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) ctx = new AC();
}

function tone(freq, start, dur, gain, type = "sine") {
  if (!ctx) return;
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// The town bell: two strikes, once for the night, once for the dawn.
export function bellSound() {
  tone(392, 0, 1.6, 0.16, "triangle");
  tone(587, 0, 1.1, 0.06);
  tone(523, 0.55, 1.9, 0.18, "triangle");
  tone(784, 0.55, 1.3, 0.07);
  tone(1046, 1.1, 1.2, 0.05);
}

// Soft chime when a landmark is discovered or a tool is chosen.
export function chimeSound(step = 0) {
  const scale = [523, 587, 659, 784, 880];
  tone(scale[step % scale.length], 0, 0.7, 0.08);
  tone(scale[step % scale.length] * 2, 0.05, 0.5, 0.03);
}

// Low wooden knock for mounting the cart / setting a waypoint.
export function knockSound() {
  tone(180, 0, 0.18, 0.12, "triangle");
  tone(240, 0.09, 0.14, 0.08, "triangle");
}
