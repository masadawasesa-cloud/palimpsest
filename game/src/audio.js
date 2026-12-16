// Synthesized museum chimes — no audio files, muted until asked.
let ctx = null;
let enabled = false;

export function setSound(on) {
  enabled = on;
  if (on && !ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return enabled;
}
export function soundOn() { return enabled; }

function tone(freq, at, dur, gain = 0.08, type = 'sine') {
  if (!enabled || !ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type; osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ctx.currentTime + at);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(ctx.currentTime + at); osc.stop(ctx.currentTime + at + dur + 0.05);
}
export const chimeFound = () => { tone(880, 0, 0.5); tone(1318, 0.09, 0.7, 0.06); };
export const chimeMiss = () => tone(196, 0, 0.35, 0.07, 'triangle');
export const chimeEcho = () => { tone(587, 0, 0.8, 0.05); tone(587, 0.35, 0.9, 0.035); };
export const chimeDone = () => [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.14, 0.9, 0.07));
export const chimeFail = () => { tone(330, 0, 0.7, 0.07, 'triangle'); tone(247, 0.25, 1, 0.07, 'triangle'); };
