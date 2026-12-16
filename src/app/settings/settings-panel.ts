import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

import { Backend, Capabilities, Settings, ShortcutStatus } from '../core/backend/backend';
import { I18n, LANGUAGES, Messages } from '../core/i18n/messages';
import { acceleratorKeys, recordShortcut } from '../core/shortcut/accelerator';
import {
  MAX_HIGHLIGHT_OPACITY,
  MIN_HIGHLIGHT_OPACITY,
  PALETTE,
  haloColor,
} from '../editor/models/palette';
import { MAX_PEN_WIDTH, MIN_PEN_WIDTH } from '../editor/services/editor-ui';
import { Icon } from '../shared/icon';

type ColorSetting =
  'arrowColor' | 'textColor' | 'highlightColor' | 'penColor' | 'crossColor' | 'lineColor';

const COLOR_ROWS: readonly { key: ColorSetting; label: keyof Messages & `tool${string}` }[] = [
  { key: 'arrowColor', label: 'toolArrow' },
  { key: 'textColor', label: 'toolText' },
  { key: 'highlightColor', label: 'toolHighlight' },
  { key: 'penColor', label: 'toolPen' },
  { key: 'crossColor', label: 'toolCross' },
  { key: 'lineColor', label: 'toolLine' },
];

/**
 * The few settings there are, in a popover. Every change is applied and
 * stored immediately; there is nothing to confirm.
 */
