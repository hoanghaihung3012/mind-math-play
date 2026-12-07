const canvas = document.querySelector('#physics-canvas');
const context = canvas.getContext('2d');
const controls = document.querySelector('#control-deck');
const overlay = document.querySelector('#stage-overlay');
const hint = document.querySelector('#stage-hint');
const pauseButton = document.querySelector('#pause-button');
const resetButton = document.querySelector('#reset-button');

const META = {
  symbols: {
    kicker: 'HỘP CÁT TRỌNG LỰC',
    title: 'Math Symbol Sandpit',
    description: 'Thả ký hiệu xuống hố cát, đổi trọng lực và để nam châm ở chuột kéo chúng bay.',
    badge: 'SYMBOL PHYSICS',
    hint: 'Nhấn để thả · gõ + − × ÷ π ∑ ∞ √',
  },
  primes: {
    kicker: 'VŨ TRỤ ƯỚC SỐ',
    title: 'Prime & Factor Gravity Cluster',
    description: 'Kéo một số bất kỳ để thấy mạng lưới chia hết co giãn quanh các số nguyên tố.',
    badge: 'D3 FORCE',
    hint: 'Kéo quả cầu số để làm biến dạng cả mạng lưới',
  },
  balance: {
    kicker: 'PHƯƠNG TRÌNH BẰNG VẬT LÝ',
    title: 'Equation Balance Scale',
    description: 'Gắp và ném khối khỏi hai đĩa cân. Làm y hệt hai vế để thanh cân trở lại ngang.',
    badge: 'BALANCE PHYSICS',
    hint: 'Kéo khối đơn vị ra khỏi đĩa để bỏ nó đi',
  },
  springs: {
    kicker: 'DAO ĐỘNG ĐIỀU HÒA',
    title: 'Fourier & Spring Harmonic Web',
    description: 'Gảy dây để tạo sóng, khóa một nút để hình thành các bụng và nút sóng dừng.',
    badge: 'VERLET + WEB AUDIO',
    hint: 'Kéo rồi thả để gảy · nhấp đúp để khóa một hạt',
  },
  pi: {
    kicker: 'VA CHẠM ĐẾM RA π',
    title: 'Pi Collision Simulator',
    description: 'Quan sát các va chạm đàn hồi biến tỷ lệ khối lượng thành chữ số của số π.',
    badge: '1D ELASTIC COLLISIONS',
    hint: 'Nhấn chạy để bắt đầu chuỗi va chạm',
  },
  chaos: {
    kicker: 'HIỆU ỨNG CÁNH BƯỚM',
    title: 'Chaos Pendulum & N-Body Orbit',
    description: 'Những sai lệch cực nhỏ tách thành cầu vồng hỗn loạn, hoặc phóng hạt quanh hằng số.',
    badge: 'CHAOTIC DYNAMICS',
    hint: 'Nhấn vào sân để thả một hạt quỹ đạo',
  },
};

const state = {
  experiment: 'symbols',
  paused: false,
  width: 0,
  height: 0,
  dpr: 1,
  pointer: { x: 0, y: 0, down: false, id: null },
  data: null,
  lastTime: performance.now(),
  simulation: null,
};

const TAU = Math.PI * 2;
const colors = ['#35d4ec', '#58e0a5', '#ffad4c', '#b98cff', '#ff6b87', '#ffe071'];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const random = (min, max) => min + Math.random() * (max - min);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const isPrime = (value) => {
  if (value < 2) return false;
  for (let i = 2; i <= Math.sqrt(value); i++) if (value % i === 0) return false;
  return true;
};

function resize() {
  const rect = canvas.getBoundingClientRect();
  state.width = Math.max(1, rect.width);
  state.height = Math.max(1, rect.height);
  state.dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(state.width * state.dpr);
  canvas.height = Math.round(state.height * state.dpr);
  context.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  if (state.experiment === 'primes' && state.simulation) {
    state.simulation.force('center', d3.forceCenter(state.width / 2, state.height / 2));
  }
}

function rangeControl(label, id, min, max, step, value, suffix = '') {
  return `<label class="control-group">
    <span class="control-label">${label}<output id="${id}-value">${value}${suffix}</output></span>
    <input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}">
  </label>`;
}

function actionButton(label, id, danger = false) {
  return `<button class="control-button ${danger ? 'danger' : ''}" id="${id}" type="button">${label}</button>`;
}

function bindRange(id, callback, format = (v) => v) {
  const input = document.querySelector(`#${id}`);
  const output = document.querySelector(`#${id}-value`);
  input.addEventListener('input', () => {
    const value = Number(input.value);
    output.value = format(value);
    output.textContent = format(value);
    callback(value);
  });
}

function clearHandlers() {
  canvas.onpointerdown = null;
  canvas.onpointermove = null;
  canvas.onpointerup = null;
  canvas.onpointercancel = null;
  canvas.ondblclick = null;
  window.onkeydown = null;
}

function pointerPosition(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

function startDrag(handler, event) {
  Object.assign(state.pointer, pointerPosition(event), { down: true, id: handler || true });
  canvas.setPointerCapture?.(event.pointerId);
}

function endDrag() {
  Object.assign(state.pointer, { down: false, id: null });
}

function drawGrid(fade = .12) {
  context.save();
  context.strokeStyle = `rgba(117, 155, 194, ${fade})`;
  context.lineWidth = 1;
  for (let x = 30; x < state.width; x += 60) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, state.height);
    context.stroke();
  }
  for (let y = 30; y < state.height; y += 60) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(state.width, y);
    context.stroke();
  }
  context.restore();
}

function glowCircle(x, y, radius, color) {
  context.save();
  context.shadowBlur = 18;
  context.shadowColor = color;
  context.strokeStyle = color;
  context.lineWidth = 2;
  context.beginPath();
  context.arc(x, y, radius, 0, TAU);
  context.stroke();
  context.restore();
}

