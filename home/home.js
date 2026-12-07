const COPY = {
  en: {
    headerNote: 'Ideas you can see and hear',
    eyebrow: 'Math, made playful',
    lede: 'Explore ideas through motion, sound and interactive simulations—one beautiful concept at a time.',
    mascotLabel: 'YOUR MATH GUIDE',
    mascotText: 'Ready when curiosity strikes.',
    experiencesKicker: 'INTERACTIVE EXPERIENCES',
    experiencesCount: '6 ways to explore',
    soundKicker: 'SOUND FROM FUNCTIONS',
    soundDescription: 'Type a formula. Watch it move. Hear its shape become music.',
    fourierKicker: 'WAVES BECOME DRAWINGS',
    fourierDescription: 'Build complex drawings from rotating circles and simple waves.',
    simulationKicker: 'SYMBOLS IN MOTION',
    simulationDescription: 'Build a band of math symbols and watch each one morph into the next.',
    christmasKicker: 'FUNCTIONS THAT FEEL THE BEAT',
    christmasDescription: 'Pick a festive function and watch it bounce, morph and dance to a public-domain tune.',
    physicsKicker: 'MATH WITH REAL FORCES',
    physicsDescription: 'Drop symbols, stretch waves, balance equations and uncover π through interactive physics.',
    gamesKicker: 'PLAY WITH PHYSICS',
    gamesDescription: 'Merge glowing symbols, slice shapes and solve physics puzzles one game at a time.',
    playNow: 'Play now',
    musicOff: 'Carols off',
    musicOn: 'Carols on',
  },
  vi: {
    headerNote: 'Ý tưởng nhìn thấy và nghe được',
    eyebrow: 'Toán học, vui mà dễ hiểu',
    lede: 'Khám phá ý tưởng bằng chuyển động, âm thanh và mô phỏng tương tác—từng khái niệm đẹp một.',
    mascotLabel: 'NGƯỜI DẪN ĐƯỜNG TOÁN HỌC',
    mascotText: 'Sẵn sàng khi bạn tò mò.',
    experiencesKicker: 'TRẢI NGHIỆM TƯƠNG TÁC',
    experiencesCount: '6 cách khám phá',
    soundKicker: 'ÂM THANH TỪ HÀM SỐ',
    soundDescription: 'Nhập công thức, theo dõi chuyển động và nghe hình dạng biến thành âm nhạc.',
    fourierKicker: 'SÓNG BIẾN THÀNH NÉT VẼ',
    fourierDescription: 'Tạo hình vẽ phức tạp từ những vòng tròn quay và sóng đơn giản.',
    simulationKicker: 'KÝ HIỆU CHUYỂN ĐỘNG',
    simulationDescription: 'Tạo dải ký hiệu toán học và xem chúng biến hình nối tiếp nhau.',
    christmasKicker: 'HÀM SỐ BẮT NHỊP',
    christmasDescription: 'Chọn một hàm Giáng Sinh và xem nó nhún, biến hình theo giai điệu miễn phí bản quyền.',
    physicsKicker: 'TOÁN HỌC CÓ LỰC THẬT',
    physicsDescription: 'Thả ký hiệu, gảy sóng, cân phương trình và khám phá số π bằng vật lý tương tác.',
    gamesKicker: 'CHƠI CÙNG VẬT LÝ',
    gamesDescription: 'Ghép ký hiệu phát sáng, chém hình và giải các câu đố vật lý từng trò chơi.',
    playNow: 'Chơi ngay',
    musicOff: 'Tắt nhạc Noel',
    musicOn: 'Đang phát Noel',
  },
};

const supportedLanguage = (value) => (value === 'vi' ? 'vi' : 'en');
let savedLanguage = 'en';
try { savedLanguage = localStorage.getItem('mmp_language'); } catch {}
let language = supportedLanguage(new URLSearchParams(location.search).get('lang') || savedLanguage);
let musicEnabled = false;

