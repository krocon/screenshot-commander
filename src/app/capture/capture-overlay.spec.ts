import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Backend } from '../core/backend/backend';
import { FakeBackend, pointer } from '../testing/fakes';
import { CaptureOverlay } from './capture-overlay';

/**
 * The overlay covers an 800 × 500 CSS pixel display whose frozen picture is
 * 1600 × 1000 physical pixels (2x).
 */
describe('CaptureOverlay', () => {
  let fixture: ComponentFixture<CaptureOverlay>;
  let backend: FakeBackend;
  let surface: HTMLElement;

  const root = () => fixture.nativeElement as HTMLElement;

  async function settle(): Promise<void> {
    for (let round = 0; round < 6; round++) {
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();
    }
  }

  async function create(token: number | null = 1): Promise<void> {
    backend = new FakeBackend();
    backend.windowKind = 'overlay';
    backend.overlayToken = token;
    TestBed.configureTestingModule({
      imports: [CaptureOverlay],
      providers: [{ provide: Backend, useValue: backend }],
    });
    fixture = TestBed.createComponent(CaptureOverlay);
    await settle();
    surface = root().querySelector<HTMLElement>('.surface')!;
    surface.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 800, height: 500, right: 800, bottom: 500 }) as DOMRect;
  }

  beforeAll(() => {
    URL.createObjectURL ??= () => 'blob:test';
    URL.revokeObjectURL ??= () => undefined;
    HTMLImageElement.prototype.decode ??= () => Promise.resolve();
    // The decoded picture reports its physical size.
    Object.defineProperty(HTMLImageElement.prototype, 'naturalWidth', { get: () => 1600 });
    Object.defineProperty(HTMLImageElement.prototype, 'naturalHeight', { get: () => 1000 });
  });

  it('loads the frozen picture and only then asks to be shown', async () => {
    await create();
    expect(backend.calls.map((call) => call.name)).toEqual(['overlayImage', 'overlayReady']);
    expect(backend.callsTo('overlayReady')).toEqual([[1]]);
    expect(root().querySelector('img.picture')?.getAttribute('src')).toMatch(/^blob:/);
    expect(root().querySelector('.dim')).not.toBeNull();
    expect(root().querySelector('.hint')).not.toBeNull();
  });

  it('stays idle until a selection begins', async () => {
    await create(null);
    expect(backend.calls).toHaveLength(0);

    backend.emitOverlayBegin(5);
    await settle();
    expect(backend.callsTo('overlayReady')).toEqual([[5]]);
  });

  it('reports the dragged area in physical pixels', async () => {
    await create();
    pointer(surface, 'pointerdown', 100, 50);
    pointer(surface, 'pointermove', 250, 150);
    await settle();

    const selection = root().querySelector<HTMLElement>('.selection')!;
    expect(selection.style.left).toBe('100px');
    expect(selection.style.top).toBe('50px');
    expect(selection.style.width).toBe('150px');
    expect(selection.style.height).toBe('100px');
    expect(root().querySelector('.size')?.textContent?.trim()).toBe('300 × 200');
    // While dragging, the dimming comes from the selection itself.
    expect(root().querySelector('.dim')).toBeNull();

    pointer(surface, 'pointerup', 400, 300);
    await settle();
    expect(backend.callsTo('overlayFinish')).toEqual([
      [1, { x: 200, y: 100, width: 600, height: 500 }],
    ]);
  });

  it('accepts a drag in any direction', async () => {
    await create();
    pointer(surface, 'pointerdown', 400, 300);
    pointer(surface, 'pointermove', 200, 100);
    pointer(surface, 'pointerup', 100, 50);
    await settle();
    expect(backend.callsTo('overlayFinish')).toEqual([
      [1, { x: 200, y: 100, width: 600, height: 500 }],
    ]);
  });

  it('ignores a click or a sliver and stays in selection mode', async () => {
    await create();
    pointer(surface, 'pointerdown', 100, 50);
    pointer(surface, 'pointerup', 100, 50);
    pointer(surface, 'pointerdown', 100, 50);
    pointer(surface, 'pointermove', 300, 51);
    pointer(surface, 'pointerup', 300, 51);
    await settle();

    expect(backend.callsTo('overlayFinish')).toHaveLength(0);
    expect(backend.callsTo('overlayCancel')).toHaveLength(0);
    expect(root().querySelector('.selection')).toBeNull();
    expect(root().querySelector('.dim')).not.toBeNull();
  });

  it('lets the user try again when the native side rejects the selection', async () => {
    await create();
    backend.failWith = { code: 'selection-too-small', detail: '' };
    pointer(surface, 'pointerdown', 100, 50);
    pointer(surface, 'pointerup', 400, 300);
    await settle();
    expect(root().querySelector('.selection')).toBeNull();

    pointer(surface, 'pointerdown', 100, 50);
    pointer(surface, 'pointerup', 400, 300);
    await settle();
    expect(backend.callsTo('overlayFinish')).toHaveLength(2);
  });

  it('cancels with Escape', async () => {
    await create();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await settle();
    expect(backend.callsTo('overlayCancel')).toHaveLength(1);
    expect(backend.callsTo('overlayFinish')).toHaveLength(0);
  });

  it('cancels with the right mouse button', async () => {
    await create();
    pointer(surface, 'pointerdown', 100, 50, { button: 2 });
    expect(root().querySelector('.selection')).toBeNull();
    surface.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    await settle();
    expect(backend.callsTo('overlayCancel')).toHaveLength(1);
  });

  it('forgets picture and selection when the selection ends', async () => {
    await create();
    pointer(surface, 'pointerdown', 100, 50);
    pointer(surface, 'pointermove', 250, 150);
    backend.emitOverlayEnd();
    await settle();

    expect(root().querySelector('.selection')).toBeNull();
    expect(root().querySelector('img.picture')?.hasAttribute('src')).toBe(false);

    // The next selection starts from scratch.
    backend.emitOverlayBegin(2);
    await settle();
    expect(backend.callsTo('overlayReady')).toEqual([[1], [2]]);
  });
});
