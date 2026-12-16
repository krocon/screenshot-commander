import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';

import { I18n, Messages } from '../../core/i18n/messages';
import { Icon, IconName } from '../../shared/icon';
import { AnnotationType } from '../models/annotation';
import {
  MAX_HIGHLIGHT_OPACITY,
  MIN_HIGHLIGHT_OPACITY,
  PALETTE,
  PaletteId,
  haloColor,
} from '../models/palette';
import { EditorDocument } from '../services/editor-document';
import { EditorUi, MAX_PEN_WIDTH, MIN_PEN_WIDTH, Tool } from '../services/editor-ui';

interface ToolButton {
  readonly tool: Tool;
  readonly icon: IconName;
  readonly label: keyof Messages & `tool${string}`;
  readonly key: string;
}

const TOOLS: readonly ToolButton[] = [
  { tool: 'select', icon: 'select', label: 'toolSelect', key: 'V' },
  { tool: 'text', icon: 'text', label: 'toolText', key: 'T' },
  { tool: 'highlight', icon: 'highlight', label: 'toolHighlight', key: 'H' },
  { tool: 'arrow', icon: 'arrow', label: 'toolArrow', key: 'A' },
  { tool: 'pen', icon: 'pen', label: 'toolPen', key: 'P' },
  { tool: 'cross', icon: 'cross', label: 'toolCross', key: 'X' },
  { tool: 'line', icon: 'line', label: 'toolLine', key: 'L' },
];

const COLOR_LABELS: Readonly<Record<PaletteId, keyof Messages & `color${string}`>> = {
  red: 'colorRed',
  green: 'colorGreen',
  yellow: 'colorYellow',
  black: 'colorBlack',
};

/**
 * The single toolbar of the editor. Tools, the four inks, "New" and "Copy"
 * are always visible; text size, marker opacity and line width appear only
 * while they apply. It renders state and emits intentions – the editor decides
 * what they do.
 */