function setupSymbols() {
  controls.innerHTML = `
    <div class="control-group">
      <span class="control-label">Thả ký hiệu</span>
      <div class="symbol-options">${['+', '−', '×', '÷', 'π', '∑', '∞', '√'].map((s) => `<button class="symbol-pick" type="button" data-symbol="${s}">${s}</button>`).join('')}</div>
    </div>
    ${rangeControl('Trọng lực', 'gravity', 0, 9.8, .1, 9.8, 'g')}
    ${rangeControl('Độ nảy', 'bounce', 0, 1, .05, .72)}
    ${rangeControl('Nam châm', 'magnet', 0, 100, 1, 24)}
    ${actionButton('Hợp nhất: bật', 'merge-toggle')}
    ${actionButton('Dọn sân', 'clear-symbols', true)}
  `;
  state.data = {
    bodies: [], symbol: '+', gravity: 9.8, bounce: .72, magnet: 24, merge: true, nextId: 0,
  };
  document.querySelectorAll('.symbol-pick').forEach((button, index) => {
    button.classList.toggle('active', index === 0);
    button.addEventListener('click', () => {
      state.data.symbol = button.dataset.symbol;
      document.querySelectorAll('.symbol-pick').forEach((item) => item.classList.toggle('active', item === button));
    });
  });
  bindRange('gravity', (value) => { state.data.gravity = value; }, (v) => `${v.toFixed(1)}g`);
  bindRange('bounce', (value) => { state.data.bounce = value; }, (v) => v.toFixed(2));
  bindRange('magnet', (value) => { state.data.magnet = value; }, (v) => `${v}%`);
  document.querySelector('#merge-toggle').onclick = (event) => {
    state.data.merge = !state.data.merge;
    event.currentTarget.textContent = `Hợp nhất: ${state.data.merge ? 'bật' : 'tắt'}`;
  };
  document.querySelector('#clear-symbols').onclick = () => { state.data.bodies = []; };
  canvas.onpointermove = (event) => {
    Object.assign(state.pointer, pointerPosition(event));
  };
  canvas.onpointerdown = (event) => {
    const point = pointerPosition(event);
    dropSymbol(point.x, point.y, state.data.symbol);
    Object.assign(state.pointer, point, { down: true });
  };
  canvas.onpointerup = endDrag;
  canvas.onpointerleave = endDrag;
  window.onkeydown = (event) => {
    if (event.target.matches('input, select')) return;
    const map = { '+': '+', '-': '−', '*': '×', '/': '÷', p: 'π', s: '∑', i: '∞', r: '√' };
    if (map[event.key]) dropSymbol(state.width * random(.2, .8), 45, map[event.key]);
  };
  for (let i = 0; i < 10; i++) dropSymbol(state.width * (.18 + i * .071), random(25, state.height * .32), ['+', '−', 'π', '∑', '∞'][i % 5], true);
}

function dropSymbol(x, y, symbol, seeded = false) {
  const data = state.data;
  if (!data || data.bodies.length >= 45) data?.bodies.shift();
  data.bodies.push({
    id: data.nextId++,
    x: clamp(x, 30, state.width - 30),
    y: clamp(y, 28, state.height - 28),
    vx: seeded ? random(-35, 35) : random(-70, 70),
    vy: seeded ? random(-20, 20) : random(-20, 30),
    radius: 25 + Math.random() * 5,
    symbol,
    color: colors[data.nextId % colors.length],
    mergedAt: 0,
  });
}

function updateSymbols(dt, now) {
  const data = state.data;
  const gravity = data.gravity * 76;
  for (const body of data.bodies) {
    body.vy += gravity * dt;
    if (data.magnet && state.pointer.down) {
      const dx = state.pointer.x - body.x;
      const dy = state.pointer.y - body.y;
      const length = Math.max(50, Math.hypot(dx, dy));
      const force = data.magnet * 13 / length;
      body.vx += dx * force * dt;
      body.vy += dy * force * dt;
    }
    body.vx *= .997;
    body.vy *= .997;
    body.x += body.vx * dt;
    body.y += body.vy * dt;
    if (body.x < body.radius) { body.x = body.radius; body.vx = Math.abs(body.vx) * data.bounce; }
    if (body.x > state.width - body.radius) { body.x = state.width - body.radius; body.vx = -Math.abs(body.vx) * data.bounce; }
    if (body.y < body.radius) { body.y = body.radius; body.vy = Math.abs(body.vy) * data.bounce; }
    if (body.y > state.height - body.radius) {
      body.y = state.height - body.radius;
      body.vy = -Math.abs(body.vy) * data.bounce;
      body.vx *= .96;
    }
  }
  const bodies = data.bodies;
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i];
      const b = bodies[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const length = Math.hypot(dx, dy) || .1;
      const overlap = a.radius + b.radius - length;
      if (overlap > 0) {
        const nx = dx / length;
        const ny = dy / length;
        a.x -= nx * overlap * .5;
        a.y -= ny * overlap * .5;
        b.x += nx * overlap * .5;
        b.y += ny * overlap * .5;
        const relative = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (relative < 0) {
          const impulse = -(1 + data.bounce) * relative * .5;
          a.vx -= impulse * nx; a.vy -= impulse * ny;
          b.vx += impulse * nx; b.vy += impulse * ny;
        }
        const speed = Math.hypot(a.vx - b.vx, a.vy - b.vy);
        if (data.merge && speed > 170 && now - Math.max(a.mergedAt, b.mergedAt) > 700) {
          const merged = mergeSymbols(a.symbol, b.symbol);
          if (merged) {
            a.symbol = merged;
            a.vx = (a.vx + b.vx) * .35;
            a.vy = (a.vy + b.vy) * .35;
            a.radius = Math.min(39, a.radius + 5);
            a.mergedAt = now;
            bodies.splice(j, 1);
            break;
          }
        }
      }
    }
  }
}

