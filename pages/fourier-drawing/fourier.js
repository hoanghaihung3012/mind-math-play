const COPY = {
  en: {
    headerKicker: 'WAVES BECOME DRAWINGS',
    headerTitle: 'Choose a border. Watch circles trace it.',
    worldKicker: 'SELECT A SHAPE',
    worldTitle: 'Countries of the world',
    globeTip: 'Drag to rotate · Scroll to zoom',
    searchPlaceholder: 'Search countries',
    countryList: 'COUNTRY LIST',
    drawingKicker: 'FOURIER RECONSTRUCTION',
    rotatingCircles: 'rotating circles',
    drawn: 'drawn',
    playHint: 'Press play to rebuild the outline',
    play: 'Play drawing',
    pause: 'Pause drawing',
    replay: 'Replay drawing',
    paused: 'Paused at the beginning',
    playing: 'Tracing with rotating waves',
    complete: 'Outline reconstruction complete',
    circles: 'Circles',
    speed: 'Speed',
    detail: 'Detail',
    showCircles: 'Show circles',
    showOutline: 'Ghost outline',
    random: 'Random country',
    loading: 'Loading world geometry…',
    error: 'The world map could not be loaded. Refresh the page to try again.',
    noCountries: 'No countries match that search.',
  },
  vi: {
    headerKicker: 'SÓNG BIẾN THÀNH NÉT VẼ',
    headerTitle: 'Chọn một đường biên. Xem vòng tròn vẽ lại.',
    worldKicker: 'CHỌN MỘT HÌNH DẠNG',
    worldTitle: 'Các quốc gia trên thế giới',
    globeTip: 'Kéo để xoay · Cuộn để phóng',
    searchPlaceholder: 'Tìm quốc gia',
    countryList: 'DANH SÁCH QUỐC GIA',
    drawingKicker: 'TÁI TẠO BẰNG FOURIER',
    rotatingCircles: 'vòng tròn quay',
    drawn: 'đã vẽ',
    playHint: 'Nhấn play để dựng lại đường biên',
    play: 'Phát hoạt ảnh',
    pause: 'Tạm dừng',
    replay: 'Phát lại',
    paused: 'Tạm dừng ở điểm bắt đầu',
    playing: 'Đang vẽ bằng các sóng quay',
    complete: 'Hoàn tất tái tạo đường biên',
    circles: 'Số vòng',
    speed: 'Tốc độ',
    detail: 'Độ chi tiết',
    showCircles: 'Hiện vòng tròn',
    showOutline: 'Đường biên mờ',
    random: 'Quốc gia ngẫu nhiên',
    loading: 'Đang tải dữ liệu bản đồ…',
    error: 'Không thể tải bản đồ thế giới. Hãy tải lại trang để thử lần nữa.',
    noCountries: 'Không tìm thấy quốc gia phù hợp.',
  },
};

const $ = (selector) => document.querySelector(selector);
const TAU = Math.PI * 2;
const WIDTH = 720;
const HEIGHT = 560;

const elements = {
  loading: $('#loading'),
  error: $('#error-message'),
  globe: d3.select('#globe'),
  countryList: $('#country-list'),
  countrySearch: $('#country-search'),
  countryCount: $('#country-count'),
  selectedCode: $('#selected-code'),
  countryName: $('#country-name'),
  countryRegion: $('#country-region'),
  drawing: d3.select('#drawing'),
  target: d3.select('.target-path'),
  trace: d3.select('.trace-path'),
  epicycles: d3.select('.epicycles'),
  endpoint: d3.select('.endpoint'),
  playButton: $('#play-button'),
  playLabel: $('#play-label'),
  playDetail: $('#play-detail'),
  playHint: $('#play-hint'),
  resetButton: $('#reset-button'),
  circles: $('#circles-input'),
  circlesOutput: $('#circles-output'),
  circleStat: $('#circle-stat'),
  speed: $('#speed-input'),
  speedOutput: $('#speed-output'),
  detail: $('#detail-input'),
  detailOutput: $('#detail-output'),
  showCircles: $('#show-circles'),
  showTarget: $('#show-target'),
  random: $('#random-country'),
  progressStat: $('#progress-stat'),
};

let language = 'en';
let countries = [];
let selectedFeature = null;
let coefficients = [];
let sampledPoints = [];
let tracePoints = [];
let progress = 0;
let playing = false;
let previousTime = 0;
let animationFrame = 0;
let globeProjection;
let globePath;
let globeScale = 1;
let globeDragStart = null;
let globeDragged = false;

