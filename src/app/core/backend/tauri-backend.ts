import { invoke } from '@tauri-apps/api/core';
import { getCurrentWebviewWindow } from '@tauri-apps/api/webviewWindow';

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
  toAppError,
} from './backend';

const OVERLAY_PREFIX = 'overlay-';
const PNG = { type: 'image/png' } as const;

/** True when the page runs inside a Tauri webview. */
export function isTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

/** Runs a command and normalises whatever it rejects with. */
async function call<T>(
  command: string,
  args?: Record<string, unknown> | Uint8Array,
  headers?: Record<string, string>,
): Promise<T> {
  try {
    return await invoke<T>(command, args, headers ? { headers } : undefined);
  } catch (cause) {
    throw toAppError(cause);
  }
}

export class TauriBackend extends Backend {
  private readonly window = getCurrentWebviewWindow();

  override readonly windowKind: WindowKind = this.window.label.startsWith(OVERLAY_PREFIX)
    ? 'overlay'
    : 'editor';

  override bootstrap(): Promise<Bootstrap> {
    return call('get_bootstrap');
  }

  override appReady(): Promise<void> {
    return call('app_ready');
  }

  override editorReady(shotId: number): Promise<void> {
    return call('editor_ready', { id: shotId });
  }

  override startCapture(): Promise<void> {
    return call('start_capture');
  }

  override async shotImage(id: number): Promise<Blob> {
    return new Blob([await call<ArrayBuffer>('get_shot_image', { id })], PNG);
  }

  override copyToClipboard(shotId: number, layerPng: Uint8Array | null): Promise<void> {
    // The annotation layer travels as the raw request body, not as JSON.
    return call('copy_to_clipboard', layerPng ?? new Uint8Array(0), {
      'x-shot-id': String(shotId),
    });
  }

  override savePng(
    shotId: number,
    layerPng: Uint8Array | null,
    fileName: string,
  ): Promise<SaveOutcome> {
    return call('save_png', layerPng ?? new Uint8Array(0), {
      'x-shot-id': String(shotId),
      'x-file-name': fileName,
    });
  }

  override updateSettings(settings: Settings): Promise<SettingsOutcome> {
    return call('update_settings', { settings });
  }

  override setShortcutPaused(paused: boolean): Promise<ShortcutStatus> {
    return call('set_shortcut_paused', { paused });
  }

  override pickSaveDirectory(): Promise<string | null> {
    return call('pick_save_directory');
  }

  override openPrivacySettings(): Promise<void> {
    return call('open_privacy_settings');
  }

  override capabilities(): Promise<Capabilities> {
    return call('get_capabilities');
  }

  override hideEditor(): Promise<void> {
    return call('hide_editor');
  }

  override onShotReady(handler: (shot: ShotInfo) => void): Promise<Unlisten> {
    return this.window.listen<ShotInfo>('shot://ready', (event) => handler(event.payload));
  }

  override onCaptureError(handler: (error: AppError) => void): Promise<Unlisten> {
    return this.window.listen<AppError>('capture://error', (event) => handler(event.payload));
  }

  override overlayState(): Promise<number | null> {
    return call('overlay_state');
  }

  override async overlayImage(): Promise<Blob> {
    return new Blob([await call<ArrayBuffer>('overlay_image')], PNG);
  }

  override overlayReady(token: number): Promise<void> {
    return call('overlay_ready', { token });
  }

  override overlayFinish(token: number, selection: ImageRect): Promise<void> {
    return call('overlay_finish', { token, selection });
  }

  override overlayCancel(): Promise<void> {
    return call('overlay_cancel');
  }

  override onOverlayBegin(handler: (token: number) => void): Promise<Unlisten> {
    return this.window.listen<number>('overlay://begin', (event) => handler(event.payload));
  }

  override onOverlayEnd(handler: () => void): Promise<Unlisten> {
    return this.window.listen('overlay://end', () => handler());
  }
}
