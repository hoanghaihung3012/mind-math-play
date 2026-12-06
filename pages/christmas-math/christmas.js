import { compileEnvironment, parseTree, toMathML } from '../../shared/js/parser.js';

const COLORS = {
  red: '#FF4D5E',
  gold: '#F5C04A',
  green: '#3FD08A',
  mint: '#8FE3B5',
  ice: '#DDF3FF',
  brown: '#C98A55',
  cocoa: '#8A5A3C',
};

const CHRISTMAS_FUNCTIONS = [
  { name: 'Gingerbread', short: 'r = 1.45 + a cos(5θ)', lo: .45, hi: .8, color: COLORS.brown, shape: 0 },
  { name: 'Hot cocoa', short: 'x = 0.25 sin(ay)', lo: 2.5, hi: 6, color: COLORS.red, shape: 1 },
  { name: 'Snow globe', short: 'x² + (y − .45)² = a²', lo: 1.65, hi: 2.05, color: COLORS.ice, shape: 2 },
  { name: 'Figgy pudding', short: 'y = .05 + .22 cos(ax)', lo: 4, hi: 9, color: COLORS.brown, shape: 3 },
  { name: 'Stocking', short: '(x − a)² + (y + 1.3)² = .85²', lo: .45, hi: .9, color: COLORS.red, shape: 4 },
  { name: 'Christmas cracker', short: '|y| = .45 + a(|x| − .9)²', lo: .1, hi: .5, color: COLORS.gold, shape: 5 },
  { name: 'Star', short: 'r = 2.45 − a|sin(5θ/2)|', lo: .8, hi: 1.5, color: COLORS.gold, shape: 6 },
  { name: 'Christmas tree', short: 'y = 2 − n − a|x/(1+n/2)|⁰·⁶', lo: 1.25, hi: 1.75, color: COLORS.green, shape: 7 },
];
const CUSTOM_STORAGE_KEY = 'mmp_christmas_custom_functions';
let customFunctions = [];
try {
  customFunctions = JSON.parse(localStorage.getItem(CUSTOM_STORAGE_KEY) || '[]');
  if (!Array.isArray(customFunctions)) customFunctions = [];
} catch {
  customFunctions = [];
}
const NOTES = [67, 67, 69, 67, 66, 64, 64, 64, 69, 69, 71, 69, 67, 66, 62, 62, 71, 71, 72, 71, 69, 67, 64, 62, 62, 64, 69, 66, 67, 62, 67, 67, 67, 66, 66, 67, 66, 64, 62, 69, 71, 69, 69, 67, 67, 74, 62, 62, 62, 64, 69, 66, 67];
const NOTE_LENGTHS = [.4, .2, .2, .2, .2, .4, .4, .4, .4, .2, .2, .2, .2, .4, .4, .4, .4, .2, .2, .2, .2, .4, .4, .2, .2, .4, .4, .4, .8, .4, .4, .4, .4, .8, .4, .4, .4, .4, .8, .4, .4, .2, .2, .2, .2, .4, .4, .2, .2, .4, .4, .4, 1.2];
let DURATION = 27.6;
let BEAT = .4;
const NOTE_TIMES = NOTE_LENGTHS.reduce((times, length, index) => {
  times.push(index ? times[index - 1] + NOTE_LENGTHS[index - 1] : 0);
  return times;
}, []);
const sectionDuration = () => DURATION / CHRISTMAS_FUNCTIONS.length;
const MORPH_TIME = .55;
const audioInput = document.querySelector('#christmas-audio');
audioInput.loop = true;

const canvas = document.querySelector('#christmas-canvas');
const context = canvas.getContext('2d');
const audio = document.querySelector('#christmas-audio');
const playButton = document.querySelector('#play');
const progress = document.querySelector('#progress');
const timeLabel = document.querySelector('#time');
const title = document.querySelector('#stage-title');
const formula = document.querySelector('#live-formula');
const parameterValue = document.querySelector('#parameter-value');
const christmasList = document.querySelector('#christmas-list');
const customList = document.querySelector('#custom-list');
const emptyCustom = document.querySelector('#empty-custom');
const customCount = document.querySelector('#custom-count');
const autoButton = document.querySelector('#auto-mode');
const trackSelect = document.querySelector('#track-select');
let activeTab = 'loop';
let selected = 'auto';
let selectedCustom = null;
let currentIndex = 0;
let animationFrame = 0;
let startOffset = 0;
let syntheticPlaying = false;