try {
  const saved = localStorage.getItem('mmp_language');
  language = saved === 'vi' ? 'vi' : 'en';
} catch {}

function translatePage(next) {
  language = next === 'vi' ? 'vi' : 'en';
  document.documentElement.lang = language;
  document.title = language === 'vi'
    ? 'Vẽ bằng biến đổi Fourier · Mind Math Play'
    : 'Fourier Transform Drawing · Mind Math Play';
  document.querySelectorAll('[data-i18n]').forEach((node) => {
    const key = node.dataset.i18n;
    if (COPY[language][key]) node.textContent = COPY[language][key];
  });
  document.querySelectorAll('[data-placeholder]').forEach((node) => {
    node.placeholder = COPY[language][node.dataset.placeholder];
  });
  $('#language-toggle').setAttribute('aria-label', language === 'vi' ? 'Đổi sang tiếng Anh' : 'Switch to Vietnamese');
  updatePlayCopy();
  try { localStorage.setItem('mmp_language', language); } catch {}
}

function setupDrawingGrid() {
  const grid = d3.select('.drawing-grid');
  for (let radius = 80; radius <= 320; radius += 80) {
    grid.append('circle').attr('cx', WIDTH / 2).attr('cy', HEIGHT / 2).attr('r', radius);
  }
  grid.append('line').attr('x1', 40).attr('x2', WIDTH - 40).attr('y1', HEIGHT / 2).attr('y2', HEIGHT / 2);
  grid.append('line').attr('x1', WIDTH / 2).attr('x2', WIDTH / 2).attr('y1', 40).attr('y2', HEIGHT - 40);
}

function regionName(feature) {
  const [longitude, latitude] = d3.geoCentroid(feature);
  if (latitude < -55) return 'Antarctica';
  if (longitude < -30 && latitude > 20) return 'North America';
  if (longitude < -30 && latitude <= 20) return 'South America';
  if (longitude >= -30 && longitude <= 55) return latitude > 36 ? 'Europe' : 'Africa';
  if (longitude > 110 && latitude < -10) return 'Oceania';
  return 'Asia';
}

function localRegion(feature) {
  const key = regionName(feature);
  if (language === 'en') return key;
  return {
    Antarctica: 'Nam Cực',
    'North America': 'Bắc Mỹ',
    'South America': 'Nam Mỹ',
    Europe: 'Châu Âu',
    Africa: 'Châu Phi',
    Oceania: 'Châu Đại Dương',
    Asia: 'Châu Á',
  }[key];
}

function featureName(feature) {
  return feature.properties?.name || `Country ${feature.id || ''}`.trim();
}

const COUNTRY_COLORS = {
  Vietnam: '#e63946',
  China: '#ef4444',
  Japan: '#f05a67',
  'South Korea': '#f064a3',
  India: '#f6a13a',
  Thailand: '#7c5cff',
  Indonesia: '#ef5350',
  Philippines: '#4f8df7',
  Malaysia: '#3b82f6',
  Singapore: '#e14b54',
  Australia: '#24a8e8',
  'New Zealand': '#7dd3fc',
  Canada: '#d94b50',
  'United States of America': '#4f8df7',
  Mexico: '#27ae88',
  Brazil: '#2ecc71',
  Argentina: '#6ec5e9',
  France: '#6574e8',
  Germany: '#f2c14e',
  Italy: '#52b788',
  Spain: '#ef6a5b',
  'United Kingdom': '#5d7ee8',
  Ireland: '#52b788',
  Netherlands: '#f28c4b',
  Russia: '#6f8fe8',
  Ukraine: '#62a8ed',
  Turkey: '#e74c5b',
  Egypt: '#d5a64a',
  'South Africa': '#45b66f',
  Nigeria: '#3dbe82',
  Kenya: '#d85a5a',
};

function countryColor(feature) {
  const name = featureName(feature);
  if (COUNTRY_COLORS[name]) return COUNTRY_COLORS[name];
  let hash = 0;
  for (const character of `${feature.id || ''}${name}`) {
    hash = ((hash << 5) - hash + character.charCodeAt(0)) | 0;
  }
  const hue = Math.abs(hash * 137.508) % 360;
  return d3.hsl(hue, .58, .54).formatHex();
}

