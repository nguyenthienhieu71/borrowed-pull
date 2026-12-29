// Everything you hear is made here, note by note: no audio files.
let ctx: AudioContext | null = null, out: GainNode, hum: OscillatorNode, humGain: GainNode, filter: BiquadFilterNode, on = true;
try { on = localStorage.getItem('sound') !== '0'; } catch { /* storage can be blocked */ }
export const audible = () => on;
export function mute(v: boolean) { on = !v; try { localStorage.setItem('sound', on ? '1' : '0'); } catch { /* fine */ } if (ctx) out.gain.setTargetAtTime(on ? 0.5 : 0, ctx.currentTime, 0.05); }

/** Browsers only allow sound after a touch, so this is called from one. */
export function wake() {
  if (ctx) { void ctx.resume(); return; }
  try {
    ctx = new AudioContext();
    out = ctx.createGain(); out.gain.value = on ? 0.5 : 0;
    const squeeze = ctx.createDynamicsCompressor(); out.connect(squeeze).connect(ctx.destination);
    filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 300; filter.Q.value = 5;
    humGain = ctx.createGain(); humGain.gain.value = 0;
    hum = ctx.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 55; hum.connect(filter).connect(humGain).connect(out); hum.start();
  } catch { ctx = null; }
}
/** The engine note follows speed; the filter opens as gravity pulls harder. */
export function flight(speed: number, pull: number) {
  if (!ctx) return;
  const now = ctx.currentTime;
  humGain.gain.setTargetAtTime(speed > 0 ? 0.11 : 0, now, 0.08);
  if (speed > 0) { hum.frequency.setTargetAtTime(38 + speed * 0.17, now, 0.05); filter.frequency.setTargetAtTime(160 + Math.min(2400, pull * 3.2), now, 0.06); }
}
function note(f: number, at: number, long: number, loud: number, type: OscillatorType = 'triangle', to = f) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + long);
  o.connect(g).connect(out); o.start(t); o.stop(t + long + 0.05);
}
const SCALE = [440, 523.25, 659.25, 783.99, 880, 1046.5];
export const pick = (n: number) => { note(SCALE[n + 1] * 1, 0, 0.7, 0.32); note(SCALE[n + 1] * 2, 0.05, 0.9, 0.14, 'sine'); };
export const fire = (k: number) => note(90 + k * 60, 0, 0.35, 0.4, 'square', 40);
export const jump = () => { note(180, 0, 0.5, 0.3, 'sine', 1400); note(1400, 0.12, 0.5, 0.12, 'sine', 200); };
export const swallow = () => { note(420, 0, 1.6, 0.4, 'sine', 24); note(212, 0, 1.6, 0.25, 'triangle', 18); };
export const win = (n: number) => [0, 2, 3, 5].slice(0, 2 + Math.min(2, n)).concat(5).forEach((i, k) => note(SCALE[i], k * 0.11, 1.2, 0.24));
export function crash() {
  if (!ctx) return;
  const n = ctx.sampleRate * 0.6, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b; f.type = 'lowpass'; f.frequency.setValueAtTime(1800, ctx.currentTime); f.frequency.exponentialRampToValueAtTime(90, ctx.currentTime + 0.5); g.gain.value = 0.7;
  s.connect(f).connect(g).connect(out); s.start(); note(120, 0, 0.45, 0.5, 'sine', 32);
}