function mergeSymbols(a, b) {
  if (a === '−' && b === '−') return '+';
  if ((a === '−' || a === '+') && (b === '−' || b === '+')) return '×';
  if (a === '+' && b === '∞') return '∑';
  if (a === '÷' && b === '−') return 'π';
  return null;
}

function drawSymbols() {
  drawGrid(.065);
  const baseline = state.height - 1;
  const gradient = context.createLinearGradient(0, baseline - 70, 0, baseline);
  gradient.addColorStop(0, 'rgba(53,212,236,0)');
  gradient.addColorStop(1, 'rgba(53,212,236,.11)');
  context.fillStyle = gradient;
  context.fillRect(0, baseline - 70, state.width, 70);
  for (const body of state.data.bodies) {
    context.save();
    context.translate(body.x, body.y);
    context.rotate(clamp(body.vx / 700, -.24, .24));
    glowCircle(0, 0, body.radius, body.color);
    context.fillStyle = body.color;
    context.shadowBlur = 12;
    context.shadowColor = body.color;
    context.font = `400 ${body.radius * 1.2}px "DM Serif Display", Georgia`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(body.symbol, 0, 2);
    context.restore();
  }
  if (state.data.magnet && state.pointer.down) glowCircle(state.pointer.x, state.pointer.y, 34, '#58e0a5');
}

function setupPrimes() {
  controls.innerHTML = `
    ${rangeControl('Lực hút', 'factor-link', 0.1, 1.5, .05, .68, '×')}
    ${rangeControl('Lực đẩy', 'prime-charge', -80, -10, 2, -34)}
    ${actionButton('Xóa số nguyên tố', 'remove-primes', true)}
    <div class="stat-card"><span>Số còn lại</span><strong id="prime-count">100</strong></div>
  `;
  const nodes = Array.from({ length: 100 }, (_, index) => ({
    id: index + 1,
    x: state.width * random(.25, .75),
    y: state.height * random(.2, .8),
    prime: isPrime(index + 1),
  }));
  const links = [];
  for (const source of nodes) {
    for (const target of nodes) {
      if (source.id > target.id && source.id % target.id === 0) links.push({ source, target });
    }
  }
  state.data = { nodes, links, linkStrength: .68, charge: -34, dragged: null, removed: false };
  createPrimeSimulation();
  bindRange('factor-link', (value) => {
    state.data.linkStrength = value;
    state.simulation?.force('link').strength(value);
    state.simulation?.alpha(.5).restart();
  }, (v) => `${v.toFixed(2)}×`);
  bindRange('prime-charge', (value) => {
    state.data.charge = value;
    state.simulation?.force('charge').strength(value);
    state.simulation?.alpha(.5).restart();
  });
  document.querySelector('#remove-primes').onclick = () => {
    state.data.nodes = state.data.nodes.filter((node) => !node.prime);
    state.data.links = state.data.links.filter((link) => !link.source.prime && !link.target.prime);
    state.data.removed = true;
    document.querySelector('#prime-count').textContent = state.data.nodes.length;
    createPrimeSimulation();
  };
  canvas.onpointerdown = (event) => {
    const point = pointerPosition(event);
    state.data.dragged = state.data.nodes.find((node) => distance(point, node) < 18);
    if (!state.data.dragged) return;
    startDrag(state.data.dragged, event);
    state.data.dragged.fx = point.x;
    state.data.dragged.fy = point.y;
    state.simulation.alphaTarget(.28).restart();
  };
  canvas.onpointermove = (event) => {
    Object.assign(state.pointer, pointerPosition(event));
    if (state.data.dragged) {
      state.data.dragged.fx = state.pointer.x;
      state.data.dragged.fy = state.pointer.y;
    }
  };
  canvas.onpointerup = () => {
    if (state.data.dragged) {
      state.data.dragged.fx = null;
      state.data.dragged.fy = null;
      state.data.dragged = null;
    }
    state.simulation.alphaTarget(0);
    endDrag();
  };
}

function createPrimeSimulation() {
  state.simulation?.stop();
  const data = state.data;
  state.simulation = d3.forceSimulation(data.nodes)
    .force('center', d3.forceCenter(state.width / 2, state.height / 2))
    .force('charge', d3.forceManyBody().strength(data.charge))
    .force('collide', d3.forceCollide((node) => node.prime ? 18 : 11).iterations(2))
    .force('link', d3.forceLink(data.links).id((node) => node.id).distance((link) => {
      const ratio = link.source.id / link.target.id;
      return 24 + Math.min(60, ratio * 5);
    }).strength(data.linkStrength))
    .force('bounds', () => {
      for (const node of data.nodes) {
        node.vx += ((state.width / 2 - node.x) * .00008);
        node.vy += ((state.height / 2 - node.y) * .00008);
        node.x = clamp(node.x, 16, state.width - 16);
        node.y = clamp(node.y, 16, state.height - 16);
      }
    });
  state.simulation.stop();
  state.simulation.tick(70);
  state.simulation.restart();
}

function drawPrimes() {
  drawGrid(.04);
  for (const link of state.data.links) {
    context.strokeStyle = 'rgba(53,212,236,.075)';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(link.source.x, link.source.y);
    context.lineTo(link.target.x, link.target.y);
    context.stroke();
  }
  for (const node of state.data.nodes) {
    const radius = node.prime ? 14 : clamp(7 + Math.sqrt(node.id) * .35, 8, 11);
    const color = node.prime ? '#ffad4c' : (node.id === 1 ? '#ff6b87' : '#35d4ec');
    context.save();
    context.shadowBlur = node.prime ? 14 : 5;
    context.shadowColor = color;
    context.fillStyle = node.prime ? 'rgba(255,173,76,.12)' : 'rgba(53,212,236,.075)';
    context.strokeStyle = color;
    context.lineWidth = node.prime ? 1.8 : .8;
    context.beginPath();
    context.arc(node.x, node.y, radius, 0, TAU);
    context.fill();
    context.stroke();
    context.fillStyle = node.prime ? '#ffd59b' : '#b9ddea';
    context.font = `${node.prime ? 500 : 400} ${node.prime ? 9 : 7}px "DM Mono", monospace`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(node.id, node.x, node.y + .5);
    context.restore();
  }
}

