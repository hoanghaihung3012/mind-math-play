import { interpolateMorph, prepareMorph } from './glyph-morph.js';

const SYMBOLS = [
  ['+', 'Plus', 'operators'], ['−', 'Minus', 'operators'], ['×', 'Multiply', 'operators'],
  ['÷', 'Divide', 'operators'], ['=', 'Equal', 'operators'], ['≠', 'Not equal', 'operators'],
  ['≈', 'Approximately', 'operators'], ['±', 'Plus minus', 'operators'], ['√', 'Square root', 'operators'],
  ['∑', 'Summation', 'operators'], ['∏', 'Product', 'operators'], ['∫', 'Integral', 'operators'],
  ['∂', 'Partial', 'operators'], ['∞', 'Infinity', 'operators'], ['π', 'Pi', 'greek'],
  ['α', 'Alpha', 'greek'], ['β', 'Beta', 'greek'], ['γ', 'Gamma', 'greek'],
  ['δ', 'Delta', 'greek'], ['θ', 'Theta', 'greek'], ['λ', 'Lambda', 'greek'],
  ['μ', 'Mu', 'greek'], ['σ', 'Sigma', 'greek'], ['ω', 'Omega', 'greek'],
  ['∀', 'For all', 'logic'], ['∃', 'Exists', 'logic'], ['∴', 'Therefore', 'logic'],
  ['∵', 'Because', 'logic'], ['⇒', 'Implies', 'logic'], ['⇔', 'If and only if', 'logic'],
  ['¬', 'Not', 'logic'], ['∧', 'And', 'logic'], ['∨', 'Or', 'logic'],
  ['∈', 'Element of', 'sets'], ['∉', 'Not element of', 'sets'], ['∪', 'Union', 'sets'],
  ['∩', 'Intersection', 'sets'], ['⊂', 'Subset', 'sets'], ['∅', 'Empty set', 'sets'],
  ['ℝ', 'Real numbers', 'sets'], ['ℕ', 'Natural numbers', 'sets'],
  ['≤', 'Less or equal', 'operators'], ['≥', 'Greater or equal', 'operators'],
  ['°', 'Degree', 'operators'], ['Δ', 'Delta', 'greek'], ['Ω', 'Omega', 'greek'],
  ['∇', 'Nabla', 'operators'], ['⊥', 'Perpendicular', 'operators'], ['∥', 'Parallel', 'operators'],
];

const BANDS = [
  { name: 'BAND 01', color: '#35d4ec', symbols: ['+', '×', '∑', '∞'] },
  { name: 'BAND 02', color: '#58e0a5', symbols: ['α', 'β', 'π', 'θ'] },
  { name: 'BAND 03', color: '#ffad4c', symbols: ['∫', '√', '∂', '≈'] },
  { name: 'BAND 04', color: '#bd8cff', symbols: ['∀', '∈', '⇒', '∅'] },
];