function setupGlobe(topology) {
  countries = topojson.feature(topology, topology.objects.countries).features
    .filter((feature) => feature.properties?.name)
    .sort((a, b) => featureName(a).localeCompare(featureName(b)));

  const sphere = { type: 'Sphere' };
  globeProjection = d3.geoOrthographic().precision(0.3).clipAngle(90);
  globePath = d3.geoPath(globeProjection);

  const defs = elements.globe.append('defs');
  const oceanGradient = defs.append('radialGradient')
    .attr('id', 'ocean-gradient')
    .attr('cx', '42%')
    .attr('cy', '34%')
    .attr('r', '70%');
  oceanGradient.append('stop').attr('offset', '0%').attr('stop-color', '#102d4d');
  oceanGradient.append('stop').attr('offset', '65%').attr('stop-color', '#09172f');
  oceanGradient.append('stop').attr('offset', '100%').attr('stop-color', '#05091e');

  elements.globe.append('path').datum(sphere).attr('class', 'sphere');
  elements.globe.append('path').datum(d3.geoGraticule10()).attr('class', 'graticule');
  const countryLayer = elements.globe.append('g').attr('class', 'countries');

  countryLayer.selectAll('path')
    .data(countries, (feature) => feature.id || featureName(feature))
    .join('path')
    .attr('class', 'country-shape')
    .attr('d', globePath)
    .style('--country-color', countryColor)
    .style('fill', (feature) => d3.color(countryColor(feature)).copy({ opacity: .28 }).formatRgb())
    .style('stroke', (feature) => d3.color(countryColor(feature)).copy({ opacity: .52 }).formatRgb())
    .attr('role', 'button')
    .attr('tabindex', 0)
    .attr('aria-label', featureName)
    .on('click', (_, feature) => {
      if (!globeDragged) selectCountry(feature, true);
    })
    .on('keydown', (event, feature) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        selectCountry(feature, true);
      }
    })
    .append('title')
    .text(featureName);

  const drag = d3.drag()
    .on('start', (event) => {
      globeDragged = false;
      globeDragStart = { x: event.x, y: event.y, rotate: globeProjection.rotate() };
      elements.globe.transition().duration(0);
    })
    .on('drag', (event) => {
      const dx = event.x - globeDragStart.x;
      const dy = event.y - globeDragStart.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) globeDragged = true;
      const [x, y] = globeDragStart.rotate;
      globeProjection.rotate([x + dx * .34, Math.max(-65, Math.min(65, y - dy * .34)), 0]);
      renderGlobe();
    })
    .on('end', () => {
      globeDragStart = null;
      setTimeout(() => { globeDragged = false; }, 0);
    });

  elements.globe.call(drag);
  elements.globe.on('wheel.zoom', (event) => {
    event.preventDefault();
    globeScale = Math.max(.75, Math.min(1.55, globeScale * (event.deltaY > 0 ? .94 : 1.06)));
    sizeGlobe();
  });

  new ResizeObserver(sizeGlobe).observe($('#globe'));
  renderCountryList('');
  const initial = countries.find((feature) => feature.id === '704')
    || countries.find((feature) => featureName(feature) === 'France')
    || countries[0];
  selectCountry(initial, false);
  sizeGlobe();
}

function sizeGlobe() {
  if (!globeProjection) return;
  const bounds = $('#globe').getBoundingClientRect();
  const width = Math.max(280, bounds.width);
  const height = Math.max(240, bounds.height);
  elements.globe.attr('viewBox', `0 0 ${width} ${height}`);
  globeProjection.translate([width / 2, height / 2]).scale(Math.min(width, height) * .405 * globeScale);
  renderGlobe();
}

function renderGlobe() {
  if (!globePath) return;
  elements.globe.selectAll('.sphere,.graticule,.country-shape').attr('d', globePath);
}

function focusCountry(feature, animate) {
  const [longitude, latitude] = d3.geoCentroid(feature);
  const targetRotation = [-longitude, -latitude, 0];
  if (!animate) {
    globeProjection.rotate(targetRotation);
    renderGlobe();
    return;
  }
  const interpolate = d3.interpolate(globeProjection.rotate(), targetRotation);
  elements.globe.transition().duration(900).ease(d3.easeCubicInOut).tween('rotate-globe', () => (time) => {
    globeProjection.rotate(interpolate(time));
    renderGlobe();
  });
}

