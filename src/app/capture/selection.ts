/**
 * Coordinate math for the selection overlay.
 *
 * The overlay window covers one display and shows its frozen picture
 * stretched to the window. Pointer positions are CSS pixels; the picture is
 * in physical pixels. On a HiDPI display one CSS pixel covers several image
 * pixels, so the ratio is taken from the real sizes instead of assuming
 * `devicePixelRatio`.
 */

import { ImageRect } from '../core/backend/backend';

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Size {
  readonly width: number;
  readonly height: number;
}

/** Selections below this size (image pixels per side) count as a mere click. */
export const MIN_SELECTION_PX = 4;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * The image-pixel rectangle spanned by two pointer positions, snapped to
 * whole pixels and clamped to the picture.
 */
export function selectionToImageRect(a: Point, b: Point, view: Size, image: Size): ImageRect {
  if (view.width <= 0 || view.height <= 0) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }
  const scaleX = image.width / view.width;
  const scaleY = image.height / view.height;
  const left = clamp(Math.round(Math.min(a.x, b.x) * scaleX), 0, image.width);
  const right = clamp(Math.round(Math.max(a.x, b.x) * scaleX), 0, image.width);
  const top = clamp(Math.round(Math.min(a.y, b.y) * scaleY), 0, image.height);
  const bottom = clamp(Math.round(Math.max(a.y, b.y) * scaleY), 0, image.height);
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** Where an image-pixel rectangle sits in the overlay, in CSS pixels. */
export function imageRectToView(rect: ImageRect, view: Size, image: Size): ImageRect {
  if (image.width <= 0 || image.height <= 0) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }
  const scaleX = view.width / image.width;
  const scaleY = view.height / image.height;
  return {
    x: rect.x * scaleX,
    y: rect.y * scaleY,
    width: rect.width * scaleX,
    height: rect.height * scaleY,
  };
}

export function isUsableSelection(rect: ImageRect): boolean {
  return rect.width >= MIN_SELECTION_PX && rect.height >= MIN_SELECTION_PX;
}
