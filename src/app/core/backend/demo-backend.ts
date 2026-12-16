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
} from './backend';

/**
 * Development stand-in used when the app is opened in a plain browser
 * (`ng serve` without Tauri). It draws a fake "screenshot" so the editor and
 * the overlay can be worked on and tested without the native shell. It is
 * loaded lazily and never ends up running inside the desktop app.
 *
 * `?overlay` shows the selection overlay, `?scale=1` simulates a 1x display.
 */
export class DemoBackend extends Backend {
  private readonly params = new URLSearchParams(location.search);
  private readonly scale = Number(this.params.get('scale')) || 2;

  override readonly windowKind: WindowKind = this.params.has('overlay') ? 'overlay' : 'editor';

  private settings: Settings = {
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
  private shot: { info: ShotInfo; canvas: HTMLCanvasElement } | null = null;
  private shotHandlers: ((shot: ShotInfo) => void)[] = [];
  private nextId = 1;
  /** Object URL of the most recent export, for inspection in the dev tools. */
  lastExportUrl: string | null = null;

  constructor() {
    super();
    (globalThis as { demoBackend?: DemoBackend }).demoBackend = this;
  }

  private get shortcut(): ShortcutStatus {
    return {
      accelerator: this.settings.shortcut,
      supported: true,
      registered: true,
      error: null,
      systemConflict: false,
    };
  }

  override async bootstrap(): Promise<Bootstrap> {
    if (!this.params.has('empty') && !this.shot) {
      this.makeShot();
    }
    return {
      settings: this.settings,
      shortcut: this.shortcut,
      capabilities: await this.capabilities(),
      shot: this.shot?.info ?? null,
      pendingError: null,
      language: this.language(),
    };
  }

  override async appReady(): Promise<void> {}

  override async editorReady(): Promise<void> {}

  override async startCapture(): Promise<void> {
    const info = this.makeShot();
    this.shotHandlers.forEach((handler) => handler(info));
  }

  override async shotImage(): Promise<Blob> {
    if (!this.shot) {
      throw { code: 'no-shot', detail: 'demo has no screenshot' } satisfies AppError;
    }
    return toBlob(this.shot.canvas);
  }

  override async copyToClipboard(_shotId: number, layerPng: Uint8Array | null): Promise<void> {
    const blob = await this.compose(layerPng);
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
  }

  override async savePng(
    _shotId: number,
    layerPng: Uint8Array | null,
    fileName: string,
  ): Promise<SaveOutcome> {
    const url = URL.createObjectURL(await this.compose(layerPng));
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    return { saved: true, path: fileName };
  }

  override async updateSettings(settings: Settings): Promise<SettingsOutcome> {
    this.settings = settings;
    return { settings, shortcut: this.shortcut, language: this.language() };
  }

  /** `?lang=fr` forces a language, otherwise the setting or the browser decides. */
  private language(): string {
    const forced = this.params.get('lang');
    if (forced) {
      return forced;
    }
    return this.settings.language === 'auto' ? navigator.language : this.settings.language;
  }

  override async setShortcutPaused(): Promise<ShortcutStatus> {
    return this.shortcut;
  }

  override async pickSaveDirectory(): Promise<string | null> {
    return '/Users/demo/Pictures/Screenshots';
  }

  override async openPrivacySettings(): Promise<void> {}

  override async capabilities(): Promise<Capabilities> {
    return {
      os: navigator.platform.toLowerCase().includes('mac') ? 'macos' : 'windows',
      session: null,
      captureMode: 'overlay',
      globalShortcut: true,
      screenCapture: this.params.has('denied') ? 'denied' : 'granted',
    };
  }

  override async hideEditor(): Promise<void> {}

  override async onShotReady(handler: (shot: ShotInfo) => void): Promise<Unlisten> {
    this.shotHandlers.push(handler);
    return () => (this.shotHandlers = this.shotHandlers.filter((h) => h !== handler));
  }

  override async onCaptureError(): Promise<Unlisten> {
    return () => {};
  }

  override async overlayState(): Promise<number | null> {
    return 1;
  }

  override async overlayImage(): Promise<Blob> {
    const dpr = window.devicePixelRatio || 1;
    return toBlob(drawFakeScreen(innerWidth * dpr, innerHeight * dpr, dpr));
  }

  override async overlayReady(): Promise<void> {}

  override async overlayFinish(_token: number, selection: ImageRect): Promise<void> {
    console.info('demo selection', selection);
  }

  override async overlayCancel(): Promise<void> {
    console.info('demo selection cancelled');
  }

  override async onOverlayBegin(): Promise<Unlisten> {
    return () => {};
  }

  override async onOverlayEnd(): Promise<Unlisten> {
    return () => {};
  }

  private makeShot(): ShotInfo {
    const width = Number(this.params.get('w')) || 640;
    const height = Number(this.params.get('h')) || 380;
    const canvas = drawFakeScreen(width * this.scale, height * this.scale, this.scale);
    const info: ShotInfo = {
      id: this.nextId++,
      width: canvas.width,
      height: canvas.height,
      scaleFactor: this.scale,
    };
    this.shot = { info, canvas };
    return info;
  }

  /** Same result as the native export: screenshot with the layer on top. */
  private async compose(layerPng: Uint8Array | null): Promise<Blob> {
    if (!this.shot) {
      throw { code: 'no-shot', detail: 'demo has no screenshot' } satisfies AppError;
    }
    const { canvas } = this.shot;
    if (!layerPng) {
      return toBlob(canvas);
    }
    const result = document.createElement('canvas');
    result.width = canvas.width;
    result.height = canvas.height;
    const context = result.getContext('2d')!;
    context.drawImage(canvas, 0, 0);
    const layer = await createImageBitmap(new Blob([layerPng as BlobPart], { type: 'image/png' }));
    context.drawImage(layer, 0, 0);
    const blob = await toBlob(result);
    this.lastExportUrl = URL.createObjectURL(blob);
    return blob;
  }
}

function toBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('toBlob failed'))),
      'image/png',
    ),
  );
}