function setupBalance() {
  controls.innerHTML = `
    <div class="stat-card"><span>Vế trái</span><strong id="left-weight">11</strong></div>
    <div class="stat-card"><span>Vế phải</span><strong id="right-weight">11</strong></div>
    <div class="stat-card"><span>Khối đã bỏ</span><strong id="removed-units">0</strong></div>
    ${actionButton('Xếp lại khối', 'reset-balance')}
  `;
  state.data = { blocks: [], left: 11, right: 11, removed: 0, solved: false, angle: 0, dragging: null };
  resetBalanceBlocks();
  document.querySelector('#reset-balance').onclick = () => {
    resetBalanceBlocks();
    overlay.innerHTML = '';
  };
  canvas.onpointerdown = (event) => {
    const point = pointerPosition(event);
    const block = [...state.data.blocks].reverse().find((item) => point.x >= item.x - 18 && point.x <= item.x + 18 && point.y >= item.y - 18 && point.y <= item.y + 18);
    if (!block || !block.removable) return;
    state.data.dragging = block;
    startDrag(block, event);
    block.homeX = block.x;
    block.homeY = block.y;
  };
  canvas.onpointermove = (event) => {
    if (!state.data.dragging) return;
    Object.assign(state.pointer, pointerPosition(event));
    state.data.dragging.x = state.pointer.x;
    state.data.dragging.y = state.pointer.y;
  };
  canvas.onpointerup = () => {
    const block = state.data.dragging;
    if (!block) return;
    const basin = panGeometry();
    const overPan = (block.side === 'left' && Math.abs(block.x - basin.left.x) < 110 && block.y > basin.left.y - 100 && block.y < basin.left.y + 60)
      || (block.side === 'right' && Math.abs(block.x - basin.right.x) < 110 && block.y > basin.right.y - 100 && block.y < basin.right.y + 60);
    if (overPan) {
      block.x = block.homeX;
      block.y = block.homeY;
    } else {
      state.data.blocks = state.data.blocks.filter((item) => item !== block);
      state.data[block.side] -= 1;
      state.data.removed++;
      state.data.solved = state.data.left === state.data.right && state.data.removed >= 6;
      if (state.data.solved) overlay.innerHTML = '<div class="overlay-message"><span>Đã mở khóa: 2x = 8 → x = 4</span></div>';
      updateBalanceControls();
    }
    state.data.dragging = null;
    endDrag();
  };
}

function resetBalanceBlocks() {
  const data = state.data;
  data.blocks = [];
  data.left = 11; data.right = 11; data.removed = 0; data.solved = false;
  data.blocks.push({ side: 'left', x: 0, y: 0, value: '2x', weight: 8, removable: false });
  for (let i = 0; i < 3; i++) data.blocks.push({ side: 'left', x: 0, y: 0, value: '1', weight: 1, removable: true });
  for (let i = 0; i < 11; i++) data.blocks.push({ side: 'right', x: 0, y: 0, value: '1', weight: 1, removable: true });
  updateBalanceControls();
}

function panGeometry() {
  const centerX = state.width / 2;
  const centerY = state.height * .54;
  return {
    center: { x: centerX, y: centerY },
    left: { x: centerX - Math.min(220, state.width * .31), y: centerY + 115 },
    right: { x: centerX + Math.min(220, state.width * .31), y: centerY + 115 },
  };
}

function layoutBalanceBlocks() {
  const data = state.data;
  const pans = panGeometry();
  const groups = { left: [], right: [] };
  for (const block of data.blocks) groups[block.side].push(block);
  for (const side of ['left', 'right']) {
    groups[side].forEach((block, index) => {
      if (block === data.dragging) return;
      const perRow = side === 'right' ? 6 : 4;
      const row = Math.floor(index / perRow);
      const column = index % perRow;
      block.x = pans[side].x + (column - (Math.min(perRow, groups[side].length - row * perRow) - 1) / 2) * 41;
      block.y = pans[side].y - 23 - row * 40;
    });
  }
}

function updateBalanceControls() {
  document.querySelector('#left-weight').textContent = state.data.left;
  document.querySelector('#right-weight').textContent = state.data.right;
  document.querySelector('#removed-units').textContent = state.data.removed;
}

function drawBalance() {
  drawGrid(.04);
  layoutBalanceBlocks();
  const pans = panGeometry();
  const targetAngle = clamp((state.data.left - state.data.right) * -.025, -.18, .18);
  state.data.angle += (targetAngle - state.data.angle) * .07;
  const angle = state.data.angle;
  const warning = state.data.left !== state.data.right;
  context.save();
  context.translate(pans.center.x, pans.center.y);
  context.rotate(angle);
  const beam = Math.min(470, state.width * .66);
  context.strokeStyle = warning ? '#ff5f78' : '#35d4ec';
  context.shadowBlur = 18;
  context.shadowColor = warning ? '#ff5f78' : '#35d4ec';
  context.lineWidth = 7;
  context.beginPath();
  context.moveTo(-beam / 2, 0);
  context.lineTo(beam / 2, 0);
  context.stroke();
  context.fillStyle = '#111a36';
  context.strokeStyle = '#7890b1';
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(-28, 0);
  context.lineTo(0, 85);
  context.lineTo(28, 0);
  context.closePath();
  context.fill();
  context.stroke();
  context.restore();
  for (const side of ['left', 'right']) {
    const pan = pans[side];
    context.strokeStyle = warning ? '#b34a61' : '#2faac0';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(pan.x - 95, pan.y - 66);
    context.lineTo(pan.x - 72, pan.y + 2);
    context.quadraticCurveTo(pan.x, pan.y + 29, pan.x + 72, pan.y + 2);
    context.lineTo(pan.x + 95, pan.y - 66);
    context.stroke();
  }
  for (const block of state.data.blocks) {
    const isX = block.value === '2x';
    context.save();
    context.shadowBlur = isX ? 15 : 7;
    context.shadowColor = isX ? '#b98cff' : '#35d4ec';
    context.fillStyle = isX ? 'rgba(185,140,255,.17)' : 'rgba(53,212,236,.1)';
    context.strokeStyle = isX ? '#b98cff' : '#35d4ec';
    context.lineWidth = 1.5;
    context.fillRect(block.x - 17, block.y - 17, 34, 34);
    context.strokeRect(block.x - 17, block.y - 17, 34, 34);
    context.fillStyle = isX ? '#dfcaff' : '#caf4fb';
    context.font = `${isX ? 500 : 400} 11px "DM Mono", monospace`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(block.value, block.x, block.y + 1);
    context.restore();
  }
  context.fillStyle = '#7d89a4';
  context.font = '500 10px "DM Mono", monospace';
  context.textAlign = 'center';
  context.fillText('2x + 3', pans.left.x, pans.left.y + 58);
  context.fillText('11', pans.right.x, pans.right.y + 58);
}