const FORMULAS = [
  {
    html: '<span class="eq-a">e<sup>iπ</sup></span><span class="eq-op">+</span><span class="eq-b">1</span><span class="eq-op">=</span><span class="eq-c">0</span>',
    en: "Euler's identity: e to the power i pi plus one equals zero",
    vi: 'Đồng nhất thức Euler: e mũ i pi cộng một bằng không',
    nameEn: "Euler's identity",
    nameVi: 'Đồng nhất thức Euler',
  },
  {
    html: '<span class="eq-a">a<sup>2</sup></span><span class="eq-op">+</span><span class="eq-b">b<sup>2</sup></span><span class="eq-op">=</span><span class="eq-c">c<sup>2</sup></span>',
    en: 'Pythagorean theorem: a squared plus b squared equals c squared',
    vi: 'Định lý Pythagoras: a bình cộng b bình bằng c bình',
    nameEn: 'Pythagorean theorem',
    nameVi: 'Định lý Pythagoras',
  },
  {
    html: '<span class="eq-a">φ</span><span class="eq-op">=</span><span class="eq-b">1 + √5</span><span class="eq-op">/</span><span class="eq-c">2</span>',
    en: 'The golden ratio phi equals one plus root five divided by two',
    vi: 'Tỉ lệ vàng phi bằng một cộng căn năm chia hai',
    nameEn: 'Golden ratio',
    nameVi: 'Tỉ lệ vàng',
  },
  {
    html: '<span class="eq-a">e</span><span class="eq-op">=</span><span class="eq-b">Σ</span><span class="eq-op">1/n!</span>',
    en: 'Euler number e equals the sum of one over n factorial',
    vi: 'Số e bằng tổng một chia giai thừa n',
    nameEn: "Euler's number",
    nameVi: 'Số Euler',
    compact: true,
  },
  {
    html: '<span class="eq-a">∫</span><span class="eq-b">e<sup>−x²</sup> dx</span><span class="eq-op">=</span><span class="eq-c">√π</span>',
    en: 'The Gaussian integral of e to minus x squared equals the square root of pi',
    vi: 'Tích phân Gaussian e mũ âm x bình bằng căn pi',
    nameEn: 'Gaussian integral',
    nameVi: 'Tích phân Gaussian',
    compact: true,
  },
  {
    html: '<span class="eq-a">F̂(ω)</span><span class="eq-op">=</span><span class="eq-b">∫ f(t)e<sup>−iωt</sup>dt</span>',
    en: 'The Fourier transform of f at omega',
    vi: 'Biến đổi Fourier của f tại omega',
    nameEn: 'Fourier transform',
    nameVi: 'Biến đổi Fourier',
    compact: true,
  },
];
let formulaIndex = 0;
let formulaTimer;
const formulaDisplay = document.querySelector('#formula-display');
const formulaName = document.querySelector('#formula-name');

function renderFormula(index, direction = 1, immediate = false) {
  const formula = FORMULAS[index];
  const update = () => {
    formulaDisplay.innerHTML = formula.html;
    formulaDisplay.classList.toggle('formula-compact', Boolean(formula.compact));
    formulaDisplay.setAttribute('aria-label', formula[language]);
    formulaName.textContent = language === 'vi' ? formula.nameVi : formula.nameEn;
    formulaName.classList.remove('formula-leaving');
    formulaDisplay.classList.remove('formula-leaving', 'formula-entering');
    if (!immediate) {
      formulaDisplay.style.setProperty('--formula-direction', direction);
      formulaDisplay.classList.add('formula-entering');
    }
  };
  if (immediate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) update();
  else {
    formulaDisplay.classList.add('formula-leaving');
    formulaName.classList.add('formula-leaving');
    window.setTimeout(update, 300);
  }
}

