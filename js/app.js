import { compile, lhsMathML, parseNumber, ParseError, parseTree, toMathML } from './parser.js';
import { sampleFunction, noteName, pitchOf, renderSweep, toWav } from './sound.js';
import { createGraph } from './graph.js';

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];

const PRESETS = {
  x: [
    { name: 'Parabola', f: 'x^2', a: '-2', b: '2' },
    { name: 'Sine', f: 'sin(x)', a: '-2pi', b: '2pi' },
    { name: 'Cubic', f: 'x^3 - 3x', a: '-2.2', b: '2.2' },
    { name: 'Bell', f: 'e^(-x^2)', a: '-3', b: '3' },
    { name: 'Sawtooth', f: 'x - floor(x)', a: '0', b: '5' },
    { name: 'Stairs', f: 'floor(x)', a: '-4', b: '4' },
    { name: 'Tangent', f: 'tan(x)', a: '-1.4', b: '1.4' },
    { name: 'Hyperbola', f: '1/x', a: '-3', b: '3' },
    { name: 'Chirp', f: 'sin(x^2)', a: '0', b: '8' },
    { name: 'Damped', f: 'e^(-0.3x) sin(3x)', a: '0', b: '12' },
    { name: 'Sinc', f: 'sin(x)/x', a: '-15', b: '15' },
    { name: 'Fractal', f: 'sum(n, 0, 4, 0.5^n cos(3^n x))', a: '-3', b: '3' },
    { name: 'Vee', f: '|x|', a: '-3', b: '3' },
  ],
  r: [
    { name: 'Rose', f: '3cos(4θ)', a: '0', b: '2pi' },
    { name: 'Cardioid', f: '2 + 2cos(θ)', a: '0', b: '2pi' },
    { name: 'Limaçon', f: '1 + 2sin(θ)', a: '0', b: '2pi' },
    { name: 'Star', f: '2 + sin(5θ)', a: '0', b: '2pi' },
    { name: 'Spiral', f: '0.3θ', a: '0', b: '6pi', seconds: 5 },
    { name: 'Clover', f: 'sqrt(|cos(2θ)|) * 3', a: '0', b: '2pi' },
    { name: 'Butterfly', f: 'e^(sin(θ)) - 2cos(4θ) + sin((2θ - pi)/24)^5', a: '0', b: '12pi', seconds: 8 },
    { name: 'Circle', f: '3', a: '0', b: '2pi' },
  ],
};

const KEYS = {
  x: ['x', '^', '(', ')', 'π', 'e', '|x|', '√', 'sin', 'cos', 'tan', 'ln', 'floor', '/', 'sum'],
  r: ['θ', '^', '(', ')', 'π', 'e', '|x|', '√', 'sin', 'cos', 'tan', 'ln', 'floor', '/', 'sum'],
};
// what each key inserts, and where the caret lands (offset from the start of the insert)
const INSERT = {
  '|x|': ['||', 1], '√': ['sqrt()', 5], sin: ['sin()', 4], cos: ['cos()', 4], tan: ['tan()', 4],
  ln: ['ln()', 3], floor: ['floor()', 6], π: ['pi', 2], sum: ['sum(n, 0, 3, )', 14],
};

const S = {
  mode: 'x',
  text: { x: 'x^2', r: '3cos(4θ)' },
  range: { x: ['-2', '2'], r: ['0', '2pi'] },
  preset: 'Parabola',
  seconds: 3,
  tone: 'bright',
  loop: false,
  fn: null, a: -2, b: 2, info: null,
};

// ── helpers ──
let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
}
const fmt = (v) => (!Number.isFinite(v) ? (Number.isNaN(v) ? 'undefined' : v > 0 ? '∞' : '−∞') : (+v.toPrecision(4)).toString().replace('-', '−'));

// ── graph ──
const graph = createGraph($('#graph'), {
  onScrub: (p) => scrub(p),
  onScrubEnd: () => scrubEnd(),
});

// ── formula ──
function setError(msg) {
  $('#f-err').textContent = msg || '';
  $('#f-form').classList.toggle('bad', !!msg);
}