const SYMBOL_INFO = {
  '+': ['Addition', 'Combines two values into one total.', '3 + 5 = 8'],
  '−': ['Subtraction', 'Finds the difference between two values.', '8 − 5 = 3'],
  '×': ['Multiplication', 'Scales a value by another value.', '3 × 4 = 12'],
  '÷': ['Division', 'Splits a value into equal parts.', '12 ÷ 3 = 4'],
  '=': ['Equality', 'Shows that two expressions have the same value.', '2 + 3 = 5'],
  '≠': ['Not equal', 'States that two expressions are different.', '7 ≠ 5'],
  '≈': ['Approximately equal', 'Compares values that are nearly, but not exactly, equal.', 'π ≈ 3.14'],
  '±': ['Plus or minus', 'Shows that either sign or both possible values are allowed.', 'x = ±2'],
  '√': ['Square root', 'Finds a number that multiplies by itself to give the input.', '√25 = 5'],
  '∑': ['Summation', 'Adds a sequence of terms together.', '∑ 1 + 2 + 3 = 6'],
  '∏': ['Product', 'Multiplies a sequence of factors together.', '∏ 1 · 2 · 3 = 6'],
  '∫': ['Integral', 'Measures accumulation, area or a total over a continuous interval.', '∫₂⁴ x dx'],
  '∂': ['Partial derivative', 'Measures how a multivariable function changes along one variable.', '∂f / ∂x'],
  '∞': ['Infinity', 'Represents an unbounded quantity with no finite endpoint.', 'lim x → ∞'],
  'π': ['Pi', 'The ratio of a circle’s circumference to its diameter.', 'C = 2πr'],
  'α': ['Alpha', 'A Greek letter often used for an angle, coefficient or significance level.', 'α = 30°'],
  'β': ['Beta', 'A Greek letter commonly used for an angle, coefficient or beta value.', 'y = α + βx'],
  'γ': ['Gamma', 'A Greek letter used for angles, constants and the gamma function.', 'γ = 0.577…'],
  'δ': ['Small delta', 'Often means a small change, variation or error.', 'δx → 0'],
  'θ': ['Theta', 'A Greek letter most often used to represent an angle.', 'sin(θ)'],
  'λ': ['Lambda', 'Represents wavelength, an eigenvalue or a scaling parameter.', 'E = hc / λ'],
  'μ': ['Mu', 'Commonly represents a mean, population parameter or micro-scale value.', 'μ = 5'],
  'σ': ['Sigma', 'Commonly represents standard deviation or a sum-related parameter.', 'σ² = variance'],
  'ω': ['Omega', 'Often represents angular velocity, frequency or an endpoint value.', 'ω = 2πf'],
  '∀': ['For all', 'States that a condition holds for every member of a set.', '∀x ∈ ℝ'],
  '∃': ['There exists', 'States that at least one matching object or value exists.', '∃x: x² = 4'],
  '∴': ['Therefore', 'Introduces a conclusion that follows from previous statements.', 'A = B, ∴ B = A'],
  '∵': ['Because', 'Introduces the reason for a preceding mathematical statement.', 'x = 2 ∵ x − 2 = 0'],
  '⇒': ['Implies', 'Shows that one statement logically leads to another.', 'x = 2 ⇒ x² = 4'],
  '⇔': ['If and only if', 'Shows that two statements imply one another.', 'x = 0 ⇔ x² = 0'],
  '¬': ['Not', 'Negates a logical statement.', '¬P'],
  '∧': ['Logical and', 'True when both connected statements are true.', 'P ∧ Q'],
  '∨': ['Logical or', 'True when at least one connected statement is true.', 'P ∨ Q'],
  '∈': ['Element of', 'Shows that an object belongs to a set.', '2 ∈ ℕ'],
  '∉': ['Not an element of', 'Shows that an object does not belong to a set.', '−1 ∉ ℕ'],
  '∪': ['Union', 'Combines every element from two sets.', 'A ∪ B'],
  '∩': ['Intersection', 'Keeps only elements shared by two sets.', 'A ∩ B'],
  '⊂': ['Proper subset', 'Every element of one set belongs to another, but the sets differ.', 'A ⊂ B'],
  '∅': ['Empty set', 'Represents a set with no elements.', 'A ∩ B = ∅'],
  'ℝ': ['Real numbers', 'Represents all numbers on the continuous real-number line.', 'x ∈ ℝ'],
  'ℕ': ['Natural numbers', 'Represents the set of counting numbers.', 'ℕ = {1, 2, 3, …}'],
  '≤': ['Less than or equal', 'Shows that one value is below or equal to another.', 'x ≤ 10'],
  '≥': ['Greater than or equal', 'Shows that one value is above or equal to another.', 'x ≥ 0'],
  '°': ['Degree', 'Marks an angle measured in degrees.', '90°'],
  'Δ': ['Capital delta', 'Represents a finite change or difference between two values.', 'Δx = x₂ − x₁'],
  'Ω': ['Capital omega', 'Can represent a sample space, an ohm or an angular bound.', 'Ω = {H, T}'],
  '∇': ['Nabla', 'An operator for gradient and directional change in a field.', '∇f'],
  '⊥': ['Perpendicular', 'Indicates that two lines or vectors meet at 90 degrees.', 'a ⊥ b'],
  '∥': ['Parallel', 'Indicates that lines or vectors never meet and share a direction.', 'a ∥ b'],
};

