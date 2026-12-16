import {
  Annotation,
  ArrowAnnotation,
  CrossAnnotation,
  HighlightAnnotation,
  LineAnnotation,
  PenAnnotation,
  TextAnnotation,
  inPaintOrder,
  newAnnotationId,
  translate,
} from './annotation';

const arrow = (id: string): ArrowAnnotation => ({
  id,
  type: 'arrow',
  color: '#F04438',
  x1: 10,
  y1: 20,
  x2: 110,
  y2: 70,
  strokeWidth: 5,
});
const highlight = (id: string): HighlightAnnotation => ({
  id,
  type: 'highlight',
  color: '#FACC15',
  x: 10,
  y: 20,
  width: 100,
  height: 30,
  opacity: 0.4,
});
const text = (id: string): TextAnnotation => ({
  id,
  type: 'text',
  color: '#171717',
  x: 10,
  y: 20,
  text: 'Fehler!',
  fontSize: 24,
  fontWeight: 700,
});

const pen = (id: string): PenAnnotation => ({
  id,
  type: 'pen',
  color: '#16A34A',
  points: [
    { x: 10, y: 20 },
    { x: 40, y: 25 },
    { x: 70, y: 20 },
  ],
  strokeWidth: 6,
});

const cross = (id: string): CrossAnnotation => ({
  id,
  type: 'cross',
  color: '#F04438',
  x: 10,
  y: 20,
  width: 60,
  height: 40,
  strokeWidth: 4,
});

const line = (id: string): LineAnnotation => ({
  id,
  type: 'line',
  color: '#171717',
  x1: 10,
  y1: 20,
  x2: 110,
  y2: 20,
  strokeWidth: 6,
});

describe('annotation model', () => {
  it('orders layers highlight < arrow < text and keeps creation order inside a layer', () => {
    const list: Annotation[] = [
      text('t1'),
      arrow('a1'),
      highlight('h1'),
      arrow('a2'),
      highlight('h2'),
      text('t2'),
    ];
    expect(inPaintOrder(list).map((a) => a.id)).toEqual(['h1', 'h2', 'a1', 'a2', 't1', 't2']);
  });

  it('keeps freehand lines, crosses, straight lines and arrows in one layer, between highlights and text', () => {
    const list: Annotation[] = [
      text('t1'),
      pen('p1'),
      cross('c1'),
      arrow('a1'),
      highlight('h1'),
      line('l1'),
      pen('p2'),
    ];
    expect(inPaintOrder(list).map((a) => a.id)).toEqual(['h1', 'p1', 'c1', 'a1', 'l1', 'p2', 't1']);
  });

  it('does not modify the list it orders', () => {
    const list: Annotation[] = [text('t1'), highlight('h1')];
    inPaintOrder(list);
    expect(list.map((a) => a.id)).toEqual(['t1', 'h1']);
  });

  it('translates every kind of annotation without touching its other properties', () => {
    expect(translate(arrow('a'), 5, -10)).toEqual({
      ...arrow('a'),
      x1: 15,
      y1: 10,
      x2: 115,
      y2: 60,
    });
    expect(translate(highlight('h'), 5, -10)).toEqual({ ...highlight('h'), x: 15, y: 10 });
    expect(translate(text('t'), 5, -10)).toEqual({ ...text('t'), x: 15, y: 10 });
    expect(translate(pen('p'), 5, -10)).toEqual({
      ...pen('p'),
      points: [
        { x: 15, y: 10 },
        { x: 45, y: 15 },
        { x: 75, y: 10 },
      ],
    });
    expect(translate(cross('c'), 5, -10)).toEqual({ ...cross('c'), x: 15, y: 10 });
    expect(translate(line('l'), 5, -10)).toEqual({
      ...line('l'),
      x1: 15,
      y1: 10,
      x2: 115,
      y2: 10,
    });
  });

  it('creates unique ids', () => {
    const ids = new Set(Array.from({ length: 200 }, () => newAnnotationId()));
    expect(ids.size).toBe(200);
  });
});
