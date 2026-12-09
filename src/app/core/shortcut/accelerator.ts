/**
 * Accelerator strings such as `Ctrl+Shift+4`: building them from key events
 * (shortcut recorder) and turning them into what is printed on the keys.
 */

const MODIFIER_CODES = new Set([
  'ShiftLeft',
  'ShiftRight',
  'ControlLeft',
  'ControlRight',
  'AltLeft',
  'AltRight',
  'MetaLeft',
  'MetaRight',
  'OSLeft',
  'OSRight',
  'CapsLock',
  'Fn',
]);

/** Non-letter keys that make sense in a global shortcut, by `KeyboardEvent.code`. */
const NAMED_KEYS = new Set([
  'Space',
  'Minus',
  'Equal',
  'Comma',
  'Period',
  'Slash',
  'Semicolon',
  'Quote',
  'BracketLeft',
  'BracketRight',
  'Backslash',
  'Backquote',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Home',
  'End',
  'PageUp',
  'PageDown',
  'Insert',
  'PrintScreen',
]);

export interface KeyStroke {
  readonly code: string;
  readonly ctrlKey: boolean;
  readonly altKey: boolean;
  readonly shiftKey: boolean;
  readonly metaKey: boolean;
}

function mainKey(code: string): string | null {
  if (/^Digit\d$/.test(code)) {
    return code.slice(5);
  }
  if (/^Key[A-Z]$/.test(code)) {
    return code.slice(3);
  }
  if (/^F([1-9]|1\d|2[0-4])$/.test(code) || NAMED_KEYS.has(code)) {
    return code;
  }
  return null;
}

export type RecordedShortcut =
  | { readonly kind: 'pending' } // only modifiers so far
  | { readonly kind: 'invalid' } // would hijack normal typing
  | { readonly kind: 'ok'; readonly accelerator: string };

/**
 * Translates a key press into an accelerator. A usable shortcut needs
 * Ctrl, Alt or Cmd/Super (function keys work on their own).
 */
export function recordShortcut(event: KeyStroke, isMac: boolean): RecordedShortcut {
  if (MODIFIER_CODES.has(event.code)) {
    return { kind: 'pending' };
  }
  const key = mainKey(event.code);
  if (!key) {
    return { kind: 'invalid' };
  }
  const isFunctionKey = /^F\d+$/.test(key);
  if (!event.ctrlKey && !event.altKey && !event.metaKey && !isFunctionKey) {
    return { kind: 'invalid' };
  }
  const parts: string[] = [];
  if (event.ctrlKey) parts.push('Ctrl');
  if (event.altKey) parts.push('Alt');
  if (event.shiftKey) parts.push('Shift');
  if (event.metaKey) parts.push(isMac ? 'Cmd' : 'Super');
  parts.push(key);
  return { kind: 'ok', accelerator: parts.join('+') };
}

const MAC_SYMBOLS: Readonly<Record<string, string>> = {
  ctrl: '⌃',
  control: '⌃',
  alt: '⌥',
  option: '⌥',
  shift: '⇧',
  cmd: '⌘',
  command: '⌘',
  super: '⌘',
  cmdorctrl: '⌘',
  commandorcontrol: '⌘',
};

const PC_LABELS: Readonly<Record<string, string>> = {
  ctrl: 'Ctrl',
  control: 'Ctrl',
  alt: 'Alt',
  option: 'Alt',
  shift: 'Shift',
  cmd: 'Super',
  command: 'Super',
  super: 'Super',
  cmdorctrl: 'Ctrl',
  commandorcontrol: 'Ctrl',
};

const KEY_LABELS: Readonly<Record<string, string>> = {
  space: 'Space',
  minus: '-',
  equal: '=',
  comma: ',',
  period: '.',
  slash: '/',
  semicolon: ';',
  quote: "'",
  bracketleft: '[',
  bracketright: ']',
  backslash: '\\',
  backquote: '`',
  arrowup: '↑',
  arrowdown: '↓',
  arrowleft: '←',
  arrowright: '→',
};

/** The labels of the keys of an accelerator, e.g. `['⌘', '⇧', '4']`. */
export function acceleratorKeys(accelerator: string, os: string): string[] {
  const isMac = os === 'macos';
  return accelerator
    .split('+')
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .map((part) => {
      const lower = part.toLowerCase();
      const modifier = isMac ? MAC_SYMBOLS[lower] : PC_LABELS[lower];
      if (modifier) {
        return !isMac && modifier === 'Super' && os === 'windows' ? 'Win' : modifier;
      }
      if (/^digit\d$/.test(lower)) return part.slice(5);
      if (/^key[a-z]$/.test(lower)) return part.slice(3).toUpperCase();
      return KEY_LABELS[lower] ?? (part.length === 1 ? part.toUpperCase() : part);
    });
}

/** `⌘⇧4` on macOS, `Ctrl+Shift+4` elsewhere. */
export function formatAccelerator(accelerator: string, os: string): string {
  return acceleratorKeys(accelerator, os).join(os === 'macos' ? '' : '+');
}

/** Label for the app's own in-window shortcuts, e.g. copy. */
export function primaryModifier(os: string): string {
  return os === 'macos' ? '⌘' : 'Ctrl+';
}