function renderCountryList(search) {
  const normalized = search.trim().toLocaleLowerCase();
  const visible = countries.filter((feature) => featureName(feature).toLocaleLowerCase().includes(normalized));
  elements.countryCount.textContent = String(visible.length);
  elements.countryList.replaceChildren();

  if (!visible.length) {
    const empty = document.createElement('div');
    empty.className = 'country-empty';
    empty.textContent = COPY[language].noCountries;
    elements.countryList.append(empty);
    return;
  }

  const fragment = document.createDocumentFragment();
  visible.forEach((feature) => {
    const button = document.createElement('button');
    button.className = 'country-option';
    button.type = 'button';
    button.setAttribute('role', 'option');
    button.setAttribute('aria-selected', String(feature === selectedFeature));
    button.style.setProperty('--country-color', countryColor(feature));
    button.innerHTML = `<i class="country-swatch" aria-hidden="true"></i><span>${escapeHtml(featureName(feature))}</span><small>${escapeHtml(feature.id || '—')}</small>`;
    button.addEventListener('click', () => selectCountry(feature, true));
    fragment.append(button);
  });
  elements.countryList.append(fragment);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;',
  })[character]);
}

function selectCountry(feature, animate = true) {
  if (!feature) return;
  selectedFeature = feature;
  elements.countryName.textContent = featureName(feature);
  elements.countryRegion.textContent = localRegion(feature);
  elements.selectedCode.textContent = feature.id ? `ID ${feature.id}` : '—';
  const color = countryColor(feature);
  elements.selectedCode.style.setProperty('--country-color', color);
  elements.globe.selectAll('.country-shape')
    .classed('selected', (candidate) => candidate === feature)
    .style('fill', (candidate) => d3.color(countryColor(candidate)).copy({ opacity: candidate === feature ? .9 : .28 }).formatRgb())
    .style('stroke', (candidate) => d3.color(countryColor(candidate)).copy({ opacity: candidate === feature ? 1 : .52 }).formatRgb())
    .style('filter', (candidate) => candidate === feature ? `drop-shadow(0 0 7px ${d3.color(color).copy({ opacity: .7 }).formatRgb()})` : null)
    .attr('aria-pressed', (candidate) => String(candidate === feature));
  applyDrawingColor(color);
  focusCountry(feature, animate);
  renderCountryList(elements.countrySearch.value);
  prepareOutline(feature);
  resetDrawing();
}

function applyDrawingColor(color) {
  const brighter = d3.color(color).brighter(.55).formatHex();
  const darker = d3.color(color).darker(.28).formatHex();
  document.querySelectorAll('#trace-gradient stop')[0].setAttribute('stop-color', brighter);
  document.querySelectorAll('#trace-gradient stop')[1].setAttribute('stop-color', color);
  document.querySelectorAll('#trace-gradient stop')[2].setAttribute('stop-color', darker);
  document.documentElement.style.setProperty('--country-color', color);
}

function largestRing(feature) {
  const polygons = feature.geometry.type === 'Polygon'
    ? feature.geometry.coordinates
    : feature.geometry.coordinates.flatMap((polygon) => polygon);
  return polygons.reduce((best, ring) => {
    const area = Math.abs(d3.geoArea({ type: 'Polygon', coordinates: [ring] }));
    return !best || area > best.area ? { ring, area } : best;
  }, null)?.ring;
}

function unwrapRing(ring) {
  if (!ring?.length) return [];
  const points = ring.map(([longitude, latitude]) => [longitude, -latitude]);
  for (let index = 1; index < points.length; index += 1) {
    while (points[index][0] - points[index - 1][0] > 180) points[index][0] -= 360;
    while (points[index][0] - points[index - 1][0] < -180) points[index][0] += 360;
  }
  return points;
}

function resampleRing(ring, count) {
  const cumulative = [0];
  let total = 0;
  for (let index = 1; index < ring.length; index += 1) {
    total += Math.hypot(ring[index][0] - ring[index - 1][0], ring[index][1] - ring[index - 1][1]);
    cumulative.push(total);
  }
  total += Math.hypot(ring[0][0] - ring.at(-1)[0], ring[0][1] - ring.at(-1)[1]);
  const closed = [...ring, ring[0]];
  const lengths = [...cumulative, total];
  const points = [];
  let segment = 1;
  for (let index = 0; index < count; index += 1) {
    const target = total * index / count;
    while (segment < lengths.length - 1 && lengths[segment] < target) segment += 1;
    const startLength = lengths[segment - 1];
    const endLength = lengths[segment];
    const ratio = endLength === startLength ? 0 : (target - startLength) / (endLength - startLength);
    points.push([
      closed[segment - 1][0] + (closed[segment][0] - closed[segment - 1][0]) * ratio,
      closed[segment - 1][1] + (closed[segment][1] - closed[segment - 1][1]) * ratio,
    ]);
  }
  return points;
}