@Component({
  selector: 'app-editor-toolbar',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'toolbar' },
  template: `
    <div class="group tools" role="radiogroup" [attr.aria-label]="t().toolSelect">
      @for (button of tools; track button.tool; let first = $first) {
        <button
          type="button"
          class="tool"
          role="radio"
          [class.active]="ui.tool() === button.tool"
          [attr.aria-checked]="ui.tool() === button.tool"
          [attr.aria-label]="t()[button.label]"
          [title]="t()[button.label] + ' (' + button.key + ')'"
          [disabled]="!enabled()"
          (click)="toolPicked.emit(button.tool)"
        >
          <app-icon [name]="button.icon" />
        </button>
        @if (first) {
          <!-- Selecting is a different kind of thing than the drawing tools. -->
          <span class="separator" aria-hidden="true"></span>
        }
      }
    </div>

    <div class="group inks" role="radiogroup" [attr.aria-label]="t().colors">
      @for (ink of palette; track ink.id; let index = $index) {
        <button
          type="button"
          class="ink"
          role="radio"
          [class.active]="activeColor() === ink.value"
          [attr.aria-checked]="activeColor() === ink.value"
          [attr.aria-label]="t()[colorLabels[ink.id]]"
          [title]="t()[colorLabels[ink.id]] + ' (' + (index + 1) + ')'"
          [style.--ink]="ink.value"
          [style.--mark]="mark(ink.value)"
          [disabled]="!enabled() || styleTarget() === null"
          (click)="colorPicked.emit(ink.value)"
        >
          <app-icon name="check" [size]="16" />
        </button>
      }
    </div>

    <div class="group context">
      @switch (styleTarget()) {
        @case ('text') {
          <button
            type="button"
            class="tool step"
            [attr.aria-label]="t().fontSmaller"
            [title]="t().fontSmaller"
            [disabled]="!enabled()"
            (click)="fontStepped.emit(-1)"
          >
            <span class="letter small">A</span>
          </button>
          <span class="value" [title]="t().fontSize">{{ fontSize() }}</span>
          <button
            type="button"
            class="tool step"
            [attr.aria-label]="t().fontLarger"
            [title]="t().fontLarger"
            [disabled]="!enabled()"
            (click)="fontStepped.emit(1)"
          >
            <span class="letter large">A</span>
          </button>
        }
        @case ('highlight') {
          <input
            type="range"
            class="opacity"
            [min]="minOpacity"
            [max]="maxOpacity"
            step="5"
            [value]="opacityPercent()"
            [attr.aria-label]="t().opacity"
            [title]="t().opacity"
            [disabled]="!enabled()"
            (input)="onOpacityInput($event)"
            (change)="opacityCommitted.emit()"
          />
          <span class="value">{{ opacityPercent() }} %</span>
        }
        @default {
          @if (isStrokeTarget()) {
            <input
              type="range"
              class="opacity"
              [min]="minStrokeWidth"
              [max]="maxStrokeWidth"
              step="1"
              [value]="strokeWidth()"
              [attr.aria-label]="t().lineWidth"
              [title]="t().lineWidth"
              [disabled]="!enabled()"
              (input)="onStrokeWidthInput($event)"
              (change)="strokeWidthCommitted.emit()"
            />
            <span class="value">{{ strokeWidth() }} px</span>
          }
        }
      }
    </div>

    <span class="spacer"></span>

    <div class="group">
      <button
        type="button"
        class="tool"
        [class.active]="settingsOpen()"
        [attr.aria-label]="t().settings"
        [attr.aria-expanded]="settingsOpen()"
        [title]="t().settings"
        (click)="settingsToggled.emit()"
      >
        <app-icon name="settings" />
      </button>
    </div>

    <div class="group">
      <button
        type="button"
        class="tool"
        [attr.aria-label]="t().undo"
        [title]="t().undo + ' (' + modifier() + 'Z)'"
        [disabled]="!enabled() || !doc.canUndo()"
        (click)="undo.emit()"
      >
        <app-icon name="undo" />
      </button>
      <button
        type="button"
        class="tool"
        [attr.aria-label]="t().redo"
        [title]="t().redo + ' (' + redoKeys() + ')'"
        [disabled]="!enabled() || !doc.canRedo()"
        (click)="redo.emit()"
      >
        <app-icon name="redo" />
      </button>
      <button
        type="button"
        class="tool clear"
        [attr.aria-label]="t().clearAll"
        [title]="t().clearAll"
        [disabled]="!enabled() || doc.isEmpty()"
        (click)="clear.emit()"
      >
        <app-icon name="trash" />
      </button>
    </div>

    <div class="group">
      <button
        type="button"
        class="tool"
        [attr.aria-label]="t().save"
        [title]="t().save + ' (' + modifier() + 'S)'"
        [disabled]="!enabled() || busy()"
        (click)="save.emit()"
      >
        <app-icon name="save" />
      </button>
      <button type="button" class="new-shot" [title]="newShotTitle()" (click)="newShot.emit()">
        <app-icon name="capture" [size]="18" />
        <span>{{ t().newShotLabel }}</span>
      </button>
    </div>

    <button
      type="button"
      class="copy"
      [title]="t().copy + ' (' + modifier() + 'C)'"
      [disabled]="!enabled() || busy()"
      (click)="copy.emit()"
    >
      <app-icon name="copy" [size]="18" />
      <span>{{ t().copy }}</span>
    </button>
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 10px;
      height: var(--toolbar-height);
      padding: 0 12px;
      background: var(--chrome);
      border-bottom: 1px solid var(--line);
    }
    .group {
      display: flex;
      align-items: center;
      gap: 2px;
    }
    .spacer {
      flex: 1;
      min-width: 0;
    }
    .separator {
      width: 1px;
      height: 20px;
      margin: 0 5px;
      background: var(--line);
    }

    button {
      border: 0;
      background: none;
      cursor: default;
    }
    button:disabled {
      opacity: 0.35;
    }

    .tool {
      display: grid;
      place-items: center;
      min-inline-size: 34px;
      min-block-size: 32px;
      border-radius: var(--radius);
      color: var(--ink);
    }
    @media (hover: hover) {
      .tool:not(:disabled):hover {
        background: var(--hover);
      }
      .tool.clear:not(:disabled):hover {
        background: var(--danger-surface);
        color: var(--danger);
      }
    }
    .tool:not(:disabled):active {
      background: var(--pressed);
    }
    .tool.clear:not(:disabled):active {
      background: var(--danger-surface);
      color: var(--danger);
    }
    /* The chosen tool is an inverted block: unmistakable at a glance. */
    .tool.active,
    .tool.active:not(:disabled):hover {
      background: var(--active);
      color: var(--active-ink);
    }

    /* Four ink pots. The chosen one gets a ring in the ink's colour and a
       check mark, so the state does not depend on colour vision alone. */
    .inks {
      gap: 6px;
      padding: 0 4px;
    }
    .ink {
      display: grid;
      place-items: center;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: var(--ink);
      color: transparent;
      box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.18);
    }
    .ink:not(:disabled):hover {
      transform: scale(1.08);
    }
    .ink.active {
      color: var(--mark);
      box-shadow:
        inset 0 0 0 1px rgb(0 0 0 / 0.18),
        0 0 0 2px var(--chrome),
        0 0 0 4px var(--ink);
    }
    @media (prefers-color-scheme: dark) {
      .ink {
        box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.28);
      }
      .ink.active {
        box-shadow:
          inset 0 0 0 1px rgb(255 255 255 / 0.28),
          0 0 0 2px var(--chrome),
          0 0 0 4px #fff;
      }
    }

    .context {
      min-width: 132px;
      gap: 4px;
    }
    .step {
      min-inline-size: 30px;
    }
    .letter {
      font-weight: 700;
      line-height: 1;
    }
    .letter.small {
      font-size: 12px;
    }
    .letter.large {
      font-size: 17px;
    }
    .value {
      min-width: 34px;
      color: var(--ink-soft);
      font-variant-numeric: tabular-nums;
      text-align: center;
    }
    .opacity {
      width: 84px;
      accent-color: var(--accent);
    }

    .new-shot {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-block-size: 32px;
      margin-inline-start: 4px;
      padding: 0 11px 0 9px;
      border: 1px solid var(--line);
      border-radius: var(--radius);
      background: var(--chrome-raised);
      color: var(--ink);
      font-weight: 500;
      white-space: nowrap;
    }
    @media (hover: hover) {
      .new-shot:not(:disabled):hover {
        background: color-mix(in srgb, var(--chrome-raised), var(--ink) 6%);
      }
    }
    .new-shot:not(:disabled):active {
      background: color-mix(in srgb, var(--chrome-raised), var(--ink) 12%);
      transform: translateY(0.5px);
    }

    .copy {
      display: flex;
      align-items: center;
      gap: 7px;
      height: 32px;
      padding: 0 14px 0 11px;
      border-radius: var(--radius);
      background: var(--accent);
      color: var(--accent-ink);
      font-weight: 600;
      white-space: nowrap;
    }
    .copy:not(:disabled):hover {
      background: var(--accent-hover);
    }
    .copy:not(:disabled):active {
      transform: translateY(0.5px);
    }
  `,
})
export class EditorToolbar {
  /** False while there is no screenshot to work on. */
  readonly enabled = input(true);
  readonly busy = input(false);
  readonly settingsOpen = input(false);
  /** What a colour or style change would apply to, if anything. */
  readonly styleTarget = input<AnnotationType | null>(null);
  readonly activeColor = input<string | null>(null);
  /** Text size in CSS pixels at 100 % zoom. */
  readonly fontSize = input(24);
  readonly opacity = input(0.4);
  /** Line width in CSS pixels at 100 % zoom (pen, cross or line). */
  readonly strokeWidth = input(6);
  /** `⌘` or `Ctrl+`. */
  readonly modifier = input('Ctrl+');
  /** The global capture shortcut, already formatted, or `null`. */
  readonly captureShortcut = input<string | null>(null);

