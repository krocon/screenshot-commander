import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';

import { ShotInfo } from '../../core/backend/backend';
import { I18n } from '../../core/i18n/messages';
import {
  Annotation,
  ArrowAnnotation,
  CrossAnnotation,
  HighlightAnnotation,
  LineAnnotation,
  PenAnnotation,
  TextAnnotation,
  newAnnotationId,
  translate,
} from '../models/annotation';
import {
  CORNER_HANDLES,
  Point,
  RESIZE_HANDLES,
  Rect,
  ResizeHandle,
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
} from '../models/geometry';
import { haloColor } from '../models/palette';
import {
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  TEXT_FONT_FAMILY,
  TEXT_FONT_WEIGHT,
  TEXT_LINE_HEIGHT,
  TextLayout,
  layoutText,
  textHaloWidth,
} from '../models/text-layout';
import { arrowHaloWidth, penHaloWidth, strokeHaloWidth } from '../services/annotation-renderer';
import { EditorDocument } from '../services/editor-document';
import { ARROW_WIDTH, EditorUi } from '../services/editor-ui';
import { TextMeasurer } from '../services/text-measurer';

type HandleId = ResizeHandle | 'start' | 'end';

interface HandleView {
  readonly id: HandleId;
  readonly x: number;
  readonly y: number;
  readonly cursor: string;
}

/** What a pointer drag does; one implementation per kind of interaction. */
interface DragBehaviour {
  update(point: Point, event: PointerEvent): void;
  /** The pointer was released after a real drag. */
  finish(): void;
  /** The pointer was released without moving. */
  click?(): void;
}

interface ActiveDrag {
  readonly pointerId: number;
  readonly originX: number;
  readonly originY: number;
  readonly behaviour: DragBehaviour;
  moved: boolean;
}

/** Space around the screenshot inside the viewport (matches the CSS). */
const VIEWPORT_PADDING = 24;
/** Pointer travel in CSS pixels before a press counts as a drag. */
const DRAG_THRESHOLD = 3;
/** Smallest objects that can be drawn, in CSS pixels. */
const MIN_ARROW_LENGTH = 8;
const MIN_HIGHLIGHT_SIDE = 3;
const MIN_PEN_LENGTH = 4;
const MIN_CROSS_SIDE = 4;
const MIN_LINE_LENGTH = 8;
/** Distance between recorded points of a freehand line, in CSS pixels. */
const PEN_POINT_SPACING = 2;

const RESIZE_CURSORS: Readonly<Record<ResizeHandle, string>> = {
  nw: 'nwse-resize',
  se: 'nwse-resize',
  ne: 'nesw-resize',
  sw: 'nesw-resize',
  n: 'ns-resize',
  s: 'ns-resize',
  e: 'ew-resize',
  w: 'ew-resize',
};

/**
 * The working area: the screenshot with the annotations as an SVG layer on
 * top. All pointer interaction happens here, as one small state machine:
 * a press starts at most one drag behaviour, a release ends it.
 */
