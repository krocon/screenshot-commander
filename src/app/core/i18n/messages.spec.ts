import { LANGUAGES, Messages, languageFor, messagesFor } from './messages';

/** All strings of a language, flattened to `key` / `errors.code`. */
function flatten(messages: Messages): Map<string, string> {
  const entries = new Map<string, string>();
  for (const [key, value] of Object.entries(messages)) {
    if (typeof value === 'string') {
      entries.set(key, value);
    } else {
      for (const [code, text] of Object.entries(value as Record<string, string>)) {
        entries.set(`${key}.${code}`, text);
      }
    }
  }
  return entries;
}

describe('languages', () => {
  it('are German, English, Spanish, French, Polish and Russian', () => {
    expect(LANGUAGES.map((language) => language.code)).toEqual([
      'de',
      'en',
      'es',
      'fr',
      'pl',
      'ru',
    ]);
  });

  it('are picked from the locale, with English for everything else', () => {
    expect(languageFor('de-DE')).toBe('de');
    expect(languageFor('fr_CA')).toBe('fr');
    expect(languageFor('es-419')).toBe('es');
    expect(languageFor('PL')).toBe('pl');
    expect(languageFor('ru-RU')).toBe('ru');
    expect(languageFor('en-GB')).toBe('en');
    expect(languageFor('ja-JP')).toBe('en');
    expect(languageFor('')).toBe('en');
    expect(languageFor(null)).toBe('en');
  });

  it('all have every string, and none is empty', () => {
    const reference = [...flatten(messagesFor('en')).keys()].sort();
    for (const { code } of LANGUAGES) {
      const strings = flatten(messagesFor(code));
      expect([...strings.keys()].sort(), code).toEqual(reference);
      for (const [key, text] of strings) {
        expect(text.trim().length, `${code}: ${key}`).toBeGreaterThan(0);
      }
    }
  });

  it('are actually translated', () => {
    const labels = LANGUAGES.map(({ code }) => messagesFor(code).toolHighlight);
    expect(new Set(labels).size).toBe(LANGUAGES.length);
    expect(messagesFor('de').copied).toBe('PNG kopiert');
    expect(messagesFor('fr').toolPen).toBe('Trait à main levée');
    expect(messagesFor('ru').copy).toBe('Копировать');
  });

  it('keep the command users have to type untranslated', () => {
    for (const { code } of LANGUAGES) {
      expect(messagesFor(code).waylandShortcutNote, code).toContain(
        'screenshot-commander --capture',
      );
    }
  });
});