@Component({
  selector: 'app-settings-panel',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <h2>{{ t().settings }}</h2>
      <button
        type="button"
        class="plain icon"
        [attr.aria-label]="t().close"
        [title]="t().close"
        (click)="closed.emit()"
      >
        <app-icon name="close" [size]="16" />
      </button>
    </header>

    <section>
      <h3>{{ t().settingsShortcut }}</h3>
      <div class="row">
        @if (recording()) {
          <span class="recording">{{ t().settingsShortcutRecording }}</span>
        } @else {
          <span class="keys">
            @for (key of keys(); track $index) {
              <kbd>{{ key }}</kbd>
            }
          </span>
        }
        <button
          type="button"
          class="plain"
          [disabled]="!shortcut().supported"
          (click)="toggleRecording()"
          (keydown)="onRecorderKeydown($event)"
          (blur)="stopRecording()"
        >
          {{ recording() ? t().close : t().settingsShortcutRecord }}
        </button>
      </div>
      @if (shortcutNote(); as note) {
        <p class="note">{{ note }}</p>
      }
    </section>

    <section>
      <h3>{{ t().settingsSaveFolder }}</h3>
      <div class="row">
        <span class="path" [title]="settings().saveDirectory ?? ''">
          <app-icon name="folder" [size]="16" />
          <span>{{ settings().saveDirectory ?? t().settingsSaveFolderDefault }}</span>
        </span>
        @if (settings().saveDirectory) {
          <button type="button" class="plain" (click)="change({ saveDirectory: null })">
            {{ t().settingsReset }}
          </button>
        }
        <button type="button" class="plain" (click)="chooseFolder()">
          {{ t().settingsChoose }}
        </button>
      </div>
    </section>

    <section>
      <h3>{{ t().settingsDefaultColors }}</h3>
      @for (row of colorRows; track row.key) {
        <div class="row">
          <span class="label">{{ t()[row.label] }}</span>
          <span class="inks" role="radiogroup" [attr.aria-label]="t()[row.label]">
            @for (ink of palette; track ink.id) {
              <button
                type="button"
                class="ink"
                role="radio"
                [class.active]="settings()[row.key] === ink.value"
                [attr.aria-checked]="settings()[row.key] === ink.value"
                [attr.aria-label]="ink.id"
                [style.--ink]="ink.value"
                [style.--mark]="mark(ink.value)"
                (click)="setColor(row.key, ink.value)"
              >
                <app-icon name="check" [size]="13" />
              </button>
            }
          </span>
        </div>
      }
    </section>

    <section>
      <h3>{{ t().settingsHighlightOpacity }}</h3>
      <div class="row">
        <input
          type="range"
          [min]="minOpacity"
          [max]="maxOpacity"
          step="5"
          [value]="opacityPercent()"
          [attr.aria-label]="t().settingsHighlightOpacity"
          (change)="onOpacityChange($event)"
        />
        <span class="value">{{ opacityPercent() }} %</span>
      </div>
    </section>

    <section>
      <h3>{{ t().settingsPenWidth }}</h3>
      <div class="row">
        <input
          type="range"
          class="pen-width"
          [min]="minPenWidth"
          [max]="maxPenWidth"
          step="1"
          [value]="settings().penWidth"
          [attr.aria-label]="t().settingsPenWidth"
          (change)="onPenWidthChange($event)"
        />
        <span class="value">{{ settings().penWidth }} px</span>
      </div>
    </section>

    <section>
      <h3 id="settings-language">{{ t().settingsLanguage }}</h3>
      <div class="row">
        <select
          class="language"
          aria-labelledby="settings-language"
          [value]="settings().language"
          (change)="onLanguageChange($event)"
        >
          <option value="auto" [selected]="settings().language === 'auto'">
            {{ t().settingsLanguageAuto }}
          </option>
          @for (language of languages; track language.code) {
            <option
              [value]="language.code"
              [attr.lang]="language.code"
              [selected]="settings().language === language.code"
            >
              {{ language.name }}
            </option>
          }
        </select>
      </div>
    </section>

    <section>
      <label class="row check">
        <input
          type="checkbox"
          [checked]="settings().closeAfterCopy"
          (change)="onCloseAfterCopyChange($event)"
        />
        <span>{{ t().settingsCloseAfterCopy }}</span>
      </label>
    </section>
  `,
  styles: `
    :host {
      position: absolute;
      top: calc(var(--toolbar-height) + 8px);
      right: 12px;
      z-index: 20;
      display: block;
      width: 330px;
      max-height: calc(100% - var(--toolbar-height) - 20px);
      overflow-y: auto;
      padding: 6px 16px 14px;
      border: 1px solid var(--line);
      border-radius: 12px;
      background: var(--chrome-raised);
      box-shadow: var(--shadow);
    }
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin: 6px 0 2px;
    }
    h2 {
      margin: 0;
      font-size: 14px;
      font-weight: 600;
    }
    h3 {
      margin: 0 0 6px;
      color: var(--ink-soft);
      font-size: 12px;
      font-weight: 500;
    }
    section {
      padding: 11px 0;
      border-top: 1px solid var(--line);
    }
    section:first-of-type {
      border-top: 0;
    }
    section:last-of-type {
      padding-bottom: 0;
    }
    .row {
      display: flex;
      align-items: center;
      gap: 8px;
      min-height: 28px;
    }
    .row + .row {
      margin-top: 4px;
    }
    .label,
    .keys,
    .recording,
    .path {
      flex: 1;
      min-width: 0;
    }
    .recording {
      color: var(--accent);
    }
    .keys {
      display: flex;
      gap: 4px;
    }
    kbd {
      min-width: 26px;
      padding: 3px 7px;
      border: 1px solid var(--line);
      border-bottom-width: 2px;
      border-radius: 6px;
      background: var(--chrome);
      font: inherit;
      font-weight: 600;
      text-align: center;
    }
    .path {
      display: flex;
      align-items: center;
      gap: 6px;
      color: var(--ink);
    }
    .path span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      direction: rtl;
      text-align: left;
    }
    .note {
      margin: 8px 0 0;
      color: var(--danger);
      font-size: 12px;
    }
    .value {
      min-width: 40px;
      color: var(--ink-soft);
      font-variant-numeric: tabular-nums;
      text-align: right;
    }
    input[type='range'] {
      flex: 1;
      accent-color: var(--accent);
    }
    select {
      flex: 1;
      height: 28px;
      padding: 0 8px;
      border: 1px solid var(--line);
      border-radius: 6px;
      background: var(--chrome);
      color: var(--ink);
      font: inherit;
    }
    .check input {
      width: 15px;
      height: 15px;
      margin: 0;
      accent-color: var(--accent);
    }

    button {
      border: 0;
      cursor: default;
    }
    .plain {
      height: 26px;
      padding: 0 10px;
      border-radius: 6px;
      background: var(--hover);
      color: var(--ink);
      white-space: nowrap;
    }
    .plain:not(:disabled):hover {
      background: var(--pressed);
    }
    .plain:disabled {
      opacity: 0.4;
    }
    .plain.icon {
      display: grid;
      place-items: center;
      width: 26px;
      padding: 0;
      background: none;
    }
    .inks {
      display: flex;
      gap: 6px;
    }
    .ink {
      display: grid;
      place-items: center;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: var(--ink);
      color: transparent;
      box-shadow: inset 0 0 0 1px var(--line);
    }
    .ink.active {
      color: var(--mark);
      box-shadow:
        inset 0 0 0 1px var(--line),
        0 0 0 2px var(--chrome-raised),
        0 0 0 3.5px var(--ink);
    }
  `,
})
export class SettingsPanel {
  readonly settings = input.required<Settings>();
  readonly shortcut = input.required<ShortcutStatus>();
  readonly capabilities = input.required<Capabilities>();

  /** The complete new settings after a change. */
  readonly changed = output<Settings>();
  /** The recorder released or re-armed the global shortcut. */
  readonly shortcutStatus = output<ShortcutStatus>();
  readonly closed = output<void>();

  private readonly backend = inject(Backend);
  private readonly i18n = inject(I18n);

  protected readonly t = this.i18n.t;
  protected readonly palette = PALETTE;
  protected readonly colorRows = COLOR_ROWS;
  protected readonly minOpacity = MIN_HIGHLIGHT_OPACITY * 100;
  protected readonly maxOpacity = MAX_HIGHLIGHT_OPACITY * 100;
  protected readonly minPenWidth = MIN_PEN_WIDTH;
  protected readonly maxPenWidth = MAX_PEN_WIDTH;
  protected readonly languages = LANGUAGES;

  protected readonly recording = signal(false);

  protected readonly keys = computed(() =>
    acceleratorKeys(this.settings().shortcut, this.capabilities().os),
  );
  protected readonly opacityPercent = computed(() =>
    Math.round(this.settings().highlightOpacity * 100),
  );

  /** Why the shortcut will not work as it is, if that is the case. */
  protected readonly shortcutNote = computed(() => {
    const status = this.shortcut();
    if (!status.supported) {
      return this.t().waylandShortcutNote;
    }
    if (status.error) {
      return this.t().errors[status.error];
    }
    return status.systemConflict ? this.t().shortcutSystemConflict : null;
  });

  constructor() {
    // Never leave the global shortcut released when the panel goes away.
    inject(DestroyRef).onDestroy(() => this.stopRecording());
  }

  protected mark(color: string): string {
    return haloColor(color);
  }

  protected change(patch: Partial<Settings>): void {
    this.changed.emit({ ...this.settings(), ...patch });
  }

  protected setColor(key: ColorSetting, color: string): void {
    this.change({ [key]: color });
  }

  // The controls show the stored settings, not what was last clicked: the
  // control is put back first and follows once the change has been accepted.
  // A rejected change therefore never leaves a control in the wrong state.

  protected onOpacityChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const highlightOpacity = Number(input.value) / 100;
    input.value = String(this.opacityPercent());
    this.change({ highlightOpacity });
  }

  protected onPenWidthChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const penWidth = Number(input.value);
    input.value = String(this.settings().penWidth);
    this.change({ penWidth });
  }

  protected onLanguageChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    const language = select.value;
    select.value = this.settings().language;
    this.change({ language });
  }

  protected onCloseAfterCopyChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const closeAfterCopy = input.checked;
    input.checked = this.settings().closeAfterCopy;
    this.change({ closeAfterCopy });
  }

  protected async chooseFolder(): Promise<void> {
    const folder = await this.backend.pickSaveDirectory();
    if (folder) {
      this.change({ saveDirectory: folder });
    }
  }

  // --- Shortcut recorder ----------------------------------------------------

  protected toggleRecording(): void {
    if (this.recording()) {
      this.stopRecording();
    } else {
      this.recording.set(true);
      // Otherwise the OS would swallow the very keys we want to record.
      void this.pause(true);
    }
  }

  protected stopRecording(): void {
    if (this.recording()) {
      this.recording.set(false);
      void this.pause(false);
    }
  }

  protected onRecorderKeydown(event: KeyboardEvent): void {
    if (!this.recording()) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Escape') {
      this.stopRecording();
      return;
    }
    const recorded = recordShortcut(event, this.capabilities().os === 'macos');
    if (recorded.kind !== 'ok') {
      return; // keep listening: only modifiers so far, or not a usable key
    }
    this.recording.set(false);
    // Store first: resuming then arms the new shortcut, not the old one.
    this.change({ shortcut: recorded.accelerator });
    void this.pause(false);
  }

  private async pause(paused: boolean): Promise<void> {
    try {
      this.shortcutStatus.emit(await this.backend.setShortcutPaused(paused));
    } catch (cause) {
      console.error('cannot pause the capture shortcut', cause);
    }
  }
}