function update({ animate = false } = {}) {
  const polar = S.mode === 'r';
  let tree;
  try {
    tree = parseTree(S.text[S.mode], S.mode);
  } catch (e) {
    if (!(e instanceof ParseError)) throw e;
    S.fn = null;
    $('#f-view').innerHTML = '';
    setError(e.message);
    stop();
    graph.setData(null, false);
    return;
  }
  const [aText, bText] = S.range[S.mode];
  let a, b;
  try {
    a = parseNumber(aText);
    $('#r-a').classList.remove('bad');
  } catch { $('#r-a').classList.add('bad'); }
  try {
    b = parseNumber(bText);
    $('#r-b').classList.remove('bad');
  } catch { $('#r-b').classList.add('bad'); }
  if (a === undefined || b === undefined) { setError('Check the range'); S.fn = null; stop(); return; }
  if (!(b > a)) { setError('The range must go from small to large'); S.fn = null; stop(); return; }

  const view = $('#f-view');
  view.innerHTML = toMathML(tree);
  view.classList.toggle('long', view.scrollWidth > view.clientWidth + 2);

  S.fn = compile(tree);
  S.a = a; S.b = b;
  S.info = sampleFunction(S.fn, a, b, polar);
  setError(S.info.ok ? '' : 'This function has no real values on this range');
  graph.setData({ ...S.info, polar }, animate);
  invalidateAudio();
  writeHash();
}

let typingTimer;
$('#f-in').addEventListener('input', (e) => {
  S.text[S.mode] = e.target.value;
  S.preset = null;
  renderPresets();
  clearTimeout(typingTimer);
  typingTimer = setTimeout(() => update(), 120);
});
$('#f-form').addEventListener('submit', (e) => {
  e.preventDefault();
  $('#f-in').blur();
  play();
});
$('#f-clear').addEventListener('click', () => {
  $('#f-in').value = '';
  S.text[S.mode] = '';
  $('#f-in').focus();
  update();
});
$('#f-lhs').addEventListener('click', () => $('#f-in').focus());

for (const [id, k] of [['#r-a', 0], ['#r-b', 1]]) {
  $(id).addEventListener('input', (e) => {
    S.range[S.mode][k] = e.target.value;
    S.preset = null;
    renderPresets();
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => update(), 200);
  });
}

// ── keys ──
function renderKeys() {
  $('#keys').innerHTML = KEYS[S.mode].map((k) => `<button type="button" class="key" data-k="${k}">${k}</button>`).join('');
}
$('#keys').addEventListener('pointerdown', (e) => { if (e.target.closest('.key')) e.preventDefault(); });
$('#keys').addEventListener('click', (e) => {
  const key = e.target.closest('.key');
  if (!key) return;
  const input = $('#f-in');
  const [text, caret] = INSERT[key.dataset.k] || [key.dataset.k, key.dataset.k.length];
  const s = input.selectionStart ?? input.value.length, end = input.selectionEnd ?? s;
  input.value = input.value.slice(0, s) + text + input.value.slice(end);
  input.focus();
  input.setSelectionRange(s + caret, s + caret);
  input.dispatchEvent(new Event('input'));
});

// ── presets & modes ──
function renderPresets() {
  $('#presets').innerHTML = PRESETS[S.mode]
    .map((p) => `<button type="button" class="chip" aria-pressed="${p.name === S.preset}" data-p="${p.name}">${p.name}</button>`)
    .join('');
}
function syncInputs() {
  $('#f-in').value = S.text[S.mode];
  $('#r-a').value = S.range[S.mode][0];
  $('#r-b').value = S.range[S.mode][1];
  $('#f-lhs').innerHTML = lhsMathML(S.mode);
  $('#r-var').textContent = S.mode === 'r' ? 'θ' : 'x';
  $$('.seg button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.mode === S.mode)));
  renderKeys();
  renderPresets();
}
function usePreset(p) {
  stop();
  S.text[S.mode] = p.f;
  S.range[S.mode] = [p.a, p.b];
  S.preset = p.name;
  if (p.seconds) setSeconds(p.seconds);
  syncInputs();
  update({ animate: true });
}
$('#presets').addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (chip) { usePreset(PRESETS[S.mode].find((p) => p.name === chip.dataset.p)); play(); }
});
$$('.seg button').forEach((btn) => btn.addEventListener('click', () => {
  if (S.mode === btn.dataset.mode) return;
  stop();
  S.mode = btn.dataset.mode;
  S.preset = PRESETS[S.mode].find((p) => p.f === S.text[S.mode])?.name ?? null;
  syncInputs();
  update({ animate: true });
}));