function fitPoints(points) {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const scale = Math.min(340 / Math.max(1e-8, maxX - minX), 350 / Math.max(1e-8, maxY - minY));
  return points.map(([x, y]) => ({
    re: (x - centerX) * scale,
    im: (y - centerY) * scale,
  }));
}

function dft(points) {
  const count = points.length;
  const result = [];
  for (let frequency = 0; frequency < count; frequency += 1) {
    let re = 0;
    let im = 0;
    for (let index = 0; index < count; index += 1) {
      const angle = -TAU * frequency * index / count;
      const point = points[index];
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      re += point.re * cos - point.im * sin;
      im += point.re * sin + point.im * cos;
    }
    const amplitude = Math.hypot(re / count, im / count);
    result.push({
      frequency: frequency <= count / 2 ? frequency : frequency - count,
      re: re / count,
      im: im / count,
      amplitude,
      phase: Math.atan2(im, re),
    });
  }
  return result.sort((a, b) => b.amplitude - a.amplitude);
}

function prepareOutline(feature) {
  const ring = unwrapRing(largestRing(feature));
  const count = Number(elements.detail.value);
  sampledPoints = fitPoints(resampleRing(ring, count));
  coefficients = dft(sampledPoints);
  const target = d3.path();
  sampledPoints.forEach((point, index) => {
    const x = WIDTH / 2 + point.re;
    const y = HEIGHT / 2 + point.im;
    if (index === 0) target.moveTo(x, y);
    else target.lineTo(x, y);
  });
  target.closePath();
  elements.target.attr('d', target.toString());
}

function activeCoefficients() {
  return coefficients.slice(0, Number(elements.circles.value));
}

function pointAt(time) {
  let x = WIDTH / 2;
  let y = HEIGHT / 2;
  const vectors = [];
  activeCoefficients().forEach((coefficient) => {
    const startX = x;
    const startY = y;
    const angle = TAU * coefficient.frequency * time + coefficient.phase;
    x += coefficient.amplitude * Math.cos(angle);
    y += coefficient.amplitude * Math.sin(angle);
    vectors.push({
      x: startX,
      y: startY,
      endX: x,
      endY: y,
      radius: coefficient.amplitude,
    });
  });
  return { x, y, vectors };
}

function renderDrawing(time = progress) {
  const { x, y, vectors } = pointAt(time);
  const groups = elements.epicycles.selectAll('.epicycle')
    .data(elements.showCircles.checked ? vectors : [], (_, index) => index);

  groups.exit().remove();
  const entered = groups.enter().append('g').attr('class', 'epicycle');
  entered.append('circle').attr('class', 'epicycle-circle');
  entered.append('line').attr('class', 'epicycle-vector');
  entered.append('circle').attr('class', 'epicycle-dot').attr('r', 1.4);

  const merged = entered.merge(groups);
  merged.select('.epicycle-circle').attr('cx', (vector) => vector.x).attr('cy', (vector) => vector.y).attr('r', (vector) => vector.radius);
  merged.select('.epicycle-vector').attr('x1', (vector) => vector.x).attr('y1', (vector) => vector.y).attr('x2', (vector) => vector.endX).attr('y2', (vector) => vector.endY);
  merged.select('.epicycle-dot').attr('cx', (vector) => vector.endX).attr('cy', (vector) => vector.endY);

  elements.endpoint.attr('transform', `translate(${x},${y})`);
  elements.progressStat.textContent = `${Math.round(progress * 100)}%`;
  if (tracePoints.length) {
    const path = d3.path();
    tracePoints.forEach((point, index) => {
      if (index === 0) path.moveTo(point.x, point.y);
      else path.lineTo(point.x, point.y);
    });
    elements.trace.attr('d', path.toString());
  }
}

