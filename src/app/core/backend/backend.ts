/**
 * The boundary between the UI and the native side.
 *
 * Components only ever talk to this class. The real implementation calls
 * Tauri commands; a small demo implementation lets the UI run in a plain
 * browser during development.
 */

export type ErrorCode =
  | 'permission-denied'
  | 'capture-unavailable'
  | 'portal-unavailable'
  | 'no-display'
  | 'selection-too-small'
  | 'no-shot'
  | 'clipboard-unavailable'
  | 'render-failed'
  | 'save-failed'
  | 'shortcut-invalid'
  | 'shortcut-unavailable'
  | 'window-failed'
  | 'settings-failed'
  | 'internal';

/** `code` decides what the user is told, `detail` is for logs. */
export interface AppError {
  readonly code: ErrorCode;
  readonly detail: string;
}

export interface ShotInfo {
  readonly id: number;
  /** Size in physical pixels. Every export has exactly this size. */
  readonly width: number;
  readonly height: number;
  /** Device pixels per CSS pixel of the display the shot was taken on. */
  readonly scaleFactor: number;
}

export interface Settings {
  readonly shortcut: string;
  readonly saveDirectory: string | null;
  readonly arrowColor: string;
  readonly textColor: string;
  readonly highlightColor: string;
  readonly highlightOpacity: number;
  readonly penColor: string;
  /** Width of freehand lines in CSS pixels at 100 % zoom. */
  readonly penWidth: number;
  readonly crossColor: string;
  readonly lineColor: string;
  /** `auto` (follow the system) or one of the supported language codes. */
  readonly language: string;
  readonly closeAfterCopy: boolean;
}

export interface ShortcutStatus {
  readonly accelerator: string;
  /** False where the app cannot register global shortcuts (Wayland). */
  readonly supported: boolean;
  readonly registered: boolean;
  readonly error: ErrorCode | null;
  /** The operating system itself reacts to this key combination. */
  readonly systemConflict: boolean;
}

export interface Capabilities {
  readonly os: string;
  readonly session: 'x11' | 'wayland' | null;
  readonly captureMode: 'overlay' | 'portal';
  readonly globalShortcut: boolean;
  readonly screenCapture: 'granted' | 'denied' | 'not-required';
}

export interface Bootstrap {
  readonly settings: Settings;
  readonly shortcut: ShortcutStatus;
  readonly capabilities: Capabilities;
  readonly shot: ShotInfo | null;
  readonly pendingError: AppError | null;
  readonly language: string;
}

export interface SaveOutcome {
  readonly saved: boolean;
  readonly path: string | null;
}

export interface SettingsOutcome {
  readonly settings: Settings;
  readonly shortcut: ShortcutStatus;
  /** The language the app uses now (the setting, or the system's). */
  readonly language: string;
}

/** A rectangle in image pixels. */
export interface ImageRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export type Unlisten = () => void;
export type WindowKind = 'editor' | 'overlay';

export abstract class Backend {
  /** Which UI this window shows. */
  abstract readonly windowKind: WindowKind;

  // Editor window
  abstract bootstrap(): Promise<Bootstrap>;
  /** The UI has rendered; the window may be shown. */
  abstract appReady(): Promise<void>;
  /** The given screenshot is on screen; the editor window may be shown. */
  abstract editorReady(shotId: number): Promise<void>;
  abstract startCapture(): Promise<void>;
  /** The untouched screenshot as a PNG blob. */
  abstract shotImage(id: number): Promise<Blob>;
  /**
   * Copies screenshot plus annotation layer to the clipboard as image data.
   * `layerPng` is a transparent PNG of exactly the screenshot's size, or
   * `null` when there are no annotations.
   */
  abstract copyToClipboard(shotId: number, layerPng: Uint8Array | null): Promise<void>;
  abstract savePng(
    shotId: number,
    layerPng: Uint8Array | null,
    fileName: string,
  ): Promise<SaveOutcome>;
  abstract updateSettings(settings: Settings): Promise<SettingsOutcome>;
  /** Releases the global shortcut while a new one is being recorded. */
  abstract setShortcutPaused(paused: boolean): Promise<ShortcutStatus>;
  abstract pickSaveDirectory(): Promise<string | null>;
  abstract openPrivacySettings(): Promise<void>;
  abstract capabilities(): Promise<Capabilities>;
  abstract hideEditor(): Promise<void>;
  abstract onShotReady(handler: (shot: ShotInfo) => void): Promise<Unlisten>;
  abstract onCaptureError(handler: (error: AppError) => void): Promise<Unlisten>;

  // Selection overlay window
  /** Token of the running selection, if this overlay takes part in one. */
  abstract overlayState(): Promise<number | null>;
  /** Frozen picture of the display this overlay covers. */
  abstract overlayImage(): Promise<Blob>;
  abstract overlayReady(token: number): Promise<void>;
  abstract overlayFinish(token: number, selection: ImageRect): Promise<void>;
  abstract overlayCancel(): Promise<void>;
  abstract onOverlayBegin(handler: (token: number) => void): Promise<Unlisten>;
  abstract onOverlayEnd(handler: () => void): Promise<Unlisten>;
}

const ERROR_CODES: ReadonlySet<string> = new Set<ErrorCode>([
  'permission-denied',
  'capture-unavailable',
  'portal-unavailable',
  'no-display',
  'selection-too-small',
  'no-shot',
  'clipboard-unavailable',
  'render-failed',
  'save-failed',
  'shortcut-invalid',
  'shortcut-unavailable',
  'window-failed',
  'settings-failed',
  'internal',
]);

/** Turns anything that was thrown into an {@link AppError}. */
export function toAppError(cause: unknown, fallback: ErrorCode = 'internal'): AppError {
  if (typeof cause === 'object' && cause !== null) {
    const candidate = cause as { code?: unknown; detail?: unknown; message?: unknown };
    if (typeof candidate.code === 'string' && ERROR_CODES.has(candidate.code)) {
      return {
        code: candidate.code as ErrorCode,
        detail: typeof candidate.detail === 'string' ? candidate.detail : '',
      };
    }
    if (typeof candidate.message === 'string') {
      return { code: fallback, detail: candidate.message };
    }
  }
  return { code: fallback, detail: typeof cause === 'string' ? cause : String(cause) };
}
