import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';

import { Backend, ImageRect, toAppError } from '../core/backend/backend';
import { I18n } from '../core/i18n/messages';
import { Point, Size, imageRectToView, isUsableSelection, selectionToImageRect } from './selection';

/**
 * Full-display selection overlay: a frozen picture of the display, dimmed,
 * on which the user drags the region to keep.
 *
 * The window stays hidden until the picture is decoded. That hand-off uses
 * plain DOM calls on purpose: timers and animation frames are throttled in
 * hidden webviews, promises are not.
 */
@Component({
  selector: 'app-capture-overlay',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'cancel()' },
  template: `
    <div
      #surface
      class="surface"
      (pointerdown)="onPointerDown($event)"
      (pointermove)="onPointerMove($event)"
      (pointerup)="onPointerUp($event)"
      (pointercancel)="clearSelection()"
      (contextmenu)="onContextMenu($event)"
    >
      <img #picture class="picture" alt="" draggable="false" />
      @if (box(); as box) {
        <div
          class="selection"
          [style.left.px]="box.x"
          [style.top.px]="box.y"
          [style.width.px]="box.width"
          [style.height.px]="box.height"
        ></div>
        <div class="size" [style.left.px]="label().x" [style.top.px]="label().y">
          {{ sizeText() }}
        </div>
      } @else {
        <div class="dim"></div>
        <div class="hint">{{ i18n.t().overlayHint }}</div>
      }
    </div>
  `,
  styles: `
    :host {
      position: fixed;
      inset: 0;
      display: block;
    }
    .surface {
      position: absolute;
      inset: 0;
      overflow: hidden;
      cursor: crosshair;
      touch-action: none;
    }
    .picture {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }
    .dim {
      position: absolute;
      inset: 0;
      background: rgb(0 0 0 / 0.4);
      pointer-events: none;
    }
    /* The selected area stays undimmed: the dimming is a huge shadow around
       it, the frame is drawn outside so no selected pixel is covered. */
    .selection {
      position: absolute;
      pointer-events: none;
      box-shadow:
        0 0 0 1px #fff,
        0 0 0 2px rgb(0 0 0 / 0.55),
        0 0 0 100vmax rgb(0 0 0 / 0.4);
    }
    .size,
    .hint {
      position: absolute;
      padding: 4px 9px;
      border-radius: 6px;
      background: rgb(20 22 26 / 0.88);
      color: #fff;
      font-size: 12px;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      pointer-events: none;
    }
    .hint {
      top: 28px;
      left: 50%;
      transform: translateX(-50%);
      padding: 7px 14px;
      font-size: 13px;
    }
  `,
})
export class CaptureOverlay {
  private readonly backend = inject(Backend);
  protected readonly i18n = inject(I18n);

  private readonly surface = viewChild.required<ElementRef<HTMLElement>>('surface');
  private readonly picture = viewChild.required<ElementRef<HTMLImageElement>>('picture');

  private token: number | null = null;
  private pictureUrl: string | null = null;
  private submitting = false;

  private readonly imageSize = signal<Size>({ width: 0, height: 0 });
  private readonly viewSize = signal<Size>({ width: 0, height: 0 });
  private readonly anchor = signal<Point | null>(null);
  private readonly cursor = signal<Point | null>(null);

  /** The selection in image pixels, while dragging. */
  private readonly selection = computed<ImageRect | null>(() => {
    const anchor = this.anchor();
    const cursor = this.cursor();
    if (!anchor || !cursor) {
      return null;
    }
    return selectionToImageRect(anchor, cursor, this.viewSize(), this.imageSize());
  });

  /** The selection snapped to the pixel grid, in CSS pixels. */
  protected readonly box = computed<ImageRect | null>(() => {
    const selection = this.selection();
    return selection ? imageRectToView(selection, this.viewSize(), this.imageSize()) : null;
  });

  protected readonly sizeText = computed(() => {
    const selection = this.selection();
    return selection ? `${selection.width} × ${selection.height}` : '';
  });

  /** Size label below the selection, moved inside when there is no room. */
  protected readonly label = computed<Point>(() => {
    const box = this.box();
    const view = this.viewSize();
    if (!box) {
      return { x: 0, y: 0 };
    }
    const below = box.y + box.height + 8;
    const y = below + 28 <= view.height ? below : Math.max(box.y + box.height - 34, 6);
    const x = Math.min(Math.max(box.x, 6), Math.max(view.width - 120, 6));
    return { x, y };
  });

  constructor() {
    afterNextRender(() => void this.connect());
  }

  private async connect(): Promise<void> {
    await this.backend.onOverlayBegin((token) => void this.begin(token));
    await this.backend.onOverlayEnd(() => this.end());
    // A selection may have started before this window finished loading.
    const running = await this.backend.overlayState();
    if (running !== null) {
      void this.begin(running);
    }
  }

  /** Loads the frozen picture, then asks to be shown. */
  private async begin(token: number): Promise<void> {
    if (this.token === token) {
      return;
    }
    this.token = token;
    this.submitting = false;
    this.clearSelection();

    const picture = this.picture().nativeElement;
    try {
      const blob = await this.backend.overlayImage();
      if (this.token !== token) {
        return;
      }
      this.releasePicture();
      this.pictureUrl = URL.createObjectURL(blob);
      picture.src = this.pictureUrl;
      await picture.decode();
      this.imageSize.set({ width: picture.naturalWidth, height: picture.naturalHeight });
    } catch (cause) {
      console.error('overlay picture failed to load', toAppError(cause));
    }
    if (this.token === token) {
      await this.backend.overlayReady(token);
    }
  }

  private end(): void {
    this.token = null;
    this.submitting = false;
    this.clearSelection();
    this.picture().nativeElement.removeAttribute('src');
    this.releasePicture();
    this.imageSize.set({ width: 0, height: 0 });
  }

  private releasePicture(): void {
    if (this.pictureUrl) {
      URL.revokeObjectURL(this.pictureUrl);
      this.pictureUrl = null;
    }
  }

  protected clearSelection(): void {
    this.anchor.set(null);
    this.cursor.set(null);
  }

  private pointerPosition(event: PointerEvent): Point {
    const bounds = this.surface().nativeElement.getBoundingClientRect();
    this.viewSize.set({ width: bounds.width, height: bounds.height });
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0 || this.submitting || this.imageSize().width === 0) {
      return;
    }
    event.preventDefault();
    this.surface().nativeElement.setPointerCapture?.(event.pointerId);
    const position = this.pointerPosition(event);
    this.anchor.set(position);
    this.cursor.set(position);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (this.anchor() && !this.submitting) {
      this.cursor.set(this.pointerPosition(event));
    }
  }

  protected onPointerUp(event: PointerEvent): void {
    if (!this.anchor() || this.submitting) {
      return;
    }
    this.cursor.set(this.pointerPosition(event));
    const selection = this.selection();
    if (!selection || !isUsableSelection(selection) || this.token === null) {
      // A click or a sliver: stay in selection mode and let the user retry.
      this.clearSelection();
      return;
    }
    void this.submit(this.token, selection);
  }

  private async submit(token: number, selection: ImageRect): Promise<void> {
    this.submitting = true;
    try {
      await this.backend.overlayFinish(token, selection);
    } catch (cause) {
      console.warn('selection rejected', toAppError(cause));
      this.submitting = false;
      this.clearSelection();
    }
  }

  protected onContextMenu(event: Event): void {
    event.preventDefault();
    this.cancel();
  }

  protected cancel(): void {
    this.clearSelection();
    void this.backend.overlayCancel();
  }
}