const defaults = BANDS.map((band) => ({ ...band, symbols: [...band.symbols] }));
let activeBand = 'all';
let filter = 'all';
let playing = false;
let intervalId = null;
let speed = 1;
const positions = [0, 0, 0, 0];
positions.all = { symbol: 0, band: 0 };
const glyphCache = new Map();
const MORPH_DURATION = 1180;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const tabs = document.querySelector('#band-tabs');
const grid = document.querySelector('#symbol-grid');
const stage = document.querySelector('#bands-stage');
const playButton = document.querySelector('#play');
const soundButton = document.querySelector('#sound');
const speedInput = document.querySelector('#speed');
const speedValue = document.querySelector('#speed-value');
const stateLabel = document.querySelector('#transport-state');
const detailLabel = document.querySelector('#transport-detail');
let morphFrame = 0;
let morphVersion = 0;
let displayedSymbol = '';
let displayedContours = [];
let displayedColor = '';
let morph = null;
let audioContext = null;
let soundEnabled = true;
let activeSoundNodes = [];

const waitForFonts = document.fonts?.ready || Promise.resolve();

async function unlockAudio() {
  if (!soundEnabled) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  audioContext ||= new AudioContext();
  if (audioContext.state === 'suspended') await audioContext.resume();
}

function stopSound() {
  activeSoundNodes.forEach((node) => {
    try {
      node.stop();
    } catch {
      // A node that already ended cannot be stopped again.
    }
  });
  activeSoundNodes = [];
}

function playMorphSound(symbol, duration) {
  if (!soundEnabled || !audioContext || audioContext.state !== 'running') return;

  stopSound();
  const now = audioContext.currentTime;
  const seconds = Math.max(.28, duration / 1000);
  const symbolIndex = SYMBOLS.findIndex(([glyph]) => glyph === symbol);
  const scale = [0, 3, 5, 7, 10, 12, 15, 17];
  const root = 174.61;
  const frequency = root * Math.pow(2, scale[symbolIndex % scale.length] / 12);
  const master = audioContext.createGain();
  master.gain.setValueAtTime(.0001, now);
  master.gain.exponentialRampToValueAtTime(.16, now + .025);
  master.gain.exponentialRampToValueAtTime(.0001, now + seconds);
  master.connect(audioContext.destination);

  const tone = audioContext.createOscillator();
  const toneGain = audioContext.createGain();
  tone.type = 'sine';
  tone.frequency.setValueAtTime(frequency, now);
  tone.frequency.exponentialRampToValueAtTime(frequency * 1.01, now + seconds);
  toneGain.gain.setValueAtTime(.72, now);
  toneGain.gain.exponentialRampToValueAtTime(.08, now + seconds);
  tone.connect(toneGain).connect(master);

  const overtone = audioContext.createOscillator();
  const overtoneGain = audioContext.createGain();
  overtone.type = 'triangle';
  overtone.frequency.setValueAtTime(frequency * 2, now);
  overtoneGain.gain.setValueAtTime(.18, now);
  overtoneGain.gain.exponentialRampToValueAtTime(.015, now + seconds * .72);
  overtone.connect(overtoneGain).connect(master);

  const noiseLength = Math.ceil(audioContext.sampleRate * seconds);
  const noiseBuffer = audioContext.createBuffer(1, noiseLength, audioContext.sampleRate);
  const noiseData = noiseBuffer.getChannelData(0);
  for (let index = 0; index < noiseLength; index += 1) {
    noiseData[index] = (Math.random() * 2 - 1) * (1 - index / noiseLength);
  }
  const noise = audioContext.createBufferSource();
  const filter = audioContext.createBiquadFilter();
  const noiseGain = audioContext.createGain();
  noise.buffer = noiseBuffer;
  filter.type = 'bandpass';
  filter.Q.value = .85;
  filter.frequency.setValueAtTime(700, now);
  filter.frequency.exponentialRampToValueAtTime(2800, now + seconds);
  noiseGain.gain.setValueAtTime(.055, now);
  noiseGain.gain.exponentialRampToValueAtTime(.0001, now + seconds);
  noise.connect(filter).connect(noiseGain).connect(master);

  [tone, overtone, noise].forEach((node) => {
    node.start(now);
    node.stop(now + seconds);
  });
  activeSoundNodes = [tone, overtone, noise];
}

function renderTabs() {
  tabs.innerHTML = `
    <button class="band-tab band-tab-all" type="button" role="tab" aria-selected="${activeBand === 'all'}"
      data-band="all" style="--band-color:#f4f0df">ALL</button>
  ` + BANDS.map((band, index) => `
    <button class="band-tab" type="button" role="tab" aria-selected="${index === activeBand}"
      data-band="${index}" style="--band-color:${band.color}">
      ${band.name}
    </button>
  `).join('');
}