function setupSprings() {
  controls.innerHTML = `
    ${rangeControl('Độ cứng', 'spring-strength', 0.02, 0.18, .01, .08)}
    ${rangeControl('Tần số âm', 'wave-pitch', 100, 600, 10, 280, 'Hz')}
    ${actionButton('Khóa đầu dây', 'pin-first')}
    ${actionButton('Âm thanh: bật', 'toggle-audio')}
    ${actionButton('Sóng hài 1', 'harmonic-wave')}
  `;
  state.data = {
    nodes: [], stiffness: .08, pitch: 280, audio: true, dragged: null, audioContext: null,
  };
  const count = 31;
  for (let i = 0; i < count; i++) {
    state.data.nodes.push({
      x: state.width * .1 + (state.width * .8) * (i / (count - 1)),
      restX: state.width * .1 + (state.width * .8) * (i / (count - 1)),
      y: state.height / 2,
      restY: state.height / 2,
      previousY: state.height / 2,
      pinned: i === 0 || i === count - 1,
    });
  }
  bindRange('spring-strength', (value) => { state.data.stiffness = value; }, (v) => v.toFixed(2));
  bindRange('wave-pitch', (value) => { state.data.pitch = value; }, (v) => `${v}Hz`);
  document.querySelector('#pin-first').onclick = () => {
    for (const node of state.data.nodes) if (node !== state.data.nodes[0] && node !== state.data.nodes.at(-1)) node.pinned = false;
    const middle = state.data.nodes[Math.floor(state.data.nodes.length / 2)];
    middle.pinned = !middle.pinned;
  };
  document.querySelector('#toggle-audio').onclick = (event) => {
    state.data.audio = !state.data.audio;
    event.currentTarget.textContent = `Âm thanh: ${state.data.audio ? 'bật' : 'tắt'}`;
  };
  document.querySelector('#harmonic-wave').onclick = () => {
    state.data.nodes.forEach((node, index) => {
      if (!node.pinned) {
        node.y = node.restY + Math.sin(index / (state.data.nodes.length - 1) * Math.PI * 2) * 65;
        node.previousY = node.y;
      }
    });
    playTone(state.data.pitch, .32);
  };
  canvas.onpointerdown = (event) => {
    const point = pointerPosition(event);
    const node = state.data.nodes.reduce((best, item) => distance(point, item) < distance(point, best) ? item : best);
    if (distance(point, node) < 35) {
      state.data.dragged = node;
      startDrag(node, event);
    }
  };
  canvas.onpointermove = (event) => {
    if (!state.data.dragged) return;
    Object.assign(state.pointer, pointerPosition(event));
    state.data.dragged.y = clamp(state.pointer.y, 30, state.height - 30);
    state.data.dragged.previousY = state.data.dragged.y;
  };
  canvas.onpointerup = () => {
    if (!state.data.dragged) return;
    state.data.dragged.previousY = state.data.dragged.y - (state.pointer.y - state.data.dragged.restY) * .18;
    playTone(state.data.pitch + Math.abs(state.data.dragged.y - state.data.dragged.restY) * 2, .18);
    state.data.dragged = null;
    endDrag();
  };
  canvas.ondblclick = (event) => {
    const point = pointerPosition(event);
    const node = state.data.nodes.find((item) => distance(point, item) < 22);
    if (node) node.pinned = !node.pinned;
  };
}

function playTone(frequency, duration) {
  if (!state.data?.audio) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  state.data.audioContext ||= new AudioContext();
  const audio = state.data.audioContext;
  if (audio.state === 'suspended') audio.resume();
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.value = clamp(frequency, 80, 1200);
  gain.gain.setValueAtTime(.045, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime + duration);
}

function updateSprings() {
  const nodes = state.data.nodes;
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (node.pinned || node === state.data.dragged) continue;
    const velocity = (node.y - node.previousY) * .985;
    node.previousY = node.y;
    const left = nodes[i - 1]?.y ?? node.restY;
    const right = nodes[i + 1]?.y ?? node.restY;
    const spring = ((left + right) / 2 - node.y) * state.data.stiffness;
    const returnForce = (node.restY - node.y) * .0025;
    node.y += velocity + spring + returnForce;
  }
}

