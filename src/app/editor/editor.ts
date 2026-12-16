import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';

import {
  AppError,
  Backend,
  Capabilities,
  ErrorCode,
  Settings,
  ShortcutStatus,
  ShotInfo,
  Unlisten,
  toAppError,
} from '../core/backend/backend';
import { I18n } from '../core/i18n/messages';
import { acceleratorKeys, formatAccelerator, primaryModifier } from '../core/shortcut/accelerator';
import { SettingsPanel } from '../settings/settings-panel';
import { Annotation, AnnotationType } from './models/annotation';
import { PALETTE, clampOpacity } from './models/palette';
import { stepFontSize } from './models/text-layout';
import { EditorDocument } from './services/editor-document';
import {
  DEFAULT_CROSS_WIDTH,
  DEFAULT_LINE_WIDTH,
  DEFAULT_PEN_WIDTH,
  EditorUi,
  Tool,
  clampPenWidth,
} from './services/editor-ui';
import { ExportService } from './services/export';
import { AnnotationStage } from './stage/annotation-stage';
import { EditorToolbar } from './toolbar/editor-toolbar';

interface Notice {
  readonly text: string;
  readonly kind: 'info' | 'error';
}

const INFO_DURATION_MS = 1800;
const ERROR_DURATION_MS = 6000;

const TOOL_KEYS: Readonly<Record<string, Tool>> = {
  v: 'select',
  t: 'text',
  h: 'highlight',
  m: 'highlight',
  a: 'arrow',
  p: 'pen',
  f: 'pen',
  x: 'cross',
  l: 'line',
};