function moveFormula(direction) {
  formulaIndex = (formulaIndex + direction + FORMULAS.length) % FORMULAS.length;
  renderFormula(formulaIndex, direction);
  restartFormulaTimer();
}

function restartFormulaTimer() {
  window.clearInterval(formulaTimer);
  formulaTimer = window.setInterval(() => {
    if (!document.hidden) moveFormula(1);
  }, 5000);
}

renderFormula(0, 1, true);
restartFormulaTimer();

function applyLanguage(next) {
  language = supportedLanguage(next);
  document.documentElement.lang = language;
  document.title = language === 'vi' ? 'Mind Math Play · Khám phá toán học' : 'Mind Math Play';
  for (const element of document.querySelectorAll('[data-i18n]')) {
    element.textContent = COPY[language][element.dataset.i18n];
  }
  document.querySelectorAll('[data-lang-option]').forEach((option) => {
    option.classList.toggle('active', option.dataset.langOption === language);
  });
  document.querySelector('#home-title').innerHTML = language === 'vi'
    ? 'Nhìn thấy. Nghe được.<br>Chạm vào để chơi.'
    : 'See it. Hear it.<br>Play with it.';
  document.querySelector('#language-toggle').setAttribute('aria-label', language === 'vi' ? 'Đổi sang tiếng Anh' : 'Switch to Vietnamese');
  updateMusicCopy();
  renderFormula(formulaIndex, 1, true);
  try { localStorage.setItem('mmp_language', language); } catch {}
}

document.querySelector('#language-toggle').addEventListener('click', () => applyLanguage(language === 'en' ? 'vi' : 'en'));
applyLanguage(language);

const lightColors = ['#f6bd60', '#df6b63', '#61c995', '#8ccfe1'];
const lightRow = document.querySelector('.festive-lights');
for (let index = 0; index < 22; index += 1) {
  const light = document.createElement('i');
  light.style.setProperty('--bulb', lightColors[index % lightColors.length]);
  light.style.setProperty('--delay', index % 7);
  light.style.setProperty('--drop', 2 + Math.round(Math.abs(Math.sin(index * .72)) * 9));
  lightRow.append(light);
}

const snowfall = document.querySelector('.snowfall');
for (let index = 0; index < 26; index += 1) {
  const flake = document.createElement('i');
  flake.style.setProperty('--x', (index * 37) % 100);
  flake.style.setProperty('--size', 1.5 + ((index * 7) % 4));
  flake.style.setProperty('--opacity', .12 + ((index * 13) % 5) * .055);
  flake.style.setProperty('--duration', 13 + ((index * 11) % 14));
  flake.style.setProperty('--delay', (index * 19) % 27);
  flake.style.setProperty('--drift', -22 + ((index * 17) % 45));
  snowfall.append(flake);
}

const MUSIC_NOTES = [
  ['C4', .5], ['F4', .5], ['F4', .25], ['G4', .25], ['F4', .25], ['E4', .25],
  ['D4', .5], ['D4', .5], ['D4', .5], ['G4', .5], ['G4', .25], ['A4', .25],
  ['G4', .25], ['F4', .25], ['E4', .5], ['C4', .5], ['C4', .5], ['A4', .5],
  ['A4', .25], ['Bb4', .25], ['A4', .25], ['G4', .25], ['F4', .5], ['D4', .5],
  ['C5', .5], ['C5', .5], ['A4', .5], ['F4', .5], ['G4', .5], ['F4', .5],
  ['E4', 1], ['C4', .5], ['F4', .5], ['F4', .5], ['F4', .5], ['E4', 1],
  ['F4', .5], ['G4', .5], ['E4', .5], ['D4', .5], ['C4', 1], null,
  ['G4', .5], ['G4', .5], ['G4', .25], ['A4', .25], ['G4', .25], ['F4', .25],
  ['E4', .5], ['C4', .5], ['C4', .5], ['G4', .5], ['G4', .25], ['A4', .25],
  ['G4', .25], ['F4', .25], ['E4', .5], ['C4', .5], ['C5', .5], ['C5', .5],
  ['A4', .5], ['Bb4', .25], ['A4', .25], ['G4', .25], ['F4', .25], ['E4', .5],
  ['D4', .5], ['C4', 1], null,
];
const NOTE_OFFSETS = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
let audioContext;
let musicGain;
let musicTimer = 0;
let melodyIndex = 0;
let nextNoteAt = 0;