function renderLibrary() {
  const query = document.querySelector('#symbol-search').value.trim().toLowerCase();
  const symbols = SYMBOLS.filter(([symbol, name, category]) =>
    (filter === 'all' || category === filter) &&
    (!query || symbol.toLowerCase().includes(query) || name.toLowerCase().includes(query)));

  grid.innerHTML = symbols.length ? symbols.map(([symbol, name]) => {
    const selected = activeBand === 'all' || BANDS[activeBand].symbols.includes(symbol);
    return `<button class="symbol-option${selected ? ' selected' : ''}" type="button"
      data-symbol="${symbol}" title="${name}" aria-label="${name}${selected ? ', selected' : ''}"
      aria-pressed="${selected}" style="--active-color:${activeBand === 'all' ? '#f4f0df' : BANDS[activeBand].color}">${symbol}</button>`;
  }).join('') : '<p class="empty-search">No symbols found.</p>';
}

function renderStage() {
  cancelAnimationFrame(morphFrame);
  const version = ++morphVersion;
  morph = null;
  const band = currentBand();
  const symbol = currentSymbol();
  const [title, explanation, example] = SYMBOL_INFO[symbol];
  stage.innerHTML = `
    <article class="morph-band selected" data-band="${activeBand}"
      style="--band-color:${band.color};--speed:${speed}" aria-label="${band.name} symbol morph">
      <div class="band-head">
        <span class="band-name">${band.name} · SYMBOL ${currentSymbolPosition() + 1}/${band.symbols.length}</span>
        <i class="band-status" aria-hidden="true"></i>
      </div>
      <div class="glyph-stage">
        <canvas class="morph-canvas" aria-hidden="true"></canvas>
        <span class="glyph">${symbol}</span>
      </div>
      <div class="symbol-explanation" aria-live="polite">
        <span class="symbol-meaning">${title}</span>
        <p>${explanation}</p>
        <code>${example}</code>
      </div>
    </article>
  `;
  stage.classList.toggle('playing', playing);
  updateDetails();
  waitForFonts.then(() => {
    if (version === morphVersion) drawSymbol(symbol);
  });
}

function updateDetails() {
  const band = currentBand();
  detailLabel.textContent = `${band.name} · ${band.symbols.length} symbol${band.symbols.length === 1 ? '' : 's'}`;
}

function currentBand() {
  return activeBand === 'all'
    ? { name: 'ALL BANDS', color: BANDS[positions.all.band].color, symbols: allSymbols() }
    : BANDS[activeBand];
}

function allSymbols() {
  return SYMBOLS.map(([symbol]) => symbol);
}

function currentSymbol() {
  if (activeBand === 'all') return allSymbols()[positions.all.symbol] || '+';
  return BANDS[activeBand].symbols[positions[activeBand]] || '+';
}

function currentSymbolPosition() {
  return activeBand === 'all' ? positions.all.symbol : positions[activeBand];
}

function sampleGlyph(symbol) {
  if (glyphCache.has(symbol)) return glyphCache.get(symbol);
  const canvas = document.createElement('canvas');
  canvas.width = 520;
  canvas.height = 420;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#fff';
  context.font = '310px "DM Serif Display", Georgia, serif';
  const metrics = context.measureText(symbol);
  context.fillText(
    symbol,
    canvas.width / 2 + (metrics.actualBoundingBoxLeft - metrics.actualBoundingBoxRight) / 2,
    canvas.height / 2 + (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2,
  );

  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
  const alpha = new Uint8Array(canvas.width * canvas.height);
  for (let index = 0; index < alpha.length; index += 1) {
    alpha[index] = pixels[index * 4 + 3];
  }
  const contours = d3.contours().size([canvas.width, canvas.height]).thresholds([128])(alpha)[0]
    .coordinates.flatMap((polygon) => polygon.map((ring, index) => ({
      hole: index > 0,
      points: ring.slice(0, -1).map(([x, y]) => [x - canvas.width / 2, y - canvas.height / 2]),
    })));
  if (!contours.length) throw new Error(`Unable to trace the glyph "${symbol}".`);
  glyphCache.set(symbol, contours);
  return contours;
}

function fitCanvas(canvas) {
  const rect = canvas.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.round(rect.width * ratio));
  const height = Math.max(1, Math.round(rect.height * ratio));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  return { width, height, ratio };
}