function drawSprings() {
  drawGrid(.04);
  const nodes = state.data.nodes;
  context.save();
  context.lineWidth = 2;
  context.strokeStyle = '#35d4ec';
  context.shadowColor = '#35d4ec';
  context.shadowBlur = 12;
  context.beginPath();
  nodes.forEach((node, index) => index ? context.lineTo(node.x, node.y) : context.moveTo(node.x, node.y));
  context.stroke();
  for (const [index, node] of nodes.entries()) {
    const displacement = Math.abs(node.y - node.restY);
    const color = node.pinned ? '#ffad4c' : colors[Math.floor(index / 5) % colors.length];
    context.fillStyle = color;
    context.shadowColor = color;
    context.shadowBlur = 8 + displacement / 8;
    context.beginPath();
    context.arc(node.x, node.y, node.pinned ? 7 : 4, 0, TAU);
    context.fill();
  }
  context.restore();
  context.strokeStyle = 'rgba(124,151,197,.12)';
  context.setLineDash([4, 6]);
  context.beginPath();
  context.moveTo(nodes[0].x, nodes[0].restY);
  context.lineTo(nodes.at(-1).x, nodes.at(-1).restY);
  context.stroke();
  context.setLineDash([]);
}

function setupPi() {
  controls.innerHTML = `
    <label class="control-group">
      <span class="control-label">Khối lượng lớn</span>
      <select id="pi-mass"><option value="100">100 kg</option><option value="10000" selected>10,000 kg</option><option value="1000000">1,000,000 kg</option></select>
    </label>
    ${rangeControl('Độ đàn hồi', 'pi-restitution', 0.88, 1, .01, 1)}
    ${rangeControl('Tốc độ mô phỏng', 'pi-speed', 5, 220, 5, 45, '×')}
    ${actionButton('Chạy thí nghiệm', 'pi-run')}
    <div class="stat-card"><span>Va chạm</span><strong id="collision-count">0</strong></div>
    <div class="stat-card"><span>Kỳ vọng</span><strong id="expected-count">314</strong></div>
  `;
  state.data = { mass: 10000, restitution: 1, speed: 45, count: 0, running: false, smallX: 0, bigX: 0, vs: 0, vb: -1, accumulator: 0, lastImpact: 0, audio: true, finished: false };
  resetPiPositions();
  document.querySelector('#pi-mass').onchange = (event) => {
    state.data.mass = Number(event.target.value);
    resetPiExperiment();
  };
  bindRange('pi-restitution', (value) => { state.data.restitution = value; }, (v) => v.toFixed(2));
  bindRange('pi-speed', (value) => { state.data.speed = value; }, (v) => `${v}×`);
  document.querySelector('#pi-run').onclick = () => {
    if (state.data.finished) resetPiExperiment();
    state.data.running = !state.data.running;
    document.querySelector('#pi-run').textContent = state.data.running ? 'Tạm mô phỏng' : 'Tiếp tục';
  };
}

function resetPiPositions() {
  const unit = Math.min(44, state.height * .09);
  state.data.smallSize = unit;
  state.data.bigSize = Math.min(130, unit + Math.log10(state.data.mass) * 21);
  state.data.wall = state.width * .12;
  state.data.smallX = state.width * .32;
  state.data.bigX = state.width * .73;
}

function resetPiExperiment() {
  Object.assign(state.data, { count: 0, running: false, vs: 0, vb: -1, accumulator: 0, lastImpact: 0, finished: false });
  resetPiPositions();
  document.querySelector('#collision-count').textContent = '0';
  document.querySelector('#expected-count').textContent = Math.floor(Math.PI * Math.sqrt(state.data.mass));
  document.querySelector('#pi-run').textContent = 'Chạy thí nghiệm';
}

function updatePi(dt, now) {
  const data = state.data;
  if (!data.running) return;
  let remaining = dt * data.speed / 30;
  const pixelsPerVelocity = 60;
  let safety = 0;

  while (remaining > 0 && safety++ < 1000 && data.running) {
    const wallGap = data.smallX - data.smallSize / 2 - data.wall;
    const blockGap = data.bigX - data.bigSize / 2 - (data.smallX + data.smallSize / 2);
    const smallWallVelocity = data.vs * pixelsPerVelocity;
    const relativeVelocity = (data.vs - data.vb) * pixelsPerVelocity;
    const wallTime = smallWallVelocity < 0 ? Math.max(0, wallGap / -smallWallVelocity) : Infinity;
    const blockTime = relativeVelocity > 0 ? Math.max(0, blockGap / relativeVelocity) : Infinity;
    const collisionTime = Math.min(wallTime, blockTime);

    if (!Number.isFinite(collisionTime) || collisionTime > remaining) {
      data.smallX += smallWallVelocity * remaining;
      data.bigX += data.vb * pixelsPerVelocity * remaining;
      remaining = 0;
      continue;
    }

    data.smallX += smallWallVelocity * collisionTime;
    data.bigX += data.vb * pixelsPerVelocity * collisionTime;
    remaining -= collisionTime;

    if (wallTime <= blockTime) {
      data.smallX = data.wall + data.smallSize / 2;
      data.vs = -data.vs * data.restitution;
    } else {
      const m = 1;
      const M = data.mass;
      const e = data.restitution;
      const small = data.vs;
      const big = data.vb;
      data.vs = ((m - e * M) * small + (1 + e) * M * big) / (m + M);
      data.vb = ((M - e * m) * big + (1 + e) * m * small) / (m + M);
      data.bigX = data.smallX + data.smallSize / 2 + data.bigSize / 2;
    }
    data.count++;
    data.lastImpact = now;
    document.querySelector('#collision-count').textContent = data.count.toLocaleString();
    if (data.count % Math.max(1, Math.floor(data.speed / 50)) === 0) playTone(620 + Math.random() * 120, .025);

    if (data.vs >= 0 && data.vb >= 0 && data.vb > data.vs) {
      data.finished = true;
      data.running = false;
      remaining = 0;
      document.querySelector('#pi-run').textContent = 'Chạy lại thí nghiệm';
    }
  }
}

