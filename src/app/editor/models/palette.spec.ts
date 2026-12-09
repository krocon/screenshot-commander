import {
  DEFAULT_HIGHLIGHT_OPACITY,
  MAX_HIGHLIGHT_OPACITY,
  MIN_HIGHLIGHT_OPACITY,
  PALETTE,
  clampOpacity,
  haloColor,
  isHexColor,
  normalizeColor,
  relativeLuminance,
} from './palette';

describe('palette', () => {
  it('offers red, green, yellow and black in that order', () => {
    expect(PALETTE.map((ink) => [ink.id, ink.value])).toEqual([
      ['red', '#F04438'],
      ['green', '#16A34A'],
      ['yellow', '#FACC15'],
      ['black', '#171717'],
    ]);
  });

  it('highlighter opacity defaults to 35–45 % and stays translucent', () => {
    expect(DEFAULT_HIGHLIGHT_OPACITY).toBeGreaterThanOrEqual(0.35);
    expect(DEFAULT_HIGHLIGHT_OPACITY).toBeLessThanOrEqual(0.45);
    expect(clampOpacity(0)).toBe(MIN_HIGHLIGHT_OPACITY);
    expect(clampOpacity(1)).toBe(MAX_HIGHLIGHT_OPACITY);
    expect(MAX_HIGHLIGHT_OPACITY).toBeLessThan(1);
    expect(clampOpacity(0.5)).toBe(0.5);
    expect(clampOpacity(Number.NaN)).toBe(DEFAULT_HIGHLIGHT_OPACITY);
  });

  it('validates and normalises hex colours', () => {
    expect(isHexColor('#F04438')).toBe(true);
    expect(isHexColor('#f04438')).toBe(true);
    expect(isHexColor('F04438')).toBe(false);
    expect(isHexColor('#F0443')).toBe(false);
    expect(normalizeColor(' #facc15 ')).toBe('#FACC15');
    expect(normalizeColor('red')).toBe('#F04438');
    expect(normalizeColor(null, '#171717')).toBe('#171717');
  });

  it('computes relative luminance', () => {
    expect(relativeLuminance('#000000')).toBe(0);
    expect(relativeLuminance('#FFFFFF')).toBeCloseTo(1, 5);
    expect(relativeLuminance('#FACC15')).toBeGreaterThan(relativeLuminance('#F04438'));
  });

  it('outlines dark inks in white and light inks in near-black', () => {
    expect(haloColor('#F04438')).toBe('#FFFFFF');
    expect(haloColor('#16A34A')).toBe('#FFFFFF');
    expect(haloColor('#171717')).toBe('#FFFFFF');
    expect(haloColor('#FACC15')).toBe('#171717');
    expect(haloColor('#FFFFFF')).toBe('#171717');
  });
});
