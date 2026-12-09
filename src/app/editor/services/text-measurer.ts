import { Injectable } from '@angular/core';

import { FontMetrics, TextMetricsSource, fontShorthand } from '../models/text-layout';

/** Used when no canvas is available (never in a real webview). */
const FALLBACK_METRICS: FontMetrics = { ascent: 0.93, descent: 0.22 };
const REFERENCE_SIZE = 200;
const CACHE_LIMIT = 500;

/**
 * Measures annotation text with a canvas, i.e. with the same text engine
 * that draws the SVG text in the editor and the canvas text in the export.
 */
@Injectable({ providedIn: 'root' })
export class TextMeasurer implements TextMetricsSource {
  private context: CanvasRenderingContext2D | null | undefined;
  private metrics: FontMetrics | undefined;
  private readonly widths = new Map<string, number>();

  lineWidth(text: string, fontSize: number, fontWeight: number): number {
    if (text.length === 0) {
      return 0;
    }
    const key = `${fontWeight}|${fontSize}|${text}`;
    const cached = this.widths.get(key);
    if (cached !== undefined) {
      return cached;
    }
    const context = this.canvasContext();
    let width: number;
    if (context) {
      context.font = fontShorthand(fontSize, fontWeight);
      width = context.measureText(text).width;
    } else {
      width = text.length * fontSize * 0.6;
    }
    if (this.widths.size >= CACHE_LIMIT) {
      this.widths.clear();
    }
    this.widths.set(key, width);
    return width;
  }

  fontMetrics(): FontMetrics {
    if (!this.metrics) {
      this.metrics = this.measureFont();
    }
    return this.metrics;
  }

  private measureFont(): FontMetrics {
    const context = this.canvasContext();
    if (!context) {
      return FALLBACK_METRICS;
    }
    context.font = fontShorthand(REFERENCE_SIZE);
    const measured = context.measureText('Hg');
    const ascent = measured.fontBoundingBoxAscent;
    const descent = measured.fontBoundingBoxDescent;
    if (!Number.isFinite(ascent) || !Number.isFinite(descent) || ascent <= 0) {
      return FALLBACK_METRICS;
    }
    return { ascent: ascent / REFERENCE_SIZE, descent: descent / REFERENCE_SIZE };
  }

  private canvasContext(): CanvasRenderingContext2D | null {
    if (this.context === undefined) {
      try {
        this.context = document.createElement('canvas').getContext('2d') ?? null;
      } catch {
        this.context = null;
      }
    }
    return this.context;
  }
}
