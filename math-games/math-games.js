const { Engine, Bodies, Body, Composite, Events } = Matter;

const canvas = document.querySelector('#suika-canvas');
const context = canvas.getContext('2d');
const guide = document.querySelector('#drop-guide');
const scoreNode = document.querySelector('#score');
const bestNode = document.querySelector('#best-score');
const nextNode = document.querySelector('#next-symbol');
const flashNode = document.querySelector('#score-flash');
const progressNode = document.querySelector('#evolution-progress');
const evolutionNode = document.querySelector('#evolution-list');
const message = document.querySelector('#game-message');
const finalScore = document.querySelector('#final-score');
const restartButton = document.querySelector('#restart-button');
const playAgainButton = document.querySelector('#play-again-button');
const soundButton = document.querySelector('#sound-button');
const soundIcon = document.querySelector('#sound-icon');
const soundLabel = document.querySelector('#sound-label');
const suikaPanel = document.querySelector('#suika-panel');
const panel2048 = document.getElementById('2048-panel');
const board2048 = document.querySelector('#math-2048-board');
const score2048Node = document.querySelector('#score-2048');
const best2048Node = document.querySelector('#best-2048');
const restart2048Button = document.querySelector('#restart-2048');
const boardBanner = document.querySelector('#board-banner');
const boardBannerKicker = document.querySelector('#board-banner-kicker');
const boardBannerTitle = document.querySelector('#board-banner-title');
const keepPlayingButton = document.querySelector('#keep-playing');
const tryAgain2048Button = document.querySelector('#try-again-2048');

const LEVELS = [
  { symbol: '1', color: '#35d4ec', radius: 22, points: 2 },
  { symbol: '2', color: '#58e0a5', radius: 27, points: 4 },
  { symbol: '+', color: '#ffad4c', radius: 32, points: 8, shape: 'plus' },
  { symbol: '×', color: '#ff6b87', radius: 37, points: 16, shape: 'cross' },
  { symbol: 'x', color: '#b98cff', radius: 42, points: 32, shape: 'circle' },
  { symbol: '√', color: '#55d8bb', radius: 47, points: 64, shape: 'polygon' },
  { symbol: '∑', color: '#f5cd5f', radius: 52, points: 128, shape: 'polygon' },
  { symbol: 'π', color: '#61a9ff', radius: 57, points: 256, shape: 'pi' },
  { symbol: 'φ', color: '#ff8fbd', radius: 62, points: 512, shape: 'polygon' },
  { symbol: 'Ω', color: '#8ae67b', radius: 67, points: 1024, shape: 'circle' },
  { symbol: '∞', color: '#f4f0df', radius: 72, points: 2048, shape: 'circle' },
];

class GameAudio {
  constructor() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    this.context = null;
    this.master = null;
    this.muted = false;
    this.supported = Boolean(AudioContext);
    this.AudioContext = AudioContext;
    this.lastImpact = 0;
    this.ambientTimer = 0;
    this.ambientStep = 0;
    this.ambientNotes = [
      [261.63, 329.63, 392.00, 493.88],
      [220.00, 293.66, 349.23, 440.00],
      [174.61, 261.63, 329.63, 392.00],
      [196.00, 293.66, 392.00, 493.88],
    ];
    try {
      this.muted = localStorage.getItem('mmp_suika_muted') === 'true';
    } catch {}
  }

  unlock() {
    if (!this.supported || this.muted) return;
    if (!this.context) {
      this.context = new this.AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = .34;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === 'suspended') this.context.resume();
    this.startAmbient();
  }

  tone(frequency, duration, options = {}) {
    if (this.muted || !this.context) return;
    const {
      delay = 0,
      volume = .12,
      type = 'sine',
      endFrequency = frequency,
    } = options;
    const start = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + .012);
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start(start);
    oscillator.stop(start + duration + .03);
  }

  piano(frequency, duration = 1.8, options = {}) {
    if (this.muted || !this.context) return;
    const { delay = 0, volume = .028 } = options;
    const start = this.context.currentTime + delay;
    [
      { ratio: 1, gain: 1, decay: 1 },
      { ratio: 2, gain: .16, decay: .55 },
      { ratio: 3, gain: .055, decay: .34 },
    ].forEach((partial) => {
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = partial.ratio === 1 ? 'triangle' : 'sine';
      oscillator.frequency.setValueAtTime(frequency * partial.ratio, start);
      oscillator.detune.setValueAtTime((partial.ratio - 1) * 1.6, start);
      gain.gain.setValueAtTime(.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume * partial.gain, start + .018);
      gain.gain.exponentialRampToValueAtTime(.0001, start + duration * partial.decay);
      oscillator.connect(gain);
      gain.connect(this.master);
      oscillator.start(start);
      oscillator.stop(start + duration + .05);
    });
  }

  startAmbient() {
    if (this.muted || !this.context || this.ambientTimer) return;
    const playPhrase = () => {
      if (this.muted || !this.context) return;
      const chord = this.ambientNotes[this.ambientStep % this.ambientNotes.length];
      this.piano(chord[0] / 2, 3.4, { volume: .017 });
      this.piano(chord[2], 2.6, { delay: .72, volume: .022 });
      this.piano(chord[3], 2.3, { delay: 2.05, volume: .017 });
      this.piano(chord[1] * 2, 2.1, { delay: 3.45, volume: .012 });
      this.ambientStep++;
      this.ambientTimer = window.setTimeout(playPhrase, 5600);
    };
    playPhrase();
  }

  stopAmbient() {
    window.clearTimeout(this.ambientTimer);
    this.ambientTimer = 0;
  }

  impact(strength) {
    const now = performance.now();
    if (this.muted || !this.context || now - this.lastImpact < 72) return;
    this.lastImpact = now;
    const volume = clamp(strength, 0, 1) * .045 + .012;
    this.tone(118 + strength * 70, .075, { volume, type: 'triangle', endFrequency: 72 });
  }

  drop(level) {
    this.unlock();
    this.tone(520 + level * 18, .11, { volume: .085, type: 'sine', endFrequency: 240 + level * 8 });
  }

  merge(level, combo) {
    this.unlock();
    const base = 392 * 2 ** (Math.min(level, 10) / 24);
    const notes = level === 10 ? [base, base * 1.25, base * 1.5, base * 2] : [base, base * 1.25, base * 1.5];
    notes.forEach((frequency, index) => {
      this.piano(frequency, .9 + index * .08, {
        delay: index * .12,
        volume: .035 + Math.min(combo, 5) * .004,
      });
    });
  }

  reset() {
    this.unlock();
    this.piano(293.66, 1.2, { volume: .028 });
    this.piano(440, 1.15, { delay: .34, volume: .024 });
  }

  gameOver() {
    this.unlock();
    [392, 330, 247, 165].forEach((frequency, index) => {
      this.tone(frequency, .25, { delay: index * .13, volume: .075, type: 'triangle' });
    });
  }

  toggle() {
    this.muted = !this.muted;
    if (this.muted) this.stopAmbient();
    if (!this.muted) {
      this.unlock();
      this.tone(660, .1, { volume: .055 });
      this.tone(880, .12, { delay: .07, volume: .05 });
    }
    try { localStorage.setItem('mmp_suika_muted', String(this.muted)); } catch {}
    updateSoundButton();
  }
}

const audio = new GameAudio();

let bestScore = 0;
try {
  bestScore = Number(localStorage.getItem('mmp_suika_best')) || 0;
} catch {}

const state = {
  engine: null,
  bodies: [],
  walls: [],
  merges: [],
  effects: [],
  width: 0,
  height: 0,
  dpr: 1,
  aimX: 0,
  nextLevel: 0,
  currentLevel: 0,
  score: 0,
  highest: 0,
  combo: 0,
  comboUntil: 0,
  lastDrop: 0,
  gameOver: false,
  overflowTime: 0,
  frame: 0,
  lastTime: performance.now(),
};

