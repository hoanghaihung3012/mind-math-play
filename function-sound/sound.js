// Sonification: sweep the variable over [a, b]; each value maps exponentially onto LOW..HIGH Hz.
// Undefined values (1/0, ln of a negative) go silent with short fades so nothing clicks.

export const LOW_HZ = 100, HIGH_HZ = 2000;
const LEVEL = 0.28, VIBRATO_HZ = 7, VIBRATO_DEPTH = 0.04;

// Sample f and choose the value window used by both pitch and graph.
// Spikes near asymptotes are ignored by trimming to the 2nd..98th percentile when they dominate.
export function sampleFunction(f, a, b, polar, n = 1500) {
  const xs = new Float64Array(n), ys = new Float64Array(n);
  const vals = [];
  for (let i = 0; i < n; i++) {
    const x = a + ((b - a) * i) / (n - 1);
    let y;
    try { y = f(x); } catch { y = NaN; }
    xs[i] = x;
    ys[i] = y;
    const v = polar ? Math.abs(y) : y;
    if (Number.isFinite(v)) vals.push(v);
  }
  if (vals.length < 2) return { xs, ys, lo: 0, hi: 1, ok: false };
  vals.sort((p, q) => p - q);
  const pick = (u) => vals[Math.round(u * (vals.length - 1))];
  let lo = vals[0], hi = vals[vals.length - 1];
  const p2 = pick(0.02), p98 = pick(0.98);
  if (p98 > p2 && hi - lo > 6 * (p98 - p2)) { lo = p2; hi = p98; }
  if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
  return { xs, ys, lo, hi, ok: true };
}

// 0..1 position of a value inside the window, or null if it has no pitch
export function levelOf(y, lo, hi, polar) {
  let v = polar ? Math.abs(y) : y;
  if (Number.isNaN(v) || v === undefined) return null;
  if (!Number.isFinite(v)) v = v > 0 ? hi : lo;
  return Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
}

export const hzOfLevel = (u) => LOW_HZ * (HIGH_HZ / LOW_HZ) ** u;

export function pitchOf(y, lo, hi, polar) {
  const u = levelOf(y, lo, hi, polar);
  return u == null ? null : hzOfLevel(u);
}

const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
export function noteName(hz) {
  const midi = Math.round(69 + 12 * Math.log2(hz / 440));
  return NOTE_NAMES[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
}

// One oscillator sample for a phase, per timbre.
function voice(phase, timbre) {
  const tau = 2 * Math.PI;
  const cycle = ((phase % tau) + tau) % tau;
  const s = Math.sin(phase);
  if (timbre === 'soft') return 0.72 * s + 0.38 * Math.sin(2 * phase + 0.3) + 0.12 * Math.sin(3 * phase);
  if (timbre === 'pure') return 0.9 * s;
  if (timbre === 'triangle') return (2 / Math.PI) * Math.asin(s);
  if (timbre === 'pulse') {
    const square = cycle < tau * 0.25 ? 0.9 : -0.3;
    return 0.8 * square + 0.2 * Math.sin(2 * phase);
  }
  if (timbre === 'organ') {
    return 0.5 * s + 0.34 * Math.sin(2 * phase) + 0.27 * Math.sin(3 * phase)
      + 0.2 * Math.sin(4 * phase) + 0.12 * Math.sin(5 * phase) + 0.08 * Math.sin(6 * phase);
  }
  const saw = 2 * (cycle / tau) - 1;
  return 0.78 * saw + 0.18 * Math.sin(2 * phase);
}

export function renderSweep(f, { a, b, polar, lo, hi, seconds, timbre, rate }) {
  const n = Math.max(2, Math.round(rate * seconds));
  const out = new Float32Array(n);
  const smooth = 1 - Math.exp(-1 / (0.005 * rate));
  let phase = 0, gain = 0;
  for (let i = 0; i < n; i++) {
    const x = a + ((b - a) * i) / (n - 1);
    let y;
    try { y = f(x); } catch { y = NaN; }
    const u = levelOf(y, lo, hi, polar);
    gain += ((u == null ? 0 : 1) - gain) * smooth;
    if (u != null) {
      const wobble = 1 + VIBRATO_DEPTH * (0.2 + u) * Math.sin((2 * Math.PI * VIBRATO_HZ * i) / rate);
      phase += (2 * Math.PI * hzOfLevel(u) * wobble) / rate;
      if (phase > 1e6) phase %= 2 * Math.PI;
    }
    out[i] = LEVEL * gain * voice(phase, timbre);
  }
  const edge = Math.min(n >> 1, Math.round(0.006 * rate));
  for (let i = 0; i < edge; i++) {
    const k = i / edge;
    out[i] *= k;
    out[n - 1 - i] *= k;
  }
  return out;
}

export function toWav(samples, rate) {
  const n = samples.length;
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const ascii = (o, s) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
  ascii(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); ascii(8, 'WAVE');
  ascii(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  ascii(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), true);
  return new Blob([buf], { type: 'audio/wav' });
}