function isTypingTarget(target: EventTarget | null): boolean {
  if (target instanceof HTMLTextAreaElement) {
    return true;
  }
  if (target instanceof HTMLInputElement) {
    return !['range', 'checkbox', 'radio', 'button'].includes(target.type);
  }
  return target instanceof HTMLElement && target.isContentEditable;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** `Screenshot 2026-12-09 19.42.10.png` – sorts well and is valid everywhere. */
export function screenshotFileName(now: Date): string {
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const time = `${pad(now.getHours())}.${pad(now.getMinutes())}.${pad(now.getSeconds())}`;
  return `Screenshot ${date} ${time}.png`;
}

/**
 * The editor window: toolbar, working area, settings and messages. It owns
 * the current screenshot and wires user intentions to the document, the
 * exporter and the native side.
 */
@Component({
  selector: 'app-editor',
  imports: [AnnotationStage, EditorToolbar, SettingsPanel],
  providers: [EditorDocument, EditorUi],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'onKeydown($event)' },
  template: `
    <app-editor-toolbar
      [enabled]="shot() !== null"
      [busy]="busy()"
      [settingsOpen]="settingsOpen()"
      [styleTarget]="styleTarget()"
      [activeColor]="activeColor()"
      [fontSize]="fontSize()"
      [opacity]="opacity()"
      [strokeWidth]="strokeWidth()"
      [modifier]="modifier()"
      [captureShortcut]="captureShortcut()"
      (toolPicked)="pickTool($event)"
      (colorPicked)="pickColor($event)"
      (fontStepped)="stepFont($event)"
      (opacityPicked)="previewOpacity($event)"
      (opacityCommitted)="commitSlider()"
      (strokeWidthPicked)="previewStrokeWidth($event)"
      (strokeWidthCommitted)="commitSlider()"
      (undo)="undo()"
      (redo)="redo()"
      (clear)="clear()"
      (save)="save()"
      (newShot)="newShot()"
      (settingsToggled)="settingsOpen.set(!settingsOpen())"
      (copy)="copy()"
    />

    <main class="work">
      @if (shot(); as current) {
        <app-annotation-stage [shot]="current" [imageUrl]="imageUrl()" />
      } @else {
        <section class="empty">
          @if (permissionDenied()) {
            <h1>{{ t().permissionTitle }}</h1>
            <p>{{ t().permissionText }}</p>
            <button type="button" class="primary" (click)="openPrivacySettings()">
              {{ t().permissionAction }}
            </button>
          } @else {
            @if (shortcutUsable()) {
              <div class="keys">
                @for (key of captureKeys(); track $index) {
                  <kbd>{{ key }}</kbd>
                }
              </div>
            }
            <h1>{{ t().emptyTitle }}</h1>
            <p>{{ shortcutUsable() ? t().emptyWithShortcut : t().emptyWithoutShortcut }}</p>
            <button type="button" class="primary" (click)="newShot()">
              {{ t().emptyAction }}
            </button>
            @if (shortcutProblem(); as problem) {
              <p class="note">{{ problem }}</p>
            }
          }
        </section>
      }

      @if (settingsOpen() && settings() && shortcut() && capabilities()) {
        <app-settings-panel
          [settings]="settings()!"
          [shortcut]="shortcut()!"
          [capabilities]="capabilities()!"
          (changed)="changeSettings($event)"
          (shortcutStatus)="shortcut.set($event)"
          (closed)="settingsOpen.set(false)"
        />
      }

      @if (notice(); as message) {
        <div class="toast" [class.error]="message.kind === 'error'" role="status">
          {{ message.text }}
        </div>
      }
    </main>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      height: 100vh;
    }
    .work {
      position: relative;
      flex: 1;
      min-height: 0;
      background: var(--canvas);
    }

    .empty {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 10px;
      padding: 32px;
      text-align: center;
    }
    .empty h1 {
      margin: 0;
      font-size: 19px;
      font-weight: 600;
    }
    .empty p {
      max-width: 46ch;
      margin: 0;
      color: var(--ink-soft);
      font-size: 14px;
    }
    .empty .note {
      max-width: 58ch;
      margin-top: 14px;
      padding: 10px 14px;
      border-radius: 9px;
      background: var(--danger-surface);
      color: var(--danger);
      font-size: 13px;
    }
    /* The shortcut is the one thing to remember, so it is shown as keys. */
    .keys {
      display: flex;
      gap: 8px;
      margin-bottom: 14px;
    }
    kbd {
      display: grid;
      place-items: center;
      min-width: 52px;
      height: 52px;
      padding: 0 14px;
      border: 1px solid var(--line);
      border-bottom-width: 4px;
      border-radius: 11px;
      background: var(--chrome-raised);
      color: var(--ink);
      font: inherit;
      font-size: 21px;
      font-weight: 600;
    }
    .primary {
      height: 34px;
      margin-top: 10px;
      padding: 0 18px;
      border: 0;
      border-radius: var(--radius);
      background: var(--accent);
      color: var(--accent-ink);
      font-weight: 600;
      cursor: default;
    }
    .primary:hover {
      background: var(--accent-hover);
    }

    .toast {
      position: absolute;
      bottom: 18px;
      left: 50%;
      z-index: 30;
      max-width: min(560px, calc(100% - 40px));
      padding: 8px 16px;
      border-radius: 999px;
      background: rgb(22 24 28 / 0.92);
      color: #fff;
      font-weight: 500;
      box-shadow: var(--shadow);
      transform: translateX(-50%);
      animation: toast-in 140ms ease-out;
    }
    .toast.error {
      border-radius: 12px;
      background: #b42318;
    }
    @keyframes toast-in {
      from {
        opacity: 0;
        transform: translate(-50%, 6px);
      }
    }
  `,
})
export class Editor {
  private readonly backend = inject(Backend);
  private readonly exporter = inject(ExportService);
  private readonly appRef = inject(ApplicationRef);
  private readonly i18n = inject(I18n);
  protected readonly doc = inject(EditorDocument);
  protected readonly ui = inject(EditorUi);

  private readonly stage = viewChild(AnnotationStage);

  protected readonly t = this.i18n.t;
  protected readonly shot = signal<ShotInfo | null>(null);
  protected readonly imageUrl = signal('');
  protected readonly settings = signal<Settings | null>(null);
  protected readonly shortcut = signal<ShortcutStatus | null>(null);
  protected readonly capabilities = signal<Capabilities | null>(null);
  protected readonly busy = signal(false);
  protected readonly settingsOpen = signal(false);
  protected readonly notice = signal<Notice | null>(null);
  protected readonly permissionDenied = signal(false);

  private noticeTimer: ReturnType<typeof setTimeout> | undefined;
  private requestedShot: number | null = null;
  /** A toolbar slider is being dragged on the selected object. */
  private sliding = false;
  private readonly listeners: Unlisten[] = [];

  private readonly os = computed(() => this.capabilities()?.os ?? '');
  protected readonly modifier = computed(() => primaryModifier(this.os()));

  // --- What the toolbar shows -------------------------------------------------

  private readonly selected = computed(() => this.doc.get(this.ui.selectedId()) ?? null);

  /** The kind of object a colour or style change applies to right now. */
  protected readonly styleTarget = computed<AnnotationType | null>(() => {
    const selected = this.selected();
    if (selected) {
      return selected.type;
    }
    const tool = this.ui.tool();
    return tool === 'select' ? null : tool;
  });

