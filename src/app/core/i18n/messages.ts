import { Injectable, signal } from '@angular/core';

import { ErrorCode } from '../backend/backend';
import { de } from './locales/de';
import { en } from './locales/en';
import { es } from './locales/es';
import { fr } from './locales/fr';
import { pl } from './locales/pl';
import { ru } from './locales/ru';

/** Every user-visible string of the app. */
export interface Messages {
  readonly toolSelect: string;
  readonly toolText: string;
  readonly toolHighlight: string;
  readonly toolArrow: string;
  readonly toolPen: string;
  readonly toolCross: string;
  readonly toolLine: string;
  readonly colorRed: string;
  readonly colorGreen: string;
  readonly colorYellow: string;
  readonly colorBlack: string;
  readonly colors: string;
  readonly undo: string;
  readonly redo: string;
  readonly clearAll: string;
  readonly copy: string;
  readonly copied: string;
  readonly save: string;
  readonly saved: string;
  readonly newShot: string;
  readonly newShotLabel: string;
  readonly settings: string;
  readonly fontSmaller: string;
  readonly fontLarger: string;
  readonly fontSize: string;
  readonly opacity: string;
  readonly lineWidth: string;

  readonly emptyTitle: string;
  readonly emptyWithShortcut: string;
  readonly emptyWithoutShortcut: string;
  readonly emptyAction: string;

  readonly permissionTitle: string;
  readonly permissionText: string;
  readonly permissionAction: string;
  readonly waylandShortcutNote: string;
  readonly shortcutSystemConflict: string;
  readonly shortcutNotRegistered: string;

  readonly overlayHint: string;

  readonly settingsShortcut: string;
  readonly settingsShortcutRecord: string;
  readonly settingsShortcutRecording: string;
  readonly settingsSaveFolder: string;
  readonly settingsSaveFolderDefault: string;
  readonly settingsChoose: string;
  readonly settingsReset: string;
  readonly settingsDefaultColors: string;
  readonly settingsHighlightOpacity: string;
  readonly settingsPenWidth: string;
  readonly settingsLanguage: string;
  readonly settingsLanguageAuto: string;
  readonly settingsCloseAfterCopy: string;
  readonly close: string;

  readonly errors: Readonly<Record<ErrorCode, string>>;
}

/** The languages of the app, with the name each one calls itself. */
export const LANGUAGES = [
  { code: 'de', name: 'Deutsch' },
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
  { code: 'pl', name: 'Polski' },
  { code: 'ru', name: 'Русский' },
] as const;

export type Language = (typeof LANGUAGES)[number]['code'];

const MESSAGES: Readonly<Record<Language, Messages>> = { de, en, es, fr, pl, ru };

/** The app language for a locale such as `de-AT`; English for anything unknown. */
export function languageFor(locale: string | null | undefined): Language {
  const base = (locale ?? '').trim().toLowerCase().split(/[-_]/)[0];
  return LANGUAGES.find((language) => language.code === base)?.code ?? 'en';
}

export function messagesFor(language: Language): Messages {
  return MESSAGES[language];
}

@Injectable({ providedIn: 'root' })
export class I18n {
  private readonly language = signal<Language>(
    languageFor(typeof navigator === 'undefined' ? 'en' : navigator.language),
  );

  /** The messages for the current language. */
  readonly t = () => messagesFor(this.language());

  use(language: string): void {
    const next = languageFor(language);
    this.language.set(next);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next;
    }
  }
}