@Component({
  selector: 'app-annotation-stage',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div #viewport class="viewport">
      <div
        #stage
        class="stage"
        [style.width.px]="displayWidth()"
        [style.height.px]="displayHeight()"
      >
        <img class="shot" [src]="imageUrl()" alt="" draggable="false" />
        <svg
          class="layer"
          [attr.viewBox]="viewBox()"
          [attr.data-tool]="ui.tool()"
          (pointerdown)="onPointerDown($event)"
          (pointermove)="onPointerMove($event)"
          (pointerup)="onPointerUp($event)"
          (pointercancel)="cancelDrag()"
          (dblclick)="onDoubleClick($event)"
        >
          @for (item of doc.painted(); track item.id) {
            @switch (item.type) {
              @case ('highlight') {
                <rect
                  class="annotation"
                  data-type="highlight"
                  pointer-events="all"
                  [class.inert]="!interactive(item)"
                  [attr.data-id]="item.id"
                  [attr.x]="item.x"
                  [attr.y]="item.y"
                  [attr.width]="item.width"
                  [attr.height]="item.height"
                  [attr.rx]="radius(item)"
                  [attr.fill]="item.color"
                  [attr.fill-opacity]="item.opacity"
                />
              }
              @case ('arrow') {
                <g
                  class="annotation"
                  data-type="arrow"
                  pointer-events="all"
                  [class.inert]="!interactive(item)"
                  [attr.data-id]="item.id"
                >
                  <path
                    fill="none"
                    stroke-linejoin="round"
                    [attr.d]="path(item)"
                    [attr.stroke]="halo(item.color)"
                    [attr.stroke-width]="arrowHalo(item)"
                  />
                  <path [attr.d]="path(item)" [attr.fill]="item.color" />
                  <line
                    stroke="transparent"
                    stroke-linecap="round"
                    [attr.x1]="item.x1"
                    [attr.y1]="item.y1"
                    [attr.x2]="item.x2"
                    [attr.y2]="item.y2"
                    [attr.stroke-width]="hitWidth(item)"
                  />
                </g>
              }
              @case ('pen') {
                @let line = pathOf(item);
                <g
                  class="annotation"
                  data-type="pen"
                  pointer-events="none"
                  [class.inert]="!interactive(item)"
                >
                  <path
                    fill="none"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    [attr.d]="line"
                    [attr.stroke]="halo(item.color)"
                    [attr.stroke-width]="penHalo(item)"
                  />
                  <path
                    fill="none"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    [attr.d]="line"
                    [attr.stroke]="item.color"
                    [attr.stroke-width]="item.strokeWidth"
                  />
                  <!-- Only the line itself can be grabbed, not the area it encloses. -->
                  <path
                    fill="none"
                    stroke="transparent"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    pointer-events="stroke"
                    [attr.data-id]="item.id"
                    [attr.d]="line"
                    [attr.stroke-width]="grabWidth(item.strokeWidth)"
                  />
                </g>
              }
              @case ('cross') {
                @let shape = crossPathOf(item);
                <g
                  class="annotation"
                  data-type="cross"
                  pointer-events="none"
                  [class.inert]="!interactive(item)"
                >
                  <path
                    fill="none"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    [attr.d]="shape"
                    [attr.stroke]="halo(item.color)"
                    [attr.stroke-width]="strokeHalo(item.strokeWidth)"
                  />
                  <path
                    fill="none"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    [attr.d]="shape"
                    [attr.stroke]="item.color"
                    [attr.stroke-width]="item.strokeWidth"
                  />
                  <path
                    fill="none"
                    stroke="transparent"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    pointer-events="stroke"
                    [attr.data-id]="item.id"
                    [attr.d]="shape"
                    [attr.stroke-width]="grabWidth(item.strokeWidth)"
                  />
                </g>
              }
              @case ('line') {
                @let shape = linePathOf(item);
                <g
                  class="annotation"
                  data-type="line"
                  pointer-events="none"
                  [class.inert]="!interactive(item)"
                >
                  <path
                    fill="none"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    [attr.d]="shape"
                    [attr.stroke]="halo(item.color)"
                    [attr.stroke-width]="strokeHalo(item.strokeWidth)"
                  />
                  <path
                    fill="none"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    [attr.d]="shape"
                    [attr.stroke]="item.color"
                    [attr.stroke-width]="item.strokeWidth"
                  />
                  <path
                    fill="none"
                    stroke="transparent"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    pointer-events="stroke"
                    [attr.data-id]="item.id"
                    [attr.d]="shape"
                    [attr.stroke-width]="grabWidth(item.strokeWidth)"
                  />
                </g>
              }
              @case ('text') {
                @let box = textBox(item);
                @let lines = layoutOf(item).lines;
                <g
                  class="annotation"
                  data-type="text"
                  pointer-events="all"
                  [class.inert]="!interactive(item)"
                  [attr.data-id]="item.id"
                >
                  <rect
                    fill="transparent"
                    [attr.x]="box.x"
                    [attr.y]="box.y"
                    [attr.width]="box.width"
                    [attr.height]="box.height"
                  />
                  <text
                    class="glyphs"
                    xml:space="preserve"
                    fill="none"
                    stroke-linejoin="round"
                    [attr.font-family]="fontFamily"
                    [attr.font-size]="item.fontSize"
                    [attr.font-weight]="item.fontWeight"
                    [attr.stroke]="halo(item.color)"
                    [attr.stroke-width]="textHalo(item)"
                  >
                    @for (line of lines; track $index) {
                      <tspan
                        [attr.x]="line.x"
                        [attr.y]="line.baseline"
                        [textContent]="line.text"
                      ></tspan>
                    }
                  </text>
                  <text
                    class="glyphs"
                    xml:space="preserve"
                    [attr.font-family]="fontFamily"
                    [attr.font-size]="item.fontSize"
                    [attr.font-weight]="item.fontWeight"
                    [attr.fill]="item.color"
                  >
                    @for (line of lines; track $index) {
                      <tspan
                        [attr.x]="line.x"
                        [attr.y]="line.baseline"
                        [textContent]="line.text"
                      ></tspan>
                    }
                  </text>
                </g>
              }
            }
          }

          <!-- Editor chrome: never part of the document, never exported. -->
          @if (outline(); as frame) {
            <g class="chrome" pointer-events="none">
              <rect
                class="frame-back"
                fill="none"
                [attr.x]="frame.x"
                [attr.y]="frame.y"
                [attr.width]="frame.width"
                [attr.height]="frame.height"
                [attr.stroke-width]="unit() * 2.5"
              />
              <rect
                class="frame"
                fill="none"
                [attr.x]="frame.x"
                [attr.y]="frame.y"
                [attr.width]="frame.width"
                [attr.height]="frame.height"
                [attr.stroke-width]="unit() * 1.25"
                [attr.stroke-dasharray]="ui.editing() ? unit() * 4 + ' ' + unit() * 3 : null"
              />
            </g>
          }
          @for (handle of handles(); track handle.id) {
            <g class="handle" [attr.data-handle]="handle.id" [style.cursor]="handle.cursor">
              <circle
                fill="transparent"
                [attr.cx]="handle.x"
                [attr.cy]="handle.y"
                [attr.r]="unit() * 11"
              />
              <circle
                class="dot"
                [attr.cx]="handle.x"
                [attr.cy]="handle.y"
                [attr.r]="unit() * 4.5"
                [attr.stroke-width]="unit() * 1.5"
              />
            </g>
          }
        </svg>

        <!-- Scaled like the SVG, so the typing field uses image pixels too. -->
        <div
          class="fields"
          [style.width.px]="shot().width"
          [style.height.px]="shot().height"
          [style.transform]="'scale(' + zoom() + ')'"
        >
          @if (field(); as active) {
            <textarea
              #input
              class="field"
              wrap="off"
              spellcheck="false"
              autocomplete="off"
              autocapitalize="off"
              [attr.aria-label]="i18n.t().toolText"
              [value]="active.initialText"
              [style.left.px]="active.x"
              [style.top.px]="active.y"
              [style.width.px]="active.width"
              [style.height.px]="active.height"
              [style.font-family]="fontFamily"
              [style.font-size.px]="active.fontSize"
              [style.font-weight]="active.fontWeight"
              [style.line-height.px]="active.lineHeight"
              [style.caret-color]="active.color"
              (input)="onFieldInput($event)"
              (keydown)="onFieldKeydown($event)"
              (blur)="commitText()"
            ></textarea>
          }
        </div>
      </div>
    </div>
  `,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      display: block;
    }
    .viewport {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      padding: 24px;
      overflow: hidden;
      background: var(--canvas);
    }
    .stage {
      position: relative;
      flex: none;
      background: #fff;
      box-shadow:
        0 0 0 1px var(--line),
        0 8px 30px rgb(0 0 0 / 0.2);
    }
    .shot,
    .layer {
      position: absolute;
      inset: 0;
      display: block;
      width: 100%;
      height: 100%;
    }
    .shot {
      pointer-events: none;
    }
    .layer {
      overflow: hidden;
      touch-action: none;
      cursor: crosshair;
    }
    .layer[data-tool='select'] {
      cursor: default;
    }
    .layer[data-tool='text'] {
      cursor: text;
    }
    .annotation {
      cursor: move;
    }
    .annotation.inert {
      cursor: inherit;
    }
    .layer[data-tool='text'] .annotation[data-type='text'] {
      cursor: text;
    }
    .glyphs {
      white-space: pre;
    }
    .frame-back {
      stroke: #fff;
      opacity: 0.85;
    }
    .frame {
      stroke: var(--guide);
    }
    .dot {
      fill: #fff;
      stroke: var(--guide);
      pointer-events: none;
    }
    .fields {
      position: absolute;
      top: 0;
      left: 0;
      transform-origin: 0 0;
      pointer-events: none;
    }
    /* Only caret and selection of the field are visible; the letters are
       drawn by the SVG text underneath, exactly as they will be exported. */
    .field {
      position: absolute;
      margin: 0;
      padding: 0;
      border: 0;
      outline: 0;
      border-radius: 0;
      resize: none;
      overflow: hidden;
      background: transparent;
      color: transparent;
      white-space: pre;
      pointer-events: auto;
      user-select: text;
      -webkit-user-select: text;
      cursor: text;
    }
    .field::selection {
      background: rgb(29 99 220 / 0.32);
      color: transparent;
    }
  `,
})
export class AnnotationStage {
  readonly shot = input.required<ShotInfo>();
  readonly imageUrl = input.required<string>();

