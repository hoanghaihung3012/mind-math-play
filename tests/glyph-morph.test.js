import assert from 'node:assert/strict';
import test from 'node:test';
import { interpolateMorph, prepareMorph } from '../pages/symbol-bands/glyph-morph.js';

function square(x, y, size, hole = false) {
  return { hole, points: [
    [x - size / 2, y - size / 2],
    [x + size / 2, y - size / 2],
    [x + size / 2, y + size / 2],
    [x - size / 2, y + size / 2],
  ] };
}

function area(points) {
  return Math.abs(points.reduce((total, [x, y], index) => {
    const [nextX, nextY] = points[(index + 1) % points.length];
    return total + x * nextY - nextX * y;
  }, 0)) / 2;
}

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < .000001, `${actual} should equal ${expected}`);
}

test('aligns winding and starting vertices without twisting a stationary outline', () => {
  const source = square(0, 0, 10);
  const shifted = [...source.points.slice(2), ...source.points.slice(0, 2)];
  for (const points of [shifted, [...shifted].reverse()]) {
    const pairs = prepareMorph([source], [{ hole: false, points }]);
    const midpoint = interpolateMorph(pairs, .5)[0];
    near(area(midpoint.points), 100);
    midpoint.points.forEach(([x, y]) => {
      assert.ok(Math.abs(x) <= 5 && Math.abs(y) <= 5);
      near(Math.max(Math.abs(x), Math.abs(y)), 5);
    });
  }
});

test('grows a new hole at its own center while preserving the outside contour', () => {
  const outside = square(50, 40, 100);
  const pairs = prepareMorph([outside], [outside, square(50, 40, 20, true)]);
  const hole = pairs.find((pair) => pair.hole);
  assert.ok(hole);
  hole.from.forEach(([x, y]) => {
    near(x, 50);
    near(y, 40);
  });
  const midpoint = interpolateMorph(pairs, .5);
  near(area(midpoint.find((contour) => !contour.hole).points), 10000);
  near(area(midpoint.find((contour) => contour.hole).points), 100);
});

test('preserves original corners when re-sampling unequal source and destination outlines', () => {
  const source = { hole: false, points: [[0, 0], [37, 0], [0, 23]] };
  const destination = square(80, 60, 100);
  const pairs = prepareMorph([source], [destination]);
  for (const [progress, contour] of [[0, source], [1, destination]]) {
    const sampled = interpolateMorph(pairs, progress)[0];
    near(area(sampled.points), area(contour.points));
    contour.points.forEach(([x, y]) => {
      assert.ok(sampled.points.some((point) => Math.hypot(point[0] - x, point[1] - y) < .000001));
    });
  }
});

test('merges disconnected components by shrinking unmatched contours in place', () => {
  const pairs = prepareMorph([
    square(-60, 0, 10), square(0, 0, 10), square(60, 0, 10),
  ], [square(0, 0, 10)]);
  assert.equal(pairs.length, 3);
  const shrinking = pairs.filter((pair) => area(pair.to) === 0);
  assert.equal(shrinking.length, 2);
  shrinking.forEach((pair) => {
    const centerX = pair.from.reduce((total, [x]) => total + x / pair.from.length, 0);
    pair.to.forEach(([x, y]) => {
      near(x, centerX);
      near(y, 0);
    });
    near(area(interpolateMorph([pair], .5)[0].points), 25);
  });
  for (const progress of [0, .01, .5, .99, 1]) {
    interpolateMorph(pairs, progress).forEach(({ points }) => {
      points.forEach((point) => assert.ok(point.every(Number.isFinite)));
    });
  }
});
