/**
 * Geometry of the annotations. Pure functions shared by the interactive SVG
 * layer and the export renderer, so both draw exactly the same shapes.
 */

import { ArrowAnnotation, HighlightAnnotation, LineAnnotation } from './annotation';

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function clampPoint(point: Point, width: number, height: number): Point {
  return {
    x: Math.min(Math.max(point.x, 0), width),
    y: Math.min(Math.max(point.y, 0), height),
  };
}

/** The rectangle spanned by two corners, with positive size. */
export function rectFromPoints(a: Point, b: Point): Rect {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(b.x - a.x),
    height: Math.abs(b.y - a.y),
  };
}

/**
 * A square from `origin` toward `point`, clamped so it stays inside the
 * `(0, 0) – (width, height)` image bounds.
 */
export function squareRectFromPoints(
  origin: Point,
  point: Point,
  width: number,
  height: number,
): Rect {
  const dx = point.x - origin.x;
  const dy = point.y - origin.y;
  const dirX = dx < 0 ? -1 : 1;
  const dirY = dy < 0 ? -1 : 1;
  const maxX = dirX < 0 ? origin.x : width - origin.x;
  const maxY = dirY < 0 ? origin.y : height - origin.y;
  const side = Math.min(Math.max(Math.abs(dx), Math.abs(dy)), Math.max(0, maxX), Math.max(0, maxY));
  return rectFromPoints(origin, { x: origin.x + dirX * side, y: origin.y + dirY * side });
}

export function expandRect(rect: Rect, by: number): Rect {
  return {
    x: rect.x - by,
    y: rect.y - by,
    width: rect.width + 2 * by,
    height: rect.height + 2 * by,
  };
}

// --- Highlights -------------------------------------------------------------

/** Slightly rounded like a marker stroke, never more than a third of the short side. */
export function highlightRadius(highlight: HighlightAnnotation, unit: number): number {
  return Math.min(3 * unit, highlight.width / 3, highlight.height / 3);
}

export type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

export const RESIZE_HANDLES: readonly ResizeHandle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
export const CORNER_HANDLES: readonly ResizeHandle[] = ['nw', 'ne', 'se', 'sw'];

export function handlePoint(rect: Rect, handle: ResizeHandle): Point {
  const x = handle.includes('w')
    ? rect.x
    : handle.includes('e')
      ? rect.x + rect.width
      : rect.x + rect.width / 2;
  const y = handle.includes('n')
    ? rect.y
    : handle.includes('s')
      ? rect.y + rect.height
      : rect.y + rect.height / 2;
  return { x, y };
}

/** The corner (or edge midpoint) that stays put while `handle` is dragged. */
export function oppositeHandle(handle: ResizeHandle): ResizeHandle {
  const opposite: Record<string, string> = { n: 's', s: 'n', e: 'w', w: 'e' };
  return [...handle].map((side) => opposite[side]).join('') as ResizeHandle;
}

/**
 * Moves one handle of a rectangle to `point`. Dragging past the opposite side
 * flips the rectangle instead of producing a negative size.
 */
export function resizeRect(rect: Rect, handle: ResizeHandle, point: Point, minSize: number): Rect {
  let left = rect.x;
  let right = rect.x + rect.width;
  let top = rect.y;
  let bottom = rect.y + rect.height;

  if (handle.includes('w')) left = point.x;
  if (handle.includes('e')) right = point.x;
  if (handle.includes('n')) top = point.y;
  if (handle.includes('s')) bottom = point.y;

  const x = Math.min(left, right);
  const y = Math.min(top, bottom);
  return {
    x,
    y,
    width: Math.max(Math.abs(right - left), minSize),
    height: Math.max(Math.abs(bottom - top), minSize),
  };
}

// --- Arrows -----------------------------------------------------------------

/** Head proportions relative to the line width. */
const HEAD_LENGTH = 4.2;
const HEAD_HALF_WIDTH = 1.9;

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Outline of an arrow as SVG path data: a line of constant width with a round
 * tail and a triangular head whose size depends only on the line width. An
 * arrow shorter than its head is drawn as the head alone, so even tiny
 * arrows keep a clearly visible tip.
 */
