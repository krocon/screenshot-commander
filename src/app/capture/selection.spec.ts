import {
  MIN_SELECTION_PX,
  imageRectToView,
  isUsableSelection,
  selectionToImageRect,
} from './selection';

describe('overlay selection coordinates', () => {
  const view = { width: 1728, height: 1117 };

  it('maps CSS pixels 1:1 on a standard display', () => {
    const image = { width: 1920, height: 1080 };
    const rect = selectionToImageRect({ x: 100, y: 50 }, { x: 400, y: 250 }, image, image);
    expect(rect).toEqual({ x: 100, y: 50, width: 300, height: 200 });
  });

  it('doubles every coordinate on a Retina display', () => {
    const image = { width: 3456, height: 2234 };
    const rect = selectionToImageRect({ x: 100, y: 50 }, { x: 400, y: 250 }, view, image);
    expect(rect).toEqual({ x: 200, y: 100, width: 600, height: 400 });
  });

  it('handles fractional scaling (Windows at 150 %)', () => {
    const logical = { width: 1280, height: 720 };
    const image = { width: 1920, height: 1080 };
    const rect = selectionToImageRect({ x: 10.4, y: 20.2 }, { x: 110.7, y: 80.9 }, logical, image);
    // 15.6 → 16, 30.3 → 30, 166.05 → 166, 121.35 → 121
    expect(rect).toEqual({ x: 16, y: 30, width: 150, height: 91 });
  });

  it('does not depend on the drag direction', () => {
    const image = { width: 3456, height: 2234 };
    const forward = selectionToImageRect({ x: 100, y: 50 }, { x: 400, y: 250 }, view, image);
    const backward = selectionToImageRect({ x: 400, y: 250 }, { x: 100, y: 50 }, view, image);
    const mixed = selectionToImageRect({ x: 400, y: 50 }, { x: 100, y: 250 }, view, image);
    expect(backward).toEqual(forward);
    expect(mixed).toEqual(forward);
  });

  it('clamps a drag that leaves the display', () => {
    const image = { width: 3456, height: 2234 };
    const rect = selectionToImageRect({ x: -40, y: 1000 }, { x: 5000, y: 9000 }, view, image);
    expect(rect).toEqual({ x: 0, y: 2000, width: 3456, height: 234 });
  });

  it('survives a window without size', () => {
    const rect = selectionToImageRect(
      { x: 1, y: 1 },
      { x: 2, y: 2 },
      { width: 0, height: 0 },
      { width: 100, height: 100 },
    );
    expect(rect).toEqual({ x: 0, y: 0, width: 0, height: 0 });
  });

  it('maps back to the view on the pixel grid', () => {
    const image = { width: 3456, height: 2234 };
    const rect = selectionToImageRect({ x: 100.3, y: 50.2 }, { x: 400.4, y: 250.1 }, view, image);
    const box = imageRectToView(rect, view, image);
    // Every edge sits on a physical pixel boundary: a multiple of 0.5 CSS px.
    for (const edge of [box.x, box.y, box.x + box.width, box.y + box.height]) {
      expect(Number.isInteger(edge * 2)).toBe(true);
    }
    expect(box.width * 2).toBe(rect.width);
  });

  it('treats clicks and slivers as no selection', () => {
    expect(isUsableSelection({ x: 0, y: 0, width: 0, height: 0 })).toBe(false);
    expect(isUsableSelection({ x: 0, y: 0, width: 300, height: MIN_SELECTION_PX - 1 })).toBe(false);
    expect(
      isUsableSelection({ x: 0, y: 0, width: MIN_SELECTION_PX, height: MIN_SELECTION_PX }),
    ).toBe(true);
  });
});
