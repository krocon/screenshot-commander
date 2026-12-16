import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

interface IconShape {
  readonly d: string;
  /** Lets a shape be drawn upright and placed at an angle. */
  readonly transform?: string;
}

/** Line icons on a 20 × 20 grid, drawn with the current text colour. */
const ICONS = {
  select: { d: 'M5 3.2l10 6.3-4.4 1.1 2.7 5.3-1.9 1-2.7-5.3L5 14.9z' },
  text: { d: 'M4.5 6V4h11v2M10 4v12M7.5 16h5' },
  // A marker pen with a chisel tip, drawn upright and tilted 45°.
  highlight: {
    d: 'M8.5 0h3A1.5 1.5 0 0113 1.5V9H7V1.5A1.5 1.5 0 018.5 0zM7 9l1.2 3.4h3.6L13 9M8.2 12.4v4.8l3.6-2.2v-2.6M9.3 2.7v3.6',
    transform: 'translate(-1.4 2.2) rotate(45 10 10)',
  },
  arrow: { d: 'M4.5 15.5L15.5 4.5M8.5 4.5h7v7' },
  // A pencil for freehand lines.
  pen: {
    d: 'M3.5 16.5l1-4 8.9-8.9a1.7 1.7 0 012.4 0l.6.6a1.7 1.7 0 010 2.4l-8.9 8.9zM11.8 5.2l3 3',
  },
  // A thin cross for crossing things out.
  cross: { d: 'M4.5 4.5l11 11M15.5 4.5l-11 11' },
  // A straight 90° line.
  line: { d: 'M3 10h14' },
  undo: { d: 'M7 4.5L3.5 8 7 11.5M3.5 8h8.2a4.3 4.3 0 010 8.6H9' },
  redo: { d: 'M13 4.5L16.5 8 13 11.5M16.5 8H8.3a4.3 4.3 0 000 8.6H11' },
  trash: { d: 'M3.5 6h13M8 6V4h4v2M5.5 6l.8 10.5h7.4L14.5 6M8.5 9v4.5M11.5 9v4.5' },
  copy: { d: 'M7.5 7.5h9v9h-9zM12.5 7.5V3.5h-9v9h4' },
  save: { d: 'M10 3.5v9.5M6.2 9.4L10 13.2l3.8-3.8M4 16.5h12' },
  // A page with a folded corner and a plus badge: start something new.
  capture: {
    d: 'M9.2 17H5.5A1.5 1.5 0 014 15.5v-11A1.5 1.5 0 015.5 3H11l3.5 3.5v3M11 3v3.5h3.5M6.6 9h4.2M6.6 11.8h2.6M14.4 11.3a3.3 3.3 0 100 6.6 3.3 3.3 0 000-6.6zM14.4 13.1v3M12.9 14.6h3',
  },
  settings: {
    d: 'M3.5 6h6M13.5 6h3M3.5 14h3M10.5 14h6M9.5 6a2 2 0 104 0 2 2 0 10-4 0M6.5 14a2 2 0 104 0 2 2 0 10-4 0',
  },
  check: { d: 'M4.5 10.5l3.5 3.5 7.5-8' },
  close: { d: 'M5 5l10 10M15 5L5 15' },
  folder: {
    d: 'M3 6v9a1 1 0 001 1h12a1 1 0 001-1V8a1 1 0 00-1-1h-6L8.2 5H4a1 1 0 00-1 1z',
  },
} as const satisfies Record<string, IconShape>;

export type IconName = keyof typeof ICONS;

@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 20 20" [attr.width]="size()" [attr.height]="size()">
      <path [attr.d]="shape().d" [attr.transform]="shape().transform ?? null" />
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
    }
    svg {
      display: block;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.6;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly size = input(20);
  protected readonly shape = computed<IconShape>(() => ICONS[this.name()]);
}