/** A plausible looking app window: enough structure to annotate. */
function drawFakeScreen(width: number, height: number, scale: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  const c = canvas.getContext('2d')!;
  c.scale(scale, scale);
  const w = width / scale;
  const h = height / scale;

  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#f3f4f6';
  c.fillRect(0, 0, 168, h);
  c.fillStyle = '#e5e7eb';
  c.fillRect(168, 0, 1, h);
  c.fillRect(0, 48, w, 1);

  c.fillStyle = '#111827';
  c.font = '600 15px system-ui, sans-serif';
  c.fillText('Projects', 20, 30);
  c.font = '600 20px system-ui, sans-serif';
  c.fillText('Release checklist', 196, 92);

  c.font = '13px system-ui, sans-serif';
  ['Inbox', 'Today', 'Upcoming', 'Archive'].forEach((label, index) => {
    c.fillStyle = index === 1 ? '#dbeafe' : 'transparent';
    c.fillRect(10, 62 + index * 34, 148, 28);
    c.fillStyle = index === 1 ? '#1d4ed8' : '#4b5563';
    c.fillText(label, 22, 81 + index * 34);
  });

  const rows = [
    'Update the changelog for version 2.4',
    'Fix the login redirect on expired sessions',
    'Review screenshots for the store listing',
    'Send release notes to the beta group',
  ];
  rows.forEach((text, index) => {
    const y = 124 + index * 44;
    c.strokeStyle = '#9ca3af';
    c.lineWidth = 1.5;
    c.strokeRect(197, y, 16, 16);
    c.fillStyle = '#1f2937';
    c.fillText(text, 226, y + 13);
    c.fillStyle = '#e5e7eb';
    c.fillRect(196, y + 30, w - 220, 1);
  });

  c.fillStyle = '#2563eb';
  c.beginPath();
  c.roundRect(w - 132, 68, 108, 32, 6);
  c.fill();
  c.fillStyle = '#ffffff';
  c.font = '600 13px system-ui, sans-serif';
  c.fillText('Add task', w - 108, 89);

  c.fillStyle = '#111827';
  c.fillRect(196, h - 74, w - 220, 50);
  c.fillStyle = '#f9fafb';
  c.font = '13px ui-monospace, Menlo, monospace';
  c.fillText('$ npm run release -- --dry-run', 210, h - 44);
  return canvas;
}
