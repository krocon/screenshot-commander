import { FakeMeasurer } from '../../testing/fakes';
import {
  DEFAULT_FONT_SIZE,
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  TEXT_FONT_WEIGHT,
  TEXT_LINE_HEIGHT,
  clampFontSize,
  fontShorthand,
  layoutText,
  stepFontSize,
  textBounds,
  textHaloWidth,
} from './text-layout';

const measurer = new FakeMeasurer();

describe('text layout', () => {
  it('uses a large, bold default', () => {
    expect(DEFAULT_FONT_SIZE).toBeGreaterThanOrEqual(22);
    expect(DEFAULT_FONT_SIZE).toBeLessThanOrEqual(26);
    expect(TEXT_FONT_WEIGHT).toBeGreaterThanOrEqual(600);
    expect(fontShorthand(48)).toMatch(/^700 48px "Helvetica Neue"/);
  });

  it('places the first baseline like a browser line box', () => {
    const layout = layoutText(
      { x: 40, y: 100, text: 'Fehler!', fontSize: 40, fontWeight: 700 },
      measurer,
    );
    // line height 50, ascent 32, descent 8 → 5 px half-leading above the ascent
    expect(layout.lineHeight).toBe(40 * TEXT_LINE_HEIGHT);
    expect(layout.lines).toEqual([{ text: 'Fehler!', x: 40, baseline: 137 }]);
    expect(layout.width).toBe(7 * 20);
    expect(layout.height).toBe(50);
  });

  it('lays out one line per line break, including empty lines', () => {
    const layout = layoutText(
      { x: 0, y: 0, text: 'Hier klicken\n\nWarum?', fontSize: 20, fontWeight: 700 },
      measurer,
    );
    expect(layout.lines.map((line) => line.text)).toEqual(['Hier klicken', '', 'Warum?']);
    expect(layout.lines.map((line) => line.baseline)).toEqual([18.5, 43.5, 68.5]);
    expect(layout.width).toBe(12 * 10);
    expect(layout.height).toBe(75);
    expect(textBounds({ x: 3, y: 4 }, layout)).toEqual({ x: 3, y: 4, width: 120, height: 75 });
  });

  it('scales linearly with the font size (HiDPI)', () => {
    const at1x = layoutText({ x: 0, y: 0, text: 'Abc', fontSize: 24, fontWeight: 700 }, measurer);
    const at2x = layoutText({ x: 0, y: 0, text: 'Abc', fontSize: 48, fontWeight: 700 }, measurer);
    expect(at2x.width).toBe(2 * at1x.width);
    expect(at2x.height).toBe(2 * at1x.height);
    expect(at2x.lines[0].baseline).toBe(2 * at1x.lines[0].baseline);
  });

  it('keeps font sizes in range', () => {
    expect(clampFontSize(2)).toBe(MIN_FONT_SIZE);
    expect(clampFontSize(9999)).toBe(MAX_FONT_SIZE);
    expect(clampFontSize(23.6)).toBe(24);
    expect(stepFontSize(24, 1)).toBe(28);
    expect(stepFontSize(24, -1)).toBe(20);
    expect(stepFontSize(MAX_FONT_SIZE, 1)).toBeNull();
    expect(stepFontSize(MIN_FONT_SIZE, -1)).toBeNull();
    expect(textHaloWidth(50)).toBe(9);
    expect(textHaloWidth(5)).toBe(2);
  });
});
