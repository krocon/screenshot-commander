import { Injectable, signal } from '@angular/core';

import { Settings } from '../../core/backend/backend';
import { AnnotationType } from '../models/annotation';
import {
  DEFAULT_COLOR,
  DEFAULT_HIGHLIGHT_COLOR,
  DEFAULT_HIGHLIGHT_OPACITY,
  clampOpacity,
  normalizeColor,
} from '../models/palette';
import { DEFAULT_FONT_SIZE } from '../models/text-layout';

export type Tool = 'select' | AnnotationType;

/** A text that is being typed. */
export interface TextEditing {
  readonly id: string;
  /** The annotation does not exist in the document yet. */
  readonly isNew: boolean;
  /** Content of the field when editing started. */
  readonly initialText: string;
}

/** Arrow line width on screen at 100 % zoom, in CSS pixels. */
export const ARROW_WIDTH = 5;

/** Freehand line width on screen at 100 % zoom, in CSS pixels. */
export const DEFAULT_PEN_WIDTH = 6;
/** Thin cross line width on screen at 100 % zoom, in CSS pixels. */
export const DEFAULT_CROSS_WIDTH = 2;
/** Simple 90° line width on screen at 100 % zoom, in CSS pixels. */
export const DEFAULT_LINE_WIDTH = 3;
export const MIN_PEN_WIDTH = 2;
export const MAX_PEN_WIDTH = 24;

export function clampPenWidth(width: number, fallback = DEFAULT_PEN_WIDTH): number {
  if (!Number.isFinite(width)) {
    return fallback;
  }
  return Math.round(Math.min(Math.max(width, MIN_PEN_WIDTH), MAX_PEN_WIDTH));
}

/**
 * Transient editor state that is not part of the document: the active tool,
 * what is selected, and the style new objects get.
 */
@Injectable()
export class EditorUi {
  /** Arrows are the most common first mark, so the editor starts with them. */
  readonly tool = signal<Tool>('arrow');
  readonly selectedId = signal<string | null>(null);
  readonly editing = signal<TextEditing | null>(null);

  /** Colour of new objects, remembered per tool. */
  readonly colors = signal<Readonly<Record<AnnotationType, string>>>({
    arrow: DEFAULT_COLOR,
    pen: DEFAULT_COLOR,
    cross: DEFAULT_COLOR,
    line: DEFAULT_COLOR,
    text: DEFAULT_COLOR,
    highlight: DEFAULT_HIGHLIGHT_COLOR,
  });
  readonly highlightOpacity = signal(DEFAULT_HIGHLIGHT_OPACITY);
  /** Width of new freehand lines, in CSS pixels at 100 % zoom. */
  readonly penWidth = signal(DEFAULT_PEN_WIDTH);
  /** Width of new crosses, in CSS pixels at 100 % zoom. */
  readonly crossWidth = signal(DEFAULT_CROSS_WIDTH);
  /** Width of new straight lines, in CSS pixels at 100 % zoom. */
  readonly lineWidth = signal(DEFAULT_LINE_WIDTH);
  /** Text size of new texts, in CSS pixels at 100 % zoom. */
  readonly fontSize = signal(DEFAULT_FONT_SIZE);

  /** Takes over the user's defaults (on start and when settings change). */
  applySettings(settings: Settings): void {
    this.colors.set({
      arrow: normalizeColor(settings.arrowColor),
      pen: normalizeColor(settings.penColor),
      cross: normalizeColor(settings.crossColor),
      line: normalizeColor(settings.lineColor),
      text: normalizeColor(settings.textColor),
      highlight: normalizeColor(settings.highlightColor, DEFAULT_HIGHLIGHT_COLOR),
    });
    this.highlightOpacity.set(clampOpacity(settings.highlightOpacity));
    this.penWidth.set(clampPenWidth(settings.penWidth));
  }

  setColor(type: AnnotationType, color: string): void {
    this.colors.update((colors) => ({ ...colors, [type]: normalizeColor(color) }));
  }
}