  protected readonly doc = inject(EditorDocument);
  protected readonly ui = inject(EditorUi);
  protected readonly i18n = inject(I18n);
  private readonly measurer = inject(TextMeasurer);

  private readonly viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');
  private readonly input = viewChild<ElementRef<HTMLTextAreaElement>>('input');

  protected readonly fontFamily = TEXT_FONT_FAMILY;

  /** Room for the screenshot, in CSS pixels. */
  private readonly available = signal({ width: 0, height: 0 });
  private drag: ActiveDrag | null = null;

  /**
   * CSS pixels per image pixel. At most the natural size (one image pixel
   * per device pixel); smaller when the screenshot does not fit.
   */
  protected readonly zoom = computed(() => {
    const shot = this.shot();
    const natural = 1 / (shot.scaleFactor > 0 ? shot.scaleFactor : 1);
    const { width, height } = this.available();
    if (width <= 0 || height <= 0 || shot.width <= 0 || shot.height <= 0) {
      return natural;
    }
    return Math.min(natural, width / shot.width, height / shot.height);
  });

  /** Image pixels per CSS pixel: keeps handles the same size at any zoom. */
  protected readonly unit = computed(() => 1 / this.zoom());

  protected readonly displayWidth = computed(() => this.shot().width * this.zoom());
  protected readonly displayHeight = computed(() => this.shot().height * this.zoom());
  protected readonly viewBox = computed(() => `0 0 ${this.shot().width} ${this.shot().height}`);

