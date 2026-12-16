import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Backend, ShotInfo } from '../core/backend/backend';
import {
  FakeBackend,
  FakeMeasurer,
  RETINA_SHOT,
  TEST_SETTINGS,
  TEST_SHORTCUT,
  click,
  drag,
} from '../testing/fakes';
import { Editor, screenshotFileName } from './editor';
import { Annotation, ArrowAnnotation } from './models/annotation';
import { EditorDocument } from './services/editor-document';
import { EditorUi } from './services/editor-ui';
import { ExportService } from './services/export';
import { TextMeasurer } from './services/text-measurer';

const LAYER = new Uint8Array([137, 80, 78, 71]);

/** Records what was exported instead of drawing on a canvas (jsdom has none). */
class FakeExport {
  readonly rendered: { shot: ShotInfo; annotations: readonly Annotation[] }[] = [];
  async renderLayer(
    shot: ShotInfo,
    annotations: readonly Annotation[],
  ): Promise<Uint8Array | null> {
    this.rendered.push({ shot, annotations });
    return annotations.length > 0 ? LAYER : null;
  }
}

describe('Editor', () => {
  let fixture: ComponentFixture<Editor>;
  let backend: FakeBackend;
  let exporter: FakeExport;
  let doc: EditorDocument;
  let ui: EditorUi;

  const root = () => fixture.nativeElement as HTMLElement;
  const layer = () => root().querySelector<SVGSVGElement>('svg.layer')!;
  const button = (label: string) =>
    root().querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
  const clearButton = () => root().querySelector<HTMLButtonElement>('button.clear')!;
  const newShotButton = () => root().querySelector<HTMLButtonElement>('button.new-shot')!;
  const copyButton = () => root().querySelector<HTMLButtonElement>('button.copy')!;
  const toast = () => root().querySelector('.toast')?.textContent?.trim() ?? null;
  const arrows = () => doc.annotations().filter((a): a is ArrowAnnotation => a.type === 'arrow');

  /** Lets pending promises (fake backend, export) and rendering settle. */
  async function settle(): Promise<void> {
    for (let round = 0; round < 6; round++) {
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();
    }
  }

  async function key(name: string, init: KeyboardEventInit = {}): Promise<void> {
    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init }),
    );
    await settle();
  }

  async function drawArrow(
    from: readonly [number, number] = [100, 100],
    to: readonly [number, number] = [200, 150],
  ): Promise<ArrowAnnotation> {
    ui.tool.set('arrow');
    ui.selectedId.set(null);
    await settle();
    drag(layer(), layer(), from, to);
    await settle();
    return arrows().at(-1)!;
  }

  async function create(configure: (backend: FakeBackend) => void = () => undefined) {
    backend = new FakeBackend();
    backend.boot = { ...backend.boot, shot: RETINA_SHOT };
    configure(backend);
    exporter = new FakeExport();
    TestBed.configureTestingModule({
      imports: [Editor],
      providers: [
        { provide: Backend, useValue: backend },
        { provide: ExportService, useValue: exporter },
        { provide: TextMeasurer, useClass: FakeMeasurer },
      ],
    });
    fixture = TestBed.createComponent(Editor);
    doc = fixture.debugElement.injector.get(EditorDocument);
    ui = fixture.debugElement.injector.get(EditorUi);
    await settle();
  }

  beforeAll(() => {
    // jsdom has neither object URLs nor image decoding.
    URL.createObjectURL ??= () => 'blob:test';
    URL.revokeObjectURL ??= () => undefined;
    HTMLImageElement.prototype.decode ??= () => Promise.resolve();
  });

  describe('without a screenshot', () => {
    beforeEach(() => create((b) => (b.boot = { ...b.boot, shot: null })));

    it('invites to take one and shows the shortcut as keys', () => {
      expect(root().querySelector('.empty h1')?.textContent).toContain('Noch kein Screenshot');
      const keys = [...root().querySelectorAll('.empty kbd')].map((k) => k.textContent?.trim());
      expect(keys).toEqual(['⌃', '⇧', '4']);
      expect(root().querySelector('svg.layer')).toBeNull();
    });

    it('disables everything that needs a screenshot, but not capture and settings', () => {
      expect(clearButton().disabled).toBe(true);
      expect(copyButton().disabled).toBe(true);
      expect(button('Pfeil').disabled).toBe(true);
      expect(button('Als PNG speichern').disabled).toBe(true);
      expect(newShotButton().disabled).toBe(false);
      expect(button('Einstellungen').disabled).toBe(false);
    });

    it('starts a capture from the button', async () => {
      root().querySelector<HTMLButtonElement>('.empty .primary')!.click();
      await settle();
      expect(backend.callsTo('startCapture')).toHaveLength(1);
    });

    it('opens the screenshot that the native side announces', async () => {
      backend.emitShot(RETINA_SHOT);
      await settle();
      expect(backend.callsTo('shotImage')).toEqual([[RETINA_SHOT.id]]);
      expect(backend.callsTo('editorReady')).toEqual([[RETINA_SHOT.id]]);
      expect(layer().getAttribute('viewBox')).toBe('0 0 800 600');
      expect(root().querySelector('.empty')).toBeNull();
    });

    it('explains a missing screen recording permission and offers the fix', async () => {
      backend.emitError({ code: 'permission-denied', detail: 'tcc' });
      await settle();
      expect(root().querySelector('.empty h1')?.textContent).toContain('nicht erlaubt');
      root().querySelector<HTMLButtonElement>('.empty .primary')!.click();
      await settle();
      expect(backend.callsTo('openPrivacySettings')).toHaveLength(1);
    });

    it('tells Wayland users how to get a shortcut', async () => {
      TestBed.resetTestingModule();
      await create((b) => {
        b.boot = {
          ...b.boot,
          shot: null,
          shortcut: { ...TEST_SHORTCUT, supported: false, registered: false },
        };
      });
      expect(root().querySelector('.empty kbd')).toBeNull();
      expect(root().querySelector('.empty .note')?.textContent).toContain('--capture');
    });

    it('warns when macOS claims the shortcut for itself', async () => {
      TestBed.resetTestingModule();
      await create((b) => {
        b.boot = {
          ...b.boot,
          shot: null,
          shortcut: { ...TEST_SHORTCUT, accelerator: 'Cmd+Shift+4', systemConflict: true },
        };
      });
      expect(root().querySelector('.empty .note')?.textContent).toContain('macOS');
    });
  });

  describe('with a screenshot', () => {
    beforeEach(() => create());

    it('shows it and reports ready so the window can appear', () => {
      expect(layer()).not.toBeNull();
      expect(backend.callsTo('appReady')).toHaveLength(1);
      expect(backend.callsTo('editorReady')).toEqual([[RETINA_SHOT.id]]);
    });

    it('switches tools from the toolbar with a clear active state', async () => {
      expect(button('Pfeil').getAttribute('aria-checked')).toBe('true');
      for (const [label, tool] of [
        ['Text', 'text'],
        ['Textmarker', 'highlight'],
        ['Freihandlinie', 'pen'],
        ['Kreuz', 'cross'],
        ['Linie', 'line'],
        ['Auswählen', 'select'],
        ['Pfeil', 'arrow'],
      ] as const) {
        button(label).click();
        await settle();
        expect(ui.tool()).toBe(tool);
        expect(button(label).classList.contains('active')).toBe(true);
        expect(root().querySelectorAll('.tools .active')).toHaveLength(1);
        expect(layer().getAttribute('data-tool')).toBe(tool);
      }
    });

    it('sets the select tool apart from the drawing tools', () => {
      const tools = root().querySelector('.tools')!;
      const order = [...tools.children].map((child) =>
        child.classList.contains('separator') ? '|' : child.getAttribute('aria-label'),
      );
      expect(order).toEqual([
        'Auswählen',
        '|',
        'Text',
        'Textmarker',
        'Pfeil',
        'Freihandlinie',
        'Kreuz',
        'Linie',
      ]);
    });

    it('places Settings left of Undo, shows icon-only Clear, and labels the New button', () => {
      const toolbarButtons = [
        ...root().querySelectorAll<HTMLButtonElement>('app-editor-toolbar button'),
      ];
      const settingsIndex = toolbarButtons.indexOf(button('Einstellungen'));
      const undoIndex = toolbarButtons.indexOf(button('Rückgängig'));
      const clearIndex = toolbarButtons.indexOf(clearButton());
      const newIndex = toolbarButtons.indexOf(newShotButton());
      const copyIndex = toolbarButtons.indexOf(copyButton());

      expect(settingsIndex).toBeGreaterThan(-1);
      expect(settingsIndex).toBeLessThan(undoIndex);
      expect(undoIndex).toBeLessThan(clearIndex);
      expect(clearIndex).toBeLessThan(newIndex);
      expect(newIndex).toBeLessThan(copyIndex);

      expect(clearButton().textContent?.trim()).toBe('');
      expect(clearButton().getAttribute('aria-label')).toBe('Alle Markierungen entfernen');
      expect(clearButton().title).toBe('Alle Markierungen entfernen');
      expect(clearButton().querySelector('app-icon')).not.toBeNull();

      expect(newShotButton().textContent?.trim()).toBe('Neu');
      expect(newShotButton().title).toContain('Neuer Screenshot');
      expect(newShotButton().querySelector('app-icon')).not.toBeNull();
    });

    it('draws crosses and 90° lines with their own line widths via keyboard shortcuts', async () => {
      await key('x');
      expect(ui.tool()).toBe('cross');
      const slider = () => root().querySelector<HTMLInputElement>('input.opacity')!;
      expect(slider().value).toBe('2');

      drag(layer(), layer(), [100, 80], [200, 140]);
      await settle();
      const cross = doc.annotations().at(-1)!;
      expect(cross).toMatchObject({ type: 'cross', strokeWidth: 4 });

      await key('l');
      expect(ui.tool()).toBe('line');
      expect(slider().value).toBe('3');

      drag(layer(), layer(), [100, 100], [220, 118]);
      await settle();
      const line = doc.annotations().at(-1)!;
      expect(line).toMatchObject({
        type: 'line',
        x1: 200,
        y1: 200,
        x2: 440,
        y2: 200,
        strokeWidth: 6,
      });

      slider().value = '5';
      slider().dispatchEvent(new Event('input', { bubbles: true }));
      slider().dispatchEvent(new Event('change', { bubbles: true }));
      await settle();
      expect(doc.get(line.id)).toMatchObject({ strokeWidth: 10 });
      await key('z', { metaKey: true });
      expect(doc.get(line.id)).toMatchObject({ strokeWidth: 6 });
    });

    it('draws freehand lines whose width follows the slider', async () => {
      await key('p');
      expect(ui.tool()).toBe('pen');
      const slider = () => root().querySelector<HTMLInputElement>('input.opacity')!;
      expect(slider().value).toBe('6');

      slider().value = '10';
      slider().dispatchEvent(new Event('input', { bubbles: true }));
      slider().dispatchEvent(new Event('change', { bubbles: true }));
      await settle();
      expect(ui.penWidth()).toBe(10);

      drag(layer(), layer(), [100, 100], [200, 150]);
      await settle();
      const line = doc.annotations().at(-1)!;
      expect(line).toMatchObject({ type: 'pen', strokeWidth: 20 });

      // Selecting the line lets the same slider change it, as one undo step.
      ui.tool.set('select');
      ui.selectedId.set(line.id);
      await settle();
      for (const value of ['14', '16']) {
        slider().value = value;
        slider().dispatchEvent(new Event('input', { bubbles: true }));
      }
      slider().dispatchEvent(new Event('change', { bubbles: true }));
      await settle();
      expect(doc.get(line.id)).toMatchObject({ strokeWidth: 32 });
      await key('z', { metaKey: true });
      expect(doc.get(line.id)).toMatchObject({ strokeWidth: 20 });
    });

    it('switches tools and colours from the keyboard', async () => {
      await key('h');
      expect(ui.tool()).toBe('highlight');
      await key('2');
      expect(ui.colors().highlight).toBe('#16A34A');
      await key('t');
      expect(ui.tool()).toBe('text');
      await key('v');
      expect(ui.tool()).toBe('select');
    });

    it('offers four inks and marks the active one', async () => {
      const inks = [...root().querySelectorAll<HTMLButtonElement>('app-editor-toolbar .ink')];
      expect(inks.map((ink) => ink.getAttribute('aria-label'))).toEqual([
        'Rot',
        'Grün',
        'Gelb',
        'Schwarz',
      ]);
      expect(button('Rot').classList.contains('active')).toBe(true);

      button('Schwarz').click();
      await settle();
      expect(ui.colors().arrow).toBe('#171717');
      expect(button('Schwarz').getAttribute('aria-checked')).toBe('true');
      expect(root().querySelectorAll('app-editor-toolbar .ink.active')).toHaveLength(1);

      const arrow = await drawArrow();
      expect(arrow.color).toBe('#171717');
    });

    it('remembers a colour per tool', async () => {
      button('Textmarker').click();
      await settle();
      expect(button('Gelb').classList.contains('active')).toBe(true);
      button('Grün').click();
      await settle();
      button('Pfeil').click();
      await settle();
      expect(button('Rot').classList.contains('active')).toBe(true);
      expect(ui.colors()).toMatchObject({ arrow: '#F04438', highlight: '#16A34A' });
    });

    it('recolours the selected object as an undoable step', async () => {
      const arrow = await drawArrow();
      button('Grün').click();
      await settle();
      expect(doc.get(arrow.id)?.color).toBe('#16A34A');
      button('Rückgängig').click();
      await settle();
      expect(doc.get(arrow.id)?.color).toBe('#F04438');
    });

    it('has nothing to recolour with the select tool and no selection', async () => {
      button('Auswählen').click();
      await settle();
      expect(button('Rot').disabled).toBe(true);
    });

    it('deletes the selected object with Delete or Backspace', async () => {
      const first = await drawArrow();
      await key('Delete');
      expect(doc.get(first.id)).toBeUndefined();

      const second = await drawArrow([50, 50], [150, 60]);
      await key('Backspace');
      expect(doc.get(second.id)).toBeUndefined();
      expect(ui.selectedId()).toBeNull();
    });

    it('undoes and redoes from keyboard and toolbar', async () => {
      const arrow = await drawArrow();
      expect(button('Rückgängig').disabled).toBe(false);
      expect(button('Wiederholen').disabled).toBe(true);

      await key('z', { metaKey: true });
      expect(doc.isEmpty()).toBe(true);
      expect(button('Wiederholen').disabled).toBe(false);

      await key('z', { metaKey: true, shiftKey: true });
      expect(doc.get(arrow.id)).toBeDefined();

      await key('z', { ctrlKey: true });
      expect(doc.isEmpty()).toBe(true);
      await key('y', { ctrlKey: true });
      expect(doc.get(arrow.id)).toBeDefined();

      button('Rückgängig').click();
      await settle();
      expect(doc.isEmpty()).toBe(true);
      button('Wiederholen').click();
      await settle();
      expect(doc.annotations()).toHaveLength(1);
    });

    it('removes all annotations at once, and brings them back with undo', async () => {
      expect(clearButton().disabled).toBe(true);
      expect(clearButton().textContent?.trim()).toBe('');
      expect(clearButton().title).toBe('Alle Markierungen entfernen');
      expect(clearButton().querySelector('app-icon')).not.toBeNull();

      await drawArrow();
      await drawArrow([50, 50], [150, 60]);
      expect(clearButton().disabled).toBe(false);
      clearButton().click();
      await settle();
      expect(doc.isEmpty()).toBe(true);
      expect(clearButton().disabled).toBe(true);
      await key('z', { metaKey: true });
      expect(doc.annotations()).toHaveLength(2);
    });

    it('Escape backs out one level at a time', async () => {
      const arrow = await drawArrow();
      expect(ui.selectedId()).toBe(arrow.id);
      await key('Escape');
      expect(ui.selectedId()).toBeNull();
      expect(ui.tool()).toBe('arrow');
      await key('Escape');
      expect(ui.tool()).toBe('select');
    });

    it('changes the text size of the selected text and of new texts', async () => {
      button('Text').click();
      await settle();
      click(layer(), layer(), 100, 100);
      await settle();
      const field = root().querySelector<HTMLTextAreaElement>('textarea.field')!;
      field.value = 'Fehler!';
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await settle();
      const id = ui.selectedId()!;

      button('Schrift größer').click();
      await settle();
      // 28 CSS pixels on a 2x screenshot.
      expect(doc.get(id)).toMatchObject({ fontSize: 56 });
      expect(ui.fontSize()).toBe(28);
      button('Schrift kleiner').click();
      button('Schrift kleiner').click();
      await settle();
      expect(doc.get(id)).toMatchObject({ fontSize: 40 });
    });

    it('adjusts the opacity of a highlight as one undo step', async () => {
      button('Textmarker').click();
      await settle();
      drag(layer(), layer(), [50, 100], [200, 120]);
      await settle();
      const id = ui.selectedId()!;

      const slider = root().querySelector<HTMLInputElement>('input.opacity')!;
      for (const value of ['45', '55', '60']) {
        slider.value = value;
        slider.dispatchEvent(new Event('input', { bubbles: true }));
      }
      slider.dispatchEvent(new Event('change', { bubbles: true }));
      await settle();
      expect(doc.get(id)).toMatchObject({ opacity: 0.6 });

      await key('z', { metaKey: true });
      expect(doc.get(id)).toMatchObject({ opacity: 0.4 });
    });

    describe('copy', () => {
      it('sends the annotation layer for this screenshot and confirms briefly', async () => {
        const arrow = await drawArrow();
        copyButton().click();
        await settle();

        expect(backend.callsTo('copyToClipboard')).toEqual([[RETINA_SHOT.id, LAYER]]);
        expect(toast()).toBe('PNG kopiert');
        // The editor stays open with everything intact.
        expect(backend.callsTo('hideEditor')).toHaveLength(0);
        expect(doc.get(arrow.id)).toBeDefined();
      });

      it('exports the document only: selection and handles are not part of it', async () => {
        const arrow = await drawArrow();
        expect(root().querySelectorAll('[data-handle]').length).toBeGreaterThan(0);
        await key('c', { metaKey: true });

        expect(exporter.rendered).toHaveLength(1);
        expect(exporter.rendered[0].shot).toEqual(RETINA_SHOT);
        expect(exporter.rendered[0].annotations).toEqual([arrow]);
        expect(Object.keys(exporter.rendered[0].annotations[0]).sort()).toEqual(
          ['color', 'id', 'strokeWidth', 'type', 'x1', 'x2', 'y1', 'y2'].sort(),
        );
      });

      it('copies the untouched screenshot when there are no annotations', async () => {
        copyButton().click();
        await settle();
        expect(backend.callsTo('copyToClipboard')).toEqual([[RETINA_SHOT.id, null]]);
        expect(toast()).toBe('PNG kopiert');
      });

      it('includes a text that is still being typed', async () => {
        button('Text').click();
        await settle();
        click(layer(), layer(), 100, 100);
        await settle();
        const field = root().querySelector<HTMLTextAreaElement>('textarea.field')!;
        field.value = 'Hier klicken';
        field.dispatchEvent(new Event('input', { bubbles: true }));
        await settle();

        copyButton().click();
        await settle();
        expect(exporter.rendered[0].annotations).toMatchObject([{ text: 'Hier klicken' }]);
      });

      it('says what to do when the clipboard is not available', async () => {
        backend.failWith = { code: 'clipboard-unavailable', detail: 'busy' };
        copyButton().click();
        await settle();
        expect(toast()).toContain('Zwischenablage');
        expect(root().querySelector('.toast')?.classList.contains('error')).toBe(true);
        expect(copyButton().disabled).toBe(false);
      });

      it('can close the window afterwards if the user wants that', async () => {
        TestBed.resetTestingModule();
        await create((b) => {
          b.boot = { ...b.boot, settings: { ...TEST_SETTINGS, closeAfterCopy: true } };
        });
        copyButton().click();
        await settle();
        expect(backend.callsTo('hideEditor')).toHaveLength(1);
      });
    });

    it('saves through the native dialog with a dated file name', async () => {
      await drawArrow();
      await key('s', { ctrlKey: true });
      const [[shotId, layerPng, fileName]] = backend.callsTo('savePng');
      expect(shotId).toBe(RETINA_SHOT.id);
      expect(layerPng).toBe(LAYER);
      expect(fileName).toMatch(/^Screenshot \d{4}-\d{2}-\d{2} \d{2}\.\d{2}\.\d{2}\.png$/);
      expect(toast()).toBe('PNG gespeichert');
      // Copying never opens the save dialog, saving never touches the clipboard.
      expect(backend.callsTo('copyToClipboard')).toHaveLength(0);
    });

    it('starts over with an empty document for the next screenshot', async () => {
      await drawArrow();
      backend.emitShot({ id: 8, width: 400, height: 200, scaleFactor: 1 });
      await settle();
      expect(doc.isEmpty()).toBe(true);
      expect(doc.canUndo()).toBe(false);
      expect(layer().getAttribute('viewBox')).toBe('0 0 400 200');
      expect(backend.callsTo('editorReady').at(-1)).toEqual([8]);
    });

    describe('settings', () => {
      beforeEach(async () => {
        button('Einstellungen').click();
        await settle();
      });

      const panel = () => root().querySelector('app-settings-panel')!;

      it('shows the current shortcut and stores changes immediately', async () => {
        expect([...panel().querySelectorAll('kbd')].map((k) => k.textContent)).toEqual([
          '⌃',
          '⇧',
          '4',
        ]);
        panel().querySelector<HTMLInputElement>('input[type="checkbox"]')!.click();
        await settle();
        expect(backend.callsTo('updateSettings')).toEqual([
          [{ ...TEST_SETTINGS, closeAfterCopy: true }],
        ]);
      });

      it('applies a new default colour to the tool right away', async () => {
        const arrowRow = panel().querySelectorAll('.inks')[0];
        arrowRow.querySelectorAll<HTMLButtonElement>('.ink')[1].click();
        await settle();
        expect(ui.colors().arrow).toBe('#16A34A');
        expect(ui.colors().highlight).toBe('#FACC15');
      });

      it('records a new shortcut while the old one is released', async () => {
        const recorder = [...panel().querySelectorAll<HTMLButtonElement>('button')].find(
          (candidate) => candidate.textContent?.trim() === 'Ändern',
        )!;
        recorder.click();
        await settle();
        expect(backend.callsTo('setShortcutPaused')).toEqual([[true]]);

        recorder.dispatchEvent(
          new KeyboardEvent('keydown', {
            code: 'KeyS',
            key: 's',
            altKey: true,
            shiftKey: true,
            bubbles: true,
            cancelable: true,
          }),
        );
        await settle();
        expect(backend.callsTo('updateSettings')).toEqual([
          [{ ...TEST_SETTINGS, shortcut: 'Alt+Shift+S' }],
        ]);
        expect(backend.callsTo('setShortcutPaused')).toEqual([[true], [false]]);
      });

      it('keeps the old settings when saving fails, and says so', async () => {
        backend.failWith = { code: 'shortcut-unavailable', detail: 'taken' };
        panel().querySelector<HTMLInputElement>('input[type="checkbox"]')!.click();
        await settle();
        expect(toast()).toContain('bereits belegt');
        expect(panel().querySelector<HTMLInputElement>('input[type="checkbox"]')!.checked).toBe(
          false,
        );
      });

      it('switches the language of the whole app at once', async () => {
        const select = panel().querySelector<HTMLSelectElement>('select.language')!;
        expect([...select.options].map((option) => option.value)).toEqual([
          'auto',
          'de',
          'en',
          'es',
          'fr',
          'pl',
          'ru',
        ]);

        select.value = 'fr';
        select.dispatchEvent(new Event('change', { bubbles: true }));
        await settle();

        expect(backend.callsTo('updateSettings')).toEqual([[{ ...TEST_SETTINGS, language: 'fr' }]]);
        expect(newShotButton().textContent?.trim()).toBe('Nouveau');
        expect(copyButton().textContent).toContain('Copier');
        expect(button('Surligneur')).not.toBeNull();
        expect(document.documentElement.lang).toBe('fr');
      });

      it('stores a new default line width', async () => {
        const slider = panel().querySelector<HTMLInputElement>('input.pen-width')!;
        slider.value = '12';
        slider.dispatchEvent(new Event('change', { bubbles: true }));
        await settle();
        expect(backend.callsTo('updateSettings')).toEqual([[{ ...TEST_SETTINGS, penWidth: 12 }]]);
        expect(ui.penWidth()).toBe(12);
      });

      it('closes with Escape', async () => {
        await key('Escape');
        expect(root().querySelector('app-settings-panel')).toBeNull();
      });
    });
  });

  it('builds sortable, portable file names', () => {
    expect(screenshotFileName(new Date(2026, 11, 9, 19, 4, 7))).toBe(
      'Screenshot 2026-12-09 19.04.07.png',
    );
  });
});