function noteFrequency(note) {
  const match = note.match(/^([A-G])(b?)(\d)$/);
  if (!match) return 440;
  const semitone = NOTE_OFFSETS[match[1]] + (match[2] ? -1 : 0) + (Number(match[3]) - 4) * 12;
  return 440 * (2 ** ((semitone + 2) / 12));
}

function updateMusicCopy() {
  const button = document.querySelector('#music-toggle');
  if (!button) return;
  button.setAttribute('aria-pressed', String(musicEnabled));
  button.setAttribute('aria-label', musicEnabled
    ? (language === 'vi' ? 'Tắt nhạc Giáng Sinh' : 'Mute Christmas music')
    : (language === 'vi' ? 'Bật nhạc Giáng Sinh' : 'Play Christmas music'));
  button.querySelector('span').textContent = COPY[language][musicEnabled ? 'musicOn' : 'musicOff'];
}

function playPianoNote(note, startsAt, duration) {
  if (!note || !audioContext || !musicGain) return;
  const frequency = noteFrequency(note);
  for (const [ratio, volume, decay, type] of [
    [1, .42, 1, 'triangle'],
    [2, .1, .62, 'sine'],
    [3, .035, .38, 'sine'],
  ]) {
    const oscillator = audioContext.createOscillator();
    const envelope = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency * ratio, startsAt);
    envelope.gain.setValueAtTime(.0001, startsAt);
    envelope.gain.exponentialRampToValueAtTime(volume, startsAt + .006);
    envelope.gain.exponentialRampToValueAtTime(volume * .18, startsAt + Math.min(.16, duration * .28));
    envelope.gain.exponentialRampToValueAtTime(.0001, startsAt + Math.max(.25, duration * decay));
    oscillator.connect(envelope).connect(musicGain);
    oscillator.start(startsAt);
    oscillator.stop(startsAt + Math.max(.28, duration * decay) + .03);
  }
}

function scheduleMusic() {
  if (!musicEnabled || !audioContext) return;
  const lookAhead = audioContext.currentTime + .35;
  while (nextNoteAt < lookAhead) {
    const entry = MUSIC_NOTES[melodyIndex % MUSIC_NOTES.length];
    const beat = entry?.[1] ?? .5;
    if (entry) playPianoNote(entry[0], nextNoteAt, Math.max(.5, beat * 1.45));
    nextNoteAt += beat * .96;
    melodyIndex += 1;
  }
}

async function setMusic(next) {
  musicEnabled = next;
  if (musicEnabled) {
    audioContext ||= new AudioContext();
    await audioContext.resume();
    if (!musicGain) {
      musicGain = audioContext.createGain();
      musicGain.connect(audioContext.destination);
    }
    musicGain.gain.cancelScheduledValues(audioContext.currentTime);
    musicGain.gain.setTargetAtTime(.075, audioContext.currentTime, .05);
    melodyIndex = 0;
    nextNoteAt = audioContext.currentTime + .08;
    scheduleMusic();
    musicTimer = window.setInterval(scheduleMusic, 100);
  } else {
    window.clearInterval(musicTimer);
    if (audioContext && musicGain) {
      musicGain.gain.cancelScheduledValues(audioContext.currentTime);
      musicGain.gain.setTargetAtTime(.0001, audioContext.currentTime, .04);
    }
  }
  updateMusicCopy();
}

document.querySelector('#music-toggle').addEventListener('click', () => {
  setMusic(!musicEnabled);
});
