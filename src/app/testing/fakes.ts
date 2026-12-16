/** Test doubles shared by the specs. Not part of the application bundle. */

import {
  AppError,
  Backend,
  Bootstrap,
  Capabilities,
  ImageRect,
  SaveOutcome,
  Settings,
  SettingsOutcome,
  ShortcutStatus,
  ShotInfo,
  Unlisten,
  WindowKind,
} from '../core/backend/backend';
import { FontMetrics, TextMetricsSource } from '../editor/models/text-layout';

/** Deterministic text metrics: every character is half the font size wide. */
export class FakeMeasurer implements TextMetricsSource {
  lineWidth(text: string, fontSize: number): number {
    return text.length * fontSize * 0.5;
  }
  fontMetrics(): FontMetrics {
    return { ascent: 0.8, descent: 0.2 };
  }
}

export const TEST_SETTINGS: Settings = {
  shortcut: 'Ctrl+Shift+4',
  saveDirectory: null,
  arrowColor: '#F04438',
  textColor: '#F04438',
  highlightColor: '#FACC15',
  highlightOpacity: 0.4,
  penColor: '#F04438',
  penWidth: 6,
  crossColor: '#F04438',
  lineColor: '#F04438',
  language: 'auto',
  closeAfterCopy: false,
};

export const TEST_SHORTCUT: ShortcutStatus = {
  accelerator: 'Ctrl+Shift+4',
  supported: true,
  registered: true,
  error: null,
  systemConflict: false,
};

export const TEST_CAPABILITIES: Capabilities = {
  os: 'macos',
  session: null,
  captureMode: 'overlay',
  globalShortcut: true,
  screenCapture: 'granted',
};

/** A 2x ("Retina") screenshot: 400 × 300 CSS pixels, 800 × 600 image pixels. */
export const RETINA_SHOT: ShotInfo = { id: 7, width: 800, height: 600, scaleFactor: 2 };

/** Records every call and lets tests fire the native events. */
export class FakeBackend extends Backend {
  override windowKind: WindowKind = 'editor';

  boot: Bootstrap = {
    settings: TEST_SETTINGS,
    shortcut: TEST_SHORTCUT,
    capabilities: TEST_CAPABILITIES,
    shot: null,
    pendingError: null,
    language: 'de',
  };
  readonly calls: { name: string; args: unknown[] }[] = [];
  /** Set to make the next export call fail. */
  failWith: AppError | null = null;
  overlayToken: number | null = null;

  private shotHandlers: ((shot: ShotInfo) => void)[] = [];
  private errorHandlers: ((error: AppError) => void)[] = [];
  private beginHandlers: ((token: number) => void)[] = [];
  private endHandlers: (() => void)[] = [];

  private record(name: string, ...args: unknown[]): void {
    this.calls.push({ name, args });
  }

  callsTo(name: string): unknown[][] {
    return this.calls.filter((call) => call.name === name).map((call) => call.args);
  }

  emitShot(shot: ShotInfo): void {
    this.shotHandlers.forEach((handler) => handler(shot));
  }
  emitError(error: AppError): void {
    this.errorHandlers.forEach((handler) => handler(error));
  }
  emitOverlayBegin(token: number): void {
    this.beginHandlers.forEach((handler) => handler(token));
  }
  emitOverlayEnd(): void {
    this.endHandlers.forEach((handler) => handler());
  }

  private maybeFail(): void {
    if (this.failWith) {
      const error = this.failWith;
      this.failWith = null;
      throw error;
    }
  }

  override async bootstrap(): Promise<Bootstrap> {
    return this.boot;
  }
  override async appReady(): Promise<void> {
    this.record('appReady');
  }
  override async editorReady(shotId: number): Promise<void> {
    this.record('editorReady', shotId);
  }
  override async startCapture(): Promise<void> {
    this.record('startCapture');
  }
  override async shotImage(id: number): Promise<Blob> {
    this.record('shotImage', id);
    return new Blob(['png'], { type: 'image/png' });
  }
  override async copyToClipboard(shotId: number, layerPng: Uint8Array | null): Promise<void> {
    this.record('copyToClipboard', shotId, layerPng);
    this.maybeFail();
  }
  override async savePng(
    shotId: number,
    layerPng: Uint8Array | null,
    fileName: string,
  ): Promise<SaveOutcome> {
    this.record('savePng', shotId, layerPng, fileName);
    this.maybeFail();
    return { saved: true, path: `/tmp/${fileName}` };
  }
  override async updateSettings(settings: Settings): Promise<SettingsOutcome> {
    this.record('updateSettings', settings);
    this.maybeFail();
    return {
      settings,
      shortcut: { ...TEST_SHORTCUT, accelerator: settings.shortcut },
      language: settings.language === 'auto' ? this.boot.language : settings.language,
    };
  }
  override async setShortcutPaused(paused: boolean): Promise<ShortcutStatus> {
    this.record('setShortcutPaused', paused);
    return TEST_SHORTCUT;
  }
  override async pickSaveDirectory(): Promise<string | null> {
    this.record('pickSaveDirectory');
    return '/tmp/shots';
  }
  override async openPrivacySettings(): Promise<void> {
    this.record('openPrivacySettings');
  }
  override async capabilities(): Promise<Capabilities> {
    return this.boot.capabilities;
  }
  override async hideEditor(): Promise<void> {
    this.record('hideEditor');
  }
  override async onShotReady(handler: (shot: ShotInfo) => void): Promise<Unlisten> {
    this.shotHandlers.push(handler);
    return () => undefined;
  }
  override async onCaptureError(handler: (error: AppError) => void): Promise<Unlisten> {
    this.errorHandlers.push(handler);
    return () => undefined;
  }

  override async overlayState(): Promise<number | null> {
    return this.overlayToken;
  }
  override async overlayImage(): Promise<Blob> {
    this.record('overlayImage');
    return new Blob(['png'], { type: 'image/png' });
  }
  override async overlayReady(token: number): Promise<void> {
    this.record('overlayReady', token);
  }
  override async overlayFinish(token: number, selection: ImageRect): Promise<void> {
    this.record('overlayFinish', token, selection);
    this.maybeFail();
  }
  override async overlayCancel(): Promise<void> {
    this.record('overlayCancel');
  }
  override async onOverlayBegin(handler: (token: number) => void): Promise<Unlisten> {
    this.beginHandlers.push(handler);
    return () => undefined;
  }
  override async onOverlayEnd(handler: () => void): Promise<Unlisten> {
    this.endHandlers.push(handler);
    return () => undefined;
  }
}

/** Dispatches a pointer event with the given client position. */
export function pointer(
  target: Element,
  type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
  x: number,
  y: number,
  init: PointerEventInit = {},
): void {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: 1,
      button: 0,
      clientX: x,
      clientY: y,
      ...init,
    }),
  );
}

/**
 * Press on `start`, move to `(toX, toY)` and release. Moves and the release
 * go to `surface`, as they do with pointer capture in a real browser.
 */
export function drag(
  start: Element,
  surface: Element,
  from: readonly [number, number],
  to: readonly [number, number],
  init: PointerEventInit = {},
): void {
  pointer(start, 'pointerdown', from[0], from[1], init);
  pointer(surface, 'pointermove', (from[0] + to[0]) / 2, (from[1] + to[1]) / 2, init);
  pointer(surface, 'pointermove', to[0], to[1], init);
  pointer(surface, 'pointerup', to[0], to[1], init);
}

/** Press and release without moving. */
export function click(target: Element, surface: Element, x: number, y: number): void {
  pointer(target, 'pointerdown', x, y);
  pointer(surface, 'pointerup', x, y);
}
