import {
  KeyStroke,
  acceleratorKeys,
  formatAccelerator,
  primaryModifier,
  recordShortcut,
} from './accelerator';

function stroke(code: string, modifiers: Partial<KeyStroke> = {}): KeyStroke {
  return { code, ctrlKey: false, altKey: false, shiftKey: false, metaKey: false, ...modifiers };
}

describe('accelerators', () => {
  it('records the default shortcut', () => {
    expect(recordShortcut(stroke('Digit4', { ctrlKey: true, shiftKey: true }), false)).toEqual({
      kind: 'ok',
      accelerator: 'Ctrl+Shift+4',
    });
  });

  it('names the meta key per platform', () => {
    const event = stroke('Digit4', { metaKey: true, shiftKey: true });
    expect(recordShortcut(event, true)).toEqual({ kind: 'ok', accelerator: 'Shift+Cmd+4' });
    expect(recordShortcut(event, false)).toEqual({ kind: 'ok', accelerator: 'Shift+Super+4' });
  });

  it('keeps waiting while only modifiers are held', () => {
    expect(recordShortcut(stroke('ShiftLeft', { shiftKey: true }), true).kind).toBe('pending');
    expect(recordShortcut(stroke('MetaRight', { metaKey: true }), true).kind).toBe('pending');
  });

  it('rejects keys that would hijack normal typing', () => {
    expect(recordShortcut(stroke('KeyA'), false).kind).toBe('invalid');
    expect(recordShortcut(stroke('Digit4', { shiftKey: true }), false).kind).toBe('invalid');
    expect(recordShortcut(stroke('Unidentified', { ctrlKey: true }), false).kind).toBe('invalid');
  });

  it('accepts letters, function keys and named keys', () => {
    expect(recordShortcut(stroke('KeyS', { altKey: true, shiftKey: true }), false)).toEqual({
      kind: 'ok',
      accelerator: 'Alt+Shift+S',
    });
    expect(recordShortcut(stroke('F9'), false)).toEqual({ kind: 'ok', accelerator: 'F9' });
    expect(recordShortcut(stroke('Space', { ctrlKey: true, altKey: true }), false)).toEqual({
      kind: 'ok',
      accelerator: 'Ctrl+Alt+Space',
    });
  });

  it('shows macOS shortcuts as key symbols', () => {
    expect(acceleratorKeys('Cmd+Shift+4', 'macos')).toEqual(['⌘', '⇧', '4']);
    expect(formatAccelerator('Ctrl+Shift+4', 'macos')).toBe('⌃⇧4');
    expect(formatAccelerator('Alt+Cmd+Digit7', 'macos')).toBe('⌥⌘7');
  });

  it('shows Windows and Linux shortcuts as words', () => {
    expect(formatAccelerator('Ctrl+Shift+4', 'windows')).toBe('Ctrl+Shift+4');
    expect(formatAccelerator('Shift+Super+KeyS', 'windows')).toBe('Shift+Win+S');
    expect(formatAccelerator('Shift+Super+S', 'linux')).toBe('Shift+Super+S');
    expect(formatAccelerator('CmdOrCtrl+Space', 'linux')).toBe('Ctrl+Space');
  });

  it('labels the in-app modifier', () => {
    expect(primaryModifier('macos')).toBe('⌘');
    expect(primaryModifier('windows')).toBe('Ctrl+');
  });
});
