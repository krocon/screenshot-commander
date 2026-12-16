/**
 * Paints annotations onto a canvas – the export path.
 *
 * The function only knows the document's annotations. Selection handles,
 * focus rings and other editor chrome live elsewhere and cannot leak into
 * an export. Shapes and text positions come from the same model functions
 * the interactive SVG layer uses.
 */

import {
  Annotation,
  ArrowAnnotation,
  CrossAnnotation,
  HighlightAnnotation,
  LineAnnotation,
  PenAnnotation,
  TextAnnotation,
  inPaintOrder,
} from '../models/annotation';
import { arrowPath, crossPath, highlightRadius, linePath, penPath } from '../models/geometry';
import { haloColor } from '../models/palette';
import { TextMetricsSource, fontShorthand, layoutText, textHaloWidth } from '../models/text-layout';

/** Width of the contrast outline around an arrow, relative to its line width. */
export const ARROW_HALO_RATIO = 0.5;

export function arrowHaloWidth(arrow: Pick<ArrowAnnotation, 'strokeWidth'>): number {
  return Math.max(arrow.strokeWidth * ARROW_HALO_RATIO, 1.5);
}

/**
 * Width of the contrast line drawn under a stroked shape (pen, cross, line).
 * It shows as a thin outline on both sides.
 */
export function strokeHaloWidth(strokeWidth: number): number {
  return strokeWidth + 2 * Math.max(strokeWidth * 0.2, 1);
}

/**
 * Width of the contrast line drawn under a freehand line. It shows as a
 * thin outline on both sides.
 */
export function penHaloWidth(pen: Pick<PenAnnotation, 'strokeWidth'>): number {
  return strokeHaloWidth(pen.strokeWidth);
}

export interface RenderOptions {
  /**
   * Image pixels per CSS pixel of the screenshot (its scale factor). Keeps
   * details like corner radii the same visual size as in the editor.
   */
  readonly unit: number;
}

export function renderAnnotations(
  context: CanvasRenderingContext2D,
  annotations: readonly Annotation[],
  metrics: TextMetricsSource,
  options: RenderOptions,
): void {
  for (const annotation of inPaintOrder(annotations)) {
    context.save();
    switch (annotation.type) {
      case 'highlight':
        paintHighlight(context, annotation, options.unit);
        break;
      case 'arrow':
        paintArrow(context, annotation);
        break;
      case 'pen':
        paintPen(context, annotation);
        break;
      case 'cross':
        paintCross(context, annotation);
        break;
      case 'line':
        paintLine(context, annotation);
        break;
      case 'text':
        paintText(context, annotation, metrics);
        break;
    }
    context.restore();
  }
}

function paintHighlight(
  context: CanvasRenderingContext2D,
  highlight: HighlightAnnotation,
  unit: number,
): void {
  if (highlight.width <= 0 || highlight.height <= 0) {
    return;
  }
  context.globalAlpha = highlight.opacity;
  context.fillStyle = highlight.color;
  context.beginPath();
  context.roundRect(
    highlight.x,
    highlight.y,
    highlight.width,
    highlight.height,
    highlightRadius(highlight, unit),
  );
  context.fill();
}

function paintArrow(context: CanvasRenderingContext2D, arrow: ArrowAnnotation): void {
  const data = arrowPath(arrow);
  if (!data) {
    return;
  }
  const path = new Path2D(data);
  context.lineJoin = 'round';
  context.lineWidth = arrowHaloWidth(arrow);
  context.strokeStyle = haloColor(arrow.color);
  context.stroke(path);
  context.fillStyle = arrow.color;
  context.fill(path);
}

function paintStroke(
  context: CanvasRenderingContext2D,
  data: string,
  color: string,
  strokeWidth: number,
): void {
  if (!data || strokeWidth <= 0) {
    return;
  }
  const path = new Path2D(data);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.lineWidth = strokeHaloWidth(strokeWidth);
  context.strokeStyle = haloColor(color);
  context.stroke(path);
  context.lineWidth = strokeWidth;
  context.strokeStyle = color;
  context.stroke(path);
}

function paintPen(context: CanvasRenderingContext2D, pen: PenAnnotation): void {
  paintStroke(context, penPath(pen.points), pen.color, pen.strokeWidth);
}

function paintCross(context: CanvasRenderingContext2D, cross: CrossAnnotation): void {
  paintStroke(context, crossPath(cross), cross.color, cross.strokeWidth);
}

function paintLine(context: CanvasRenderingContext2D, line: LineAnnotation): void {
  paintStroke(context, linePath(line), line.color, line.strokeWidth);
}

function paintText(
  context: CanvasRenderingContext2D,
  text: TextAnnotation,
  metrics: TextMetricsSource,
): void {
  const layout = layoutText(text, metrics);
  context.font = fontShorthand(text.fontSize, text.fontWeight);
  context.textBaseline = 'alphabetic';
  context.textAlign = 'left';
  context.lineJoin = 'round';
  context.lineWidth = textHaloWidth(text.fontSize);
  context.strokeStyle = haloColor(text.color);
  // All outlines first, then all fills: an outline never covers a letter.
  for (const line of layout.lines) {
    if (line.text) {
      context.strokeText(line.text, line.x, line.baseline);
    }
  }
  context.fillStyle = text.color;
  for (const line of layout.lines) {
    if (line.text) {
      context.fillText(line.text, line.x, line.baseline);
    }
  }
}