  private readonly layouts = computed(() => {
    const layouts = new Map<string, TextLayout>();
    for (const annotation of this.doc.annotations()) {
      if (annotation.type === 'text') {
        layouts.set(annotation.id, layoutText(annotation, this.measurer));
      }
    }
    return layouts;
  });

  protected readonly selected = computed(() => this.doc.get(this.ui.selectedId()) ?? null);

  /** Frame around the selected highlight, cross, pen or text. */
  protected readonly outline = computed<Rect | null>(() => {
    const selected = this.selected();
    switch (selected?.type) {
      case 'highlight':
      case 'cross':
        return selected;
      case 'text':
        return expandRect(this.textBox(selected), this.unit() * 4);
      case 'pen':
        return expandRect(
          boundsOfPoints(selected.points),
          selected.strokeWidth / 2 + this.unit() * 4,
        );
      default:
        return null;
    }
  });

  protected readonly handles = computed<HandleView[]>(() => {
    const selected = this.selected();
    if (!selected || this.ui.editing()) {
      return [];
    }
    switch (selected.type) {
      case 'arrow':
      case 'line':
        return [
          { id: 'start', x: selected.x1, y: selected.y1, cursor: 'move' },
          { id: 'end', x: selected.x2, y: selected.y2, cursor: 'move' },
        ];
      case 'highlight':
      case 'cross':
        return RESIZE_HANDLES.map((id) => ({
          id,
          ...handlePoint(selected, id),
          cursor: RESIZE_CURSORS[id],
        }));
      case 'text': {
        const frame = expandRect(this.textBox(selected), this.unit() * 4);
        return CORNER_HANDLES.map((id) => ({
          id,
          ...handlePoint(frame, id),
          cursor: RESIZE_CURSORS[id],
        }));
      }
      case 'pen':
        // A freehand line is moved as a whole; it has no handles.
        return [];
    }
  });