export function arrowPath(
  arrow: Pick<ArrowAnnotation, 'x1' | 'y1' | 'x2' | 'y2' | 'strokeWidth'>,
): string {
  const { x1, y1, x2, y2, strokeWidth } = arrow;
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (length < 0.01 || strokeWidth <= 0) {
    return '';
  }
  // Unit vector along the arrow and its normal.
  const ux = (x2 - x1) / length;
  const uy = (y2 - y1) / length;
  const nx = -uy;
  const ny = ux;

  const headLength = Math.min(strokeWidth * HEAD_LENGTH, length);
  const headHalf = strokeWidth * HEAD_HALF_WIDTH;
  const half = strokeWidth / 2;
  const baseX = x2 - ux * headLength;
  const baseY = y2 - uy * headLength;

  const point = (x: number, y: number) => `${round(x)} ${round(y)}`;
  const head = [
    `L${point(baseX + nx * headHalf, baseY + ny * headHalf)}`,
    `L${point(x2, y2)}`,
    `L${point(baseX - nx * headHalf, baseY - ny * headHalf)}`,
  ];

  if (length - headLength < 0.5) {
    return `M${point(baseX + nx * headHalf, baseY + ny * headHalf)}${head.slice(1).join('')}Z`;
  }
  return [
    `M${point(x1 + nx * half, y1 + ny * half)}`,
    `L${point(baseX + nx * half, baseY + ny * half)}`,
    ...head,
    `L${point(baseX - nx * half, baseY - ny * half)}`,
    `L${point(x1 - nx * half, y1 - ny * half)}`,
    // Round tail: a half circle around the start point.
    `A${round(half)} ${round(half)} 0 0 0 ${point(x1 + nx * half, y1 + ny * half)}`,
    'Z',
  ].join('');
}

// --- Freehand lines ---------------------------------------------------------

/**
 * A freehand line as SVG path data. The corners of the recorded polyline are
 * rounded with quadratic curves through the midpoints of its segments, which
 * turns a shaky mouse trail into a smooth stroke without moving its ends.
 */
export function penPath(points: readonly Point[]): string {
  if (points.length < 2) {
    return '';
  }
  const at = (point: Point) => `${round(point.x)} ${round(point.y)}`;
  const first = points[0];
  const last = points[points.length - 1];
  if (points.length === 2) {
    return `M${at(first)}L${at(last)}`;
  }
  const parts = [`M${at(first)}`];
  for (let index = 1; index < points.length - 1; index++) {
    const corner = points[index];
    const next = points[index + 1];
    const middle = { x: (corner.x + next.x) / 2, y: (corner.y + next.y) / 2 };
    parts.push(`Q${at(corner)} ${at(middle)}`);
  }
  parts.push(`L${at(last)}`);
  return parts.join('');
}

/** The smallest rectangle around a set of points. */
export function boundsOfPoints(points: readonly Point[]): Rect {
  if (points.length === 0) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const point of points) {
    left = Math.min(left, point.x);
    top = Math.min(top, point.y);
    right = Math.max(right, point.x);
    bottom = Math.max(bottom, point.y);
  }
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** Length of the polyline through the points. */
export function polylineLength(points: readonly Point[]): number {
  let length = 0;
  for (let index = 1; index < points.length; index++) {
    length += distance(points[index - 1], points[index]);
  }
  return length;
}

/** Snaps the direction from `origin` to `point` to multiples of 45°. */
export function snapToAngle(origin: Point, point: Point, stepDegrees = 45): Point {
  const length = distance(origin, point);
  if (length === 0) {
    return point;
  }
  const step = (stepDegrees * Math.PI) / 180;
  const angle = Math.round(Math.atan2(point.y - origin.y, point.x - origin.x) / step) * step;
  return { x: origin.x + Math.cos(angle) * length, y: origin.y + Math.sin(angle) * length };
}

/** Snaps `point` onto the horizontal or vertical line through `origin` (always 90°). */
export function snapOrthogonal(origin: Point, point: Point): Point {
  return Math.abs(point.x - origin.x) >= Math.abs(point.y - origin.y)
    ? { x: point.x, y: origin.y }
    : { x: origin.x, y: point.y };
}

/** Two diagonal strokes forming an X inside `rect`, as SVG path data. */
export function crossPath(rect: Rect): string {
  if (rect.width <= 0 || rect.height <= 0) {
    return '';
  }
  const x1 = round(rect.x);
  const y1 = round(rect.y);
  const x2 = round(rect.x + rect.width);
  const y2 = round(rect.y + rect.height);
  return `M${x1} ${y1}L${x2} ${y2}M${x2} ${y1}L${x1} ${y2}`;
}

/** A straight line segment as SVG path data. */
export function linePath(line: Pick<LineAnnotation, 'x1' | 'y1' | 'x2' | 'y2'>): string {
  if (distance({ x: line.x1, y: line.y1 }, { x: line.x2, y: line.y2 }) < 0.01) {
    return '';
  }
  return `M${round(line.x1)} ${round(line.y1)}L${round(line.x2)} ${round(line.y2)}`;
}
