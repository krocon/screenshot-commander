/**
 * The annotation document model.
 *
 * Annotations are immutable value objects with stable ids. All coordinates
 * are **image pixels** of the screenshot, so the export needs no conversion
 * and is independent of how large the editor happens to show the picture.
 */

export type AnnotationType = 'text' | 'highlight' | 'arrow' | 'pen' | 'cross' | 'line';

interface AnnotationBase {
  readonly id: string;
  readonly type: AnnotationType;
  /** `#RRGGBB` */
  readonly color: string;
}

export interface TextAnnotation extends AnnotationBase {
  readonly type: 'text';
  /** Top left corner of the first line box. */
  readonly x: number;
  readonly y: number;
  /** May contain line breaks. Lines are never wrapped automatically. */
  readonly text: string;
  readonly fontSize: number;
  readonly fontWeight: number;
}

export interface HighlightAnnotation extends AnnotationBase {
  readonly type: 'highlight';
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** 0–1; the screenshot stays readable underneath. */
  readonly opacity: number;
}

export interface ArrowAnnotation extends AnnotationBase {
  readonly type: 'arrow';
  /** Tail. */
  readonly x1: number;
  readonly y1: number;
  /** Tip. */
  readonly x2: number;
  readonly y2: number;
  readonly strokeWidth: number;
}

/** A freehand line. */
export interface PenAnnotation extends AnnotationBase {
  readonly type: 'pen';
  /** The points the pointer went through, at least two. */
  readonly points: readonly PenPoint[];
  readonly strokeWidth: number;
}

export interface PenPoint {
  readonly x: number;
  readonly y: number;
}

/** A thin diagonal cross for quickly crossing something out. */
export interface CrossAnnotation extends AnnotationBase {
  readonly type: 'cross';
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly strokeWidth: number;
}

/** A straight horizontal or vertical (90°) line. */
export interface LineAnnotation extends AnnotationBase {
  readonly type: 'line';
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly strokeWidth: number;
}

export type Annotation =
  | TextAnnotation
  | HighlightAnnotation
  | ArrowAnnotation
  | PenAnnotation
  | CrossAnnotation
  | LineAnnotation;

/**
 * Stacking order. Highlights lie at the bottom like real marker ink, arrows,
 * crosses, lines and freehand strokes go over them and text always stays
 * readable on top. Within a layer the newer object is in front.
 */
const LAYER: Readonly<Record<AnnotationType, number>> = {
  highlight: 0,
  arrow: 1,
  pen: 1,
  cross: 1,
  line: 1,
  text: 2,
};

/** The annotations back to front, as they are painted. */
export function inPaintOrder(annotations: readonly Annotation[]): Annotation[] {
  return annotations
    .map((annotation, index) => ({ annotation, index }))
    .sort((a, b) => LAYER[a.annotation.type] - LAYER[b.annotation.type] || a.index - b.index)
    .map((entry) => entry.annotation);
}

export function translate<T extends Annotation>(annotation: T, dx: number, dy: number): T {
  switch (annotation.type) {
    case 'arrow':
    case 'line':
      return {
        ...annotation,
        x1: annotation.x1 + dx,
        y1: annotation.y1 + dy,
        x2: annotation.x2 + dx,
        y2: annotation.y2 + dy,
      };
    case 'pen':
      return {
        ...annotation,
        points: annotation.points.map((point) => ({ x: point.x + dx, y: point.y + dy })),
      };
    default:
      return { ...annotation, x: annotation.x + dx, y: annotation.y + dy };
  }
}

let fallbackCounter = 0;

export function newAnnotationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  fallbackCounter += 1;
  return `annotation-${Date.now().toString(36)}-${fallbackCounter}`;
}
