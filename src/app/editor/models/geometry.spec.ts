import {
  arrowPath,
  boundsOfPoints,
  clampPoint,
  crossPath,
  distance,
  expandRect,
  handlePoint,
  highlightRadius,
  linePath,
  oppositeHandle,
  penPath,
  polylineLength,
  rectFromPoints,
  resizeRect,
  snapOrthogonal,
  snapToAngle,
  squareRectFromPoints,
} from './geometry';

/** All coordinate pairs of an SVG path made of M/L/A commands. */
function points(path: string): [number, number][] {
  const result: [number, number][] = [];
  for (const command of path.match(/[MLA][^MLAZ]*/g) ?? []) {
    const numbers = command
      .slice(1)
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    result.push([numbers.at(-2)!, numbers.at(-1)!]);
  }
  return result;
}

describe('geometry', () => {
  it('builds rectangles from any two corners', () => {
    expect(rectFromPoints({ x: 50, y: 80 }, { x: 10, y: 20 })).toEqual({
      x: 10,
      y: 20,
      width: 40,
      height: 60,
    });
    expect(rectFromPoints({ x: 10, y: 80 }, { x: 50, y: 20 })).toEqual({
      x: 10,
      y: 20,
      width: 40,
      height: 60,
    });
  });

  it('clamps points to the image and measures distances', () => {
    expect(clampPoint({ x: -5, y: 700 }, 800, 600)).toEqual({ x: 0, y: 600 });
    expect(clampPoint({ x: 10, y: 20 }, 800, 600)).toEqual({ x: 10, y: 20 });
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
  });

  it('expands rectangles on all sides', () => {
    expect(expandRect({ x: 10, y: 10, width: 20, height: 5 }, 4)).toEqual({
      x: 6,
      y: 6,
      width: 28,
      height: 13,
    });
  });

  describe('resize handles', () => {
    const rect = { x: 100, y: 100, width: 200, height: 100 };

    it('places handles on corners and edge midpoints', () => {
      expect(handlePoint(rect, 'nw')).toEqual({ x: 100, y: 100 });
      expect(handlePoint(rect, 'se')).toEqual({ x: 300, y: 200 });
      expect(handlePoint(rect, 'n')).toEqual({ x: 200, y: 100 });
      expect(handlePoint(rect, 'w')).toEqual({ x: 100, y: 150 });
    });

    it('knows the opposite handle', () => {
      expect(oppositeHandle('nw')).toBe('se');
      expect(oppositeHandle('ne')).toBe('sw');
      expect(oppositeHandle('n')).toBe('s');
      expect(oppositeHandle('e')).toBe('w');
    });

    it('moves only the sides that belong to the handle', () => {
      expect(resizeRect(rect, 'se', { x: 350, y: 260 }, 2)).toEqual({
        x: 100,
        y: 100,
        width: 250,
        height: 160,
      });
      expect(resizeRect(rect, 'n', { x: 999, y: 60 }, 2)).toEqual({
        x: 100,
        y: 60,
        width: 200,
        height: 140,
      });
      expect(resizeRect(rect, 'w', { x: 150, y: -999 }, 2)).toEqual({
        x: 150,
        y: 100,
        width: 150,
        height: 100,
      });
    });

    it('flips instead of producing negative sizes', () => {
      expect(resizeRect(rect, 'nw', { x: 400, y: 300 }, 2)).toEqual({
        x: 300,
        y: 200,
        width: 100,
        height: 100,
      });
    });

    it('never collapses below the minimum size', () => {
      const result = resizeRect(rect, 'se', { x: 100, y: 100 }, 6);
      expect(result.width).toBe(6);
      expect(result.height).toBe(6);
    });
  });

  it('rounds highlights only slightly', () => {
    const base = {
      id: 'h',
      type: 'highlight',
      color: '#FACC15',
      opacity: 0.4,
      x: 0,
      y: 0,
    } as const;
    expect(highlightRadius({ ...base, width: 200, height: 40 }, 2)).toBe(6);
    expect(highlightRadius({ ...base, width: 200, height: 6 }, 2)).toBe(2);
  });

  describe('arrowPath', () => {
    it('is empty for a degenerate arrow', () => {
      expect(arrowPath({ x1: 5, y1: 5, x2: 5, y2: 5, strokeWidth: 5 })).toBe('');
    });

    it('draws a shaft of the line width and a head that ends exactly at the tip', () => {
      const path = arrowPath({ x1: 0, y1: 0, x2: 100, y2: 0, strokeWidth: 5 });
      expect(path.startsWith('M0 2.5')).toBe(true);
      expect(path.endsWith('Z')).toBe(true);
      const outline = points(path);
      // tail (2 points), head base (2), head corners (2), tip, tail arc end
      expect(outline).toContainEqual([100, 0]);
      expect(outline).toContainEqual([0, 2.5]);
      expect(outline).toContainEqual([0, -2.5]);
      // Head: 4.2 × width long, 1.9 × width to each side.
      expect(outline).toContainEqual([79, 9.5]);
      expect(outline).toContainEqual([79, -9.5]);
      expect(outline).toContainEqual([79, 2.5]);
    });

    it('scales head and line together with the stroke width', () => {
      const thin = points(arrowPath({ x1: 0, y1: 0, x2: 400, y2: 0, strokeWidth: 5 }));
      const thick = points(arrowPath({ x1: 0, y1: 0, x2: 400, y2: 0, strokeWidth: 10 }));
      const headWidth = (outline: [number, number][]) =>
        Math.max(...outline.map(([, y]) => y)) - Math.min(...outline.map(([, y]) => y));
      expect(headWidth(thick)).toBeCloseTo(2 * headWidth(thin), 5);
    });

    it('keeps a full-width head on arrows shorter than the head', () => {
      const path = arrowPath({ x1: 0, y1: 0, x2: 12, y2: 0, strokeWidth: 5 });
      const outline = points(path);
      expect(outline).toHaveLength(3); // just the triangle
      expect(outline).toContainEqual([12, 0]);
      expect(outline).toContainEqual([0, 9.5]);
      expect(outline).toContainEqual([0, -9.5]);
    });

    it('works in any direction', () => {
      const path = arrowPath({ x1: 100, y1: 100, x2: 100, y2: 0, strokeWidth: 4 });
      const outline = points(path);
      expect(outline).toContainEqual([100, 0]);
      // Pointing up: the shaft is 4 wide around x = 100.
      expect(outline).toContainEqual([98, 100]);
      expect(outline).toContainEqual([102, 100]);
    });
  });

  describe('freehand lines', () => {
    const trail = [
      { x: 10, y: 10 },
      { x: 30, y: 10 },
      { x: 30, y: 40 },
      { x: 60, y: 40 },
    ];

    it('need at least two points', () => {
      expect(penPath([])).toBe('');
      expect(penPath([{ x: 1, y: 2 }])).toBe('');
      expect(penPath([trail[0], trail[1]])).toBe('M10 10L30 10');
    });

    it('start and end exactly where the pointer did and round the corners in between', () => {
      const path = penPath(trail);
      expect(path.startsWith('M10 10')).toBe(true);
      expect(path.endsWith('L60 40')).toBe(true);
      // Each inner point is the control point of a curve to the next midpoint.
      expect(path).toBe('M10 10Q30 10 30 25Q30 40 45 40L60 40');
    });

    it('have bounds and a length', () => {
      expect(boundsOfPoints(trail)).toEqual({ x: 10, y: 10, width: 50, height: 30 });
      expect(boundsOfPoints([])).toEqual({ x: 0, y: 0, width: 0, height: 0 });
      expect(polylineLength(trail)).toBe(80);
      expect(polylineLength([trail[0]])).toBe(0);
    });
  });

  it('snaps directions to 45° steps and keeps the length', () => {
    const origin = { x: 100, y: 100 };
    const horizontal = snapToAngle(origin, { x: 200, y: 108 });
    expect(horizontal.y).toBeCloseTo(100, 5);
    expect(distance(origin, horizontal)).toBeCloseTo(distance(origin, { x: 200, y: 108 }), 5);

    const diagonal = snapToAngle(origin, { x: 160, y: 150 });
    expect(diagonal.x - origin.x).toBeCloseTo(diagonal.y - origin.y, 5);
    expect(snapToAngle(origin, origin)).toEqual(origin);
  });

  it('snaps strictly to horizontal or vertical (90°) without overshooting the cursor', () => {
    const origin = { x: 100, y: 100 };
    expect(snapOrthogonal(origin, { x: 240, y: 135 })).toEqual({ x: 240, y: 100 });
    expect(snapOrthogonal(origin, { x: 40, y: 120 })).toEqual({ x: 40, y: 100 });
    expect(snapOrthogonal(origin, { x: 120, y: 260 })).toEqual({ x: 100, y: 260 });
    expect(snapOrthogonal(origin, { x: 90, y: 20 })).toEqual({ x: 100, y: 20 });
    expect(snapOrthogonal(origin, origin)).toEqual(origin);
  });

  it('builds diagonal X paths and straight line paths, and ignores degenerate shapes', () => {
    expect(crossPath({ x: 10, y: 20, width: 80, height: 40 })).toBe('M10 20L90 60M90 20L10 60');
    expect(crossPath({ x: 10, y: 20, width: 0, height: 40 })).toBe('');
    expect(crossPath({ x: 10, y: 20, width: 80, height: 0 })).toBe('');

    expect(linePath({ x1: 10, y1: 20, x2: 110, y2: 20 })).toBe('M10 20L110 20');
    expect(linePath({ x1: 10, y1: 20, x2: 10, y2: 20 })).toBe('');
  });

  it('builds a square clamped to the image bounds', () => {
    expect(squareRectFromPoints({ x: 100, y: 100 }, { x: 180, y: 130 }, 800, 600)).toEqual({
      x: 100,
      y: 100,
      width: 80,
      height: 80,
    });
    expect(squareRectFromPoints({ x: 100, y: 100 }, { x: 30, y: 80 }, 800, 600)).toEqual({
      x: 30,
      y: 30,
      width: 70,
      height: 70,
    });
    expect(squareRectFromPoints({ x: 760, y: 500 }, { x: 800, y: 590 }, 800, 600)).toEqual({
      x: 760,
      y: 500,
      width: 40,
      height: 40,
    });
  });
});