function drawPi() {
  drawGrid(.045);
  const data = state.data;
  const floorY = state.height * .72;
  context.strokeStyle = '#647494';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(data.wall, floorY - 150);
  context.lineTo(data.wall, floorY + 2);
  context.lineTo(state.width * .94, floorY);
  context.stroke();
  const impact = Math.max(0, 1 - (performance.now() - data.lastImpact) / 130);
  const blocks = [
    { x: data.smallX, size: data.smallSize, velocity: data.vs, label: '1 kg', color: '#35d4ec' },
    { x: data.bigX, size: data.bigSize, velocity: data.vb, label: `${data.mass.toLocaleString()} kg`, color: '#ffad4c' },
  ];
  for (const block of blocks) {
    context.save();
    const direction = Math.sign(block.velocity);
    const trailLength = Math.min(72, Math.abs(block.velocity) * 24);
    if (direction) {
      context.strokeStyle = `${block.color}42`;
      context.lineWidth = 2;
      context.setLineDash([5, 5]);
      context.beginPath();
      context.moveTo(block.x - direction * block.size / 2, floorY - block.size / 2);
      context.lineTo(block.x - direction * (block.size / 2 + trailLength), floorY - block.size / 2);
      context.stroke();
      context.setLineDash([]);
    }
    context.shadowColor = block.color;
    context.shadowBlur = 15 + impact * 22;
    context.fillStyle = `${block.color}1c`;
    context.strokeStyle = block.color;
    context.lineWidth = 2;
    context.fillRect(block.x - block.size / 2, floorY - block.size, block.size, block.size);
    context.strokeRect(block.x - block.size / 2, floorY - block.size, block.size, block.size);
    context.fillStyle = block.color;
    context.font = '500 10px "DM Mono", monospace';
    context.textAlign = 'center';
    context.fillText(block.label, block.x, floorY - block.size / 2 + 3);
    if (direction && data.running) {
      context.globalAlpha = .72;
      context.font = '500 11px "DM Mono", monospace';
      context.fillText(direction < 0 ? '←' : '→', block.x, floorY - block.size - 13);
    }
    context.restore();
  }
  if (impact > 0) {
    context.fillStyle = `rgba(255,255,255,${impact * .16})`;
    context.fillRect(0, 0, state.width, state.height);
  }
}

function setupChaos() {
  controls.innerHTML = `
    <label class="control-group">
      <span class="control-label">Chế độ</span>
      <select id="chaos-mode"><option value="pendulum">20 con lắc hỗn loạn</option><option value="orbit">N-body & hố đen</option></select>
    </label>
    ${rangeControl('Sai lệch', 'chaos-offset', 0.001, 0.08, .001, .012, '°')}
    ${rangeControl('Vệt quỹ đạo', 'trail-length', 20, 180, 10, 100)}
    ${actionButton('Thả lại', 'restart-chaos')}
  `;
  state.data = { mode: 'pendulum', offset: .012, trailLength: 100, pendulums: [], particles: [], wells: [] };
  resetChaos();
  document.querySelector('#chaos-mode').onchange = (event) => {
    state.data.mode = event.target.value;
    resetChaos();
  };
  bindRange('chaos-offset', (value) => { state.data.offset = value; }, (v) => `${v.toFixed(3)}°`);
  bindRange('trail-length', (value) => { state.data.trailLength = value; });
  document.querySelector('#restart-chaos').onclick = resetChaos;
  canvas.onpointerdown = (event) => {
    if (state.data.mode === 'pendulum') return;
    const point = pointerPosition(event);
    spawnParticle(point.x, point.y, random(-95, 95), random(-95, 95));
  };
}

function resetChaos() {
  state.data.pendulums = [];
  state.data.particles = [];
  state.data.wells = [
    { x: state.width * .3, y: state.height * .48, mass: 1500, label: 'π', color: '#35d4ec' },
    { x: state.width * .63, y: state.height * .33, mass: 900, label: 'e', color: '#ffad4c' },
    { x: state.width * .67, y: state.height * .72, mass: 650, label: 'φ', color: '#b98cff' },
  ];
  for (let i = 0; i < 20; i++) {
    const hue = 180 + i * 13;
    state.data.pendulums.push({
      a1: Math.PI * .78 + i * state.data.offset * Math.PI / 180,
      a2: Math.PI * .78 + i * state.data.offset * .6 * Math.PI / 180,
      v1: 0, v2: 0, color: `hsl(${hue} 88% 63%)`, trail: [],
    });
  }
  for (let i = 0; i < 14; i++) {
    const angle = i / 14 * TAU;
    spawnParticle(state.width / 2 + Math.cos(angle) * state.width * .28, state.height / 2 + Math.sin(angle) * state.height * .35, -Math.sin(angle) * 100, Math.cos(angle) * 100);
  }
}

function spawnParticle(x, y, vx, vy) {
  if (state.data.particles.length > 45) state.data.particles.shift();
  state.data.particles.push({ x, y, vx, vy, color: colors[state.data.particles.length % colors.length], trail: [] });
}

function updatePendulums(dt) {
  const gravity = 9.81;
  const subDt = Math.min(dt, .018) * 2.2;
  for (const p of state.data.pendulums) {
    const l1 = Math.min(105, state.height * .22);
    const l2 = l1 * .84;
    const denominator = 3 - Math.cos(2 * p.a1 - 2 * p.a2);
    const acc1 = (-gravity * 3 * Math.sin(p.a1) - gravity * Math.sin(p.a1 - 2 * p.a2) - 2 * Math.sin(p.a1 - p.a2) * (p.v2 * p.v2 * l2 + p.v1 * p.v1 * l1 * Math.cos(p.a1 - p.a2))) / (l1 * denominator);
    const acc2 = (2 * Math.sin(p.a1 - p.a2) * (p.v1 * p.v1 * l1 + gravity * 2 * Math.cos(p.a1) + p.v2 * p.v2 * l2 * Math.cos(p.a1 - p.a2))) / (l2 * denominator);
    p.v1 = (p.v1 + acc1 * subDt) * .9998;
    p.v2 = (p.v2 + acc2 * subDt) * .9998;
    p.a1 += p.v1 * subDt;
    p.a2 += p.v2 * subDt;
  }
}

