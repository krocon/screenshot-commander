import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FakeMeasurer, RETINA_SHOT, click, drag, pointer } from '../../testing/fakes';
import {
  ArrowAnnotation,
  CrossAnnotation,
  HighlightAnnotation,
  LineAnnotation,
  PenAnnotation,
  TextAnnotation,
} from '../models/annotation';
import { EditorDocument } from '../services/editor-document';
import { EditorUi } from '../services/editor-ui';
import { TextMeasurer } from '../services/text-measurer';
import { AnnotationStage } from './annotation-stage';

/**
 * The shot is a 2x screenshot shown at its natural size, so a pointer
 * position of (100, 50) CSS pixels is the image point (200, 100).
 */
describe('AnnotationStage', () => {
  let fixture: ComponentFixture<AnnotationStage>;
  let doc: EditorDocument;
  let ui: EditorUi;
  let layer: SVGSVGElement;

  const root = () => fixture.nativeElement as HTMLElement;
  const render = () => fixture.whenStable();
  const field = () => root().querySelector<HTMLTextAreaElement>('textarea.field');
  const node = (id: string) => root().querySelector(`[data-id="${id}"]`)!;
  const handle = (id: string) => root().querySelector(`[data-handle="${id}"]`)!;
  const only = <T>(type: string) => {
    const matches = doc.annotations().filter((annotation) => annotation.type === type);
    expect(matches).toHaveLength(1);
    return matches[0] as T;
  };

  async function type(text: string): Promise<void> {
    const input = field()!;
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await render();
  }

  async function press(key: string, init: KeyboardEventInit = {}): Promise<void> {
    field()!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...init }));
    await render();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [AnnotationStage],
      providers: [EditorDocument, EditorUi, { provide: TextMeasurer, useClass: FakeMeasurer }],
    });
    fixture = TestBed.createComponent(AnnotationStage);
    fixture.componentRef.setInput('shot', RETINA_SHOT);
    fixture.componentRef.setInput('imageUrl', 'blob:shot');
    doc = TestBed.inject(EditorDocument);
    ui = TestBed.inject(EditorUi);
    await render();
    layer = root().querySelector('svg.layer')!;
  });

  it('shows the screenshot at its natural size with an SVG layer in image pixels', () => {
    const stage = root().querySelector<HTMLElement>('.stage')!;
    expect(stage.style.width).toBe('400px');
    expect(stage.style.height).toBe('300px');
    expect(layer.getAttribute('viewBox')).toBe('0 0 800 600');
    expect(root().querySelector('img.shot')?.getAttribute('src')).toBe('blob:shot');
  });

  describe('arrows', () => {
    beforeEach(() => ui.tool.set('arrow'));

    it('are drawn by dragging, red and clearly visible by default', async () => {
      drag(layer, layer, [100, 100], [200, 150]);
      await render();

      const arrow = only<ArrowAnnotation>('arrow');
      expect(arrow).toMatchObject({ x1: 200, y1: 200, x2: 400, y2: 300, color: '#F04438' });
      // 5 CSS pixels wide, i.e. 10 image pixels on a 2x screenshot.
      expect(arrow.strokeWidth).toBe(10);
      expect(ui.selectedId()).toBe(arrow.id);
      expect(node(arrow.id).querySelectorAll('path')).toHaveLength(2);
      expect(root().querySelectorAll('[data-handle]')).toHaveLength(2);
    });

    it('are not created by a click or a tiny drag', async () => {
      click(layer, layer, 100, 100);
      drag(layer, layer, [100, 100], [104, 103]);
      await render();
      expect(doc.isEmpty()).toBe(true);
      expect(doc.canUndo()).toBe(false);
    });

    it('snap to 45° steps while Shift is held', async () => {
      drag(layer, layer, [100, 100], [200, 106], { shiftKey: true });
      await render();
      const arrow = only<ArrowAnnotation>('arrow');
      expect(arrow.y2).toBeCloseTo(arrow.y1, 5);
    });

    it('have start and end points that can be moved separately', async () => {
      drag(layer, layer, [100, 100], [200, 150]);
      await render();
      const id = only<ArrowAnnotation>('arrow').id;

      drag(handle('end'), layer, [200, 150], [250, 60]);
      await render();
      expect(doc.get(id)).toMatchObject({ x1: 200, y1: 200, x2: 500, y2: 120 });

      drag(handle('start'), layer, [100, 100], [20, 30]);
      await render();
      expect(doc.get(id)).toMatchObject({ x1: 40, y1: 60, x2: 500, y2: 120 });

      doc.undo();
      expect(doc.get(id)).toMatchObject({ x1: 200, y1: 200, x2: 500, y2: 120 });
      doc.undo();
      expect(doc.get(id)).toMatchObject({ x1: 200, y1: 200, x2: 400, y2: 300 });
    });

    it('can be drawn across existing objects without moving them', async () => {
      ui.tool.set('highlight');
      drag(layer, layer, [50, 50], [300, 100]);
      await render();
      const highlight = only<HighlightAnnotation>('highlight');
      ui.selectedId.set(null);
      ui.tool.set('arrow');
      await render();

      // The press lands on the highlight, which must not swallow it.
      drag(node(highlight.id), layer, [100, 75], [250, 200]);
      await render();

      expect(doc.get(highlight.id)).toBe(highlight);
      expect(only<ArrowAnnotation>('arrow')).toMatchObject({ x1: 200, y1: 150, x2: 500, y2: 400 });
    });

    it('stay inside the picture', async () => {
      drag(layer, layer, [380, 280], [900, 900]);
      await render();
      expect(only<ArrowAnnotation>('arrow')).toMatchObject({ x2: 800, y2: 600 });
    });
  });

  describe('freehand lines', () => {
    beforeEach(() => ui.tool.set('pen'));

    /** A stroke through several points, like a real pointer trail. */
    function stroke(points: readonly (readonly [number, number])[]): void {
      const [first, ...rest] = points;
      pointer(layer, 'pointerdown', first[0], first[1]);
      for (const [x, y] of rest) {
        pointer(layer, 'pointermove', x, y);
      }
      const last = points[points.length - 1];
      pointer(layer, 'pointerup', last[0], last[1]);
    }

    it('follow the pointer and are thick enough to be seen', async () => {
      stroke([
        [100, 100],
        [120, 110],
        [140, 100],
        [160, 110],
      ]);
      await render();

      const line = only<PenAnnotation>('pen');
      expect(line.points[0]).toEqual({ x: 200, y: 200 });
      expect(line.points.at(-1)).toEqual({ x: 320, y: 220 });
      expect(line.points).toHaveLength(4);
      expect(line.color).toBe('#F04438');
      // 6 CSS pixels wide, i.e. 12 image pixels on a 2x screenshot.
      expect(line.strokeWidth).toBe(12);

      const paths = layer.querySelectorAll('[data-type="pen"] path');
      expect(paths).toHaveLength(3);
      expect(paths[1].getAttribute('stroke')).toBe('#F04438');
      expect(paths[1].getAttribute('stroke-width')).toBe('12');
      expect(paths[1].getAttribute('d')).toMatch(/^M200 200Q/);
    });

    it('use the colour and width chosen for the tool', async () => {
      ui.setColor('pen', '#171717');
      ui.penWidth.set(10);
      stroke([
        [100, 100],
        [150, 130],
      ]);
      await render();
      expect(only<PenAnnotation>('pen')).toMatchObject({ color: '#171717', strokeWidth: 20 });
    });

    it('skip points that are closer together than the eye can tell', async () => {
      stroke([
        [100, 100],
        [104, 100],
        [104.5, 100],
        [105, 100.5],
        [112, 100],
      ]);
      await render();
      expect(only<PenAnnotation>('pen').points).toHaveLength(3);
    });

    it('are not created by a click', async () => {
      click(layer, layer, 100, 100);
      stroke([
        [100, 100],
        [101, 101],
      ]);
      await render();
      expect(doc.isEmpty()).toBe(true);
    });

    it('stay unselected, so the next stroke can cross the previous one', async () => {
      stroke([
        [100, 100],
        [200, 100],
      ]);
      await render();
      expect(ui.selectedId()).toBeNull();
      const first = only<PenAnnotation>('pen');

      // Start the second stroke right on top of the first.
      const grab = layer.querySelector(`[data-id="${first.id}"]`)!;
      pointer(grab, 'pointerdown', 150, 100);
      pointer(layer, 'pointermove', 150, 140);
      pointer(layer, 'pointerup', 150, 180);
      await render();

      expect(doc.annotations()).toHaveLength(2);
      expect(doc.get(first.id)).toBe(first);
    });

    it('are one undo step each', async () => {
      stroke([
        [100, 100],
        [120, 130],
        [160, 100],
      ]);
      stroke([
        [200, 100],
        [220, 130],
      ]);
      await render();
      expect(doc.annotations()).toHaveLength(2);
      doc.undo();
      expect(doc.annotations()).toHaveLength(1);
      doc.undo();
      expect(doc.isEmpty()).toBe(true);
    });

    it('are selected and moved as a whole with the select tool', async () => {
      stroke([
        [100, 100],
        [200, 100],
      ]);
      await render();
      const id = only<PenAnnotation>('pen').id;
      ui.tool.set('select');
      await render();

      drag(node(id), layer, [150, 100], [170, 130]);
      await render();

      expect(ui.selectedId()).toBe(id);
      expect((doc.get(id) as PenAnnotation).points).toEqual([
        { x: 240, y: 260 },
        { x: 440, y: 260 },
      ]);
      // A frame shows the selection; a freehand line has no handles.
      expect(layer.querySelector('.frame')).not.toBeNull();
      expect(root().querySelectorAll('[data-handle]')).toHaveLength(0);
    });

    it('stay inside the picture', async () => {
      stroke([
        [380, 280],
        [900, 900],
      ]);
      await render();
      expect(only<PenAnnotation>('pen').points.at(-1)).toEqual({ x: 800, y: 600 });
    });
  });

  describe('crosses', () => {
    beforeEach(() => ui.tool.set('cross'));

    it('are drawn as a thin red diagonal X with resize handles', async () => {
      drag(layer, layer, [100, 80], [200, 120]);
      await render();

      const cross = only<CrossAnnotation>('cross');
      expect(cross).toMatchObject({
        x: 200,
        y: 160,
        width: 200,
        height: 80,
        color: '#F04438',
        // Thin 2 CSS px stroke -> 4 image px on a 2x screenshot.
        strokeWidth: 4,
      });
      expect(ui.selectedId()).toBe(cross.id);
      const paths = layer.querySelectorAll('[data-type="cross"] path');
      expect(paths).toHaveLength(3);
      expect(paths[1].getAttribute('stroke')).toBe('#F04438');
      expect(paths[1].getAttribute('stroke-width')).toBe('4');
      expect(paths[1].getAttribute('d')).toBe('M200 160L400 240M400 160L200 240');
      expect(root().querySelectorAll('[data-handle]')).toHaveLength(8);
    });

    it('are not created by a click or a flat drag', async () => {
      click(layer, layer, 100, 100);
      drag(layer, layer, [100, 100], [200, 100]);
      await render();
      expect(doc.isEmpty()).toBe(true);
      expect(doc.canUndo()).toBe(false);
    });

    it('draw a square X while Shift is held', async () => {
      drag(layer, layer, [100, 100], [180, 130], { shiftKey: true });
      await render();
      const cross = only<CrossAnnotation>('cross');
      expect(cross).toMatchObject({ x: 200, y: 200, width: 160, height: 160 });
    });

    it('can be moved and resized via handles as single undo steps', async () => {
      drag(layer, layer, [100, 100], [180, 140]);
      await render();
      const id = only<CrossAnnotation>('cross').id;

      drag(handle('se'), layer, [180, 140], [220, 170]);
      await render();
      expect(doc.get(id)).toMatchObject({ x: 200, y: 200, width: 240, height: 140 });

      ui.tool.set('select');
      await render();
      drag(node(id), layer, [150, 130], [170, 150]);
      await render();
      expect(doc.get(id)).toMatchObject({ x: 240, y: 240, width: 240, height: 140 });

      doc.undo();
      expect(doc.get(id)).toMatchObject({ x: 200, y: 200, width: 240, height: 140 });
      doc.undo();
      expect(doc.get(id)).toMatchObject({ x: 200, y: 200, width: 160, height: 80 });
    });

    it('stay inside the picture', async () => {
      drag(layer, layer, [350, 250], [900, 900]);
      await render();
      expect(only<CrossAnnotation>('cross')).toMatchObject({
        x: 700,
        y: 500,
        width: 100,
        height: 100,
      });
    });
  });

  describe('straight lines', () => {
    beforeEach(() => ui.tool.set('line'));

    it('always snap horizontally when dragged wider than tall', async () => {
      drag(layer, layer, [100, 100], [220, 125]);
      await render();

      const line = only<LineAnnotation>('line');
      expect(line).toMatchObject({
        x1: 200,
        y1: 200,
        x2: 440,
        y2: 200,
        color: '#F04438',
        // 3 CSS px stroke -> 6 image px on a 2x screenshot.
        strokeWidth: 6,
      });
      expect(ui.selectedId()).toBe(line.id);
      const paths = layer.querySelectorAll('[data-type="line"] path');
      expect(paths).toHaveLength(3);
      expect(paths[1].getAttribute('d')).toBe('M200 200L440 200');
      expect(root().querySelectorAll('[data-handle]')).toHaveLength(2);
    });

    it('always snap vertically when dragged taller than wide', async () => {
      drag(layer, layer, [100, 80], [120, 210]);
      await render();

      const line = only<LineAnnotation>('line');
      expect(line).toMatchObject({ x1: 200, y1: 160, x2: 200, y2: 420 });
    });

    it('are not created by a click or a tiny drag', async () => {
      click(layer, layer, 100, 100);
      drag(layer, layer, [100, 100], [104, 102]);
      await render();
      expect(doc.isEmpty()).toBe(true);
      expect(doc.canUndo()).toBe(false);
    });

    it('stay 90° when reshaped by dragging an endpoint handle', async () => {
      drag(layer, layer, [100, 100], [200, 110]);
      await render();
      const id = only<LineAnnotation>('line').id;

      // Drag end point down past 45°: flips cleanly to vertical.
      drag(handle('end'), layer, [200, 100], [115, 220]);
      await render();
      expect(doc.get(id)).toMatchObject({ x1: 200, y1: 200, x2: 200, y2: 440 });

      // Drag start point left: flips cleanly to horizontal relative to the fixed end.
      drag(handle('start'), layer, [100, 100], [50, 210]);
      await render();
      expect(doc.get(id)).toMatchObject({ x1: 100, y1: 440, x2: 200, y2: 440 });

      doc.undo();
      expect(doc.get(id)).toMatchObject({ x1: 200, y1: 200, x2: 200, y2: 440 });
    });

    it('can be moved as a whole and stay inside the picture', async () => {
      drag(layer, layer, [300, 100], [900, 120]);
      await render();
      const line = only<LineAnnotation>('line');
      expect(line).toMatchObject({ x1: 600, y1: 200, x2: 800, y2: 200 });

      ui.tool.set('select');
      await render();
      drag(node(line.id), layer, [350, 100], [330, 130]);
      await render();
      expect(doc.get(line.id)).toMatchObject({ x1: 560, y1: 260, x2: 760, y2: 260 });
    });
  });

  describe('highlights', () => {
    beforeEach(() => ui.tool.set('highlight'));

    it('are drawn as translucent yellow rectangles', async () => {
      drag(layer, layer, [200, 120], [50, 100]);
      await render();

      const highlight = only<HighlightAnnotation>('highlight');
      expect(highlight).toMatchObject({ x: 100, y: 200, width: 300, height: 40, color: '#FACC15' });
      expect(highlight.opacity).toBe(0.4);
      const rect = node(highlight.id);
      expect(rect.getAttribute('fill')).toBe('#FACC15');
      expect(rect.getAttribute('fill-opacity')).toBe('0.4');
      expect(root().querySelectorAll('[data-handle]')).toHaveLength(8);
    });

    it('use the colour and opacity chosen for the tool', async () => {
      ui.setColor('highlight', '#16A34A');
      ui.highlightOpacity.set(0.35);
      drag(layer, layer, [50, 100], [200, 120]);
      await render();
      expect(only<HighlightAnnotation>('highlight')).toMatchObject({
        color: '#16A34A',
        opacity: 0.35,
      });
    });

    it('are moved by dragging, as a single undo step', async () => {
      drag(layer, layer, [50, 100], [200, 120]);
      await render();
      const id = only<HighlightAnnotation>('highlight').id;
      ui.tool.set('select');
      await render();

      drag(node(id), layer, [100, 110], [130, 160]);
      await render();
      expect(doc.get(id)).toMatchObject({ x: 160, y: 300, width: 300, height: 40 });

      doc.undo();
      expect(doc.get(id)).toMatchObject({ x: 100, y: 200 });
      doc.undo();
      expect(doc.isEmpty()).toBe(true);
    });

    it('are resized with their handles', async () => {
      drag(layer, layer, [50, 100], [200, 120]);
      await render();
      const id = only<HighlightAnnotation>('highlight').id;

      drag(handle('se'), layer, [200, 120], [260, 150]);
      await render();
      expect(doc.get(id)).toMatchObject({ x: 100, y: 200, width: 420, height: 100 });

      drag(handle('n'), layer, [155, 100], [155, 80]);
      await render();
      expect(doc.get(id)).toMatchObject({ x: 100, y: 160, width: 420, height: 140 });
    });

    it('lie beneath arrows and text', async () => {
      doc.add({
        id: 't',
        type: 'text',
        color: '#F04438',
        x: 0,
        y: 0,
        text: 'x',
        fontSize: 48,
        fontWeight: 700,
      });
      drag(layer, layer, [50, 100], [200, 120]);
      await render();
      const order = [...layer.querySelectorAll('.annotation')].map((element) =>
        element.getAttribute('data-type'),
      );
      expect(order).toEqual(['highlight', 'text']);
    });
  });

  describe('text', () => {
    beforeEach(() => ui.tool.set('text'));

    it('is placed with one click and typed directly, large and bold', async () => {
      click(layer, layer, 100, 100);
      await render();
      expect(field()).not.toBeNull();
      expect(document.activeElement).toBe(field());

      await type('Hier klicken');
      await press('Escape');

      expect(field()).toBeNull();
      const text = only<TextAnnotation>('text');
      expect(text).toMatchObject({ text: 'Hier klicken', color: '#F04438', fontWeight: 700 });
      // 24 CSS pixels on a 2x screenshot.
      expect(text.fontSize).toBe(48);
      expect(text.x).toBe(200);
      // Vertically centred on the click: 200 − half of the 60 px line.
      expect(text.y).toBe(170);
      const glyphs = node(text.id).querySelectorAll('text');
      expect(glyphs).toHaveLength(2);
      expect(glyphs[1].getAttribute('fill')).toBe('#F04438');
      expect(glyphs[1].getAttribute('font-size')).toBe('48');
      expect(glyphs[1].textContent).toBe('Hier klicken');
    });

    it('is one undo step from click to finished text', async () => {
      click(layer, layer, 100, 100);
      await render();
      await type('F');
      await type('Fe');
      await type('Fehler!');
      await press('Escape');

      doc.undo();
      expect(doc.isEmpty()).toBe(true);
      expect(doc.canUndo()).toBe(false);
      doc.redo();
      expect(only<TextAnnotation>('text').text).toBe('Fehler!');
    });

    it('supports several lines; Enter does not end editing', async () => {
      click(layer, layer, 100, 100);
      await render();
      await press('Enter');
      expect(field()).not.toBeNull();

      await type('Warum ist\ndas so?');
      await press('Enter', { metaKey: true });

      const text = only<TextAnnotation>('text');
      expect(text.text).toBe('Warum ist\ndas so?');
      const spans = node(text.id).querySelectorAll('text:last-of-type tspan');
      expect([...spans].map((span) => span.textContent)).toEqual(['Warum ist', 'das so?']);
      const baselines = [...spans].map((span) => Number(span.getAttribute('y')));
      expect(baselines[1] - baselines[0]).toBeCloseTo(60, 6);
    });

    it('shows what is typed live in the picture', async () => {
      click(layer, layer, 100, 100);
      await render();
      await type('Fehl');
      expect(layer.querySelector('.annotation text:last-of-type')?.textContent).toBe('Fehl');
    });

    it('ends editing with a click outside, without creating anything else', async () => {
      click(layer, layer, 100, 100);
      await render();
      await type('Notiz');

      click(layer, layer, 300, 250);
      await render();

      expect(field()).toBeNull();
      expect(doc.annotations()).toHaveLength(1);
      expect(only<TextAnnotation>('text').text).toBe('Notiz');
    });

    it('ends editing when the field loses focus', async () => {
      click(layer, layer, 100, 100);
      await render();
      await type('Notiz');
      field()!.dispatchEvent(new FocusEvent('blur'));
      await render();
      expect(field()).toBeNull();
      expect(only<TextAnnotation>('text').text).toBe('Notiz');
    });

    it('drops a text that was left empty', async () => {
      click(layer, layer, 100, 100);
      await render();
      await type('   ');
      await press('Escape');
      expect(doc.isEmpty()).toBe(true);
      expect(doc.canUndo()).toBe(false);
      expect(ui.selectedId()).toBeNull();
    });

    it('trims trailing whitespace', async () => {
      click(layer, layer, 100, 100);
      await render();
      await type('Fehler!  \n\n');
      await press('Escape');
      expect(only<TextAnnotation>('text').text).toBe('Fehler!');
    });

    describe('existing text', () => {
      let id: string;

      beforeEach(async () => {
        click(layer, layer, 100, 100);
        await render();
        await type('Alt');
        await press('Escape');
        id = only<TextAnnotation>('text').id;
      });

      it('is edited again with a click of the text tool', async () => {
        click(node(id), layer, 110, 100);
        await render();
        expect(field()?.value).toBe('Alt');

        await type('Neu');
        await press('Escape');
        expect(doc.get(id)).toMatchObject({ text: 'Neu' });
        expect(doc.annotations()).toHaveLength(1);

        doc.undo();
        expect(doc.get(id)).toMatchObject({ text: 'Alt' });
      });

      it('is edited with a double click of the select tool', async () => {
        ui.tool.set('select');
        await render();
        node(id).dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
        await render();
        expect(field()?.value).toBe('Alt');
      });

      it('is moved by dragging and keeps its content', async () => {
        ui.tool.set('select');
        await render();
        drag(node(id), layer, [110, 100], [160, 140]);
        await render();
        expect(doc.get(id)).toMatchObject({ x: 300, y: 250, text: 'Alt' });
        expect(field()).toBeNull();
      });

      it('can also be dragged with the text tool', async () => {
        drag(node(id), layer, [110, 100], [140, 100]);
        await render();
        expect(doc.get(id)).toMatchObject({ x: 260 });
        expect(field()).toBeNull();
      });

      it('is deleted when its content is removed', async () => {
        click(node(id), layer, 110, 100);
        await render();
        await type('');
        await press('Escape');
        expect(doc.isEmpty()).toBe(true);
        doc.undo();
        expect(doc.get(id)).toMatchObject({ text: 'Alt' });
      });

      it('scales with its corner handles while the opposite corner stays put', async () => {
        ui.tool.set('select');
        ui.selectedId.set(id);
        await render();
        expect(root().querySelectorAll('[data-handle]')).toHaveLength(4);
        const before = doc.get(id) as TextAnnotation;

        // Text box: 72 × 60 image px at (200, 170). Drag its lower right
        // corner to twice the distance from the upper left one.
        drag(handle('se'), layer, [136, 115], [172, 145]);
        await render();

        const after = doc.get(id) as TextAnnotation;
        expect(after.fontSize).toBe(96);
        expect(after.x).toBe(before.x);
        expect(after.y).toBe(before.y);
        doc.undo();
        expect(doc.get(id)).toBe(before);
      });

      it('cannot be moved or lose keys to shortcuts while it is being edited', async () => {
        click(node(id), layer, 110, 100);
        await render();
        const before = doc.get(id);

        const key = new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true });
        const reachedDocument = vi.fn();
        document.addEventListener('keydown', reachedDocument);
        field()!.dispatchEvent(key);
        document.removeEventListener('keydown', reachedDocument);
        expect(reachedDocument).not.toHaveBeenCalled();

        expect(root().querySelectorAll('[data-handle]')).toHaveLength(0);
        expect(doc.get(id)).toBe(before);
      });
    });
  });

  describe('selection', () => {
    let arrowId: string;

    beforeEach(async () => {
      ui.tool.set('arrow');
      drag(layer, layer, [100, 100], [200, 150]);
      await render();
      arrowId = only<ArrowAnnotation>('arrow').id;
      ui.tool.set('select');
      ui.selectedId.set(null);
      await render();
    });

    it('selects on click and deselects on empty space', async () => {
      click(node(arrowId), layer, 150, 125);
      await render();
      expect(ui.selectedId()).toBe(arrowId);
      expect(root().querySelectorAll('[data-handle]')).toHaveLength(2);
      expect(doc.canUndo()).toBe(true);

      click(layer, layer, 350, 20);
      await render();
      expect(ui.selectedId()).toBeNull();
      expect(root().querySelectorAll('[data-handle]')).toHaveLength(0);
    });

    it('a plain click does not create an undo step', async () => {
      click(node(arrowId), layer, 150, 125);
      await render();
      doc.undo();
      expect(doc.isEmpty()).toBe(true);
    });

    it('a cancelled drag puts the object back', async () => {
      pointer(node(arrowId), 'pointerdown', 150, 125);
      pointer(layer, 'pointermove', 300, 250);
      await render();
      expect(doc.get(arrowId)).toMatchObject({ x1: 500 });

      expect(fixture.componentInstance.cancelDrag()).toBe(true);
      await render();
      expect(doc.get(arrowId)).toMatchObject({ x1: 200, y1: 200 });
      expect(fixture.componentInstance.cancelDrag()).toBe(false);
    });

    it('ignores other mouse buttons', async () => {
      pointer(layer, 'pointerdown', 350, 20, { button: 2 });
      await render();
      click(node(arrowId), layer, 150, 125);
      await render();
      expect(ui.selectedId()).toBe(arrowId);
    });
  });
});