// ── random ──
function randomFunction() {
  const r = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  const k = () => [1, 2, 3, 0.5, 1.5][r(0, 4)];
  if (S.mode === 'r') {
    const shapes = [
      () => `${r(2, 3)} + cos(${r(2, 9)}θ)`,
      () => `${r(2, 4)}sin(${r(2, 7)}θ)`,
      () => `${r(2, 3)} + sin(${r(2, 5)}θ)cos(${r(3, 8)}θ)`,
      () => `1 + ${r(2, 3)}cos(${r(1, 4)}θ)`,
      () => `${r(2, 3)} + 0.${r(3, 9)}cos(${r(3, 7)}θ) + 0.${r(2, 6)}sin(${r(8, 13)}θ)`,
    ];
    return { f: shapes[r(0, shapes.length - 1)](), a: '0', b: '2pi' };
  }
  const shapes = [
    () => [`sin(${k()}x) + 0.5cos(${r(2, 5)}x)`, '-2pi', '2pi'],
    () => [`x^3 - ${r(2, 6)}x`, '-3', '3'],
    () => [`e^(-0.${r(1, 5)}x) sin(${r(2, 6)}x)`, '0', '10'],
    () => [`sin(x^2 / ${r(2, 6)})`, '0', '10'],
    () => [`floor(${k()}x) + sin(${r(2, 8)}x)/2`, '-4', '4'],
    () => [`|sin(${r(1, 3)}x)| - 0.5`, '-5', '5'],
    () => [`x sin(${r(2, 6)}x)`, '-6', '6'],
    () => [`${r(2, 6)}/(x^2 + 1) + sin(${r(4, 10)}x)/4`, '-4', '4'],
    () => [`mod(x, ${r(1, 3)}) + 0.${r(2, 8)}x`, '0', '8'],
  ];
  const [f, a, b] = shapes[r(0, shapes.length - 1)]();
  return { f, a, b };
}
$('#btn-random').addEventListener('click', () => { usePreset({ name: null, ...randomFunction() }); play(); });

// ── settings ──
function setSeconds(v) {
  S.seconds = Math.round(Math.min(10, Math.max(1, +v)) * 10) / 10;
  $('#in-dur').value = S.seconds;
  $('#out-dur').textContent = `${S.seconds.toFixed(1)} s`;
  invalidateAudio();
}
$('#in-dur').addEventListener('input', (e) => { setSeconds(e.target.value); stop(); });
$$('.mini-seg button').forEach((btn) => btn.addEventListener('click', () => {
  S.tone = btn.dataset.tone;
  $$('.mini-seg button').forEach((b) => b.setAttribute('aria-checked', String(b === btn)));
  invalidateAudio();
  if (playing) { stop(); play(); }
}));
function openSettings(open) {
  $('#settings').classList.toggle('open', open);
  $('#btn-settings').setAttribute('aria-expanded', String(open));
}
$('#btn-settings').addEventListener('click', () => openSettings(!$('#settings').classList.contains('open')));
$('#btn-close').addEventListener('click', () => openSettings(false));
document.addEventListener('pointerdown', (e) => {
  if ($('#settings').classList.contains('open') && !e.target.closest('#settings, #btn-settings')) openSettings(false);
});

// ── audio ──
let ac = null, source = null, playing = false, startedAt = 0, buffer = null, rafId = 0;
const audio = () => (ac ||= new (window.AudioContext || window.webkitAudioContext)());

function invalidateAudio() { buffer = null; }
function getSamples(rate) {
  return renderSweep(S.fn, { a: S.a, b: S.b, polar: S.mode === 'r', lo: S.info.lo, hi: S.info.hi, seconds: S.seconds, timbre: S.tone, rate });
}

function play() {
  if (!S.fn || !S.info?.ok) return;
  stop();
  const ctx = audio();
  ctx.resume();
  if (!buffer) {
    const samples = getSamples(ctx.sampleRate);
    buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
    buffer.copyToChannel(samples, 0);
  }
  source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = S.loop;
  source.connect(ctx.destination);
  source.onended = () => { if (source === src) stop(); };
  const src = source;
  startedAt = ctx.currentTime + 0.03;
  source.start(startedAt);
  playing = true;
  $('#btn-play').classList.add('on');
  $('#btn-play').setAttribute('aria-label', 'Stop');
  $('#g-hint').classList.add('gone');
  tick();
}

function stop() {
  if (source) { try { source.onended = null; source.stop(); } catch { /* already stopped */ } source = null; }
  playing = false;
  cancelAnimationFrame(rafId);
  $('#btn-play').classList.remove('on');
  $('#btn-play').setAttribute('aria-label', 'Play');
  if (!scrubbing) { graph.setPlayhead(null); showReadout(null); }
}

function tick() {
  if (!playing) return;
  const t = (ac.currentTime - startedAt) / S.seconds;
  const p = S.loop ? ((t % 1) + 1) % 1 : Math.min(1, Math.max(0, t));
  graph.setPlayhead(p);
  showReadout(p);
  rafId = requestAnimationFrame(tick);
}

