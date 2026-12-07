import { interpolateMorph, prepareMorph } from './glyph-morph.js';
import { DEFAULT_BANDS, SYMBOL_INFO, SYMBOLS } from './symbol-library.js';

const BANDS = DEFAULT_BANDS.map((band) => ({ ...band, symbols: [...band.symbols] }));
let activeBand = 'all';
let filter = 'all';
let playing = false;
let intervalId = null;
let speed = 1;
const positions = BANDS.map(() => 0);
positions.all = { symbol: 0, band: 0 };
const glyphCache = new Map();
const MORPH_DURATION = 1180;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const bandSelect = document.querySelector('#band-select');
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

const glyphFont = getComputedStyle(document.documentElement).getPropertyValue('--math').trim();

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

function renderBandPicker() {
  const all = document.createElement('option');
  all.value = 'all';
  all.textContent = 'ALL BANDS';
  const groups = new Map();
  BANDS.forEach((band, index) => {
    if (!groups.has(band.group)) {
      const group = document.createElement('optgroup');
      group.label = band.group;
      groups.set(band.group, group);
    }
    const option = document.createElement('option');
    option.value = String(index);
    option.textContent = `${band.name} · ${band.title}`;
    groups.get(band.group).append(option);
  });
  bandSelect.replaceChildren(all, ...groups.values());
  bandSelect.value = String(activeBand);
}

function renderLibrary() {
  const query = document.querySelector('#symbol-search').value.trim().toLowerCase();
  const symbols = SYMBOLS.filter(([symbol, name, category, explanation]) =>
    (filter === 'all' || category === filter) &&
    (!query || symbol.toLowerCase().includes(query) || name.toLowerCase().includes(query) ||
      explanation.toLowerCase().includes(query)));

  if (!symbols.length) {
    grid.innerHTML = '<p class="empty-search">No characters found.</p>';
    return;
  }
  grid.replaceChildren(...symbols.map(([symbol, name]) => {
    const selected = activeBand === 'all'
      ? BANDS.some((band) => band.symbols.includes(symbol))
      : BANDS[activeBand].symbols.includes(symbol);
    const button = document.createElement('button');
    button.className = `symbol-option${selected ? ' selected' : ''}${[...symbol].length > 1 ? ' multi-glyph' : ''}`;
    button.type = 'button';
    button.dataset.symbol = symbol;
    button.title = name;
    button.setAttribute('aria-label', `${name}${selected ? ', selected' : ''}`);
    button.setAttribute('aria-pressed', String(selected));
    button.style.setProperty('--active-color', activeBand === 'all' ? '#f4f0df' : BANDS[activeBand].color);
    button.textContent = symbol;
    return button;
  }));
}

function renderStage() {
  cancelAnimationFrame(morphFrame);
  const version = ++morphVersion;
  morph = null;
  const band = currentBand();
  const symbol = currentSymbol();
  stage.innerHTML = `
    <article class="morph-band selected" data-band="${activeBand}"
      style="--band-color:${band.color};--speed:${speed}" aria-label="${band.name} symbol morph">
      <div class="band-head">
        <div class="band-heading">
          <span class="band-name"></span>
          <a class="band-title" target="_blank" rel="noopener noreferrer"></a>
        </div>
        <i class="band-status" aria-hidden="true"></i>
      </div>
      <div class="glyph-stage">
        <canvas class="morph-canvas" aria-hidden="true"></canvas>
        <span class="glyph"></span>
      </div>
      <div class="symbol-explanation" aria-live="polite">
        <span class="symbol-meaning"></span>
        <p></p>
        <code></code>
      </div>
    </article>
  `;
  stage.querySelector('.glyph').textContent = symbol;
  updateSymbolCopy(symbol);
  stage.classList.toggle('playing', playing);
  updateDetails();
  waitForFonts.then(() => {
    if (version === morphVersion) drawSymbol(symbol);
  });
}

function updateDetails() {
  const band = currentBand();
  const count = activeBand === 'all'
    ? BANDS.reduce((total, item) => total + item.symbols.length, 0)
    : band.symbols.length;
  detailLabel.textContent = `${activeBand === 'all' ? `${BANDS.length} bands` : band.name} · ${count} symbol${count === 1 ? '' : 's'}`;
}

function currentBand() {
  return BANDS[activeBand === 'all' ? positions.all.band : activeBand];
}

function currentSymbol() {
  return currentBand().symbols[currentSymbolPosition()];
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
  context.font = `310px ${glyphFont}`;
  let metrics = context.measureText(symbol);
  const scale = Math.min(
    1,
    (canvas.width - 40) / (metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight),
    (canvas.height - 40) / (metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent),
  );
  if (scale < 1) {
    context.font = `${310 * scale}px ${glyphFont}`;
    metrics = context.measureText(symbol);
  }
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
  bandElement.setAttribute('aria-label', `${currentBand().name} symbol morph`);
  bandElement.querySelector('.symbol-meaning').textContent = title;
  bandElement.querySelector('.symbol-explanation p').textContent = explanation;
  bandElement.querySelector('.symbol-explanation code').textContent = example;
  const band = currentBand();
  bandElement.querySelector('.band-name').textContent =
    `${band.name} · SYMBOL ${currentSymbolPosition() + 1}/${band.symbols.length}`;
  const titleLink = bandElement.querySelector('.band-title');
  titleLink.textContent = band.title;
  titleLink.href = band.sourceUrl;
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
    positions.all.symbol += 1;
    if (positions.all.symbol === band.symbols.length) {
      positions.all.symbol = 0;
      positions.all.band = (positions.all.band + 1) % BANDS.length;
    }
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
  playButton.setAttribute('aria-label', playing ? 'Pause morph' : 'Play morph');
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
  bandSelect.value = String(index);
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

bandSelect.addEventListener('change', () => {
  selectBand(bandSelect.value === 'all' ? 'all' : Number(bandSelect.value));
});

grid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-symbol]');
  if (button) toggleSymbol(button.dataset.symbol);
});

stage.addEventListener('click', (event) => {
  if (event.target.closest('a')) return;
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
  positions.all = { symbol: 0, band: 0 };
  renderLibrary();
  renderStage();
});

document.querySelector('#reset').addEventListener('click', () => {
  BANDS.forEach((band, index) => {
    band.symbols = [...DEFAULT_BANDS[index].symbols];
    positions[index] = 0;
  });
  positions.all = { symbol: 0, band: 0 };
  renderLibrary();
  renderStage();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopSound();
});

renderBandPicker();
renderLibrary();
// Request all fallback fonts before caching any glyph outlines.
grid.getBoundingClientRect();
const waitForFonts = document.fonts?.ready || Promise.resolve();
renderStage();