function drawContours(contours, color) {
  const canvas = stage.querySelector('.morph-canvas');
  if (!canvas) return;
  displayedContours = contours;
  displayedColor = color;
  stage.querySelector('.morph-band').style.setProperty('--band-color', color);
  const { width, height, ratio } = fitCanvas(canvas);
  const context = canvas.getContext('2d');
  const scale = Math.min(width / 520, height / 420) * .8;

  context.clearRect(0, 0, width, height);
  context.save();
  context.translate(width / 2, height / 2);
  context.scale(scale, scale);
  context.fillStyle = color;
  const outline = new Path2D();
  const cutouts = new Path2D();
  contours.forEach(({ points, hole }) => {
    const path = hole ? cutouts : outline;
    path.moveTo(points[0][0], points[0][1]);
    for (let index = 1; index < points.length; index += 1) {
      path.lineTo(points[index][0], points[index][1]);
    }
    path.closePath();
  });
  context.shadowColor = color;
  context.shadowBlur = 12 * ratio;
  context.globalAlpha = .18;
  context.fill(outline);
  context.shadowBlur = 0;
  context.globalAlpha = 1;
  context.fill(outline);
  // Holes must subtract ink, even when they cross an outline mid-morph.
  context.globalCompositeOperation = 'destination-out';
  context.fill(cutouts);
  context.restore();
}

function drawSymbol(symbol) {
  displayedSymbol = symbol;
  const glyph = stage.querySelector('.glyph');
  if (glyph) glyph.textContent = symbol;
  drawContours(sampleGlyph(symbol), currentBand().color);
}

function updateSymbolCopy(symbol) {
  const [title, explanation, example] = SYMBOL_INFO[symbol];
  const bandElement = stage.querySelector('.morph-band');
  if (!bandElement) return;
  bandElement.querySelector('.symbol-meaning').textContent = title;
  bandElement.querySelector('.symbol-explanation p').textContent = explanation;
  bandElement.querySelector('.symbol-explanation code').textContent = example;
  const band = currentBand();
  bandElement.querySelector('.band-name').textContent =
  `${band.name} · SYMBOL ${currentSymbolPosition() + 1}/${band.symbols.length}`;
}

function morphGlyph(bandElement, nextSymbol) {
  if (!bandElement) return;
  cancelAnimationFrame(morphFrame);
  morphVersion += 1;
  if (reducedMotion.matches) {
    morph = null;
    playMorphSound(nextSymbol, MORPH_DURATION / speed);
    updateSymbolCopy(nextSymbol);
    drawSymbol(nextSymbol);
    return;
  }
  morph = {
    pairs: prepareMorph(displayedContours, sampleGlyph(nextSymbol)),
    nextSymbol,
    mixColor: d3.interpolateRgb(displayedColor, currentBand().color),
    raw: 0,
    lastTime: performance.now(),
    copyChanged: false,
  };
  playMorphSound(nextSymbol, MORPH_DURATION / speed);
  morphFrame = requestAnimationFrame(animateMorph);
}

function animateMorph(now) {
  if (!morph || !playing) return;
  morph.raw = Math.min(1, morph.raw + (now - morph.lastTime) * speed / MORPH_DURATION);
  morph.lastTime = now;
  const raw = morph.raw;
  const progress = raw * raw * raw * (raw * (raw * 6 - 15) + 10);
  drawContours(interpolateMorph(morph.pairs, progress), morph.mixColor(progress));
  if (!morph.copyChanged && raw >= .5) {
    morph.copyChanged = true;
    updateSymbolCopy(morph.nextSymbol);
    displayedSymbol = morph.nextSymbol;
    stage.querySelector('.glyph').textContent = morph.nextSymbol;
  }
  if (raw < 1) {
    morphFrame = requestAnimationFrame(animateMorph);
  } else {
    const symbol = morph.nextSymbol;
    morph = null;
    drawSymbol(symbol);
  }
}

function advance() {
  const element = stage.querySelector('.morph-band');
  const band = currentBand();
  if (!element || !band.symbols.length) return;
  if (activeBand === 'all') {
    positions.all.symbol = (positions.all.symbol + 1) % band.symbols.length;
    positions.all.band = Math.min(
      BANDS.length - 1,
      Math.floor(positions.all.symbol / Math.ceil(band.symbols.length / BANDS.length)),
    );
  } else {
    positions[activeBand] = (positions[activeBand] + 1) % band.symbols.length;
  }
  morphGlyph(element, currentSymbol());
}