function showReadout(p) {
  if (p == null || !S.fn) { $('#ro-l').textContent = ''; $('#ro-r').textContent = ''; return; }
  const x = S.a + (S.b - S.a) * p;
  const y = S.fn(x);
  const v = S.mode === 'r' ? 'θ' : 'x', fv = S.mode === 'r' ? 'r' : 'f(x)';
  $('#ro-l').textContent = `${v} = ${fmt(x)}   ${fv} = ${fmt(y)}`;
  const hz = pitchOf(y, S.info.lo, S.info.hi, S.mode === 'r');
  $('#ro-r').textContent = hz ? `${Math.round(hz)} Hz · ${noteName(hz)}` : 'silent';
}

$('#btn-play').addEventListener('click', () => (playing ? stop() : play()));
$('#btn-loop').addEventListener('click', () => {
  S.loop = !S.loop;
  $('#btn-loop').setAttribute('aria-pressed', String(S.loop));
  if (source) source.loop = S.loop;
  if (playing && S.loop) {
    // keep the playhead in step when switching loop on mid-play
    startedAt = ac.currentTime - (((ac.currentTime - startedAt) / S.seconds) % 1) * S.seconds;
  }
});

// play by hand: a live oscillator follows the pointer
let scrubbing = false, osc = null, oscGain = null;
function scrub(p) {
  if (!S.fn || !S.info?.ok) return;
  const ctx = audio();
  ctx.resume();
  if (!scrubbing) {
    stop();
    scrubbing = true;
    osc = ctx.createOscillator();
    osc.type = S.tone === 'soft' ? 'sine' : 'square';
    oscGain = ctx.createGain();
    oscGain.gain.value = 0;
    osc.connect(oscGain).connect(ctx.destination);
    osc.start();
    $('#g-hint').classList.add('gone');
  }
  const x = S.a + (S.b - S.a) * p;
  const hz = pitchOf(S.fn(x), S.info.lo, S.info.hi, S.mode === 'r');
  const now = ctx.currentTime;
  if (hz) osc.frequency.setTargetAtTime(hz, now, 0.015);
  oscGain.gain.setTargetAtTime(hz ? (S.tone === 'soft' ? 0.35 : 0.12) : 0, now, 0.02);
  graph.setPlayhead(p);
  showReadout(p);
}
function scrubEnd() {
  if (!scrubbing) return;
  scrubbing = false;
  const now = ac.currentTime;
  oscGain.gain.setTargetAtTime(0, now, 0.03);
  osc.stop(now + 0.2);
  osc = oscGain = null;
  graph.setPlayhead(null);
  showReadout(null);
}

$('#btn-save').addEventListener('click', () => {
  if (!S.fn || !S.info?.ok) return toast('Nothing to save yet');
  const rate = 44100;
  const url = URL.createObjectURL(toWav(getSamples(rate), rate));
  const link = Object.assign(document.createElement('a'), { href: url, download: `function-sound-${Date.now()}.wav` });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

// keyboard: space plays when you're not typing
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && !e.target.closest('input, button, a')) {
    e.preventDefault();
    playing ? stop() : play();
  }
  if (e.key === 'Escape') openSettings(false);
});

// ── share & theme ──
function writeHash() {
  const q = new URLSearchParams({ m: S.mode, f: S.text[S.mode], a: S.range[S.mode][0], b: S.range[S.mode][1], s: S.seconds });
  history.replaceState(null, '', `#${q}`);
}
function readHash() {
  const q = new URLSearchParams(location.hash.slice(1));
  if (!q.has('f')) return false;
  S.mode = q.get('m') === 'r' ? 'r' : 'x';
  S.text[S.mode] = q.get('f');
  S.range[S.mode] = [q.get('a') || '0', q.get('b') || '1'];
  if (q.has('s')) setSeconds(q.get('s'));
  S.preset = PRESETS[S.mode].find((p) => p.f === S.text[S.mode])?.name ?? null;
  return true;
}
$('#btn-share').addEventListener('click', async () => {
  writeHash();
  try {
    await navigator.clipboard.writeText(location.href);
    toast('Link copied');
  } catch {
    toast('Copy the address bar to share');
  }
});

function applyThemeButton() {
  const light = document.documentElement.dataset.theme === 'light';
  $('#btn-theme').setAttribute('aria-pressed', String(light));
  document.querySelector('meta[name="theme-color"]').content = light ? '#f3f4fb' : '#030722';
}
$('#btn-theme').addEventListener('click', () => {
  const light = document.documentElement.dataset.theme !== 'light';
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  try { localStorage.setItem('mmp_theme', light ? 'light' : 'dark'); } catch { /* private mode */ }
  applyThemeButton();
  graph.refreshTheme();
});

// ── start ──
window.addEventListener('hashchange', () => {
  if (!readHash()) return;
  stop();
  syncInputs();
  update({ animate: true });
});
setSeconds(S.seconds);
readHash();
syncInputs();
applyThemeButton();
document.fonts?.ready.then(() => graph.refreshTheme());
update({ animate: true });