  readonly toolPicked = output<Tool>();
  readonly colorPicked = output<string>();
  readonly fontStepped = output<1 | -1>();
  readonly opacityPicked = output<number>();
  readonly opacityCommitted = output<void>();
  readonly strokeWidthPicked = output<number>();
  readonly strokeWidthCommitted = output<void>();
  readonly undo = output<void>();
  readonly redo = output<void>();
  readonly clear = output<void>();
  readonly save = output<void>();
  readonly newShot = output<void>();
  readonly settingsToggled = output<void>();
  readonly copy = output<void>();

  protected readonly doc = inject(EditorDocument);
  protected readonly ui = inject(EditorUi);
  private readonly i18n = inject(I18n);

  protected readonly t = this.i18n.t;
  protected readonly tools = TOOLS;
  protected readonly palette = PALETTE;
  protected readonly colorLabels = COLOR_LABELS;
  protected readonly minOpacity = MIN_HIGHLIGHT_OPACITY * 100;
  protected readonly maxOpacity = MAX_HIGHLIGHT_OPACITY * 100;
  protected readonly minStrokeWidth = MIN_PEN_WIDTH;
  protected readonly maxStrokeWidth = MAX_PEN_WIDTH;

  protected readonly isStrokeTarget = computed(() => {
    const target = this.styleTarget();
    return target === 'pen' || target === 'cross' || target === 'line';
  });
  protected readonly opacityPercent = computed(() => Math.round(this.opacity() * 100));
  protected readonly redoKeys = computed(() =>
    this.modifier() === '⌘' ? '⇧⌘Z' : `${this.modifier()}Y`,
  );
  protected readonly newShotTitle = computed(() => {
    const shortcut = this.captureShortcut();
    return shortcut ? `${this.t().newShot} (${shortcut})` : this.t().newShot;
  });

  /** Colour of the check mark on an ink pot. */
  protected mark(color: string): string {
    return haloColor(color);
  }

  protected onStrokeWidthInput(event: Event): void {
    this.strokeWidthPicked.emit(Number((event.target as HTMLInputElement).value));
  }

  protected onOpacityInput(event: Event): void {
    this.opacityPicked.emit(Number((event.target as HTMLInputElement).value) / 100);
  }
}
