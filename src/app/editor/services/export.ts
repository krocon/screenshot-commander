import { Injectable, inject } from '@angular/core';

import { AppError, ShotInfo } from '../../core/backend/backend';
import { Annotation } from '../models/annotation';
import { renderAnnotations } from './annotation-renderer';
import { TextMeasurer } from './text-measurer';

/**
 * Turns the annotations into a transparent PNG layer with exactly the pixel
 * size of the screenshot. The native side blends that layer over the
 * original pixels, so areas without annotations stay bit-identical.
 */
@Injectable({ providedIn: 'root' })
export class ExportService {
  private readonly measurer = inject(TextMeasurer);

  /** `null` when there is nothing to draw. */
  async renderLayer(
    shot: ShotInfo,
    annotations: readonly Annotation[],
  ): Promise<Uint8Array | null> {
    if (annotations.length === 0) {
      return null;
    }
    const canvas = this.paint(shot, annotations);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) {
      throw renderFailed('the annotation layer could not be encoded');
    }
    return new Uint8Array(await blob.arrayBuffer());
  }

  /** The layer as a canvas in image pixels – no device pixel ratio involved. */
  paint(shot: ShotInfo, annotations: readonly Annotation[]): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = shot.width;
    canvas.height = shot.height;
    const context = canvas.getContext('2d');
    if (!context) {
      throw renderFailed('no 2d canvas context');
    }
    renderAnnotations(context, annotations, this.measurer, { unit: shot.scaleFactor });
    return canvas;
  }
}

function renderFailed(detail: string): AppError {
  return { code: 'render-failed', detail };
}