  /** Geometry of the typing field while a text is being edited. */
  protected readonly field = computed(() => {
    const editing = this.ui.editing();
    const annotation = editing ? this.doc.get(editing.id) : undefined;
    if (!editing || annotation?.type !== 'text') {
      return null;
    }
    const layout = this.layoutOf(annotation);
    return {
      initialText: editing.initialText,
      x: annotation.x,
      y: annotation.y,
      // Room to keep typing; the field has no visible edge.
      width: layout.width + annotation.fontSize * 3,
      height: layout.height,
      fontSize: annotation.fontSize,
      fontWeight: annotation.fontWeight,
      lineHeight: layout.lineHeight,
      color: annotation.color,
    };
  });

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const viewport = this.viewport().nativeElement;
      const measure = () =>
        this.available.set({
          width: viewport.clientWidth - 2 * VIEWPORT_PADDING,
          height: viewport.clientHeight - 2 * VIEWPORT_PADDING,
        });
      measure();
      if (typeof ResizeObserver !== 'undefined') {
        const observer = new ResizeObserver(measure);
        observer.observe(viewport);
        destroyRef.onDestroy(() => observer.disconnect());
      }
    });

    // Put the caret into a typing field as soon as it exists.
    effect(() => {
      const input = this.input()?.nativeElement;
      if (input) {
        input.focus({ preventScroll: true });
        input.setSelectionRange(input.value.length, input.value.length);
      }
    });
  }

  // --- Template helpers -----------------------------------------------------

  protected layoutOf(text: TextAnnotation): TextLayout {
    return this.layouts().get(text.id) ?? layoutText(text, this.measurer);
  }

  /** Clickable box of a text; an empty text still has a caret-sized box. */
  protected textBox(text: TextAnnotation): Rect {
    const layout = this.layoutOf(text);
    return {
      x: text.x,
      y: text.y,
      width: Math.max(layout.width, text.fontSize * 0.5),
      height: layout.height,
    };
  }

  protected path(arrow: ArrowAnnotation): string {
    return arrowPath(arrow);
  }

  protected radius(highlight: HighlightAnnotation): number {
    return highlightRadius(highlight, this.shot().scaleFactor);
  }

  protected halo(color: string): string {
    return haloColor(color);
  }

  protected arrowHalo(arrow: ArrowAnnotation): number {
    return arrowHaloWidth(arrow);
  }

  protected textHalo(text: TextAnnotation): number {
    return textHaloWidth(text.fontSize);
  }

  /** Lines are thin: give them a comfortably wide grab area. */
  protected hitWidth(arrow: ArrowAnnotation): number {
    return this.grabWidth(arrow.strokeWidth);
  }

  protected grabWidth(strokeWidth: number): number {
    return Math.max(strokeWidth, this.unit() * 16);
  }

  protected pathOf(pen: PenAnnotation): string {
    return penPath(pen.points);
  }

  protected penHalo(pen: PenAnnotation): number {
    return penHaloWidth(pen);
  }

  protected crossPathOf(cross: CrossAnnotation): string {
    return crossPath(cross);
  }

  protected linePathOf(line: LineAnnotation): string {
    return linePath(line);
  }

  protected strokeHalo(strokeWidth: number): number {
    return strokeHaloWidth(strokeWidth);
  }

  /**
   * Which objects react to the pointer. With a drawing tool only the selected
   * object does, so existing objects never block drawing a new one on top;
   * the text tool additionally lets every text be clicked for editing.
   */
  protected interactive(annotation: Annotation): boolean {
    if (this.ui.editing()) {
      return false;
    }
    const tool = this.ui.tool();
    if (tool === 'select' || annotation.id === this.ui.selectedId()) {
      return true;
    }
    return tool === 'text' && annotation.type === 'text';
  }

  // --- Pointer handling -----------------------------------------------------

  private imagePoint(event: PointerEvent | MouseEvent): Point {
    const bounds = this.stage().nativeElement.getBoundingClientRect();
    const zoom = this.zoom();
    return { x: (event.clientX - bounds.left) / zoom, y: (event.clientY - bounds.top) / zoom };
  }

  /**
   * The front-most annotation under the pointer that reacts to it right now.
   * Decided from the current state, not from what happens to be rendered, so
   * a tool switch counts immediately; objects that do not react are looked
   * through to whatever lies beneath.
   */
  private annotationAt(event: MouseEvent): Annotation | undefined {
    const stack =
      typeof document.elementsFromPoint === 'function'
        ? document.elementsFromPoint(event.clientX, event.clientY)
        : [];
    const candidates = stack.length > 0 ? stack : [event.target];
    for (const candidate of candidates) {
      const element = candidate instanceof Element ? candidate.closest('[data-id]') : null;
      const annotation = this.doc.get(element?.getAttribute('data-id') ?? null);
      if (annotation && this.interactive(annotation)) {
        return annotation;
      }
    }
    return undefined;
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0 || this.drag) {
      return;
    }
    if (this.ui.editing()) {
      // A click outside the typing field only ends the edit.
      this.commitText();
      return;
    }

    const point = this.imagePoint(event);
    const handle =
      event.target instanceof Element
        ? (event.target.closest('[data-handle]')?.getAttribute('data-handle') as HandleId | null)
        : null;
    const selected = this.selected();
    if (handle && selected) {
      this.beginDrag(event, this.handleDrag(selected, handle, point));
      return;
    }

    const hit = this.annotationAt(event);
    const tool = this.ui.tool();
    if (hit) {
      this.ui.selectedId.set(hit.id);
      const editOnClick = hit.type === 'text' && tool === 'text';
      this.beginDrag(
        event,
        this.moveDrag(hit, point, editOnClick ? () => this.editText(hit) : undefined),
      );
      return;
    }

    this.ui.selectedId.set(null);
    switch (tool) {
      case 'text':
        this.createText(point);
        break;
      case 'highlight':
        this.beginDrag(event, this.drawHighlight(point));
        break;
      case 'arrow':
        this.beginDrag(event, this.drawArrow(point));
        break;
      case 'pen':
        this.beginDrag(event, this.drawPen(point));
        break;
      case 'cross':
        this.beginDrag(event, this.drawCross(point));
        break;
      case 'line':
        this.beginDrag(event, this.drawLine(point));
        break;
      case 'select':
        break;
    }
  }

  private beginDrag(event: PointerEvent, behaviour: DragBehaviour): void {
    this.drag = {
      pointerId: event.pointerId,
      originX: event.clientX,
      originY: event.clientY,
      behaviour,
      moved: false,
    };
    this.doc.beginGesture();
    try {
      (event.currentTarget as Element | null)?.setPointerCapture?.(event.pointerId);
    } catch {
      // Capture is a convenience; dragging still works inside the layer.
    }
  }

  protected onPointerMove(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointerId) {
      return;
    }
    if (!drag.moved) {
      const travelled = Math.hypot(event.clientX - drag.originX, event.clientY - drag.originY);
      if (travelled < DRAG_THRESHOLD) {
        return;
      }
      drag.moved = true;
    }
    drag.behaviour.update(this.imagePoint(event), event);
  }

  protected onPointerUp(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointerId) {
      return;
    }
    this.drag = null;
    if (drag.moved) {
      drag.behaviour.update(this.imagePoint(event), event);
      drag.behaviour.finish();
    } else {
      this.doc.cancelGesture();
      drag.behaviour.click?.();
    }
  }

  /** Aborts a running drag. Returns whether there was one. */
  cancelDrag(): boolean {
    if (!this.drag) {
      return false;
    }
    this.drag = null;
    this.doc.cancelGesture();
    return true;
  }

  protected onDoubleClick(event: MouseEvent): void {
    const hit = this.annotationAt(event);
    if (hit?.type === 'text') {
      this.editText(hit);
    }
  }

  // --- Drag behaviours ------------------------------------------------------

  private moveDrag(original: Annotation, start: Point, click?: () => void): DragBehaviour {
    return {
      update: (point) =>
        this.doc.preview(translate(original, point.x - start.x, point.y - start.y)),
      finish: () => this.doc.commitGesture('move'),
      click,
    };
  }

  private handleDrag(selected: Annotation, handle: HandleId, start: Point): DragBehaviour {
    switch (selected.type) {
      case 'arrow':
        return this.arrowEndDrag(selected, handle === 'start' ? 'start' : 'end');
      case 'line':
        return this.lineEndDrag(selected, handle === 'start' ? 'start' : 'end');
      case 'highlight':
      case 'cross': {
        const minimum =
          this.unit() * (selected.type === 'cross' ? MIN_CROSS_SIDE : MIN_HIGHLIGHT_SIDE);
        return {
          update: (point) =>
            this.doc.preview({
              ...selected,
              ...resizeRect(selected, handle as ResizeHandle, point, minimum),
            }),
          finish: () => this.doc.commitGesture('resize'),
        };
      }
      case 'text':
        return this.textScaleDrag(selected, handle as ResizeHandle, start);
      case 'pen':
        return this.moveDrag(selected, start);
    }
  }

  private arrowEndDrag(arrow: ArrowAnnotation, end: 'start' | 'end'): DragBehaviour {
    const fixed: Point =
      end === 'start' ? { x: arrow.x2, y: arrow.y2 } : { x: arrow.x1, y: arrow.y1 };
    return {
      update: (point, event) => {
        const moved = event.shiftKey ? snapToAngle(fixed, point) : point;
        this.doc.preview(
          end === 'start'
            ? { ...arrow, x1: moved.x, y1: moved.y }
            : { ...arrow, x2: moved.x, y2: moved.y },
        );
      },
      finish: () => this.doc.commitGesture('reshape'),
    };
  }

  private lineEndDrag(line: LineAnnotation, end: 'start' | 'end'): DragBehaviour {
    const fixed: Point = end === 'start' ? { x: line.x2, y: line.y2 } : { x: line.x1, y: line.y1 };
    return {
      update: (point) => {
        const moved = snapOrthogonal(fixed, point);
        this.doc.preview(
          end === 'start'
            ? { ...line, x1: moved.x, y1: moved.y }
            : { ...line, x2: moved.x, y2: moved.y },
        );
      },
      finish: () => this.doc.commitGesture('reshape'),
    };
  }

  /** Dragging a corner of a text scales its font; the opposite corner stays put. */
  private textScaleDrag(text: TextAnnotation, handle: ResizeHandle, start: Point): DragBehaviour {
    const anchorSide = oppositeHandle(handle);
    const anchor = handlePoint(this.textBox(text), anchorSide);
    const reference = Math.max(distance(anchor, start), 1);
    const scale = this.shot().scaleFactor;
    return {
      update: (point) => {
        const wanted = (text.fontSize * distance(anchor, point)) / reference;
        const fontSize = Math.round(
          Math.min(Math.max(wanted, MIN_FONT_SIZE * scale), MAX_FONT_SIZE * scale),
        );
        const resized = { ...text, fontSize };
        const layout = layoutText(resized, this.measurer);
        const width = Math.max(layout.width, fontSize * 0.5);
        this.doc.preview({
          ...resized,
          x: anchorSide.includes('w') ? anchor.x : anchor.x - width,
          y: anchorSide.includes('n') ? anchor.y : anchor.y - layout.height,
        });
      },
      finish: () => this.doc.commitGesture('resize'),
    };
  }

  private drawArrow(start: Point): DragBehaviour {
    const shot = this.shot();
    const origin = clampPoint(start, shot.width, shot.height);
    const base = {
      id: newAnnotationId(),
      type: 'arrow',
      color: this.ui.colors().arrow,
      strokeWidth: ARROW_WIDTH * shot.scaleFactor,
      x1: origin.x,
      y1: origin.y,
    } as const;
    let tip = origin;
    return {
      update: (point, event) => {
        const target = event.shiftKey ? snapToAngle(origin, point) : point;
        tip = clampPoint(target, shot.width, shot.height);
        this.doc.preview({ ...base, x2: tip.x, y2: tip.y });
      },
      finish: () => {
        if (distance(origin, tip) < this.unit() * MIN_ARROW_LENGTH) {
          this.doc.cancelGesture();
        } else if (this.doc.commitGesture('add-arrow')) {
          this.ui.selectedId.set(base.id);
        }
      },
    };
  }

  /**
   * Freehand line: records the pointer trail. The finished line is not
   * selected, so the next stroke can start right next to it or cross it.
   */
  private drawPen(start: Point): DragBehaviour {
    const shot = this.shot();
    const origin = clampPoint(start, shot.width, shot.height);
    const base = {
      id: newAnnotationId(),
      type: 'pen',
      color: this.ui.colors().pen,
      strokeWidth: this.ui.penWidth() * shot.scaleFactor,
    } as const;
    let points: Point[] = [origin];
    return {
      update: (point) => {
        const next = clampPoint(point, shot.width, shot.height);
        if (distance(points[points.length - 1], next) < this.unit() * PEN_POINT_SPACING) {
          return;
        }
        points = [...points, next];
        this.doc.preview({ ...base, points });
      },
      finish: () => {
        if (polylineLength(points) < this.unit() * MIN_PEN_LENGTH) {
          this.doc.cancelGesture();
        } else {
          this.doc.commitGesture('add-pen');
        }
      },
    };
  }

  /** A thin diagonal cross spanning the dragged rectangle (Shift for a square). */
  private drawCross(start: Point): DragBehaviour {
    const shot = this.shot();
    const origin = clampPoint(start, shot.width, shot.height);
    const base = {
      id: newAnnotationId(),
      type: 'cross',
      color: this.ui.colors().cross,
      strokeWidth: this.ui.crossWidth() * shot.scaleFactor,
    } as const;
    let rect: Rect = { x: origin.x, y: origin.y, width: 0, height: 0 };
    return {
      update: (point, event) => {
        const clamped = clampPoint(point, shot.width, shot.height);
        rect = event.shiftKey
          ? squareRectFromPoints(origin, clamped, shot.width, shot.height)
          : rectFromPoints(origin, clamped);
        this.doc.preview({ ...base, ...rect });
      },
      finish: () => {
        const minimum = this.unit() * MIN_CROSS_SIDE;
        if (rect.width < minimum || rect.height < minimum) {
          this.doc.cancelGesture();
        } else if (this.doc.commitGesture('add-cross')) {
          this.ui.selectedId.set(base.id);
        }
      },
    };
  }

  /** A straight line always snapped to 90° (horizontal or vertical). */
  private drawLine(start: Point): DragBehaviour {
    const shot = this.shot();
    const origin = clampPoint(start, shot.width, shot.height);
    const base = {
      id: newAnnotationId(),
      type: 'line',
      color: this.ui.colors().line,
      strokeWidth: this.ui.lineWidth() * shot.scaleFactor,
      x1: origin.x,
      y1: origin.y,
    } as const;
    let end = origin;
    return {
      update: (point) => {
        end = snapOrthogonal(origin, clampPoint(point, shot.width, shot.height));
        this.doc.preview({ ...base, x2: end.x, y2: end.y });
      },
      finish: () => {
        if (distance(origin, end) < this.unit() * MIN_LINE_LENGTH) {
          this.doc.cancelGesture();
        } else if (this.doc.commitGesture('add-line')) {
          this.ui.selectedId.set(base.id);
        }
      },
    };
  }

  private drawHighlight(start: Point): DragBehaviour {
    const shot = this.shot();
    const origin = clampPoint(start, shot.width, shot.height);
    const base = {
      id: newAnnotationId(),
      type: 'highlight',
      color: this.ui.colors().highlight,
      opacity: this.ui.highlightOpacity(),
    } as const;
    let rect: Rect = { x: origin.x, y: origin.y, width: 0, height: 0 };
    return {
      update: (point) => {
        rect = rectFromPoints(origin, clampPoint(point, shot.width, shot.height));
        this.doc.preview({ ...base, ...rect });
      },
      finish: () => {
        const minimum = this.unit() * MIN_HIGHLIGHT_SIDE;
        if (rect.width < minimum || rect.height < minimum) {
          this.doc.cancelGesture();
        } else if (this.doc.commitGesture('add-highlight')) {
          this.ui.selectedId.set(base.id);
        }
      },
    };
  }

  // --- Text editing ---------------------------------------------------------

  /** Places an empty text at `point` (vertically centred on it) and starts typing. */
  private createText(point: Point): void {
    const shot = this.shot();
    const position = clampPoint(point, shot.width, shot.height);
    const fontSize = Math.round(this.ui.fontSize() * shot.scaleFactor);
    const text: TextAnnotation = {
      id: newAnnotationId(),
      type: 'text',
      color: this.ui.colors().text,
      x: Math.round(position.x),
      y: Math.round(position.y - (fontSize * TEXT_LINE_HEIGHT) / 2),
      text: '',
      fontSize,
      fontWeight: TEXT_FONT_WEIGHT,
    };
    this.doc.beginGesture();
    this.doc.preview(text);
    this.ui.selectedId.set(text.id);
    this.ui.editing.set({ id: text.id, isNew: true, initialText: '' });
  }

  private editText(text: TextAnnotation): void {
    this.doc.beginGesture();
    this.ui.selectedId.set(text.id);
    this.ui.editing.set({ id: text.id, isNew: false, initialText: text.text });
  }

  protected onFieldInput(event: Event): void {
    const editing = this.ui.editing();
    const current = editing ? this.doc.get(editing.id) : undefined;
    if (current?.type === 'text') {
      this.doc.preview({ ...current, text: (event.target as HTMLTextAreaElement).value });
    }
  }

  protected onFieldKeydown(event: KeyboardEvent): void {
    // Keys typed into the field must never reach the editor's shortcuts
    // (Delete would remove the object, letters would switch tools).
    event.stopPropagation();
    const finish =
      event.key === 'Escape' || (event.key === 'Enter' && (event.metaKey || event.ctrlKey));
    if (finish) {
      event.preventDefault();
      this.commitText();
    }
    // A plain Enter falls through and inserts a line break.
  }

  /**
   * Ends text editing and records the result as one undoable step. A text
   * left empty is dropped (new) or deleted (existing). Safe to call anytime.
   */
  commitText(): void {
    const editing = this.ui.editing();
    if (!editing) {
      return;
    }
    this.ui.editing.set(null);

    const current = this.doc.get(editing.id);
    const text = current?.type === 'text' ? current.text.replace(/\s+$/, '') : '';
    if (current?.type !== 'text' || text.length === 0) {
      if (editing.isNew) {
        this.doc.cancelGesture();
      } else {
        this.doc.previewRemove(editing.id);
        this.doc.commitGesture('delete');
      }
      this.ui.selectedId.set(null);
      return;
    }
    this.doc.preview({ ...current, text });
    this.doc.commitGesture(editing.isNew ? 'add-text' : 'edit-text');
  }
}