  protected readonly activeColor = computed(() => {
    const selected = this.selected();
    if (selected) {
      return selected.color;
    }
    const target = this.styleTarget();
    return target ? this.ui.colors()[target] : null;
  });

  /** Text size in CSS pixels at 100 % zoom. */
  protected readonly fontSize = computed(() => {
    const selected = this.selected();
    const scale = this.shot()?.scaleFactor ?? 1;
    return selected?.type === 'text' ? Math.round(selected.fontSize / scale) : this.ui.fontSize();
  });

  protected readonly opacity = computed(() => {
    const selected = this.selected();
    return selected?.type === 'highlight' ? selected.opacity : this.ui.highlightOpacity();
  });

  /** Line width in CSS pixels at 100 % zoom for pen, cross or line. */
  protected readonly strokeWidth = computed(() => {
    const selected = this.selected();
    const scale = this.shot()?.scaleFactor ?? 1;
    if (selected?.type === 'pen' || selected?.type === 'cross' || selected?.type === 'line') {
      return Math.round(selected.strokeWidth / scale);
    }
    switch (this.styleTarget()) {
      case 'cross':
        return this.ui.crossWidth();
      case 'line':
        return this.ui.lineWidth();
      default:
        return this.ui.penWidth();
    }
  });

  // --- Capture shortcut -------------------------------------------------------

  protected readonly shortcutUsable = computed(() => {
    const status = this.shortcut();
    return !!status && status.supported && status.registered && !status.systemConflict;
  });

  protected readonly captureKeys = computed(() =>
    acceleratorKeys(this.shortcut()?.accelerator ?? '', this.os()),
  );

  protected readonly captureShortcut = computed(() => {
    const status = this.shortcut();
    return status && this.shortcutUsable()
      ? formatAccelerator(status.accelerator, this.os())
      : null;
  });