function updateOrbits(dt) {
  const time = Math.min(dt, .03) * .8;
  for (const particle of state.data.particles) {
    let ax = 0;
    let ay = 0;
    for (const well of state.data.wells) {
      const dx = well.x - particle.x;
      const dy = well.y - particle.y;
      const distSq = Math.max(500, dx * dx + dy * dy);
      const force = well.mass / distSq;
      ax += dx * force;
      ay += dy * force;
    }
    particle.vx += ax * time * 2;
    particle.vy += ay * time * 2;
    particle.x += particle.vx * time;
    particle.y += particle.vy * time;
    particle.trail.push({ x: particle.x, y: particle.y });
    if (particle.trail.length > state.data.trailLength) particle.trail.shift();
    if (particle.x < -40 || particle.x > state.width + 40 || particle.y < -40 || particle.y > state.height + 40) {
      particle.x = state.width / 2; particle.y = state.height / 2;
      particle.vx = random(-120, 120); particle.vy = random(-120, 120);
      particle.trail.length = 0;
    }
  }
}

function drawChaos() {
  drawGrid(.04);
  if (state.data.mode === 'pendulum') drawPendulums();
  else drawOrbits();
}

function drawPendulums() {
  const anchorX = state.width / 2;
  const anchorY = state.height * .12;
  const l1 = Math.min(105, state.height * .22);
  const l2 = l1 * .84;
  for (const p of state.data.pendulums) {
    const x1 = anchorX + Math.sin(p.a1) * l1;
    const y1 = anchorY + Math.cos(p.a1) * l1;
    const x2 = x1 + Math.sin(p.a2) * l2;
    const y2 = y1 + Math.cos(p.a2) * l2;
    p.trail.push({ x: x2, y: y2 });
    if (p.trail.length > state.data.trailLength) p.trail.shift();
    context.strokeStyle = p.color;
    context.globalAlpha = .13;
    context.beginPath();
    p.trail.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y));
    context.stroke();
    context.globalAlpha = .22;
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(anchorX, anchorY); context.lineTo(x1, y1); context.lineTo(x2, y2);
    context.stroke();
    context.globalAlpha = .85;
    context.fillStyle = p.color;
    context.beginPath(); context.arc(x2, y2, 2.4, 0, TAU); context.fill();
  }
  context.globalAlpha = 1;
  glowCircle(anchorX, anchorY, 5, '#f4f0df');
}

function drawOrbits() {
  for (const well of state.data.wells) {
    glowCircle(well.x, well.y, 12, well.color);
    context.fillStyle = well.color;
    context.font = '400 25px "DM Serif Display", Georgia';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(well.label, well.x, well.y + 1);
  }
  for (const particle of state.data.particles) {
    context.strokeStyle = particle.color;
    context.globalAlpha = .34;
    context.beginPath();
    particle.trail.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y));
    context.stroke();
    context.globalAlpha = 1;
    context.fillStyle = particle.color;
    context.shadowColor = particle.color;
    context.shadowBlur = 10;
    context.beginPath();
    context.arc(particle.x, particle.y, 3, 0, TAU);
    context.fill();
    context.shadowBlur = 0;
  }
}

function setupExperiment(name) {
  clearHandlers();
  state.simulation?.stop();
  state.simulation = null;
  state.experiment = name;
  state.paused = false;
  pauseButton.textContent = 'Tạm dừng';
  pauseButton.setAttribute('aria-pressed', 'false');
  overlay.innerHTML = '';
  document.querySelectorAll('.experiment-tab').forEach((tab) => tab.classList.toggle('active', tab.dataset.experiment === name));
  const meta = META[name];
  document.querySelector('#experiment-kicker').textContent = meta.kicker;
  document.querySelector('#experiment-title').textContent = meta.title;
  document.querySelector('#experiment-description').textContent = meta.description;
  document.querySelector('#experiment-badge').textContent = meta.badge;
  hint.textContent = meta.hint;
  resize();
  const setup = {
    symbols: setupSymbols,
    primes: setupPrimes,
    balance: setupBalance,
    springs: setupSprings,
    pi: setupPi,
    chaos: setupChaos,
  }[name];
  setup();
}

function frame(now) {
  const dt = Math.min((now - state.lastTime) / 1000, .025);
  state.lastTime = now;
  context.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  context.clearRect(0, 0, state.width, state.height);
  if (!state.paused) {
    if (state.experiment === 'symbols') updateSymbols(dt, now);
    if (state.experiment === 'springs') updateSprings(dt);
    if (state.experiment === 'pi') updatePi(dt, now);
    if (state.experiment === 'chaos' && state.data?.mode === 'pendulum') updatePendulums(dt);
    if (state.experiment === 'chaos' && state.data?.mode === 'orbit') updateOrbits(dt);
  }
  const draw = {
    symbols: drawSymbols,
    primes: drawPrimes,
    balance: drawBalance,
    springs: drawSprings,
    pi: drawPi,
    chaos: drawChaos,
  }[state.experiment];
  draw?.();
  requestAnimationFrame(frame);
}

document.querySelectorAll('.experiment-tab').forEach((tab) => {
  tab.addEventListener('click', () => setupExperiment(tab.dataset.experiment));
});
pauseButton.addEventListener('click', () => {
  state.paused = !state.paused;
  pauseButton.textContent = state.paused ? 'Tiếp tục' : 'Tạm dừng';
  pauseButton.setAttribute('aria-pressed', String(state.paused));
  if (state.experiment === 'primes') state.paused ? state.simulation?.stop() : state.simulation?.restart();
});
resetButton.addEventListener('click', () => setupExperiment(state.experiment));
window.addEventListener('resize', resize);
new ResizeObserver(resize).observe(canvas.parentElement);
setupExperiment('symbols');
requestAnimationFrame(frame);
