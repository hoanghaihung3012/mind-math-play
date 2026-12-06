/* global p5, Arrow, Timer2, frames, fr */
// The graph is a p5.js sketch that borrows Manim.js's animation pieces:
// Arrow (axes that grow in), Timer2 (accelerate/decelerate easing) and frames() (seconds -> frames).

const PAD = { l: 16, r: 16, t: 18, b: 22 };

function niceStep(span, target = 6) {
  const raw = span / target;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const f = raw / mag;
  return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * mag;
}
function fmtTick(v, step) {
  if (Math.abs(v) < step * 1e-6) return '0';
  const piMul = v / Math.PI;
  if (Math.abs(step / Math.PI - Math.round(step / Math.PI * 2) / 2) < 1e-9 && Math.abs(piMul - Math.round(piMul * 2) / 2) < 1e-9) {
    const k = Math.round(piMul * 2);
    if (k % 2 === 0) return `${k / 2 === 1 ? '' : k / 2 === -1 ? '−' : String(k / 2).replace('-', '−')}π`;
    return `${String(k).replace('-', '−')}π/2`;
  }
  const d = Math.max(0, -Math.floor(Math.log10(step)));
  return v.toFixed(d).replace('-', '−');
}

export function createGraph(host, { onScrub, onScrubEnd }) {
  let data = null;           // { xs, ys, lo, hi, polar, ok }
  let playhead = null;       // 0..1 while playing or scrubbing
  let colors = {};
  let curveTimer = null, curveT = 1;
  let axes = [];
  let view = null;
  let pinned = false;        // keep looping while something moves
  let sketch;

  const readColors = () => {
    const cs = getComputedStyle(document.documentElement);
    const v = (k) => cs.getPropertyValue(k).trim();
    colors = {
      ink: v('--ink'), ink3: v('--ink-3'), line: v('--line'), bg: v('--bg'),
      grad: ['--cyan', '--indigo', '--violet', '--magenta', '--pink'].map(v),
      axis: v('--axis') || v('--ink-3'),
    };
  };

  function computeView(s) {
    const w = s.width, h = s.height;
    const box = { l: PAD.l, r: w - PAD.r, t: PAD.t, b: h - PAD.b };
    if (!data || !data.ok) return { ...box, polar: false, X: (x) => x, Y: (y) => y, x0: -1, x1: 1, y0: -1, y1: 1 };
    if (data.polar) {
      const R = Math.max(Math.abs(data.hi), Math.abs(data.lo), 1e-9) * 1.08;
      const cx = (box.l + box.r) / 2, cy = (box.t + box.b) / 2;
      const k = Math.min(box.r - box.l, box.b - box.t) / 2 / R;
      return { ...box, polar: true, cx, cy, k, R, X: (x) => cx + x * k, Y: (y) => cy - y * k };
    }
    const x0 = data.xs[0], x1 = data.xs[data.xs.length - 1];
    const span = data.hi - data.lo;
    const y0 = data.lo - span * 0.12, y1 = data.hi + span * 0.12;
    const X = (x) => box.l + ((x - x0) / (x1 - x0)) * (box.r - box.l);
    const Y = (y) => box.b - ((y - y0) / (y1 - y0)) * (box.b - box.t);
    return { ...box, polar: false, x0, x1, y0, y1, X, Y };
  }

  // the axes are Manim.js Arrows; `animate` replays their grow-in
  function buildAxes(s, animate) {
    const v = view;
    const color = s.color(colors.axis);
    const rgba = [s.red(color), s.green(color), s.blue(color), 200];
    const dur = animate ? 0.7 : 1 / fr;
    let ax, ay;
    if (v.polar) {
      ax = [v.l, v.cy, v.r, v.cy];
      ay = [v.cx, v.b, v.cx, v.t];
    } else {
      const yz = v.y0 <= 0 && v.y1 >= 0 ? v.Y(0) : v.b;
      const xz = v.x0 <= 0 && v.x1 >= 0 ? v.X(0) : v.l;
      ax = [v.l, yz, v.r, yz];
      ay = [xz, v.b, xz, v.t];
    }
    const mk = ([x1, y1, x2, y2]) => new Arrow(s, {
      x1, y1, x2, y2, color: rgba, strokeweight: 1.6, tipLen: 8, tipAngle: 0.45,
      duration: dur, start: s.frameCount,
    });
    axes = [mk(ax), mk(ay)];
  }

  function points() {
    const { xs, ys, polar } = data;
    const pts = new Array(xs.length);
    for (let i = 0; i < xs.length; i++) {
      const y = ys[i];
      if (!Number.isFinite(y)) { pts[i] = null; continue; }
      pts[i] = polar ? [view.X(y * Math.cos(xs[i])), view.Y(y * Math.sin(xs[i]))] : [view.X(xs[i]), view.Y(y)];
    }
    return pts;
  }

  function gradient(ctx, alpha) {
    const g = view.polar
      ? (ctx.createConicGradient ? ctx.createConicGradient(0, view.cx, view.cy) : ctx.createLinearGradient(view.l, 0, view.r, 0))
      : ctx.createLinearGradient(view.l, 0, view.r, 0);
    colors.grad.forEach((c, i) => g.addColorStop(i / (colors.grad.length - 1), c));
    ctx.globalAlpha = alpha;
    return g;
  }

  // draw pts[from..to) as one path, lifting the pen at gaps and asymptote jumps
  function stroke(ctx, pts, from, to, width, alpha) {
    if (to - from < 2) return;
    const jump = (view.b - view.t) * 1.2;
    ctx.beginPath();
    let pen = false, prev = null;
    for (let i = from; i < to; i++) {
      const p = pts[i];
      if (!p) { pen = false; prev = null; continue; }
      if (pen && prev && !view.polar && Math.abs(p[1] - prev[1]) > jump) pen = false;
      if (pen) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]);
      pen = true;
      prev = p;
    }
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = gradient(ctx, alpha);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawGrid(s) {
    const v = view, ctx = s.drawingContext;
    ctx.save();
    ctx.strokeStyle = colors.line;
    ctx.lineWidth = 1;
    s.noStroke();
    s.fill(colors.ink3);
    s.textFont('JetBrains Mono');
    s.textSize(11);
    if (v.polar) {
      const step = niceStep(v.R, 4);
      for (let r = step; r <= v.R; r += step) {
        ctx.beginPath();
        ctx.arc(v.cx, v.cy, r * v.k, 0, Math.PI * 2);
        ctx.stroke();
        s.textAlign(s.LEFT, s.TOP);
        s.text(fmtTick(r, step), v.cx + r * v.k + 3, v.cy + 3);
      }
      for (let k = 0; k < 12; k++) {
        if (k % 3 === 0) continue;
        const a = (k * Math.PI) / 6;
        ctx.beginPath();
        ctx.moveTo(v.cx, v.cy);
        ctx.lineTo(v.cx + Math.cos(a) * v.R * v.k, v.cy - Math.sin(a) * v.R * v.k);
        ctx.stroke();
      }
    } else {
      const piSpan = (v.x1 - v.x0) / Math.PI;
      const sx = piSpan >= 1.5 && Math.abs(v.x0 / Math.PI - Math.round(v.x0 / Math.PI)) < 1e-9
        ? (Math.PI / 2) * Math.max(1, Math.round(niceStep(piSpan * 2, 8)))
        : niceStep(v.x1 - v.x0, 8);
      const sy = niceStep(v.y1 - v.y0, 5);
      const yz = v.y0 <= 0 && v.y1 >= 0 ? v.Y(0) : v.b;
      const xz = v.x0 <= 0 && v.x1 >= 0 ? v.X(0) : v.l;
      s.textAlign(s.CENTER, s.TOP);
      for (let x = Math.ceil(v.x0 / sx) * sx; x <= v.x1 + 1e-9; x += sx) {
        const px = v.X(x);
        ctx.beginPath(); ctx.moveTo(px, v.t); ctx.lineTo(px, v.b); ctx.stroke();
        if (Math.abs(x) > sx * 1e-6 || xz === v.l) s.text(fmtTick(x, sx), px, Math.min(yz + 5, v.b + 4));
      }
      s.textAlign(s.LEFT, s.CENTER);
      for (let y = Math.ceil(v.y0 / sy) * sy; y <= v.y1 + 1e-9; y += sy) {
        const py = v.Y(y);
        ctx.beginPath(); ctx.moveTo(v.l, py); ctx.lineTo(v.r, py); ctx.stroke();
        if (Math.abs(y) > sy * 1e-6) s.text(fmtTick(y, sy), xz + 5, py - 7);
      }
    }
    ctx.restore();
  }

  function drawPlayhead(s, pts) {
    const n = pts.length;
    const i = Math.min(n - 1, Math.max(0, Math.round(playhead * (n - 1))));
    const ctx = s.drawingContext;
    const p = pts[i];
    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = colors.ink3;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (view.polar) {
      ctx.moveTo(view.cx, view.cy);
      const th = data.xs[i];
      ctx.lineTo(view.cx + Math.cos(th) * view.R * view.k, view.cy - Math.sin(th) * view.R * view.k);
    } else {
      const px = view.l + playhead * (view.r - view.l);
      ctx.moveTo(px, view.t);
      ctx.lineTo(px, view.b);
    }
    ctx.stroke();
    ctx.restore();
    if (!p) return;
    const c = colors.grad[Math.min(4, Math.floor(playhead * 5))];
    ctx.save();
    ctx.shadowColor = c;
    ctx.shadowBlur = 22;
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = colors.ink;
    ctx.beginPath(); ctx.arc(p[0], p[1], 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  const sketchFn = (s) => {
    s.setup = () => {
      const cnv = s.createCanvas(host.clientWidth || 300, host.clientHeight || 200);
      cnv.parent(host);
      cnv.elt.setAttribute('aria-hidden', 'true');
      s.frameRate(fr);
      readColors();
      view = computeView(s);
      buildAxes(s, true);
      bindPointer(cnv.elt);
    };
    s.draw = () => {
      s.clear();
      drawGrid(s);
      axes.forEach((a) => a.show());
      let busy = false;
      if (data && data.ok) {
        const pts = points();
        if (curveTimer) {
          curveT = Math.min(1, Math.max(0, curveTimer.advance()));
          if (curveT >= 1) curveTimer = null;
          busy = true;
        }
        const end = Math.max(2, Math.round(curveT * pts.length));
        const ctx = s.drawingContext;
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, view.t - 6, s.width, view.b - view.t + 12);
        ctx.clip();
        if (playhead != null && curveT >= 1) {
          const cut = Math.round(playhead * (pts.length - 1)) + 1;
          stroke(ctx, pts, 0, pts.length, 3, 0.28);
          stroke(ctx, pts, 0, cut, 9, 0.18);
          stroke(ctx, pts, 0, cut, 3.4, 1);
          ctx.restore();
          drawPlayhead(s, pts);
        } else {
          stroke(ctx, pts, 0, end, 9, 0.14);
          stroke(ctx, pts, 0, end, 3.4, 1);
          ctx.restore();
        }
      }
      if (s.frameCount - (axes[0]?.start || 0) < frames(0.8)) busy = true;
      if (!busy && !pinned && playhead == null) s.noLoop();
    };
  };

  function wake() { if (sketch) sketch.loop(); }

  function bindPointer(el) {
    let active = false;
    const pos = (e) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left;
      return Math.min(1, Math.max(0, (x - view.l) / (view.r - view.l)));
    };
    el.addEventListener('pointerdown', (e) => {
      if (!data || !data.ok) return;
      active = true;
      el.setPointerCapture(e.pointerId);
      onScrub(pos(e));
    });
    el.addEventListener('pointermove', (e) => { if (active) onScrub(pos(e)); });
    const end = () => { if (active) { active = false; onScrubEnd(); } };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }

  sketch = new p5(sketchFn);

  new ResizeObserver(() => {
    if (!sketch || !view || !host.clientWidth) return;
    sketch.resizeCanvas(host.clientWidth, host.clientHeight);
    view = computeView(sketch);
    buildAxes(sketch, false);
    wake();
  }).observe(host);

  return {
    setData(next, animate = true) {
      const geometryChanged = !data || !next || data.polar !== next.polar || !next.ok || !data.ok;
      data = next;
      if (!sketch.width) return;
      view = computeView(sketch);
      buildAxes(sketch, animate && geometryChanged);
      if (animate) { curveTimer = new Timer2(frames(0.9)); curveT = 0; } else { curveTimer = null; curveT = 1; }
      wake();
    },
    setPlayhead(p) { playhead = p; wake(); },
    setPinned(v) { pinned = v; wake(); },
    refreshTheme() { readColors(); if (sketch.width) buildAxes(sketch, false); wake(); },
  };
}
