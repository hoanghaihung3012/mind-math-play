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

const tabs = document.querySelector('#band-tabs');
const grid = document.querySelector('#symbol-grid');
const stage = document.querySelector('#bands-stage');
const playButton = document.querySelector('#play');
const speedInput = document.querySelector('#speed');
const speedValue = document.querySelector('#speed-value');
const stateLabel = document.querySelector('#transport-state');
const detailLabel = document.querySelector('#transport-detail');
let morphFrame = 0;
let morphVersion = 0;
let displayedSymbol = '';

const waitForFonts = document.fonts?.ready || Promise.resolve();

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
  waitForFonts.then(() => drawSymbol(symbol));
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
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = '310px "DM Serif Display", Georgia, serif';
  context.fillText(symbol, canvas.width / 2, canvas.height / 2 + 8);

  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
  const points = [];
  for (let y = 0; y < canvas.height; y += 1) {
    for (let x = 0; x < canvas.width; x += 1) {
      if (pixels[(y * canvas.width + x) * 4 + 3] > 75) {
        points.push([x - canvas.width / 2, y - canvas.height / 2]);
      }
    }
  }

  const sorted = points.sort((a, b) => {
    const angleA = Math.atan2(a[1], a[0]);
    const angleB = Math.atan2(b[1], b[0]);
    if (Math.abs(angleA - angleB) > .001) return angleA - angleB;
    return (a[0] * a[0] + a[1] * a[1]) - (b[0] * b[0] + b[1] * b[1]);
  });
  glyphCache.set(symbol, sorted);
  return sorted;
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

function drawPoints(points, progress = 1) {
  const canvas = stage.querySelector('.morph-canvas');
  if (!canvas) return;
  const { width, height, ratio } = fitCanvas(canvas);
  const context = canvas.getContext('2d');
  const band = currentBand();
  const scale = Math.min(width / 520, height / 420) * .59;
  const spread = 1 + (1 - progress) * .04;

  context.clearRect(0, 0, width, height);
  context.save();
  context.translate(width / 2, height / 2);
  context.scale(scale, scale);
  context.fillStyle = band.color;
  context.globalCompositeOperation = 'lighter';
  context.shadowColor = band.color;
  context.shadowBlur = 1.2 / scale;
  context.beginPath();
  points.forEach(([x, y], index) => {
    const radius = 1.18 / ratio;
    context.moveTo(x * spread + radius, y * spread);
    context.arc(x * spread, y * spread, radius, 0, Math.PI * 2);
  });
  context.fill();
  context.restore();
}

function drawSymbol(symbol) {
  displayedSymbol = symbol;
  const glyph = stage.querySelector('.glyph');
  if (glyph) glyph.textContent = symbol;
  drawPoints(sampleGlyph(symbol));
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
  const version = ++morphVersion;
  const fromPoints = sampleGlyph(displayedSymbol || nextSymbol);
  const toPoints = sampleGlyph(nextSymbol);
  const pointCount = Math.max(fromPoints.length, toPoints.length);
  const from = Array.from({ length: pointCount }, (_, index) => fromPoints[index % fromPoints.length]);
  const to = Array.from({ length: pointCount }, (_, index) => toPoints[index % toPoints.length]);
  const duration = 920 / speed;
  const startedAt = performance.now();
  let copyChanged = false;

  const frame = (now) => {
    if (version !== morphVersion) return;
    const raw = Math.min(1, (now - startedAt) / duration);
    const progress = raw < .5
      ? 4 * raw * raw * raw
      : 1 - Math.pow(-2 * raw + 2, 3) / 2;
    if (!copyChanged && raw >= .5) {
      copyChanged = true;
      updateSymbolCopy(nextSymbol);
      displayedSymbol = nextSymbol;
    }
    drawPoints(from.map((point, index) => [
      point[0] + (to[index][0] - point[0]) * progress,
      point[1] + (to[index][1] - point[1]) * progress,
    ]), progress);
    if (raw < 1) morphFrame = requestAnimationFrame(frame);
    else {
      displayedSymbol = nextSymbol;
      drawPoints(to);
      const glyph = bandElement.querySelector('.glyph');
      if (glyph) glyph.textContent = nextSymbol;
    }
  };
  morphFrame = requestAnimationFrame(frame);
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
    element.style.setProperty('--band-color', BANDS[positions.all.band].color);
  } else {
    positions[activeBand] = (positions[activeBand] + 1) % band.symbols.length;
  }
  morphGlyph(element, currentSymbol());
}

function restartTimer() {
  clearInterval(intervalId);
  if (playing) intervalId = setInterval(advance, 1800 / speed);
}

function setPlaying(next) {
  playing = next;
  document.body.classList.toggle('is-playing', playing);
  playButton.classList.toggle('playing', playing);
  stage.classList.toggle('playing', playing);
  playButton.querySelector('span').textContent = playing ? 'Pause morph' : 'Play morph';
  playButton.setAttribute('aria-label', playing ? 'Pause all bands' : 'Play all bands');
  stateLabel.textContent = playing ? 'MORPHING LIVE' : 'READY TO MORPH';
  restartTimer();
  if (playing) advance();
}

function selectBand(index) {
  activeBand = index;
  cancelAnimationFrame(morphFrame);
  morphVersion += 1;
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
  if (displayedSymbol) drawPoints(sampleGlyph(displayedSymbol));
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
  if (band) selectBand(Number(band.dataset.band));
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

speedInput.addEventListener('input', () => {
  speed = Number(speedInput.value);
  speedValue.textContent = `${speed.toFixed(1)}×`;
  document.documentElement.style.setProperty('--speed', speed);
  renderStage();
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

renderTabs();
renderLibrary();
renderStage();
