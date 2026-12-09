import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Line icons on a 20 × 20 grid, drawn with the current text colour. */
const ICONS = {
  select: 'M5 3.2l10 6.3-4.4 1.1 2.7 5.3-1.9 1-2.7-5.3L5 14.9z',
  text: 'M4.5 6V4h11v2M10 4v12M7.5 16h5',
  highlight: 'M12.3 3.3l4.4 4.4-7.2 7.2-3.5.7-1 1H3.3l1.9-1.9.7-3.5zM7.8 8.6l3.6 3.6M11.5 17h5.5',
  arrow: 'M4.5 15.5L15.5 4.5M8.5 4.5h7v7',
  undo: 'M7 4.5L3.5 8 7 11.5M3.5 8h8.2a4.3 4.3 0 010 8.6H9',
  redo: 'M13 4.5L16.5 8 13 11.5M16.5 8H8.3a4.3 4.3 0 000 8.6H11',
  trash: 'M3.5 6h13M8 6V4h4v2M5.5 6l.8 10.5h7.4L14.5 6M8.5 9v4.5M11.5 9v4.5',
  copy: 'M7.5 7.5h9v9h-9zM12.5 7.5V3.5h-9v9h4',
  save: 'M10 3.5v9.5M6.2 9.4L10 13.2l3.8-3.8M4 16.5h12',
  capture: 'M3.5 7V3.5H7M13 3.5h3.5V7M16.5 13v3.5H13M7 16.5H3.5V13M10 7.5v5M7.5 10h5',
  settings:
    'M3.5 6h6M13.5 6h3M3.5 14h3M10.5 14h6M9.5 6a2 2 0 104 0 2 2 0 10-4 0M6.5 14a2 2 0 104 0 2 2 0 10-4 0',
  check: 'M4.5 10.5l3.5 3.5 7.5-8',
  close: 'M5 5l10 10M15 5L5 15',
  folder: 'M3 6v9a1 1 0 001 1h12a1 1 0 001-1V8a1 1 0 00-1-1h-6L8.2 5H4a1 1 0 00-1 1z',
} as const;

export type IconName = keyof typeof ICONS;

@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 20 20" [attr.width]="size()" [attr.height]="size()">
      <path [attr.d]="path()" />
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
  protected readonly path = computed(() => ICONS[this.name()]);
}
