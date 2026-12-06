function simplifyContour(points) {
  if (points.length < 3) return points;
  const corners = points.filter(([x, y], index) => {
    const previous = points[(index + points.length - 1) % points.length];
    const next = points[(index + 1) % points.length];
    const ax = x - previous[0];
    const ay = y - previous[1];
    const bx = next[0] - x;
    const by = next[1] - y;
    return Math.abs(ax * by - ay * bx) > .0000000001 || ax * bx + ay * by < 0;
  });
  return corners.length ? corners : [points[0]];
}

function describeContour(contour) {
  const points = simplifyContour(contour.points);
  const distances = [0];
  let area = 0;
  let perimeter = 0;
  let centerX = 0;
  let centerY = 0;

  points.forEach(([x, y], index) => {
    const [nextX, nextY] = points[(index + 1) % points.length];
    const cross = x * nextY - nextX * y;
    area += cross;
    centerX += (x + nextX) * cross;
    centerY += (y + nextY) * cross;
    perimeter += Math.hypot(nextX - x, nextY - y);
    distances.push(perimeter);
  });

  const center = Math.abs(area) > .000001
    ? [centerX / (3 * area), centerY / (3 * area)]
    : points.reduce(([x, y], point) => [
      x + point[0] / points.length,
      y + point[1] / points.length,
    ], [0, 0]);

  return { ...contour, points, distances, area: area / 2, perimeter, center };
}

function wrap(progress) {
  return (progress % 1 + 1) % 1;
}

function sampleContour(contour, progress) {
  if (!contour.perimeter) return [...contour.center];
  const distance = wrap(progress) * contour.perimeter;
  let start = 0;
  let end = contour.points.length;
  while (start + 1 < end) {
    const middle = Math.floor((start + end) / 2);
    if (contour.distances[middle] <= distance) start = middle;
    else end = middle;
  }
  const from = contour.points[start];
  const to = contour.points[(start + 1) % contour.points.length];
  const mix = (distance - contour.distances[start]) /
    (contour.distances[start + 1] - contour.distances[start]);
  return [
    from[0] + (to[0] - from[0]) * mix,
    from[1] + (to[1] - from[1]) * mix,
  ];
}

// Align winding and starting vertices so closed outlines do not twist.
function findPhase(source, destination) {
  const count = Math.max(96, Math.min(1536, Math.ceil(
    Math.max(source.perimeter, destination.perimeter) / 1.5,
  )));
  const from = Array.from({ length: count }, (_, index) => sampleContour(source, index / count));
  const to = Array.from({ length: count }, (_, index) => sampleContour(destination, index / count));
  const stride = Math.max(1, Math.floor(count / 96));
  const cost = (offset) => {
    let total = 0;
    for (let index = 0; index < count; index += stride) {
      const point = to[(index + offset + count) % count];
      total += (from[index][0] - point[0]) ** 2 + (from[index][1] - point[1]) ** 2;
    }
    return total;
  };

  let bestOffset = 0;
  let bestCost = Infinity;
  for (let offset = 0; offset < count; offset += stride) {
    const candidateCost = cost(offset);
    if (candidateCost < bestCost) {
      bestOffset = offset;
      bestCost = candidateCost;
    }
  }

  const coarseOffset = bestOffset;
  for (let offset = coarseOffset - stride + 1; offset < coarseOffset + stride; offset += 1) {
    const candidateCost = cost(offset);
    if (candidateCost < bestCost) {
      bestOffset = offset;
      bestCost = candidateCost;
    }
  }

  return ((bestOffset + count) % count) / count;
}

function pairContours(from, to, hole) {
  if (!from || !to) {
    return {
      hole,
      from: from ? from.points : to.points.map(() => [...to.center]),
      to: to ? to.points : from.points.map(() => [...from.center]),
    };
  }
  if (from.area * to.area < 0) {
    to = describeContour({ ...to, points: [...to.points].reverse() });
  }
  const phase = from.perimeter && to.perimeter ? findPhase(from, to) : 0;
  const parameters = [0];
  if (from.perimeter) {
    from.distances.slice(0, -1).forEach((distance) => parameters.push(distance / from.perimeter));
  }
  if (to.perimeter) {
    to.distances.slice(0, -1).forEach((distance) => parameters.push(wrap(distance / to.perimeter - phase)));
  }
  parameters.sort((a, b) => a - b);
  // Merge both sets of arc-length vertices to retain corners without uneven correspondence.
  const vertices = parameters.filter((value, index) => !index || value - parameters[index - 1] > .000000001);

  return {
    hole,
    from: vertices.map((progress) => sampleContour(from, progress)),
    to: vertices.map((progress) => sampleContour(to, progress + phase)),
  };
}

export function prepareMorph(fromContours, toContours) {
  if (!fromContours.length || !toContours.length) {
    throw new Error('A glyph morph needs both source and destination contours.');
  }

  const pairs = [];
  for (const hole of [false, true]) {
    const from = fromContours.filter((contour) => contour.hole === hole).map(describeContour);
    const to = toContours.filter((contour) => contour.hole === hole).map(describeContour);
    const candidates = [];
    from.forEach((source, fromIndex) => {
      to.forEach((destination, toIndex) => {
        candidates.push({
          fromIndex,
          toIndex,
          cost: Math.hypot(
            source.center[0] - destination.center[0],
            source.center[1] - destination.center[1],
          ) + .75 * Math.abs(Math.sqrt(Math.abs(source.area)) - Math.sqrt(Math.abs(destination.area))),
        });
      });
    });
    candidates.sort((a, b) => a.cost - b.cost);

    const matchedFrom = new Set();
    const matchedTo = new Set();
    for (const { fromIndex, toIndex } of candidates) {
      if (matchedFrom.has(fromIndex) || matchedTo.has(toIndex)) continue;
      pairs.push(pairContours(from[fromIndex], to[toIndex], hole));
      matchedFrom.add(fromIndex);
      matchedTo.add(toIndex);
    }
    from.forEach((contour, index) => {
      if (!matchedFrom.has(index)) pairs.push(pairContours(contour, null, hole));
    });
    to.forEach((contour, index) => {
      if (!matchedTo.has(index)) pairs.push(pairContours(null, contour, hole));
    });
  }
  return pairs;
}

export function interpolateMorph(pairs, progress) {
  return pairs.map(({ from, to, hole }) => ({
    hole,
    points: from.map(([x, y], index) => [
      x + (to[index][0] - x) * progress,
      y + (to[index][1] - y) * progress,
    ]),
  }));
}