evolutionNode.innerHTML = LEVELS.map((level, index) => (
  `<li data-level="${index}" style="--symbol-color:${level.color}">${level.symbol}</li>`
)).join('');

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function scale() {
  return clamp(Math.min(state.width / 760, state.height / 620), .62, 1);
}

function radiusFor(level) {
  return LEVELS[level].radius * scale();
}

function wallGeometry() {
  const margin = Math.max(30, state.width * .13);
  return {
    left: margin,
    right: state.width - margin,
    floor: state.height - 30,
    overflow: Math.max(80, state.height * .16),
  };
}

function updateDisplay() {
  scoreNode.textContent = state.score.toLocaleString('vi-VN');
  bestNode.textContent = bestScore.toLocaleString('vi-VN');
  nextNode.textContent = LEVELS[state.nextLevel].symbol;
  nextNode.style.color = LEVELS[state.nextLevel].color;
  progressNode.textContent = `${state.highest + 1} / ${LEVELS.length}`;
  evolutionNode.querySelectorAll('li').forEach((item, index) => {
    item.classList.toggle('unlocked', index <= state.highest);
    item.classList.toggle('current', index === state.highest);
  });
}

function createEngine() {
  state.engine?.world && Composite.clear(state.engine.world, false);
  state.engine = Engine.create({ gravity: { x: 0, y: 1, scale: .00115 } });
  state.bodies = [];
  state.merges = [];
  state.effects = [];
  Events.on(state.engine, 'collisionStart', (event) => {
    for (const pair of event.pairs) {
      const bodyA = pair.bodyA.parent;
      const bodyB = pair.bodyB.parent;
      queueMerge(bodyA, bodyB);
      const strength = Math.min(1, (bodyA.speed + bodyB.speed) / 9);
      if (strength > .08 && bodyA.plugin.suika && bodyB.plugin.suika) audio.impact(strength);
    }
  });
  const jar = wallGeometry();
  const wall = 20;
  state.walls = [
    Bodies.rectangle(jar.left - wall / 2, (jar.overflow + jar.floor) / 2, wall, jar.floor - jar.overflow + 70, { isStatic: true, friction: .5, restitution: .12 }),
    Bodies.rectangle(jar.right + wall / 2, (jar.overflow + jar.floor) / 2, wall, jar.floor - jar.overflow + 70, { isStatic: true, friction: .5, restitution: .12 }),
    Bodies.rectangle(state.width / 2, jar.floor + wall / 2, state.width, wall, { isStatic: true, friction: .45, restitution: .1 }),
  ];
  Composite.add(state.engine.world, state.walls);
}

function makeBody(level, x, y, bornAt = performance.now()) {
  const info = LEVELS[level];
  const radius = radiusFor(level);
  const options = {
    friction: .42,
    frictionStatic: .62,
    frictionAir: .008,
    restitution: .12,
    density: .0015,
    slop: .02,
  };
  let body;
  if (info.shape === 'plus') {
    body = Body.create({
      parts: [
        Bodies.rectangle(x, y, radius * 1.72, radius * .58, options),
        Bodies.rectangle(x, y, radius * .58, radius * 1.72, options),
      ],
      ...options,
    });
  } else if (info.shape === 'cross') {
    body = Body.create({
      parts: [
        Bodies.rectangle(x, y, radius * 1.82, radius * .5, options),
        Bodies.rectangle(x, y, radius * .5, radius * 1.82, options),
      ],
      ...options,
    });
    Body.setAngle(body, Math.PI / 4);
  } else if (info.shape === 'pi') {
    body = Body.create({
      parts: [
        Bodies.rectangle(x, y - radius * .48, radius * 1.7, radius * .38, options),
        Bodies.rectangle(x - radius * .48, y + radius * .08, radius * .34, radius * 1.32, options),
        Bodies.rectangle(x + radius * .48, y + radius * .1, radius * .34, radius * 1.36, options),
      ],
      ...options,
    });
  } else if (info.shape === 'polygon') {
    body = Bodies.polygon(x, y, level % 2 ? 6 : 5, radius * .86, options);
  } else {
    body = Bodies.circle(x, y, radius, options);
  }
  body.plugin.suika = {
    level,
    bornAt,
    enteredJar: false,
    merging: false,
    pulse: 0,
  };
  return body;
}

function addBody(level, x, y) {
  const body = makeBody(level, x, y);
  state.bodies.push(body);
  Composite.add(state.engine.world, body);
  return body;
}

function randomNextLevel() {
  return Math.random() < .72 ? 0 : (Math.random() < .82 ? 1 : 2);
}

function chooseNext() {
  state.currentLevel = state.nextLevel;
  state.nextLevel = randomNextLevel();
  updateDisplay();
}

function queueMerge(bodyA, bodyB) {
  const a = bodyA.plugin.suika;
  const b = bodyB.plugin.suika;
  if (!a || !b || state.gameOver || a.merging || b.merging || a.level !== b.level || a.level === LEVELS.length - 1) return;
  a.merging = true;
  b.merging = true;
  state.merges.push([bodyA, bodyB]);
}

function resolveMerges(now) {
  for (const [bodyA, bodyB] of state.merges.splice(0)) {
    if (!state.bodies.includes(bodyA) || !state.bodies.includes(bodyB)) continue;
    const next = Math.min(bodyA.plugin.suika.level + 1, LEVELS.length - 1);
    const x = (bodyA.position.x + bodyB.position.x) / 2;
    const y = (bodyA.position.y + bodyB.position.y) / 2;
    const velocity = {
      x: (bodyA.velocity.x + bodyB.velocity.x) * .38,
      y: Math.min(-1.4, (bodyA.velocity.y + bodyB.velocity.y) * .2),
    };
    Composite.remove(state.engine.world, bodyA);
    Composite.remove(state.engine.world, bodyB);
    state.bodies = state.bodies.filter((body) => body !== bodyA && body !== bodyB);
    const merged = addBody(next, x, y);
    Body.setVelocity(merged, velocity);
    merged.plugin.suika.pulse = 1;
    merged.plugin.suika.enteredJar = true;

    state.combo = now <= state.comboUntil ? state.combo + 1 : 1;
    state.comboUntil = now + 1300;
    const earned = LEVELS[next].points * Math.max(1, state.combo);
    state.score += earned;
    state.highest = Math.max(state.highest, next);
    flashNode.textContent = state.combo > 1
      ? `COMBO ×${state.combo} · +${earned}`
      : `${LEVELS[bodyA.plugin.suika.level].symbol} + ${LEVELS[bodyA.plugin.suika.level].symbol} → ${LEVELS[next].symbol} · +${earned}`;
    state.effects.push({ x, y, color: LEVELS[next].color, life: 1, text: `+${earned}` });
    audio.merge(next, state.combo);
    if (state.score > bestScore) {
      bestScore = state.score;
      try { localStorage.setItem('mmp_suika_best', String(bestScore)); } catch {}
    }
    updateDisplay();
  }
}

function drop() {
  const now = performance.now();
  if (activeGame !== 'suika' || state.gameOver || now - state.lastDrop < 420) return;
  state.lastDrop = now;
  const jar = wallGeometry();
  const radius = radiusFor(state.currentLevel);
  const x = clamp(state.aimX, jar.left + radius + 4, jar.right - radius - 4);
  const body = addBody(state.currentLevel, x, 48);
  Body.setVelocity(body, { x: 0, y: .3 });
  body.plugin.suika.bornAt = now;
  audio.drop(state.currentLevel);
  chooseNext();
}