  protected readonly shortcutProblem = computed(() => {
    const status = this.shortcut();
    if (!status) {
      return null;
    }
    if (!status.supported) {
      return this.t().waylandShortcutNote;
    }
    if (status.systemConflict) {
      return this.t().shortcutSystemConflict;
    }
    return status.registered ? null : this.t().shortcutNotRegistered;
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.listeners.forEach((unlisten) => unlisten());
      clearTimeout(this.noticeTimer);
      this.releaseImage();
    });
    void this.start();
  }

  private async start(): Promise<void> {
    try {
      // Listen first: a screenshot may arrive while the rest is loading.
      this.listeners.push(
        await this.backend.onShotReady((shot) => void this.open(shot)),
        await this.backend.onCaptureError((error) => this.report(error)),
      );
      const boot = await this.backend.bootstrap();
      this.i18n.use(boot.language);
      this.settings.set(boot.settings);
      this.shortcut.set(boot.shortcut);
      this.capabilities.set(boot.capabilities);
      this.ui.applySettings(boot.settings);
      if (boot.shot) {
        await this.open(boot.shot);
      }
      if (boot.pendingError) {
        this.report(boot.pendingError);
      }
    } catch (cause) {
      this.report(toAppError(cause));
    }
    // Render now – timers are throttled while the window is still hidden –
    // and only then let the window appear.
    this.appRef.tick();
    await this.backend.appReady().catch((cause) => console.error(cause));
  }

  // --- Screenshot lifecycle ---------------------------------------------------

  /** Loads a new screenshot and starts with an empty document. */
  private async open(shot: ShotInfo): Promise<void> {
    if (this.requestedShot === shot.id) {
      return;
    }
    this.requestedShot = shot.id;

    let url: string;
    try {
      url = URL.createObjectURL(await this.backend.shotImage(shot.id));
      const preload = new Image();
      preload.src = url;
      await preload.decode().catch(() => undefined);
    } catch (cause) {
      this.report(toAppError(cause));
      void this.backend.editorReady(shot.id);
      return;
    }
    if (this.requestedShot !== shot.id) {
      URL.revokeObjectURL(url);
      return;
    }

    this.stage()?.cancelDrag();
    this.ui.editing.set(null);
    this.ui.selectedId.set(null);
    this.doc.reset();
    this.settingsOpen.set(false);
    this.permissionDenied.set(false);
    this.dismissNotice();
    this.releaseImage();
    this.imageUrl.set(url);
    this.shot.set(shot);

    // The window is shown once the new picture is really on screen.
    this.appRef.tick();
    await this.backend.editorReady(shot.id).catch((cause) => console.error(cause));
  }

  private releaseImage(): void {
    const url = this.imageUrl();
    if (url) {
      URL.revokeObjectURL(url);
    }
  }

  protected newShot(): void {
    this.stage()?.commitText();
    this.backend.startCapture().catch((cause) => this.report(toAppError(cause)));
  }

  protected openPrivacySettings(): void {
    this.backend.openPrivacySettings().catch((cause) => this.report(toAppError(cause)));
  }

  // --- Export -----------------------------------------------------------------

  protected async copy(): Promise<void> {
    await this.export('clipboard-unavailable', async (shot, layer) => {
      await this.backend.copyToClipboard(shot.id, layer);
      this.notify(this.t().copied);
      if (this.settings()?.closeAfterCopy) {
        await this.backend.hideEditor();
      }
    });
  }

  protected async save(): Promise<void> {
    await this.export('save-failed', async (shot, layer) => {
      const outcome = await this.backend.savePng(shot.id, layer, screenshotFileName(new Date()));
      if (outcome.saved) {
        this.notify(this.t().saved);
      }
    });
  }

  /** Renders the annotation layer and hands it to `deliver`. */
  private async export(
    fallback: ErrorCode,
    deliver: (shot: ShotInfo, layer: Uint8Array | null) => Promise<void>,
  ): Promise<void> {
    const shot = this.shot();
    if (!shot || this.busy()) {
      return;
    }
    // A text that is still being typed belongs in the picture.
    this.stage()?.commitText();
    this.busy.set(true);
    try {
      const layer = await this.exporter.renderLayer(shot, this.doc.annotations());
      await deliver(shot, layer);
    } catch (cause) {
      this.report(toAppError(cause, fallback));
    } finally {
      this.busy.set(false);
    }
  }

  // --- Editing ----------------------------------------------------------------

  protected pickTool(tool: Tool): void {
    this.stage()?.commitText();
    this.ui.tool.set(tool);
    if (tool !== 'select') {
      this.ui.selectedId.set(null);
    }
  }

  /** Recolours the selected object, or sets the colour of the active tool. */
  protected pickColor(color: string): void {
    const selected = this.selected();
    const target = this.styleTarget();
    if (!target) {
      return;
    }
    this.ui.setColor(target, color);
    if (selected && selected.color !== color) {
      this.doc.replace({ ...selected, color }, 'recolor');
    }
  }

  protected stepFont(direction: 1 | -1): void {
    const next = stepFontSize(this.fontSize(), direction);
    if (next === null) {
      return;
    }
    this.ui.fontSize.set(next);
    const selected = this.selected();
    if (selected?.type === 'text') {
      const scale = this.shot()?.scaleFactor ?? 1;
      this.doc.replace({ ...selected, fontSize: Math.round(next * scale) }, 'restyle');
    }
  }

  /** Live feedback while the opacity slider moves. */
  protected previewOpacity(value: number): void {
    const opacity = clampOpacity(value);
    this.ui.highlightOpacity.set(opacity);
    const selected = this.selected();
    if (selected?.type === 'highlight') {
      this.slide({ ...selected, opacity });
    }
  }

  /** Live feedback while the line width slider moves. */
  protected previewStrokeWidth(value: number): void {
    const target = this.styleTarget();
    const fallback =
      target === 'cross'
        ? DEFAULT_CROSS_WIDTH
        : target === 'line'
          ? DEFAULT_LINE_WIDTH
          : DEFAULT_PEN_WIDTH;
    const width = clampPenWidth(value, fallback);
    if (target === 'cross') {
      this.ui.crossWidth.set(width);
    } else if (target === 'line') {
      this.ui.lineWidth.set(width);
    } else {
      this.ui.penWidth.set(width);
    }
    const selected = this.selected();
    if (selected?.type === 'pen' || selected?.type === 'cross' || selected?.type === 'line') {
      const scale = this.shot()?.scaleFactor ?? 1;
      this.slide({ ...selected, strokeWidth: width * scale });
    }
  }

  private slide(preview: Annotation): void {
    if (!this.sliding) {
      this.sliding = true;
      this.doc.beginGesture();
    }
    this.doc.preview(preview);
  }

  /** The slider was released: one undo step for the whole adjustment. */
  protected commitSlider(): void {
    if (this.sliding) {
      this.sliding = false;
      this.doc.commitGesture('restyle');
    }
  }

  protected undo(): void {
    this.doc.undo();
    this.dropStaleSelection();
  }

  protected redo(): void {
    this.doc.redo();
    this.dropStaleSelection();
  }

  protected clear(): void {
    this.stage()?.commitText();
    this.doc.clear();
    this.ui.selectedId.set(null);
  }

  private deleteSelected(): void {
    const id = this.ui.selectedId();
    if (id && this.doc.get(id)) {
      this.doc.remove(id);
      this.ui.selectedId.set(null);
    }
  }

  private dropStaleSelection(): void {
    if (this.ui.selectedId() && !this.selected()) {
      this.ui.selectedId.set(null);
    }
  }

  /** Escape backs out one level at a time. */
  private escape(): void {
    if (this.settingsOpen()) {
      this.settingsOpen.set(false);
    } else if (this.stage()?.cancelDrag()) {
      // the running drag was aborted
    } else if (this.ui.selectedId()) {
      this.ui.selectedId.set(null);
    } else {
      this.ui.tool.set('select');
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.defaultPrevented || isTypingTarget(event.target)) {
      return;
    }
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;

    if (event.metaKey || event.ctrlKey) {
      const actions: Record<string, () => void> = {
        z: () => (event.shiftKey ? this.redo() : this.undo()),
        y: () => this.redo(),
        c: () => void this.copy(),
        s: () => void this.save(),
      };
      const action = this.shot() ? actions[key] : undefined;
      if (action && !event.altKey) {
        event.preventDefault();
        action();
      }
      return;
    }
    if (event.altKey) {
      return;
    }

    if (key === 'Escape') {
      event.preventDefault();
      this.escape();
      return;
    }
    if (!this.shot()) {
      return;
    }
    if (key === 'Delete' || key === 'Backspace') {
      event.preventDefault();
      this.deleteSelected();
    } else if (TOOL_KEYS[key]) {
      this.pickTool(TOOL_KEYS[key]);
    } else if (/^[1-4]$/.test(key)) {
      this.pickColor(PALETTE[Number(key) - 1].value);
    }
  }

  // --- Settings ---------------------------------------------------------------

  protected async changeSettings(next: Settings): Promise<void> {
    const previous = this.settings();
    this.settings.set(next);
    try {
      const outcome = await this.backend.updateSettings(next);
      this.settings.set(outcome.settings);
      this.shortcut.set(outcome.shortcut);
      this.i18n.use(outcome.language);
      this.adoptDefaults(previous, outcome.settings);
    } catch (cause) {
      this.settings.set(previous);
      this.report(toAppError(cause, 'settings-failed'));
    }
  }

  /** Changed defaults take effect at once; untouched ones keep the current choice. */
  private adoptDefaults(previous: Settings | null, next: Settings): void {
    if (previous?.arrowColor !== next.arrowColor) {
      this.ui.setColor('arrow', next.arrowColor);
    }
    if (previous?.textColor !== next.textColor) {
      this.ui.setColor('text', next.textColor);
    }
    if (previous?.highlightColor !== next.highlightColor) {
      this.ui.setColor('highlight', next.highlightColor);
    }
    if (previous?.highlightOpacity !== next.highlightOpacity) {
      this.ui.highlightOpacity.set(clampOpacity(next.highlightOpacity));
    }
    if (previous?.penColor !== next.penColor) {
      this.ui.setColor('pen', next.penColor);
    }
    if (previous?.penWidth !== next.penWidth) {
      this.ui.penWidth.set(clampPenWidth(next.penWidth));
    }
    if (previous?.crossColor !== next.crossColor) {
      this.ui.setColor('cross', next.crossColor);
    }
    if (previous?.lineColor !== next.lineColor) {
      this.ui.setColor('line', next.lineColor);
    }
  }

  // --- Messages ---------------------------------------------------------------

  private notify(text: string, kind: Notice['kind'] = 'info'): void {
    clearTimeout(this.noticeTimer);
    this.notice.set({ text, kind });
    this.noticeTimer = setTimeout(
      () => this.notice.set(null),
      kind === 'error' ? ERROR_DURATION_MS : INFO_DURATION_MS,
    );
  }

  private dismissNotice(): void {
    clearTimeout(this.noticeTimer);
    this.notice.set(null);
  }

  /** Short, actionable message for the user; the technical detail goes to the log. */
  private report(error: AppError): void {
    console.error(`[${error.code}] ${error.detail}`);
    if (error.code === 'permission-denied') {
      this.permissionDenied.set(true);
      if (!this.shot()) {
        return; // the empty state explains it with a button
      }
    }
    this.notify(this.t().errors[error.code] ?? this.t().errors.internal, 'error');
  }
}