function restartTimer() {
  clearInterval(intervalId);
  if (playing) intervalId = setInterval(advance, 1800 / speed);
}

async function setPlaying(next) {
  if (next) {
    await waitForFonts;
    await unlockAudio();
  }
  if (next === playing) return;
  playing = next;
  document.body.classList.toggle('is-playing', playing);
  playButton.classList.toggle('playing', playing);
  stage.classList.toggle('playing', playing);
  playButton.querySelector('span').textContent = playing ? 'Pause morph' : 'Play morph';
  playButton.setAttribute('aria-label', playing ? 'Pause all bands' : 'Play all bands');
  stateLabel.textContent = playing ? 'MORPHING LIVE' : 'READY TO MORPH';
  if (!playing) {
    cancelAnimationFrame(morphFrame);
    stopSound();
  }
  restartTimer();
  if (playing) {
    if (morph) {
      morph.lastTime = performance.now();
      playMorphSound(morph.nextSymbol, (1 - morph.raw) * MORPH_DURATION / speed);
      morphFrame = requestAnimationFrame(animateMorph);
    } else {
      advance();
    }
  }
}

function selectBand(index) {
  if (index === activeBand) return;
  activeBand = index;
  renderTabs();
  renderLibrary();
  renderStage();
}

function toggleSymbol(symbol) {
  if (activeBand === 'all') return;
  const symbols = BANDS[activeBand].symbols;
  const index = symbols.indexOf(symbol);
  if (index >= 0) {
    if (symbols.length === 1) return;
    symbols.splice(index, 1);
    positions[activeBand] %= symbols.length;
  } else {
    symbols.push(symbol);
  }
  renderLibrary();
  renderStage();
}

window.addEventListener('resize', () => {
  if (displayedContours.length) drawContours(displayedContours, displayedColor);
});

tabs.addEventListener('click', (event) => {
  const button = event.target.closest('[data-band]');
  if (button) selectBand(button.dataset.band === 'all' ? 'all' : Number(button.dataset.band));
});

grid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-symbol]');
  if (button) toggleSymbol(button.dataset.symbol);
});

stage.addEventListener('click', (event) => {
  const band = event.target.closest('[data-band]');
  if (band) selectBand(band.dataset.band === 'all' ? 'all' : Number(band.dataset.band));
});

document.querySelector('#filters').addEventListener('click', (event) => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  filter = button.dataset.filter;
  document.querySelectorAll('.filter').forEach((item) => item.classList.toggle('active', item === button));
  renderLibrary();
});

document.querySelector('#symbol-search').addEventListener('input', renderLibrary);
playButton.addEventListener('click', () => setPlaying(!playing));
soundButton.addEventListener('click', async () => {
  soundEnabled = !soundEnabled;
  soundButton.setAttribute('aria-pressed', String(soundEnabled));
  soundButton.setAttribute('aria-label', soundEnabled ? 'Mute sound' : 'Enable sound');
  if (soundEnabled) {
    await unlockAudio();
    if (playing) playMorphSound(currentSymbol(), (morph ? 1 - morph.raw : 1) * MORPH_DURATION / speed);
  } else {
    stopSound();
  }
});

speedInput.addEventListener('input', () => {
  speed = Number(speedInput.value);
  speedValue.textContent = `${speed.toFixed(1)}×`;
  document.documentElement.style.setProperty('--speed', speed);
  restartTimer();
});

document.querySelector('#shuffle').addEventListener('click', () => {
  const pool = SYMBOLS.map(([symbol]) => symbol);
  BANDS.forEach((band, index) => {
    const shuffled = [...pool].sort(() => Math.random() - .5).slice(0, 5);
    band.symbols = shuffled;
    positions[index] = 0;
  });
  renderLibrary();
  renderStage();
});

document.querySelector('#reset').addEventListener('click', () => {
  BANDS.forEach((band, index) => {
    band.symbols = [...defaults[index].symbols];
    positions[index] = 0;
  });
  renderLibrary();
  renderStage();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopSound();
});

renderTabs();
renderLibrary();
renderStage();