function reset() {
  state.gameOver = false;
  state.score = 0;
  state.highest = 0;
  state.combo = 0;
  state.comboUntil = 0;
  state.overflowTime = 0;
  state.nextLevel = 0;
  state.currentLevel = 0;
  state.lastDrop = 0;
  flashNode.textContent = 'THẢ KÝ HIỆU ĐẦU TIÊN';
  message.hidden = true;
  guide.hidden = false;
  createEngine();
  chooseNext();
  state.aimX = state.width / 2;
  positionGuide();
  updateDisplay();
}

function endGame() {
  if (state.gameOver) return;
  state.gameOver = true;
  finalScore.textContent = `Điểm của bạn: ${state.score.toLocaleString('vi-VN')}`;
  message.hidden = false;
  guide.hidden = true;
  audio.gameOver();
}

function updateSoundButton() {
  soundButton.setAttribute('aria-pressed', String(audio.muted));
  soundButton.setAttribute('aria-label', audio.muted ? 'Bật âm thanh' : 'Tắt âm thanh');
  soundIcon.textContent = audio.muted ? '♪̸' : '♫';
  soundLabel.textContent = audio.muted ? 'Đã tắt' : 'Âm thanh';
  soundButton.disabled = !audio.supported;
}

function checkOverflow(delta, now) {
  const overflow = wallGeometry().overflow;
  let isOverflowing = false;
  for (const body of state.bodies) {
    const data = body.plugin.suika;
    if (!data || now - data.bornAt < 1200) continue;
    const radius = radiusFor(data.level);
    if (body.position.y - radius > overflow + 4) data.enteredJar = true;
    if (data.enteredJar && body.position.y - radius < overflow - 2 && body.speed < 2.1) isOverflowing = true;
  }
  state.overflowTime = isOverflowing ? state.overflowTime + delta : Math.max(0, state.overflowTime - delta * 2);
  if (state.overflowTime > 900) endGame();
}

function drawJar(now) {
  const jar = wallGeometry();
  const glow = 0.25 + Math.sin(now * .002) * .04;
  context.save();
  context.lineWidth = 2;
  context.strokeStyle = `rgba(53,212,236,${glow})`;
  context.shadowBlur = 18;
  context.shadowColor = 'rgba(53,212,236,.28)';
  context.beginPath();
  context.moveTo(jar.left, jar.overflow - 6);
  context.lineTo(jar.left, jar.floor);
  context.quadraticCurveTo(jar.left, jar.floor + 5, jar.left + 7, jar.floor + 5);
  context.lineTo(jar.right - 7, jar.floor + 5);
  context.quadraticCurveTo(jar.right, jar.floor + 5, jar.right, jar.floor);
  context.lineTo(jar.right, jar.overflow - 6);
  context.stroke();
  context.shadowBlur = 0;
  context.strokeStyle = 'rgba(255,95,120,.62)';
  context.setLineDash([6, 7]);
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(jar.left + 8, jar.overflow);
  context.lineTo(jar.right - 8, jar.overflow);
  context.stroke();
  context.setLineDash([]);
  context.fillStyle = 'rgba(255,95,120,.58)';
  context.font = '500 8px "DM Mono", monospace';
  context.textAlign = 'left';
  context.fillText('VẠCH TRÀN', jar.left + 9, jar.overflow - 7);
  context.restore();
}

function drawBody(body) {
  const data = body.plugin.suika;
  const info = LEVELS[data.level];
  const radius = radiusFor(data.level);
  const pulse = data.pulse > 0 ? 1 + data.pulse * .18 : 1;
  data.pulse = Math.max(0, data.pulse - .06);
  context.save();
  context.translate(body.position.x, body.position.y);
  context.rotate(body.angle);
  context.scale(pulse, pulse);
  context.shadowBlur = 24;
  context.shadowColor = info.color;
  context.fillStyle = `${info.color}18`;
  context.strokeStyle = info.color;
  context.lineWidth = 1.7;
  context.beginPath();
  if (info.shape === 'plus') {
    const arm = radius * .27;
    context.moveTo(-arm, -radius * .83);
    context.lineTo(arm, -radius * .83);
    context.lineTo(arm, -arm);
    context.lineTo(radius * .83, -arm);
    context.lineTo(radius * .83, arm);
    context.lineTo(arm, arm);
    context.lineTo(arm, radius * .83);
    context.lineTo(-arm, radius * .83);
    context.lineTo(-arm, arm);
    context.lineTo(-radius * .83, arm);
    context.lineTo(-radius * .83, -arm);
    context.lineTo(-arm, -arm);
    context.closePath();
  } else if (info.shape === 'cross') {
    const arm = radius * .29;
    const outer = radius * .88;
    context.moveTo(-outer, -arm);
    context.lineTo(-arm, -arm);
    context.lineTo(-arm, -outer);
    context.lineTo(arm, -outer);
    context.lineTo(arm, -arm);
    context.lineTo(outer, -arm);
    context.lineTo(outer, arm);
    context.lineTo(arm, arm);
    context.lineTo(arm, outer);
    context.lineTo(-arm, outer);
    context.lineTo(-arm, arm);
    context.lineTo(-outer, arm);
    context.closePath();
  } else {
    context.arc(0, 0, radius * .92, 0, Math.PI * 2);
  }
  context.fill();
  context.stroke();
  context.shadowBlur = 13;
  context.fillStyle = info.color;
  context.font = `400 ${radius * 1.13}px "DM Serif Display", Georgia`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(info.symbol, 0, radius * .05);
  context.restore();
}

