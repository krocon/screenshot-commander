import { FakeMeasurer } from '../../testing/fakes';
import {
  Annotation,
  ArrowAnnotation,
  CrossAnnotation,
  HighlightAnnotation,
  LineAnnotation,
  PenAnnotation,
  TextAnnotation,
} from '../models/annotation';
import { arrowPath, crossPath, linePath, penPath } from '../models/geometry';
import { layoutText, textHaloWidth } from '../models/text-layout';
import {
  arrowHaloWidth,
  penHaloWidth,
  renderAnnotations,
  strokeHaloWidth,
} from './annotation-renderer';

/** Stands in for the browser's Path2D, which jsdom does not have. */
class FakePath2D {
  constructor(readonly data: string) {}
}

type Operation = Record<string, unknown> & { op: string };

/** A 2d context that records what is painted and with which state. */
class RecordingContext {
  readonly operations: Operation[] = [];
  globalAlpha = 1;
  fillStyle = '#000000';
  strokeStyle = '#000000';
  lineWidth = 1;
  lineJoin = 'miter';
  lineCap = 'butt';
  font = '10px sans-serif';
  textBaseline = 'alphabetic';
  textAlign = 'start';
  private stack: Record<string, unknown>[] = [];
  private pendingRect: number[] | null = null;

  private state(): Record<string, unknown> {
    return {
      globalAlpha: this.globalAlpha,
      fillStyle: this.fillStyle,
      strokeStyle: this.strokeStyle,
      lineWidth: this.lineWidth,
      lineJoin: this.lineJoin,
      lineCap: this.lineCap,
      font: this.font,
    };
  }
  save(): void {
    this.stack.push({
      ...this.state(),
      textBaseline: this.textBaseline,
      textAlign: this.textAlign,
    });
  }
  restore(): void {
    Object.assign(this, this.stack.pop());
  }
  beginPath(): void {
    this.pendingRect = null;
  }
  roundRect(x: number, y: number, width: number, height: number, radius: number): void {
    this.pendingRect = [x, y, width, height, radius];
  }
  fill(path?: FakePath2D): void {
    this.operations.push({ op: 'fill', path: path?.data, rect: this.pendingRect, ...this.state() });
  }
  stroke(path?: FakePath2D): void {
    this.operations.push({ op: 'stroke', path: path?.data, ...this.state() });
  }
  fillText(text: string, x: number, y: number): void {
    this.operations.push({ op: 'fillText', text, x, y, ...this.state() });
  }
  strokeText(text: string, x: number, y: number): void {
    this.operations.push({ op: 'strokeText', text, x, y, ...this.state() });
  }
}

const highlight: HighlightAnnotation = {
  id: 'h',
  type: 'highlight',
  color: '#FACC15',
  x: 20,
  y: 30,
  width: 200,
  height: 40,
  opacity: 0.4,
};
const arrow: ArrowAnnotation = {
  id: 'a',
  type: 'arrow',
  color: '#F04438',
  x1: 300,
  y1: 300,
  x2: 100,
  y2: 100,
  strokeWidth: 10,
};
const text: TextAnnotation = {
  id: 't',
  type: 'text',
  color: '#F04438',
  x: 50,
  y: 60,
  text: 'Hier klicken\nFehler!',
  fontSize: 48,
  fontWeight: 700,
};

const pen: PenAnnotation = {
  id: 'p',
  type: 'pen',
  color: '#171717',
  points: [
    { x: 400, y: 100 },
    { x: 450, y: 160 },
    { x: 520, y: 120 },
  ],
  strokeWidth: 12,
};

const cross: CrossAnnotation = {
  id: 'c',
  type: 'cross',
  color: '#F04438',
  x: 100,
  y: 80,
  width: 90,
  height: 50,
  strokeWidth: 4,
};

const straightLine: LineAnnotation = {
  id: 'l',
  type: 'line',
  color: '#16A34A',
  x1: 60,
  y1: 200,
  x2: 260,
  y2: 200,
  strokeWidth: 6,
};

function render(annotations: readonly Annotation[]): Operation[] {
  const context = new RecordingContext();
  renderAnnotations(
    context as unknown as CanvasRenderingContext2D,
    annotations,
    new FakeMeasurer(),
    { unit: 2 },
  );
  return context.operations;
}

