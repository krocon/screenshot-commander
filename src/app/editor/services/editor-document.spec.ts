import { ArrowAnnotation, HighlightAnnotation, TextAnnotation } from '../models/annotation';
import { EditorDocument } from './editor-document';

const arrow: ArrowAnnotation = {
  id: 'a1',
  type: 'arrow',
  color: '#F04438',
  x1: 0,
  y1: 0,
  x2: 100,
  y2: 50,
  strokeWidth: 5,
};
const highlight: HighlightAnnotation = {
  id: 'h1',
  type: 'highlight',
  color: '#FACC15',
  x: 10,
  y: 10,
  width: 80,
  height: 20,
  opacity: 0.4,
};
const text: TextAnnotation = {
  id: 't1',
  type: 'text',
  color: '#F04438',
  x: 5,
  y: 5,
  text: 'Hier klicken',
  fontSize: 24,
  fontWeight: 700,
};

describe('EditorDocument', () => {
  let doc: EditorDocument;

  beforeEach(() => {
    doc = new EditorDocument();
  });

  it('adds, replaces and removes annotations, each as one undoable step', () => {
    doc.add(arrow);
    doc.add(highlight);
    expect(doc.annotations()).toEqual([arrow, highlight]);
    expect(doc.get('h1')).toBe(highlight);

    doc.replace({ ...arrow, color: '#16A34A' }, 'recolor');
    expect(doc.get('a1')?.color).toBe('#16A34A');

    doc.remove('h1');
    expect(doc.annotations().map((a) => a.id)).toEqual(['a1']);

    doc.undo(); // delete
    expect(doc.annotations().map((a) => a.id)).toEqual(['a1', 'h1']);
    doc.undo(); // recolor
    expect(doc.get('a1')?.color).toBe('#F04438');
    doc.undo(); // add highlight
    doc.undo(); // add arrow
    expect(doc.isEmpty()).toBe(true);
    expect(doc.canUndo()).toBe(false);

    doc.redo();
    doc.redo();
    doc.redo();
    doc.redo();
    expect(doc.annotations().map((a) => a.id)).toEqual(['a1']);
    expect(doc.get('a1')?.color).toBe('#16A34A');
    expect(doc.canRedo()).toBe(false);
  });

  it('paints highlights below arrows below text, whatever the creation order', () => {
    doc.add(text);
    doc.add(arrow);
    doc.add(highlight);
    expect(doc.painted().map((a) => a.type)).toEqual(['highlight', 'arrow', 'text']);
    expect(doc.annotations().map((a) => a.type)).toEqual(['text', 'arrow', 'highlight']);
  });

  it('clear removes everything in one step', () => {
    doc.add(arrow);
    doc.add(text);
    doc.clear();
    expect(doc.isEmpty()).toBe(true);
    doc.undo();
    expect(doc.annotations()).toEqual([arrow, text]);
  });

  it('records a whole drag as a single undo step', () => {
    doc.add(arrow);
    doc.beginGesture();
    for (let step = 1; step <= 20; step++) {
      doc.preview({ ...arrow, x2: 100 + step, y2: 50 + step });
    }
    expect(doc.get('a1')).toMatchObject({ x2: 120, y2: 70 });
    expect(doc.commitGesture('reshape')).toBe(true);

    doc.undo();
    expect(doc.get('a1')).toBe(arrow);
    doc.undo();
    expect(doc.isEmpty()).toBe(true);
  });

  it('a gesture can create an object', () => {
    doc.beginGesture();
    doc.preview(highlight);
    doc.preview({ ...highlight, width: 200 });
    expect(doc.annotations()).toHaveLength(1);
    doc.commitGesture('add-highlight');
    expect(doc.get('h1')).toMatchObject({ width: 200 });
    doc.undo();
    expect(doc.isEmpty()).toBe(true);
  });

  it('a cancelled gesture leaves no trace', () => {
    doc.add(arrow);
    doc.beginGesture();
    doc.preview({ ...arrow, x2: 999 });
    doc.cancelGesture();
    expect(doc.get('a1')).toBe(arrow);

    doc.undo();
    expect(doc.isEmpty()).toBe(true);
    expect(doc.canUndo()).toBe(false);
  });

  it('a gesture that changes nothing is not recorded', () => {
    doc.add(arrow);
    doc.beginGesture();
    expect(doc.commitGesture('move')).toBe(false);
    doc.undo();
    expect(doc.isEmpty()).toBe(true);
    expect(doc.canUndo()).toBe(false);
  });

  it('previews outside of a gesture are ignored', () => {
    doc.add(arrow);
    doc.preview({ ...arrow, x2: 999 });
    doc.previewRemove('a1');
    expect(doc.get('a1')).toBe(arrow);
  });

  it('a gesture can delete an object', () => {
    doc.add(text);
    doc.beginGesture();
    doc.previewRemove('t1');
    doc.commitGesture('delete');
    expect(doc.isEmpty()).toBe(true);
    doc.undo();
    expect(doc.get('t1')).toBe(text);
  });

  it('undo during a gesture discards the gesture first', () => {
    doc.add(arrow);
    doc.add(highlight);
    doc.beginGesture();
    doc.preview({ ...highlight, x: 500 });
    doc.undo();
    expect(doc.annotations()).toEqual([arrow]);
  });

  it('a new action clears redo', () => {
    doc.add(arrow);
    doc.undo();
    expect(doc.canRedo()).toBe(true);
    doc.add(highlight);
    expect(doc.canRedo()).toBe(false);
  });

  it('reset empties document and history', () => {
    doc.add(arrow);
    doc.add(text);
    doc.undo();
    doc.reset();
    expect(doc.isEmpty()).toBe(true);
    expect(doc.canUndo()).toBe(false);
    expect(doc.canRedo()).toBe(false);
  });
});