function drawEffects(delta) {
  for (let index = state.effects.length - 1; index >= 0; index--) {
    const effect = state.effects[index];
    effect.life -= delta / 700;
    effect.y -= delta * .035;
    if (effect.life <= 0) {
      state.effects.splice(index, 1);
      continue;
    }
    context.save();
    context.globalAlpha = effect.life;
    context.strokeStyle = effect.color;
    context.lineWidth = 1.5;
    context.shadowBlur = 16;
    context.shadowColor = effect.color;
    context.beginPath();
    context.arc(effect.x, effect.y, (1 - effect.life) * 42 + 8, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = effect.color;
    context.font = '500 13px "DM Mono", monospace';
    context.textAlign = 'center';
    context.fillText(effect.text, effect.x, effect.y - 15 - (1 - effect.life) * 35);
    context.restore();
  }
}

function positionGuide() {
  guide.style.left = `${state.aimX}px`;
  guide.style.color = LEVELS[state.currentLevel].color;
  guide.style.borderColor = `${LEVELS[state.currentLevel].color}80`;
  guide.style.width = `${radiusFor(state.currentLevel) * 1.2}px`;
  guide.style.height = `${radiusFor(state.currentLevel) * 1.2}px`;
}

function resize() {
  const rect = canvas.getBoundingClientRect();
  const oldWidth = state.width || rect.width;
  const oldHeight = state.height || rect.height;
  const snapshot = state.bodies.map((body) => ({
    level: body.plugin.suika.level,
    x: body.position.x / oldWidth,
    y: body.position.y / oldHeight,
    angle: body.angle,
    velocity: { ...body.velocity },
  }));
  state.width = Math.max(1, rect.width);
  state.height = Math.max(1, rect.height);
  state.dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(state.width * state.dpr);
  canvas.height = Math.round(state.height * state.dpr);
  context.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  state.aimX = state.aimX ? state.aimX * state.width / oldWidth : state.width / 2;
  createEngine();
  for (const item of snapshot) {
    const body = addBody(item.level, item.x * state.width, item.y * state.height);
    Body.setAngle(body, item.angle);
    Body.setVelocity(body, item.velocity);
  }
  positionGuide();
}

function frame(now) {
  const delta = Math.min(34, now - state.lastTime);
  state.lastTime = now;
  state.frame = requestAnimationFrame(frame);
  if (activeGame === 'suika' && !state.gameOver) {
    let remaining = delta;
    while (remaining > 0) {
      const step = Math.min(16.666, remaining);
      Engine.update(state.engine, step);
      remaining -= step;
    }
    resolveMerges(now);
    checkOverflow(delta, now);
  }
  context.clearRect(0, 0, state.width, state.height);
  drawJar(now);
  for (const body of state.bodies) drawBody(body);
  drawEffects(delta);
}

function pointerX(event) {
  const rect = canvas.getBoundingClientRect();
  const radius = radiusFor(state.currentLevel);
  const jar = wallGeometry();
  state.aimX = clamp(event.clientX - rect.left, jar.left + radius + 4, jar.right - radius - 4);
  positionGuide();
}

canvas.addEventListener('pointermove', pointerX);
canvas.addEventListener('pointerdown', (event) => {
  pointerX(event);
  canvas.setPointerCapture?.(event.pointerId);
  drop();
});
window.addEventListener('keydown', (event) => {
  if (activeGame !== 'suika') return;
  if (event.code === 'Space') {
    event.preventDefault();
    drop();
  } else if (event.code === 'ArrowLeft') {
    state.aimX = clamp(state.aimX - 22, wallGeometry().left + 15, wallGeometry().right - 15);
    positionGuide();
  } else if (event.code === 'ArrowRight') {
    state.aimX = clamp(state.aimX + 22, wallGeometry().left + 15, wallGeometry().right - 15);
    positionGuide();
  }
});
restartButton.addEventListener('click', () => {
  reset();
  audio.reset();
});
playAgainButton.addEventListener('click', () => {
  reset();
  audio.reset();
});
soundButton.addEventListener('click', () => audio.toggle());
window.addEventListener('resize', resize);

resize();
reset();
updateSoundButton();
state.lastTime = performance.now();
state.frame = requestAnimationFrame(frame);

const TILE_COLORS = {
  2: '#35d4ec', 4: '#58e0a5', 8: '#ffad4c', 16: '#ff6b87',
  32: '#b98cff', 64: '#55d8bb', 128: '#f5cd5f', 256: '#61a9ff',
  512: '#ff8fbd', 1024: '#8ae67b', 2048: '#f4f0df', 4096: '#ffe071',
};

let activeGame = 'suika';
let grid2048 = Array(16).fill(0);
let score2048 = 0;
let best2048 = 0;
let won2048 = false;
let keepPlaying2048 = false;
let spawnedIndex = -1;
let mergedIndices = [];
let touchStart = null;
try {
  best2048 = Number(localStorage.getItem('mmp_math2048_best')) || 0;
} catch {}

function setActiveGame(game) {
  activeGame = game;
  document.querySelectorAll('.game-tab[data-game]').forEach((button) => {
    button.classList.toggle('active', button.dataset.game === game);
  });
  document.querySelectorAll('.game-panel').forEach((panel) => {
    panel.hidden = !panel.id.startsWith(game === 'suika' ? 'suika' : game);
  });
  if (game === '2048') {
    render2048();
    audio.unlock();
  } else if (game === 'suika') {
    resize();
  }
  requestAnimationFrame(() => {
    if (game === 'slash') resetSlash();
    if (game === 'sigma') makeSigmaLevel();
    if (game === 'vector') resetVector();
    if (game === 'orbit') resetOrbit();
  });
  audio.reset();
}

function addRandomTile() {
  const empty = grid2048.map((value, index) => value === 0 ? index : -1).filter((index) => index >= 0);
  if (!empty.length) return false;
  const index = empty[Math.floor(Math.random() * empty.length)];
  grid2048[index] = Math.random() < .9 ? 2 : 4;
  spawnedIndex = index;
  return true;
}

function render2048() {
  board2048.innerHTML = grid2048.map((value, index) => {
    const exponent = value ? Math.log2(value) : '';
    const classes = [
      'tile',
      value ? 'occupied' : '',
      index === spawnedIndex ? 'spawned' : '',
      mergedIndices.includes(index) ? 'merged' : '',
      value >= 1024 ? 'tile-large' : '',
      value >= 8192 ? 'tile-huge' : '',
    ].filter(Boolean).join(' ');
    return `<div class="${classes}" role="gridcell" aria-label="${value ? value : 'Trống'}" style="--tile-color:${TILE_COLORS[value] || '#ffe071'}">${value ? `${value}<sup>2<sup>${exponent}</sup></sup>` : ''}</div>`;
  }).join('');
  score2048Node.textContent = score2048.toLocaleString('vi-VN');
  best2048Node.textContent = best2048.toLocaleString('vi-VN');
  spawnedIndex = -1;
}

function reset2048() {
  grid2048 = Array(16).fill(0);
  score2048 = 0;
  won2048 = false;
  keepPlaying2048 = false;
  mergedIndices = [];
  boardBanner.hidden = true;
  addRandomTile();
  spawnedIndex = -1;
  addRandomTile();
  render2048();
}

function mergeLine(values) {
  const result = values.filter(Boolean);
  const merged = [];
  for (let index = 0; index < result.length - 1; index++) {
    if (result[index] === result[index + 1]) {
      result[index] *= 2;
      score2048 += result[index];
      merged.push(index);
      result.splice(index + 1, 1);
    }
  }
  while (result.length < 4) result.push(0);
  return { result, merged };
}

function linesFor(direction) {
  const lines = [];
  for (let outer = 0; outer < 4; outer++) {
    const indices = [];
    for (let inner = 0; inner < 4; inner++) {
      if (direction === 'left') indices.push(outer * 4 + inner);
      if (direction === 'right') indices.push(outer * 4 + (3 - inner));
      if (direction === 'up') indices.push(inner * 4 + outer);
      if (direction === 'down') indices.push((3 - inner) * 4 + outer);
    }
    lines.push(indices);
  }
  return lines;
}

function canMove2048() {
  if (grid2048.some((value) => value === 0)) return true;
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 4; column++) {
      const index = row * 4 + column;
      if (column < 3 && grid2048[index] === grid2048[index + 1]) return true;
      if (row < 3 && grid2048[index] === grid2048[index + 4]) return true;
    }
  }
  return false;
}

function move2048(direction) {
  const previous = grid2048.join(',');
  mergedIndices = [];
  const nextGrid = [...grid2048];
  let highestMerge = 0;
  for (const line of linesFor(direction)) {
    const values = line.map((index) => grid2048[index]);
    const output = mergeLine(values);
    output.result.forEach((value, position) => {
      nextGrid[line[position]] = value;
      if (output.merged.includes(position)) {
        mergedIndices.push(line[position]);
        highestMerge = Math.max(highestMerge, value);
      }
    });
  }
  if (nextGrid.join(',') === previous) return;
  grid2048 = nextGrid;
  if (score2048 > best2048) {
    best2048 = score2048;
    try { localStorage.setItem('mmp_math2048_best', String(best2048)); } catch {}
  }
  addRandomTile();
  render2048();
  if (highestMerge) audio.merge(Math.max(0, Math.log2(highestMerge) - 1), Math.min(mergedIndices.length, 4));
  else audio.tone(180, .045, { volume: .025, type: 'triangle', endFrequency: 155 });

  if (!won2048 && grid2048.includes(2048)) {
    won2048 = true;
    boardBannerKicker.textContent = '2048 · PERFECT!';
    boardBannerTitle.textContent = 'Bạn đã chinh phục 2¹¹';
    boardBanner.hidden = false;
    keepPlayingButton.hidden = false;
  } else if (!canMove2048()) {
    boardBannerKicker.textContent = 'KHÔNG CÒN NƯỚC ĐI';
    boardBannerTitle.textContent = `Hoàn thành với ${score2048.toLocaleString('vi-VN')} điểm`;
    boardBanner.hidden = false;
    keepPlayingButton.hidden = true;
    audio.gameOver();
  }
}