describe('renderAnnotations (export path)', () => {
  beforeAll(() => {
    (globalThis as { Path2D?: unknown }).Path2D ??= FakePath2D;
  });

  it('paints nothing for an empty document', () => {
    expect(render([])).toEqual([]);
  });

  it('paints a highlight as a translucent rounded rectangle', () => {
    expect(render([highlight])).toEqual([
      expect.objectContaining({
        op: 'fill',
        rect: [20, 30, 200, 40, 6],
        fillStyle: '#FACC15',
        globalAlpha: 0.4,
      }),
    ]);
  });

  it('paints an arrow with the shared outline: contrast stroke first, colour on top', () => {
    const operations = render([arrow]);
    const outline = arrowPath(arrow);
    expect(operations).toEqual([
      expect.objectContaining({
        op: 'stroke',
        path: outline,
        strokeStyle: '#FFFFFF',
        lineWidth: arrowHaloWidth(arrow),
        lineJoin: 'round',
        globalAlpha: 1,
      }),
      expect.objectContaining({ op: 'fill', path: outline, fillStyle: '#F04438', globalAlpha: 1 }),
    ]);
  });

  it('paints a freehand line as a round stroke over a slightly wider contrast stroke', () => {
    const operations = render([pen]);
    const line = penPath(pen.points);
    expect(operations).toEqual([
      expect.objectContaining({
        op: 'stroke',
        path: line,
        strokeStyle: '#FFFFFF',
        lineWidth: penHaloWidth(pen),
        lineCap: 'round',
        lineJoin: 'round',
      }),
      expect.objectContaining({
        op: 'stroke',
        path: line,
        strokeStyle: '#171717',
        lineWidth: 12,
        lineCap: 'round',
      }),
    ]);
    expect(penHaloWidth(pen)).toBeGreaterThan(pen.strokeWidth);
  });

  it('paints a cross as a thin diagonal X over a contrast stroke', () => {
    const operations = render([cross]);
    const shape = crossPath(cross);
    expect(operations).toEqual([
      expect.objectContaining({
        op: 'stroke',
        path: shape,
        strokeStyle: '#FFFFFF',
        lineWidth: strokeHaloWidth(cross.strokeWidth),
        lineCap: 'round',
        lineJoin: 'round',
      }),
      expect.objectContaining({
        op: 'stroke',
        path: shape,
        strokeStyle: '#F04438',
        lineWidth: 4,
        lineCap: 'round',
      }),
    ]);
  });

  it('paints a straight line over a contrast stroke', () => {
    const operations = render([straightLine]);
    const shape = linePath(straightLine);
    expect(operations).toEqual([
      expect.objectContaining({
        op: 'stroke',
        path: shape,
        strokeStyle: '#FFFFFF',
        lineWidth: strokeHaloWidth(straightLine.strokeWidth),
        lineCap: 'round',
        lineJoin: 'round',
      }),
      expect.objectContaining({
        op: 'stroke',
        path: shape,
        strokeStyle: '#16A34A',
        lineWidth: 6,
        lineCap: 'round',
      }),
    ]);
  });

  it('paints text at the layout baselines, all outlines before all fills', () => {
    const operations = render([text]);
    const layout = layoutText(text, new FakeMeasurer());

    expect(operations.map((operation) => operation.op)).toEqual([
      'strokeText',
      'strokeText',
      'fillText',
      'fillText',
    ]);
    for (const [index, line] of layout.lines.entries()) {
      for (const operation of [operations[index], operations[index + 2]]) {
        expect(operation).toMatchObject({ text: line.text, x: line.x, y: line.baseline });
      }
    }
    expect(operations[0]).toMatchObject({
      strokeStyle: '#FFFFFF',
      lineWidth: textHaloWidth(48),
      lineJoin: 'round',
    });
    expect(operations[2]).toMatchObject({ fillStyle: '#F04438' });
    expect(String(operations[2]['font'])).toMatch(/^700 48px /);
  });

  it('uses a dark outline around light inks', () => {
    const [stroke] = render([{ ...text, text: 'x', color: '#FACC15' }]);
    expect(stroke).toMatchObject({ op: 'strokeText', strokeStyle: '#171717' });
  });

  it('skips empty lines but keeps their line height', () => {
    const operations = render([{ ...text, text: 'a\n\nb' }]);
    const baselines = operations
      .filter((operation) => operation.op === 'fillText')
      .map((operation) => operation['y'] as number);
    expect(baselines).toHaveLength(2);
    expect(baselines[1] - baselines[0]).toBe(2 * 48 * 1.25);
  });

  it('stacks highlight, arrow, text regardless of creation order', () => {
    const operations = render([text, arrow, highlight]);
    expect(operations.map((operation) => operation.op)).toEqual([
      'fill', // highlight
      'stroke', // arrow outline
      'fill', // arrow
      'strokeText',
      'strokeText',
      'fillText',
      'fillText',
    ]);
    expect(operations[0]['rect']).not.toBeNull();
  });

  it('never lets one object change how the next is painted', () => {
    const operations = render([highlight, arrow]);
    // The arrow is painted opaque although the highlight set an alpha before.
    expect(operations[1]['globalAlpha']).toBe(1);
    expect(operations[2]['globalAlpha']).toBe(1);
  });

  it('paints only what is in the document – there is nothing else it could paint', () => {
    // Selection, handles and focus are editor state and not even an input here.
    expect(renderAnnotations.length).toBe(4);
    expect(render([highlight, arrow, text])).toHaveLength(7);
  });

  it('ignores degenerate shapes', () => {
    expect(render([{ ...highlight, width: 0 }])).toEqual([]);
    expect(render([{ ...arrow, x2: arrow.x1, y2: arrow.y1 }])).toEqual([]);
    expect(render([{ ...pen, points: [pen.points[0]] }])).toEqual([]);
    expect(render([{ ...cross, width: 0 }])).toEqual([]);
    expect(render([{ ...straightLine, x2: straightLine.x1, y2: straightLine.y1 }])).toEqual([]);
  });
});
