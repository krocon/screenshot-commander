/** The four inks of the toolbar, in the order they are shown. */
export const PALETTE = [
  { id: 'red', value: '#F04438' },
  { id: 'green', value: '#16A34A' },
  { id: 'yellow', value: '#FACC15' },
  { id: 'black', value: '#171717' },
] as const;

export type PaletteId = (typeof PALETTE)[number]['id'];

export const DEFAULT_COLOR: string = PALETTE[0].value;
export const DEFAULT_HIGHLIGHT_COLOR: string = PALETTE[2].value;

export const MIN_HIGHLIGHT_OPACITY = 0.15;
export const MAX_HIGHLIGHT_OPACITY = 0.8;
export const DEFAULT_HIGHLIGHT_OPACITY = 0.4;

const HALO_LIGHT = '#FFFFFF';
const HALO_DARK = '#171717';

export function isHexColor(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}

/** Upper-cased `#RRGGBB`, or the fallback for anything else. */
export function normalizeColor(
  value: string | null | undefined,
  fallback: string = DEFAULT_COLOR,
): string {
  return value && isHexColor(value.trim()) ? value.trim().toUpperCase() : fallback;
}

export function clampOpacity(value: number): number {
  if (!Number.isFinite(value)) {
    return DEFAULT_HIGHLIGHT_OPACITY;
  }
  return Math.min(Math.max(value, MIN_HIGHLIGHT_OPACITY), MAX_HIGHLIGHT_OPACITY);
}

/** WCAG relative luminance (0 = black, 1 = white). */
export function relativeLuminance(hex: string): number {
  const color = normalizeColor(hex, '#000000');
  const channel = (offset: number) => {
    const value = parseInt(color.slice(offset, offset + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/**
 * Outline colour that keeps text and arrows legible on any screenshot:
 * white around dark inks, near-black around light ones (yellow).
 */
export function haloColor(hex: string): string {
  return relativeLuminance(hex) > 0.5 ? HALO_DARK : HALO_LIGHT;
}