function handle2048Key(event) {
  if (activeGame !== '2048' || !boardBanner.hidden) return;
  const directions = {
    ArrowLeft: 'left', a: 'left', A: 'left',
    ArrowRight: 'right', d: 'right', D: 'right',
    ArrowUp: 'up', w: 'up', W: 'up',
    ArrowDown: 'down', s: 'down', S: 'down',
  };
  const direction = directions[event.key];
  if (!direction) return;
  event.preventDefault();
  move2048(direction);
}

document.querySelectorAll('.game-tab[data-game]').forEach((button) => {
  button.addEventListener('click', () => setActiveGame(button.dataset.game));
});
restart2048Button.addEventListener('click', () => {
  audio.reset();
  reset2048();
});

function canvasSetup(id) {
    const element = document.querySelector(id);
    const ctx = element.getContext('2d');
    let width = 0;
    let height = 0;
    const resizeElement = () => {
      const rect = element.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      element.width = width * dpr;
      element.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const observer = new ResizeObserver(resizeElement);
    observer.observe(element);
    resizeElement();
    return { element, ctx, get width() { return width; }, get height() { return height; } };
  }

  function pointerPoint(element, event) {
    const rect = element.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function area2(points) {
    return points.reduce((sum, point, index) => {
      const next = points[(index + 1) % points.length];
      return sum + point.x * next.y - next.x * point.y;
    }, 0) / 2;
  }

  function polygonAt(width, height, variant) {
    const cx = width / 2;
    const cy = height * .46;
    const radius = Math.min(width, height) * .22;
    const count = 5 + variant % 3;
    const points = [];
    for (let index = 0; index < count; index++) {
      const angle = -Math.PI / 2 + index * Math.PI * 2 / count;
      const variance = index % 2 ? .78 : 1;
      points.push({ x: cx + Math.cos(angle) * radius * variance, y: cy + Math.sin(angle) * radius * variance });
    }
    return points;
  }

  function signedSide(point, a, b) {
    return (b.x - a.x) * (point.y - a.y) - (b.y - a.y) * (point.x - a.x);
  }

  function clipPolygon(points, a, b, keepPositive) {
    const result = [];
    for (let index = 0; index < points.length; index++) {
      const current = points[index];
      const next = points[(index + 1) % points.length];
      const currentSide = signedSide(current, a, b);
      const nextSide = signedSide(next, a, b);
      const currentIn = keepPositive ? currentSide >= 0 : currentSide <= 0;
      const nextIn = keepPositive ? nextSide >= 0 : nextSide <= 0;
      if (currentIn) result.push(current);
      if (currentIn !== nextIn) {
        const distance = currentSide - nextSide;
        if (Math.abs(distance) > .0001) {
          const t = currentSide / distance;
          result.push({ x: current.x + (next.x - current.x) * t, y: current.y + (next.y - current.y) * t });
        }
      }
    }
    return result;
  }

  const slash = canvasSetup('#slash-canvas');
  const slashState = { points: [], start: null, drag: null, pieces: [], target: 50, score: 0, streak: 0, round: 0, cutAt: 0 };

  function resetSlash() {
    if (slash.width < 10) return;
    slashState.points = polygonAt(slash.width, slash.height, slashState.round);
    slashState.start = null;
    slashState.drag = null;
    slashState.pieces = [];
    slashState.target = [50, 40, 30, 60][slashState.round % 4];
    document.querySelector('#slash-target').textContent = `${slashState.target} : ${100 - slashState.target}`;
    document.querySelector('#slash-result').textContent = '—';
    slashState.round++;
  }

  function drawPolygon(ctx, points, fill, stroke) {
    if (points.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    points.slice(1).forEach((point) => ctx.lineTo(point.x, point.y));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.shadowBlur = 18;
    ctx.shadowColor = stroke;
    ctx.fill();
    ctx.stroke();
  }

  function drawSlash(now) {
    if (activeGame !== 'slash') return;
    if (!slashState.points.length) resetSlash();
    const { ctx, width, height } = slash;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(53,212,236,.025)';
    for (let x = 0; x < width; x += 45) ctx.fillRect(x, 0, 1, height);
    for (let y = 0; y < height; y += 45) ctx.fillRect(0, y, width, 1);
    if (slashState.pieces.length) {
      const elapsed = Math.min(1.1, (now - slashState.cutAt) / 1000);
      slashState.pieces.forEach((piece, index) => {
        const offsetX = (index ? 1 : -1) * elapsed * elapsed * 48;
        const offsetY = elapsed * elapsed * 150;
        ctx.save();
        ctx.translate(offsetX, offsetY);
        drawPolygon(ctx, piece, index ? 'rgba(255,173,76,.12)' : 'rgba(53,212,236,.12)', index ? '#ffad4c' : '#35d4ec');
        ctx.restore();
      });
    } else {
      drawPolygon(ctx, slashState.points, 'rgba(185,140,255,.12)', '#b98cff');
    }
    if (slashState.drag) {
      ctx.save();
      ctx.strokeStyle = '#f4f0df';
      ctx.lineWidth = 3;
      ctx.shadowBlur = 24;
      ctx.shadowColor = '#35d4ec';
      ctx.beginPath();
      ctx.moveTo(slashState.start.x, slashState.start.y);
      ctx.lineTo(slashState.drag.x, slashState.drag.y);
      ctx.stroke();
      ctx.restore();
    }
  }

  slash.element.addEventListener('pointerdown', (event) => {
    if (activeGame !== 'slash' || slashState.pieces.length) return;
    slashState.start = pointerPoint(slash.element, event);
    slashState.drag = slashState.start;
    slash.element.setPointerCapture?.(event.pointerId);
  });
  slash.element.addEventListener('pointermove', (event) => {
    if (slashState.start) slashState.drag = pointerPoint(slash.element, event);
  });
  slash.element.addEventListener('pointerup', () => {
    if (!slashState.start || !slashState.drag || Math.hypot(slashState.drag.x - slashState.start.x, slashState.drag.y - slashState.start.y) < 50) {
      slashState.start = slashState.drag = null;
      return;
    }
    const a = slashState.start;
    const b = slashState.drag;
    const pieceA = clipPolygon(slashState.points, a, b, true);
    const pieceB = clipPolygon(slashState.points, a, b, false);
    const total = Math.abs(area2(slashState.points));
    const percentA = Math.abs(area2(pieceA)) / total * 100;
    if (percentA < .5 || percentA > 99.5) {
      slashState.start = slashState.drag = null;
      document.querySelector('#slash-result').textContent = 'CHƯA CẮT QUA!';
      return;
    }
    slashState.pieces = [pieceA, pieceB];
    slashState.cutAt = performance.now();
    const error = Math.abs(percentA - slashState.target);
    const accuracy = Math.max(0, 100 - error * 2);
    slashState.score += Math.round(accuracy * (slashState.streak + 1));
    slashState.streak = accuracy > 92 ? slashState.streak + 1 : 0;
    document.querySelector('#slash-result').textContent = `${percentA.toFixed(1)} : ${(100 - percentA).toFixed(1)}`;
    document.querySelector('#slash-streak').textContent = slashState.streak;
    document.querySelector('#slash-readout').textContent = accuracy > 96 ? 'PERFECT · CẮT CHÍNH XÁC' : `${accuracy.toFixed(0)}% CHÍNH XÁC`;
    audio.merge(accuracy > 94 ? 6 : 3, slashState.streak);
    slashState.start = slashState.drag = null;
  });
  document.querySelector('#restart-slash').addEventListener('click', resetSlash);

  const sigma = canvasSetup('#sigma-canvas');
  const sigmaState = { engine: null, projectile: null, blocks: [], targets: [], dragging: false, anchor: null, aim: null, shots: 0, ammo: 'Σ', abilityUsed: false, lastShotAt: 0, reloading: false, levelWidth: 0, levelHeight: 0 };

    function loadSigmaProjectile() {
      if (!sigmaState.engine || !sigmaState.anchor) return;
      sigmaState.projectile = Bodies.circle(sigmaState.anchor.x, sigmaState.anchor.y, 25, { density: .004, restitution: .35, friction: .2 });
      sigmaState.projectile.plugin.symbol = sigmaState.ammo;
      sigmaState.projectile.plugin.kind = 'sigma-projectile';
      Composite.add(sigmaState.engine.world, sigmaState.projectile);
      Body.setStatic(sigmaState.projectile, true);
      sigmaState.dragging = false;
      sigmaState.abilityUsed = false;
      sigmaState.reloading = false;
      sigmaState.aim = { ...sigmaState.anchor };
    }

  function makeSigmaLevel() {
    if (!sigma.width) return;
    sigmaState.levelWidth = sigma.width;
    sigmaState.levelHeight = sigma.height;
    sigmaState.engine = Engine.create({ gravity: { x: 0, y: 1, scale: .001 } });
    const floor = Bodies.rectangle(sigma.width / 2, sigma.height - 25, sigma.width, 50, { isStatic: true });
    sigmaState.anchor = { x: Math.max(80, sigma.width * .18), y: sigma.height * .64 };
    const towerX = sigma.width * .76;
    const floorY = sigma.height - 50;
    sigmaState.blocks = [];
    sigmaState.targets = [];
    for (let row = 0; row < 4; row++) {
      const columnCount = row === 3 ? 2 : 3;
      for (let column = 0; column < columnCount; column++) {
        const value = row === 3 && column === 1 ? 'x' : (row === 3 ? 'x' : ['2', '+', '3'][column]);
        const body = Bodies.rectangle(towerX + (column - 1) * 46, floorY - 22 - row * 46, 38, 38, { restitution: .15, friction: .55, density: .0018 });
        body.plugin.symbol = value;
        sigmaState.blocks.push(body);
        if (value === 'x') sigmaState.targets.push(body);
      }
    }
    Composite.add(sigmaState.engine.world, [floor, ...sigmaState.blocks]);
    loadSigmaProjectile();
    sigmaState.shots = 0;
    updateSigmaScore();
  }

  function updateSigmaScore() {
    document.querySelector('#sigma-shots').textContent = sigmaState.shots;
    const remaining = sigmaState.targets.filter((body) => body.position.y < sigma.height + 30).length;
    document.querySelector('#sigma-targets').textContent = remaining;
    document.querySelector('#sigma-readout').textContent = remaining ? `${remaining} ẨN SỐ CẦN GIẢI` : 'PHƯƠNG TRÌNH ĐÃ ĐƯỢC GIẢI!';
  }

  function sigmaShoot() {
    if (!sigmaState.projectile || !sigmaState.dragging) return;
    Body.setStatic(sigmaState.projectile, false);
    const dx = sigmaState.anchor.x - sigmaState.projectile.position.x;
    const dy = sigmaState.anchor.y - sigmaState.projectile.position.y;
    Body.setVelocity(sigmaState.projectile, { x: dx * .16, y: dy * .16 });
    sigmaState.dragging = false;
    sigmaState.abilityUsed = false;
    sigmaState.shots++;
    sigmaState.lastShotAt = performance.now();
    sigmaState.reloading = true;
    audio.drop(Math.min(2, sigmaState.shots));
    updateSigmaScore();
  }

  function activateSigmaAbility() {
    if (!sigmaState.projectile || sigmaState.projectile.isStatic || sigmaState.abilityUsed) return;
    sigmaState.abilityUsed = true;
    const projectile = sigmaState.projectile;
    if (sigmaState.ammo === '√') {
      [-.35, .35].forEach((angle) => {
        const fragment = Bodies.circle(projectile.position.x, projectile.position.y, 10, {
          density: .003, restitution: .42, friction: .15,
        });
        fragment.plugin.symbol = '·';
        fragment.plugin.kind = 'sigma-fragment';
        const speed = Math.hypot(projectile.velocity.x, projectile.velocity.y);
        const direction = Math.atan2(projectile.velocity.y, projectile.velocity.x) + angle;
        Body.setVelocity(fragment, { x: Math.cos(direction) * speed * 1.15, y: Math.sin(direction) * speed * 1.15 });
        Composite.add(sigmaState.engine.world, fragment);
      });
      audio.merge(3, 2);
    } else if (sigmaState.ammo === '∞') {
      const direction = Math.atan2(projectile.velocity.y, projectile.velocity.x);
      Body.setPosition(projectile, {
        x: projectile.position.x + Math.cos(direction) * 135,
        y: projectile.position.y + Math.sin(direction) * 135,
      });
      Body.setVelocity(projectile, { x: projectile.velocity.x * 1.12, y: projectile.velocity.y * 1.12 });
      audio.merge(8, 1);
    } else if (sigmaState.ammo === '!') {
      for (const block of sigmaState.blocks) {
        const dx = block.position.x - projectile.position.x;
        const dy = block.position.y - projectile.position.y;
        const distance = Math.max(35, Math.hypot(dx, dy));
        if (distance < 190) Body.applyForce(block, block.position, { x: dx / distance * .026, y: dy / distance * .026 });
      }
      audio.gameOver();
    } else {
      Body.setMass(projectile, projectile.mass * 1.65);
      audio.merge(4, 1);
    }
  }

  sigma.element.addEventListener('pointerdown', (event) => {
      if (activeGame !== 'sigma') return;
      if (sigmaState.projectile && !sigmaState.projectile.isStatic) {
        activateSigmaAbility();
        return;
      }
    const point = pointerPoint(sigma.element, event);
    if (Math.hypot(point.x - sigmaState.projectile.position.x, point.y - sigmaState.projectile.position.y) < 55) {
      sigmaState.dragging = true;
      sigma.element.setPointerCapture?.(event.pointerId);
    }
  });
  sigma.element.addEventListener('pointermove', (event) => {
    if (!sigmaState.dragging) return;
    const point = pointerPoint(sigma.element, event);
    const dx = point.x - sigmaState.anchor.x;
    const dy = point.y - sigmaState.anchor.y;
    const length = Math.hypot(dx, dy);
    const ratio = Math.min(1, 95 / Math.max(1, length));
    Body.setPosition(sigmaState.projectile, { x: sigmaState.anchor.x + dx * ratio, y: sigmaState.anchor.y + dy * ratio });
    sigmaState.aim = { ...point };
  });
  sigma.element.addEventListener('pointerup', sigmaShoot);
  document.querySelector('#restart-sigma').addEventListener('click', makeSigmaLevel);
  document.querySelectorAll('[data-ammo]').forEach((button) => {
    button.addEventListener('click', () => {
      sigmaState.ammo = button.dataset.ammo;
      document.querySelectorAll('[data-ammo]').forEach((item) => item.classList.toggle('active', item === button));
      makeSigmaLevel();
    });
  });

  function drawSigma() {
    if (activeGame !== 'sigma') return;
    if (!sigmaState.engine || sigmaState.levelWidth !== sigma.width || sigmaState.levelHeight !== sigma.height) makeSigmaLevel();
    Engine.update(sigmaState.engine, 16.666);
    const { ctx, width, height } = sigma;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(53,212,236,.06)';
    ctx.fillRect(0, height - 50, width, 1);

    const leftTip = { x: sigmaState.anchor.x - 34, y: sigmaState.anchor.y - 25 };
    const rightTip = { x: sigmaState.anchor.x + 34, y: sigmaState.anchor.y - 25 };
    const pouch = sigmaState.projectile?.isStatic
      ? sigmaState.projectile.position
      : sigmaState.anchor;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowBlur = 18;
    ctx.shadowColor = 'rgba(53,212,236,.28)';
    ctx.strokeStyle = '#8b5a3c';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(leftTip.x, leftTip.y);
    ctx.lineTo(sigmaState.anchor.x, sigmaState.anchor.y + 38);
    ctx.lineTo(rightTip.x, rightTip.y);
    ctx.moveTo(sigmaState.anchor.x, sigmaState.anchor.y + 38);
    ctx.lineTo(sigmaState.anchor.x + 5, height - 58);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#d99a63';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(leftTip.x, leftTip.y);
    ctx.lineTo(sigmaState.anchor.x, sigmaState.anchor.y + 38);
    ctx.lineTo(rightTip.x, rightTip.y);
    ctx.moveTo(sigmaState.anchor.x, sigmaState.anchor.y + 38);
    ctx.lineTo(sigmaState.anchor.x + 5, height - 58);
    ctx.stroke();

    ctx.strokeStyle = sigmaState.dragging ? '#ffad4c' : '#c47c4a';
    ctx.lineWidth = sigmaState.dragging ? 4 : 3;
    ctx.beginPath();
    ctx.moveTo(leftTip.x, leftTip.y);
    ctx.lineTo(pouch.x, pouch.y);
    ctx.lineTo(rightTip.x, rightTip.y);
    ctx.stroke();
    ctx.restore();

    if (sigmaState.dragging) {
      ctx.strokeStyle = 'rgba(53,212,236,.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(sigmaState.anchor.x, sigmaState.anchor.y);
      ctx.lineTo(sigmaState.projectile.position.x, sigmaState.projectile.position.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    for (const body of Composite.allBodies(sigmaState.engine.world)) {
      if (body.isStatic && body !== sigmaState.projectile) continue;
      const symbol = body.plugin.symbol;
      ctx.save();
      ctx.translate(body.position.x, body.position.y);
      ctx.rotate(body.angle);
      const isTarget = symbol === 'x';
      const isProjectile = body.plugin.kind === 'sigma-projectile';
      const isFragment = body.plugin.kind === 'sigma-fragment';
      const color = isTarget ? '#ff5f78' : isProjectile ? '#35d4ec' : '#ffad4c';
      ctx.shadowBlur = isProjectile || isFragment ? 22 : 12;
      ctx.shadowColor = color;
      ctx.strokeStyle = color;
      ctx.fillStyle = isTarget ? 'rgba(255,95,120,.12)' : 'rgba(255,173,76,.09)';
      ctx.lineWidth = 1.5;
      if (isProjectile || isFragment) {
        ctx.beginPath();
        ctx.arc(0, 0, isFragment ? 10 : 25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillRect(-19, -19, 38, 38);
        ctx.strokeRect(-19, -19, 38, 38);
      }
      ctx.fillStyle = color;
      ctx.font = `400 ${isProjectile ? 29 : isFragment ? 14 : 22}px "DM Serif Display", Georgia`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(symbol, 0, 2);
      ctx.restore();
    }
    if (sigmaState.projectile && !sigmaState.projectile.isStatic && (sigmaState.projectile.speed < .18 || sigmaState.projectile.position.x > width + 80)) updateSigmaScore();
    if (sigmaState.reloading && performance.now() - sigmaState.lastShotAt > 2200 && sigmaState.targets.some((body) => body.position.y < height + 30)) loadSigmaProjectile();
  }

  const vector = canvasSetup('#vector-canvas');
  const vectorState = { ship: null, velocity: { x: 0, y: 0 }, forces: [], dragging: null, energy: [], collected: 0, won: false };

  function vectorWalls(width, height) {
    return [
      { x: width * .23, y: 0, w: 22, h: height * .43 },
      { x: width * .46, y: height * .35, w: 22, h: height * .65 },
      { x: width * .68, y: 0, w: 22, h: height * .58 },
    ];
  }

  function resetVector() {
    vectorState.ship = { x: vector.width * .1, y: vector.height * .52, angle: 0 };
    vectorState.velocity = { x: .65, y: 0 };
    vectorState.forces = [];
    vectorState.dragging = null;
    vectorState.energy = [
      { x: vector.width * .35, y: vector.height * .75 },
      { x: vector.width * .57, y: vector.height * .2 },
      { x: vector.width * .78, y: vector.height * .75 },
      { x: vector.width * .85, y: vector.height * .35 },
      { x: vector.width * .92, y: vector.height * .18 },
    ];
    vectorState.collected = 0;
    vectorState.won = false;
    updateVectorScore();
  }

  function updateVectorScore() {
    document.querySelector('#vector-energy').textContent = `${vectorState.collected} / 5`;
    document.querySelector('#vector-forces').textContent = vectorState.forces.length;
  }

  function hitVectorWall() {
    const walls = vectorWalls(vector.width, vector.height);
    return vectorState.ship.x < 16 || vectorState.ship.x > vector.width - 16 || vectorState.ship.y < 16 || vectorState.ship.y > vector.height - 16
      || walls.some((wall) => vectorState.ship.x > wall.x - 10 && vectorState.ship.x < wall.x + wall.w + 10 && vectorState.ship.y > wall.y - 10 && vectorState.ship.y < wall.y + wall.h + 10);
  }

  vector.element.addEventListener('pointerdown', (event) => {
    if (activeGame !== 'vector' || vectorState.won) return;
    const point = pointerPoint(vector.element, event);
    vectorState.dragging = { start: point, end: point };
    vector.element.setPointerCapture?.(event.pointerId);
  });
  vector.element.addEventListener('pointermove', (event) => {
    if (vectorState.dragging) vectorState.dragging.end = pointerPoint(vector.element, event);
  });
  vector.element.addEventListener('pointerup', () => {
    if (!vectorState.dragging) return;
    const { start, end } = vectorState.dragging;
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    if (Math.hypot(dx, dy) > 14) {
      vectorState.forces.push({ x: start.x, y: start.y, dx, dy, life: 1 });
      vectorState.velocity.x += dx * .018;
      vectorState.velocity.y += dy * .018;
      audio.tone(240 + Math.hypot(dx, dy), .15, { volume: .06, endFrequency: 140, type: 'triangle' });
      updateVectorScore();
    }
    vectorState.dragging = null;
  });
  document.querySelector('#restart-vector').addEventListener('click', resetVector);

  function drawVector() {
    if (activeGame !== 'vector') return;
    if (!vectorState.ship) resetVector();
    const { ctx, width, height } = vector;
    ctx.clearRect(0, 0, width, height);
    const walls = vectorWalls(width, height);
    for (const wall of walls) {
      const gradient = ctx.createLinearGradient(wall.x, wall.y, wall.x + wall.w, wall.y);
      gradient.addColorStop(0, 'rgba(255,95,120,.12)');
      gradient.addColorStop(1, 'rgba(255,95,120,.4)');
      ctx.fillStyle = gradient;
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
    }
    if (!vectorState.won) {
      vectorState.ship.x += vectorState.velocity.x;
      vectorState.ship.y += vectorState.velocity.y;
      vectorState.velocity.x *= .9995;
      vectorState.velocity.y *= .9995;
      vectorState.ship.angle = Math.atan2(vectorState.velocity.y, vectorState.velocity.x);
      if (hitVectorWall()) {
        document.querySelector('#vector-readout').textContent = 'VA CHẠM! THỬ LẠI VỚI MỘT VECTOR MỚI';
        audio.gameOver();
        resetVector();
      }
    }
    vectorState.energy.forEach((energy, index) => {
      if (!energy) return;
      ctx.save();
      ctx.shadowBlur = 20;
      ctx.shadowColor = '#ffad4c';
      ctx.fillStyle = '#ffad4c';
      ctx.beginPath();
      ctx.arc(energy.x, energy.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (Math.hypot(vectorState.ship.x - energy.x, vectorState.ship.y - energy.y) < 18) {
        vectorState.energy[index] = null;
        vectorState.collected++;
        audio.merge(vectorState.collected, 1);
        updateVectorScore();
      }
    });
    if (vectorState.collected >= 5) {
      vectorState.won = true;
      document.querySelector('#vector-readout').textContent = 'QUỸ ĐẠO HOÀN HẢO · ĐÃ THU THẬP MỌI NĂNG LƯỢNG';
    }
    for (const force of vectorState.forces) {
      ctx.strokeStyle = '#58e0a5';
      ctx.fillStyle = '#58e0a5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(force.x, force.y);
      ctx.lineTo(force.x + force.dx, force.y + force.dy);
      ctx.stroke();
      const angle = Math.atan2(force.dy, force.dx);
      const endX = force.x + force.dx;
      const endY = force.y + force.dy;
      ctx.beginPath();
      ctx.moveTo(endX, endY);
      ctx.lineTo(endX - Math.cos(angle - .5) * 10, endY - Math.sin(angle - .5) * 10);
      ctx.lineTo(endX - Math.cos(angle + .5) * 10, endY - Math.sin(angle + .5) * 10);
      ctx.closePath();
      ctx.fill();
    }
    if (vectorState.dragging) {
      const { start, end } = vectorState.dragging;
      ctx.strokeStyle = '#35d4ec';
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.save();
    ctx.translate(vectorState.ship.x, vectorState.ship.y);
    ctx.rotate(vectorState.ship.angle);
    ctx.shadowBlur = 22;
    ctx.shadowColor = '#35d4ec';
    ctx.fillStyle = '#35d4ec';
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-11, -9);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-11, 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const orbit = canvasSetup('#orbit-canvas');
  const orbitState = { particles: [], start: null, aim: null, score: 0, launches: 0 };

  function resetOrbit() {
    orbitState.particles = [];
    orbitState.start = null;
    orbitState.aim = null;
    orbitState.score = 0;
    orbitState.launches = 0;
    document.querySelector('#orbit-score').textContent = '0';
    document.querySelector('#orbit-count').textContent = '0';
  }

  orbit.element.addEventListener('pointerdown', (event) => {
    if (activeGame !== 'orbit') return;
    orbitState.start = pointerPoint(orbit.element, event);
    orbitState.aim = orbitState.start;
    orbit.element.setPointerCapture?.(event.pointerId);
  });
  orbit.element.addEventListener('pointermove', (event) => {
    if (orbitState.start) orbitState.aim = pointerPoint(orbit.element, event);
  });
  orbit.element.addEventListener('pointerup', () => {
    if (!orbitState.start || !orbitState.aim) return;
    const dx = orbitState.aim.x - orbitState.start.x;
    const dy = orbitState.aim.y - orbitState.start.y;
    if (Math.hypot(dx, dy) > 8) {
      const symbols = ['1', '2', '3', 'π', 'e', 'φ'];
      orbitState.particles.push({
        x: orbitState.start.x, y: orbitState.start.y,
        vx: dx * .028, vy: dy * .028,
        symbol: symbols[orbitState.launches % symbols.length],
        color: ['#35d4ec', '#58e0a5', '#ffad4c', '#b98cff'][orbitState.launches % 4],
        lastAngle: Math.atan2(orbitState.start.y - orbit.height / 2, orbitState.start.x - orbit.width / 2),
        turns: 0,
      });
      orbitState.launches++;
      audio.drop(orbitState.launches % 4);
    }
    orbitState.start = orbitState.aim = null;
  });
  document.querySelector('#restart-orbit').addEventListener('click', resetOrbit);

  function drawOrbit() {
    if (activeGame !== 'orbit') return;
    const { ctx, width, height } = orbit;
    const center = { x: width / 2, y: height / 2 };
    ctx.clearRect(0, 0, width, height);
    const pulse = 29 + Math.sin(performance.now() * .003) * 3;
    ctx.save();
    ctx.shadowBlur = 38;
    ctx.shadowColor = '#b98cff';
    ctx.fillStyle = '#08091c';
    ctx.strokeStyle = '#b98cff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(center.x, center.y, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f4f0df';
    ctx.font = '500 34px "DM Serif Display", Georgia';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('0', center.x, center.y + 2);
    ctx.restore();

    for (let index = orbitState.particles.length - 1; index >= 0; index--) {
      const particle = orbitState.particles[index];
      const dx = center.x - particle.x;
      const dy = center.y - particle.y;
      const distanceSquared = Math.max(900, dx * dx + dy * dy);
      const distance = Math.sqrt(distanceSquared);
      const gravity = 1500 / distanceSquared * (1 + orbitState.launches * .01);
      particle.vx += dx / distance * gravity;
      particle.vy += dy / distance * gravity;
      for (const other of orbitState.particles) {
        if (other === particle) continue;
        const ox = other.x - particle.x;
        const oy = other.y - particle.y;
        const d2 = Math.max(80, ox * ox + oy * oy);
        particle.vx += ox / Math.sqrt(d2) * .6 / d2;
        particle.vy += oy / Math.sqrt(d2) * .6 / d2;
      }
      particle.x += particle.vx;
      particle.y += particle.vy;
      const angle = Math.atan2(particle.y - center.y, particle.x - center.x);
      const delta = Math.atan2(Math.sin(angle - particle.lastAngle), Math.cos(angle - particle.lastAngle));
      particle.turns += delta;
      particle.lastAngle = angle;
      if (Math.abs(particle.turns) >= Math.PI * 2) {
        orbitState.score += 100;
        particle.turns = 0;
        audio.merge(5, 1);
        document.querySelector('#orbit-score').textContent = orbitState.score.toLocaleString('vi-VN');
      }
      if (distance < pulse - 2 || particle.x < -80 || particle.x > width + 80 || particle.y < -80 || particle.y > height + 80) {
        orbitState.particles.splice(index, 1);
        audio.tone(110, .14, { volume: .045, type: 'triangle', endFrequency: 45 });
        continue;
      }
      ctx.save();
      ctx.shadowBlur = 16;
      ctx.shadowColor = particle.color;
      ctx.fillStyle = particle.color;
      ctx.font = '400 22px "DM Serif Display", Georgia';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(particle.symbol, particle.x, particle.y);
      ctx.restore();
    }
    if (orbitState.start && orbitState.aim) {
      ctx.strokeStyle = '#35d4ec';
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(orbitState.start.x, orbitState.start.y);
      ctx.lineTo(orbitState.aim.x, orbitState.aim.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    document.querySelector('#orbit-count').textContent = orbitState.particles.length;
  }

  function miniGameFrame(now) {
    drawSlash(now);
    drawSigma();
    drawVector();
    drawOrbit();
    requestAnimationFrame(miniGameFrame);
  }
  resetSlash();
  resetVector();
  resetOrbit();
  requestAnimationFrame(miniGameFrame);
tryAgain2048Button.addEventListener('click', reset2048);
keepPlayingButton.addEventListener('click', () => {
  keepPlaying2048 = true;
  boardBanner.hidden = true;
});
window.addEventListener('keydown', handle2048Key);
board2048.addEventListener('pointerdown', (event) => {
  touchStart = { x: event.clientX, y: event.clientY };
  board2048.setPointerCapture?.(event.pointerId);
});
board2048.addEventListener('pointerup', (event) => {
  if (!touchStart || !boardBanner.hidden) return;
  const dx = event.clientX - touchStart.x;
  const dy = event.clientY - touchStart.y;
  touchStart = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
  move2048(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
});

reset2048();