function setPlaying(next) {
  playing = next;
  elements.playButton.setAttribute('aria-pressed', String(playing));
  elements.playButton.setAttribute('aria-label', playing ? COPY[language].pause : COPY[language].play);
  elements.playHint.classList.toggle('hidden', playing || progress > 0);
  updatePlayCopy();
  if (playing) {
    if (progress >= 1) resetDrawing();
    previousTime = performance.now();
    cancelAnimationFrame(animationFrame);
    animationFrame = requestAnimationFrame(tick);
  } else {
    cancelAnimationFrame(animationFrame);
  }
}

function tick(now) {
  if (!playing) return;
  const elapsed = Math.min(250, now - previousTime);
  previousTime = now;
  progress = Math.min(1, progress + elapsed / 9000 * Number(elements.speed.value));
  const endpoint = pointAt(progress);
  const previous = tracePoints.at(-1);
  if (!previous || Math.hypot(endpoint.x - previous.x, endpoint.y - previous.y) > .2) {
    tracePoints.push({ x: endpoint.x, y: endpoint.y });
  }
  renderDrawing();
  if (progress >= 1) setPlaying(false);
  else animationFrame = requestAnimationFrame(tick);
}

function updatePlayCopy() {
  const copy = COPY[language];
  elements.playLabel.textContent = playing ? copy.pause : progress >= 1 ? copy.replay : copy.play;
  elements.playDetail.textContent = playing ? copy.playing : progress >= 1 ? copy.complete : copy.paused;
}

function resetDrawing() {
  cancelAnimationFrame(animationFrame);
  playing = false;
  progress = 0;
  tracePoints = [{ ...pointAt(0) }];
  elements.trace.attr('d', '');
  elements.playButton.setAttribute('aria-pressed', 'false');
  elements.playButton.setAttribute('aria-label', COPY[language].play);
  elements.playHint.classList.remove('hidden');
  updatePlayCopy();
  renderDrawing(0);
}

function bindControls() {
  $('#language-toggle').addEventListener('click', () => {
    translatePage(language === 'en' ? 'vi' : 'en');
    if (selectedFeature) elements.countryRegion.textContent = localRegion(selectedFeature);
    renderCountryList(elements.countrySearch.value);
  });
  elements.countrySearch.addEventListener('input', () => renderCountryList(elements.countrySearch.value));
  document.addEventListener('keydown', (event) => {
    if (event.key === '/' && document.activeElement !== elements.countrySearch) {
      event.preventDefault();
      elements.countrySearch.focus();
    }
  });
  elements.playButton.addEventListener('click', () => {
    if (!playing && progress >= 1) resetDrawing();
    setPlaying(!playing);
  });
  elements.resetButton.addEventListener('click', resetDrawing);
  elements.circles.addEventListener('input', () => {
    const value = elements.circles.value;
    elements.circlesOutput.value = value;
    elements.circleStat.textContent = value;
    resetDrawing();
  });
  elements.speed.addEventListener('input', () => {
    elements.speedOutput.value = `${Number(elements.speed.value).toFixed(1)}×`;
  });
  elements.detail.addEventListener('input', () => {
    const value = elements.detail.value;
    elements.detailOutput.value = value;
    if (selectedFeature) {
      prepareOutline(selectedFeature);
      resetDrawing();
    }
  });
  elements.showCircles.addEventListener('change', () => renderDrawing());
  elements.showTarget.addEventListener('change', () => {
    elements.target.style('opacity', elements.showTarget.checked ? 1 : 0);
  });
  elements.random.addEventListener('click', () => {
    const alternatives = countries.filter((feature) => feature !== selectedFeature && d3.geoArea(feature) < 2.5);
    const feature = alternatives[Math.floor(Math.random() * alternatives.length)];
    if (feature) {
      selectCountry(feature, true);
      elements.countrySearch.value = '';
      renderCountryList('');
    }
  });
}

async function init() {
  translatePage(language);
  setupDrawingGrid();
  bindControls();
  try {
    const response = await fetch('../../assets/data/countries-110m.json');
    if (!response.ok) throw new Error(`Map request failed: ${response.status}`);
    setupGlobe(await response.json());
    requestAnimationFrame(() => elements.loading.classList.add('done'));
  } catch (error) {
    console.error('Unable to initialize Fourier Drawing', error);
    elements.loading.classList.add('done');
    elements.error.textContent = COPY[language].error;
    elements.error.hidden = false;
  }
}

init();
