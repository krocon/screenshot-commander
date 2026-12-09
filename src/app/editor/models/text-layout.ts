/**
 * Text layout. The interactive SVG text, the editing field and the exported
 * canvas text all position their lines from this one function, which is what
 * keeps the export identical to what the editor shows.
 */

import { TextAnnotation } from './annotation';
import { Rect } from './geometry';

/**
 * Fonts without size-dependent spacing, so text scales exactly with the
 * zoom of the editor and looks the same in the export.
 */
export const TEXT_FONT_FAMILY =
  '"Helvetica Neue", "Segoe UI", Arial, "Liberation Sans", "DejaVu Sans", sans-serif';
export const TEXT_FONT_WEIGHT = 700;
/** Line height as a multiple of the font size. */
export const TEXT_LINE_HEIGHT = 1.25;
/** Text size on screen at 100 % zoom, in CSS pixels. */
export const DEFAULT_FONT_SIZE = 24;
export const MIN_FONT_SIZE = 10;
export const MAX_FONT_SIZE = 160;
/** Outline width as a fraction of the font size (half of it is visible). */
export const TEXT_HALO_RATIO = 0.18;

/** Ascent and descent of the text font as fractions of the font size. */
export interface FontMetrics {
  readonly ascent: number;
  readonly descent: number;
}

/** Whatever can measure text; a canvas in the app, a stub in tests. */
export interface TextMetricsSource {
  lineWidth(text: string, fontSize: number, fontWeight: number): number;
  fontMetrics(): FontMetrics;
}

export interface TextLine {
  readonly text: string;
  readonly x: number;
  /** Alphabetic baseline. */
  readonly baseline: number;
}

export interface TextLayout {
  readonly lines: readonly TextLine[];
  readonly width: number;
  readonly height: number;
  readonly lineHeight: number;
}

/** CSS / canvas `font` shorthand for annotation text. */
export function fontShorthand(fontSize: number, fontWeight: number = TEXT_FONT_WEIGHT): string {
  return `${fontWeight} ${fontSize}px ${TEXT_FONT_FAMILY}`;
}

export function clampFontSize(size: number): number {
  return Math.round(Math.min(Math.max(size, MIN_FONT_SIZE), MAX_FONT_SIZE));
}

const FONT_STEP = 4;

/** Next text size up or down in the toolbar; `null` at the end of the range. */
export function stepFontSize(size: number, direction: 1 | -1): number | null {
  const next = Math.round(size / FONT_STEP) * FONT_STEP + direction * FONT_STEP;
  return next < MIN_FONT_SIZE || next > MAX_FONT_SIZE ? null : next;
}

export function textHaloWidth(fontSize: number): number {
  return Math.max(fontSize * TEXT_HALO_RATIO, 2);
}

/**
 * Splits the text into lines and places each baseline the way a browser
 * places text in a line box: the font's ascent plus half of the leading
 * below the top of the line.
 */
export function layoutText(
  annotation: Pick<TextAnnotation, 'x' | 'y' | 'text' | 'fontSize' | 'fontWeight'>,
  source: TextMetricsSource,
): TextLayout {
  const { x, y, fontSize, fontWeight } = annotation;
  const lineHeight = fontSize * TEXT_LINE_HEIGHT;
  const metrics = source.fontMetrics();
  const ascent = metrics.ascent * fontSize;
  const descent = metrics.descent * fontSize;
  const firstBaseline = y + (lineHeight - (ascent + descent)) / 2 + ascent;

  const texts = annotation.text.split('\n');
  let width = 0;
  const lines = texts.map((text, index) => {
    width = Math.max(width, source.lineWidth(text, fontSize, fontWeight));
    return { text, x, baseline: firstBaseline + index * lineHeight };
  });
  return { lines, width, height: texts.length * lineHeight, lineHeight };
}

/** The box a text occupies (without its outline). */
export function textBounds(annotation: Pick<TextAnnotation, 'x' | 'y'>, layout: TextLayout): Rect {
  return { x: annotation.x, y: annotation.y, width: layout.width, height: layout.height };
}