function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`;
}

function currentBeat(t) {
  const beatPhase = (t % BEAT) / BEAT;
  return Math.exp(-beatPhase * 9.5);
}

function noteDrive(t) {
  let index = 0;
  for (let i = 0; i < NOTE_TIMES.length; i += 1) if (NOTE_TIMES[i] <= t) index = i;
  const pitch = (NOTES[index] - 62) / 12;
  return .43 * pitch + .57 * Math.exp(-(t - NOTE_TIMES[index]) * 4.5);
}

function activeIndex(t) {
  if (activeTab === 'custom') return selectedCustom ?? 0;
  if (selected !== 'auto') return selected;
  return Math.min(CHRISTMAS_FUNCTIONS.length - 1, Math.floor(t / sectionDuration()));
}

function activeFunctions() {
  return activeTab === 'loop' ? CHRISTMAS_FUNCTIONS : customFunctions;
}

function parameterAt(index, t) {
  const item = activeFunctions()[index];
  return item.lo + (item.hi - item.lo) * Math.max(0, Math.min(1, noteDrive(t)));
}

function points(count, callback) {
  return Array.from({ length: count }, (_, index) => callback(index / (count - 1)));
}

function resamplePath(path, count = 180) {
  const source = path.length > 1 ? path : [[0, 0], [0, 0]];
  const lengths = [0];
  for (let i = 1; i < source.length; i += 1) {
    lengths.push(lengths[i - 1] + Math.hypot(
      source[i][0] - source[i - 1][0],
      source[i][1] - source[i - 1][1],
    ));
  }
  const total = lengths.at(-1) || 1;
  return Array.from({ length: count }, (_, index) => {
    const target = index * total / (count - 1);
    let segment = 1;
    while (segment < lengths.length - 1 && lengths[segment] < target) segment += 1;
    const start = lengths[segment - 1];
    const span = Math.max(.0001, lengths[segment] - start);
    const mix = (target - start) / span;
    return [
      source[segment - 1][0] + (source[segment][0] - source[segment - 1][0]) * mix,
      source[segment - 1][1] + (source[segment][1] - source[segment - 1][1]) * mix,
    ];
  });
}

function morphParts(from, to, progress) {
  const count = Math.max(from.length, to.length);
  return Array.from({ length: count }, (_, index) => {
    const destination = to[index];
    const source = from[index];
    if (!source && destination) {
      const cx = destination.reduce((sum, point) => sum + point[0], 0) / destination.length;
      const cy = destination.reduce((sum, point) => sum + point[1], 0) / destination.length;
      return resamplePath(destination).map((point) => [
        cx + (point[0] - cx) * progress,
        cy + (point[1] - cy) * progress,
      ]);
    }
    if (source && !destination) {
      const cx = source.reduce((sum, point) => sum + point[0], 0) / source.length;
      const cy = source.reduce((sum, point) => sum + point[1], 0) / source.length;
      return resamplePath(source).map((point) => [
        point[0] + (cx - point[0]) * progress,
        point[1] + (cy - point[1]) * progress,
      ]);
    }
    const a = resamplePath(source);
    const b = resamplePath(destination);
    return a.map((point, pointIndex) => [
      point[0] + (b[pointIndex][0] - point[0]) * progress,
      point[1] + (b[pointIndex][1] - point[1]) * progress,
    ]);
  });
}

function parseCustomFormula(input) {
  const match = input.trim().match(/^(y|r)\s*=\s*(.+)$/i);
  if (!match) throw new Error('Start with “y =” or “r =”, for example r = 1.5 + a sin(6θ).');
  const type = match[1].toLowerCase();
  const mode = type === 'r' ? 'custom-r' : 'custom-x';
  const tree = parseTree(match[2], mode);
  return { type, tree, evaluate: compileEnvironment(tree) };
}

function customShapePoints(formulaText, a) {
  const { type, evaluate } = parseCustomFormula(formulaText);
  const path = points(260, (u) => {
    if (type === 'r') {
      const theta = u * Math.PI * 2;
      const radius = evaluate({ x: theta, a });
      if (!Number.isFinite(radius)) return [NaN, NaN];
      return [radius * Math.cos(theta), radius * Math.sin(theta)];
    }
    const x = -2.5 + u * 5;
    const y = evaluate({ x, a });
    if (!Number.isFinite(y)) return [NaN, NaN];
    return [x, y];
  });
  return [path];
}

function shapePoints(item, a, t) {
  if (item.custom) return customShapePoints(item.expression, a);
  const shape = item.shape;
  const circle = (cx, cy, r) => points(160, (u) => [cx + r * Math.cos(u * Math.PI * 2), cy + r * Math.sin(u * Math.PI * 2)]);
  if (shape === 0) {
    return [points(220, (u) => {
      const th = u * Math.PI * 2;
      const r = 1.45 + a * Math.cos(5 * (th - Math.PI / 2));
      return [r * Math.cos(th), -.25 + r * Math.sin(th)];
    }), circle(-.23, .72, .1), circle(.23, .72, .1), circle(0, .1, .13), circle(0, -.42, .13)];
  }

  if (shape === 1) {
    const cup = [[-1.2,-2.1],[.8,-2.1],[.8,.3],[-1.2,.3],[-1.2,-2.1]];
    return [cup, circle(.95, -.85, .58), points(90, (u) => [-.45 + .25 * Math.sin(a * (u * 1.9 + .55) - t * 5), .55 + u * 1.9]), points(90, (u) => [.25 + .25 * Math.sin(a * (u * 1.9 + .55) - t * 5 + 2), .4 + u * 1.9]), circle(-.2, .3, 1).map(([x,y]) => [x * .95, y * .13 + .25])];
  }
  if (shape === 2) {
    return [circle(0, .45, a), [[-1.3,.45-a+.15],[1.3,.45-a+.15],[1.7,-2.35],[-1.7,-2.35],[-1.3,.45-a+.15]], [[-.75,-.55],[.75,-.55],[0,1.3],[-.75,-.55]], [[-.15,-.9],[.15,-.9],[.15,-.55],[-.15,-.55],[-.15,-.9]], circle(0, 1.45, .2)];
  }
  if (shape === 3) {
    const icing = points(120, (u) => {
      const x = 1.55 - u * 3.1;
      return [x, .55 + .22 * Math.cos(a * x) + Math.sqrt(Math.max(0, 3.24 - x * x)) * .5];
    });
    return [circle(0, -.45, 1.8), [...icing, ...icing.slice(0, 1)], circle(-.5, 1.65, .28), circle(.5, 1.65, .28), circle(0, 1.43, .2)];
  }
  if (shape === 4) {
    const stocking = [[-1,-1.55],[-.05,-1.55]];
    const foot = points(80, (u) => [a + .85 * Math.cos(-Math.PI / 2 + u * Math.PI), -1.3 + .85 * Math.sin(-Math.PI / 2 + u * Math.PI)]);
    return [[[-1, 1.8],[.45,1.8],[.45,-.8],...foot,...stocking,[-1,1.8]], [[-1.1,1.45],[.5,1.45],[.5,2.15],[-1.1,2.15],[-1.1,1.45]], circle(-.95, 2.4, .2)];
  }
  if (shape === 5) {
    const outline = points(180, (u) => {
      const x = -2.4 + u * 4.8;
      return [x, .45 + a * Math.max(Math.abs(x) - .9, 0) ** 2];
    });
    const bottom = outline.map(([x,y]) => [x,-y]).reverse();
    return [[...outline, ...bottom, outline[0]], [[-.9,-.45],[-.9,.45]], [[.9,-.45],[.9,.45]]];
  }
  if (shape === 6) {
    return [points(300, (u) => {
      const th = u * Math.PI * 2;
      const r = 2.45 - a * Math.abs(Math.sin(5 * th / 2));
      return [r * Math.sin(th), r * Math.cos(th)];
    }), circle(0, 0, .25)];
  }
  const tiers = [];
  for (let n = 0; n < 3; n += 1) {
    const tier = points(120, (u) => {
      const x = (u * 2 - 1) * (1 + n / 2) * Math.pow(1.4 / a, 1 / .6);
      return [x, 2 - n - a * Math.pow(Math.abs(x / (1 + n / 2)), .6)];
    });
    const width = (1 + n / 2) * Math.pow(1.4 / a, 1 / .6);
    tiers.push([...tier, [-width, 2 - n - 1.4], [width, 2 - n - 1.4], tier[0]]);
  }
  return [starPoints(.45, 0, 2.3), ...tiers, [[-.3,-2],[.3,-2],[.3,-1.4],[-.3,-1.4],[-.3,-2]]];
}

function starPoints(radius, cx, cy) {
  return points(200, (u) => {
    const th = u * Math.PI * 2;
    const r = radius - .05 * Math.abs(Math.sin(2.5 * th));
    return [cx + r * Math.sin(th), cy + r * Math.cos(th)];
  });
}

function fitCanvas() {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
  }
  return { width, height, ratio };
}

function draw(t) {
  const { width, height, ratio } = fitCanvas();
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  const cx = width / 2;
  const cy = height / 2 + 20;
  const scale = Math.min(width / 6.4, height / 6.6);

  context.strokeStyle = 'rgba(143, 227, 181, .13)';
  context.lineWidth = 1;
  for (let x = -3; x <= 3; x += .5) {
    context.beginPath(); context.moveTo(cx + x * scale, 0); context.lineTo(cx + x * scale, height); context.stroke();
  }
  for (let y = -3; y <= 3; y += .5) {
    context.beginPath(); context.moveTo(0, cy + y * scale); context.lineTo(width, cy + y * scale); context.stroke();
  }
  context.strokeStyle = 'rgba(169, 196, 180, .42)';
  context.beginPath(); context.moveTo(cx, 0); context.lineTo(cx, height); context.moveTo(0, cy); context.lineTo(width, cy); context.stroke();

  const items = activeFunctions();
  if (!items.length) {
    title.textContent = 'Your graph goes here';
    formula.textContent = 'Add or randomize a function to begin';
    parameterValue.textContent = 'a = —';
    return;
  }
  currentIndex = Math.min(activeIndex(t), items.length - 1);
  const item = items[currentIndex];
  const a = parameterAt(currentIndex, t);
  const bounce = currentBeat(t);
  const sx = 1 - .035 * bounce;
  const sy = 1 + .07 * bounce;
  let parts = shapePoints(item, a, t);
  if (activeTab === 'loop' && selected === 'auto' && currentIndex > 0) {
    const sectionTime = t - currentIndex * sectionDuration();
    if (sectionTime < MORPH_TIME) {
      const raw = sectionTime / MORPH_TIME;
      const eased = raw * raw * (3 - 2 * raw);
      const previousItem = CHRISTMAS_FUNCTIONS[currentIndex - 1];
      const previous = shapePoints(previousItem, parameterAt(currentIndex - 1, t), t);
      parts = morphParts(previous, parts, eased);
    }
  }
  const palette = [item.color, COLORS.ice, COLORS.gold, COLORS.red, COLORS.green];

  parts.forEach((part, partIndex) => {
    context.beginPath();
    part.forEach(([x, y], pointIndex) => {
      const px = cx + x * scale * sx;
      const stretchedY = -2.45 + (y + 2.45) * sy;
      const py = cy - stretchedY * scale;
      if (pointIndex === 0) context.moveTo(px, py); else context.lineTo(px, py);
    });
    if (partIndex === 0 || currentIndex === 2) context.fillStyle = palette[partIndex % palette.length] + '36';
    else context.fillStyle = 'transparent';
    if (part.length > 4) context.fill();
    context.strokeStyle = palette[partIndex % palette.length];
    context.lineWidth = partIndex === 0 ? 2.4 : 1.8;
    context.shadowColor = palette[partIndex % palette.length];
    context.shadowBlur = 5;
    context.stroke();
  });
  context.shadowBlur = 0;
  title.textContent = item.name;
  if (item.custom) {
    const parsed = parseCustomFormula(item.expression);
    formula.innerHTML = `<math><mi>${parsed.type}</mi><mo>=</mo></math> ${toMathML(parsed.tree)} <span>· a = ${a.toFixed(2)}</span>`;
  } else {
    formula.textContent = `${item.short}  ·  a = ${a.toFixed(2)}`;
  }
  parameterValue.textContent = `a = ${a.toFixed(2)}`;
  [...document.querySelectorAll('.function-choice')].forEach((button) => {
    button.classList.toggle('active',
      button.dataset.collection === activeTab && Number(button.dataset.function) === currentIndex);
  });
}

function loop() {
  const t = audio.currentTime || startOffset;
  draw(t % DURATION);
  progress.value = t % DURATION;
  timeLabel.textContent = `${formatTime(t % DURATION)} / ${formatTime(DURATION)}`;
  animationFrame = requestAnimationFrame(loop);
}

function createSnow() {
  const snow = document.querySelector('#snow');
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < 52; i += 1) {
    const flake = document.createElement('i');
    flake.className = 'flake';
    flake.style.left = `${Math.random() * 100}%`;
    flake.style.setProperty('--size', `${1 + Math.random() * 3}px`);
    flake.style.setProperty('--opacity', `${.22 + Math.random() * .62}`);
    flake.style.setProperty('--duration', `${8 + Math.random() * 13}s`);
    flake.style.setProperty('--delay', `${-Math.random() * 18}s`);
    flake.style.setProperty('--drift', `${-28 + Math.random() * 56}px`);
    fragment.append(flake);
  }
  snow.append(fragment);
}

function choose(index) {
  if (activeTab === 'loop') {
    selected = index;
    autoButton.classList.toggle('active', selected === 'auto');
    autoButton.setAttribute('aria-pressed', String(selected === 'auto'));
  } else {
    selectedCustom = index;
  }
  if (index !== 'auto') currentIndex = index;
  draw(audio.currentTime || 0);
}

function renderChristmasList() {
  christmasList.innerHTML = CHRISTMAS_FUNCTIONS.map((item, index) => `
    <button class="function-choice" type="button" data-collection="loop" data-function="${index}" style="--item-color:${item.color}">
      <span class="function-number">${String(index + 1).padStart(2, '0')}</span>
      <span class="function-name">${item.name}</span>
      <code>f${index + 1}</code>
    </button>
  `).join('');
}

function renderCustomList() {
  customList.innerHTML = customFunctions.map((item, index) => `
    <div class="custom-function-row">
      <button class="function-choice custom" type="button" data-collection="custom" data-function="${index}" style="--item-color:${item.color}">
        <span class="function-number">${String(index + 1).padStart(2, '0')}</span>
        <span class="function-name">${item.name}</span>
      </button>
      <button class="delete-function" type="button" data-delete="${index}" aria-label="Delete ${item.name}">×</button>
    </div>
  `).join('');
  emptyCustom.hidden = customFunctions.length > 0;
  customCount.textContent = customFunctions.length;
}

function persistCustomFunctions() {
  try { localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(customFunctions)); } catch {}
}

renderChristmasList();
renderCustomList();

christmasList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-function]');
  if (button) choose(Number(button.dataset.function));
});
customList.addEventListener('click', (event) => {
  const remove = event.target.closest('[data-delete]');
  if (remove) {
    const index = Number(remove.dataset.delete);
    customFunctions.splice(index, 1);
    selectedCustom = customFunctions.length ? Math.min(index, customFunctions.length - 1) : null;
    persistCustomFunctions();
    renderCustomList();
    draw(audio.currentTime || 0);
    return;
  }
  const button = event.target.closest('[data-function]');
  if (button) choose(Number(button.dataset.function));
});

document.querySelectorAll('[data-tab]').forEach((tab) => {
  tab.addEventListener('click', () => {
    activeTab = tab.dataset.tab;
    document.querySelectorAll('[data-tab]').forEach((button) => {
      const selectedTab = button.dataset.tab === activeTab;
      button.classList.toggle('active', selectedTab);
      button.setAttribute('aria-selected', String(selectedTab));
    });
    document.querySelector('#loop-panel').hidden = activeTab !== 'loop';
    document.querySelector('#custom-panel').hidden = activeTab !== 'custom';
    if (activeTab === 'custom' && customFunctions.length && selectedCustom === null) selectedCustom = 0;
    draw(audio.currentTime || 0);
  });
});
const customToggle = document.querySelector('#toggle-custom');
const customForm = document.querySelector('#custom-form');
customToggle.addEventListener('click', () => {
  const open = customForm.hidden;
  customForm.hidden = !open;
  customToggle.setAttribute('aria-expanded', String(open));
  customToggle.textContent = open ? '−' : '+';
  if (open) document.querySelector('#custom-name').focus();
});
const customFormulaInput = document.querySelector('#custom-formula');
const customPreview = document.querySelector('#custom-preview');
const randomNames = ['Aurora rose', 'Polar snowflake', 'Dancing ribbon', 'Winter star', 'Frost orbit', 'Candy spiral'];
const randomFormulas = [
  () => `r = 1.45 + a cos(${2 + Math.floor(Math.random() * 6)}θ)`,
  () => `r = 1.6 + a sin(${3 + Math.floor(Math.random() * 6)}θ)`,
  () => `r = .65 + a cos(${2 + Math.floor(Math.random() * 5)}θ)^2`,
  () => `y = .28 sin(${2 + Math.floor(Math.random() * 5)}x) + a cos(x)`,
  () => `y = a sin(${2 + Math.floor(Math.random() * 5)}x + .5)`,
];

function addCustomFunction(name, expression) {
  parseCustomFormula(expression);
  customShapePoints(expression, .8);
  customFunctions.push({
    name,
    short: expression,
    lo: .55,
    hi: 1.35,
    color: COLORS.mint,
    custom: true,
    expression,
  });
  persistCustomFunctions();
  renderCustomList();
  if (activeTab !== 'custom') document.querySelector('#custom-tab').click();
  choose(customFunctions.length - 1);
}

document.querySelector('#random-function').addEventListener('click', () => {
  const expression = randomFormulas[Math.floor(Math.random() * randomFormulas.length)]();
  const baseName = randomNames[Math.floor(Math.random() * randomNames.length)];
  const sameNameCount = customFunctions.filter((item) => item.name.startsWith(baseName)).length;
  addCustomFunction(sameNameCount ? `${baseName} ${sameNameCount + 1}` : baseName, expression);
});

customFormulaInput.addEventListener('input', () => {
  try {
    const parsed = parseCustomFormula(customFormulaInput.value);
    customPreview.classList.remove('bad');
    customPreview.innerHTML = `<math><mi>${parsed.type}</mi><mo>=</mo></math> ${toMathML(parsed.tree)}`;
  } catch (error) {
    customPreview.classList.add('bad');
    customPreview.textContent = error.message;
  }
});
customForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = document.querySelector('#custom-name').value.trim();
  const expression = document.querySelector('#custom-formula').value.trim();
  const error = document.querySelector('#custom-error');
  try {
    addCustomFunction(name, expression);
    customForm.reset();
    customForm.hidden = true;
    customToggle.setAttribute('aria-expanded', 'false');
    customToggle.textContent = '+';
    customPreview.classList.remove('bad');
    customPreview.textContent = 'r = 1.5 + a sin(6θ)';
    error.textContent = '';
  } catch (cause) {
    error.textContent = cause.message;
  }
});
autoButton.addEventListener('click', () => choose('auto'));
playButton.addEventListener('click', async () => {
  if (audio.paused) await audio.play();
  else audio.pause();
});
audio.addEventListener('play', () => document.body.classList.add('playing'));
audio.addEventListener('pause', () => document.body.classList.remove('playing'));
audio.addEventListener('ended', () => {
  audio.currentTime = 0;
  if (syntheticPlaying) audio.play();
});
audio.addEventListener('loadedmetadata', () => {
  DURATION = audio.duration || DURATION;
  progress.max = audio.duration;
  timeLabel.textContent = `0:00 / ${formatTime(audio.duration)}`;
});
progress.addEventListener('input', () => {
  audio.currentTime = Number(progress.value);
  draw(audio.currentTime);
});
trackSelect.addEventListener('change', async () => {
  const option = trackSelect.selectedOptions[0];
  const wasPlaying = !audio.paused;
  audio.pause();
  audio.src = `../../assets/audio/${trackSelect.value}`;
  BEAT = 60 / Number(option.dataset.bpm);
  const metadataReady = new Promise((resolve) => {
    audio.addEventListener('loadedmetadata', resolve, { once: true });
  });
  audio.load();
  await metadataReady;
  DURATION = audio.duration;
  progress.value = 0;
  progress.max = DURATION;
  draw(0);
  timeLabel.textContent = `0:00 / ${formatTime(DURATION)}`;
  if (wasPlaying) await audio.play();
});
document.querySelector('#sound-toggle').addEventListener('click', (event) => {
  audio.muted = !audio.muted;
  event.currentTarget.setAttribute('aria-pressed', String(audio.muted));
});
window.addEventListener('resize', () => draw(audio.currentTime || 0));

createSnow();
draw(0);
cancelAnimationFrame(animationFrame);
animationFrame = requestAnimationFrame(loop);
