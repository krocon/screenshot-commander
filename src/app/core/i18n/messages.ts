import { Injectable, signal } from '@angular/core';

import { ErrorCode } from '../backend/backend';

/** Every user-visible string of the app. */
export interface Messages {
  readonly toolSelect: string;
  readonly toolText: string;
  readonly toolHighlight: string;
  readonly toolArrow: string;
  readonly colorRed: string;
  readonly colorGreen: string;
  readonly colorYellow: string;
  readonly colorBlack: string;
  readonly colors: string;
  readonly undo: string;
  readonly redo: string;
  readonly clear: string;
  readonly copy: string;
  readonly copied: string;
  readonly save: string;
  readonly saved: string;
  readonly newShot: string;
  readonly settings: string;
  readonly fontSmaller: string;
  readonly fontLarger: string;
  readonly fontSize: string;
  readonly opacity: string;
  readonly textPlaceholder: string;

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
  readonly settingsShortcutUnsupported: string;
  readonly settingsSaveFolder: string;
  readonly settingsSaveFolderDefault: string;
  readonly settingsChoose: string;
  readonly settingsReset: string;
  readonly settingsDefaultColors: string;
  readonly settingsHighlightOpacity: string;
  readonly settingsCloseAfterCopy: string;
  readonly close: string;

  readonly errors: Readonly<Record<ErrorCode, string>>;
}

const de: Messages = {
  toolSelect: 'Auswählen',
  toolText: 'Text',
  toolHighlight: 'Textmarker',
  toolArrow: 'Pfeil',
  colorRed: 'Rot',
  colorGreen: 'Grün',
  colorYellow: 'Gelb',
  colorBlack: 'Schwarz',
  colors: 'Farbe',
  undo: 'Rückgängig',
  redo: 'Wiederholen',
  clear: 'Alle Markierungen entfernen',
  copy: 'Kopieren',
  copied: 'PNG kopiert',
  save: 'Als PNG speichern',
  saved: 'PNG gespeichert',
  newShot: 'Neuer Screenshot',
  settings: 'Einstellungen',
  fontSmaller: 'Schrift kleiner',
  fontLarger: 'Schrift größer',
  fontSize: 'Schriftgröße',
  opacity: 'Deckkraft',
  textPlaceholder: 'Text',

  emptyTitle: 'Noch kein Screenshot',
  emptyWithShortcut: 'Drücke das Tastenkürzel und ziehe einen Bereich auf.',
  emptyWithoutShortcut: 'Starte eine Aufnahme und ziehe einen Bereich auf.',
  emptyAction: 'Neuer Screenshot',

  permissionTitle: 'Bildschirmaufnahme ist nicht erlaubt',
  permissionText:
    'Erlaube „Screenshot Commander“ in den Systemeinstellungen unter Datenschutz & Sicherheit › Bildschirmaufnahme und starte die App danach neu.',
  permissionAction: 'Systemeinstellungen öffnen',
  waylandShortcutNote:
    'Unter Wayland kann die App kein globales Tastenkürzel registrieren. Lege in den Tastatureinstellungen deines Desktops ein Kürzel für den Befehl „screenshot-commander --capture“ an.',
  shortcutSystemConflict:
    'macOS verwendet dieses Kürzel selbst. Schalte es unter Systemeinstellungen › Tastatur › Tastaturkurzbefehle › Bildschirmfotos aus oder wähle ein anderes.',
  shortcutNotRegistered:
    'Das Tastenkürzel ist von einem anderen Programm belegt. Wähle in den Einstellungen ein anderes.',

  overlayHint: 'Bereich aufziehen. Esc bricht ab.',

  settingsShortcut: 'Tastenkürzel',
  settingsShortcutRecord: 'Ändern',
  settingsShortcutRecording: 'Tastenkombination drücken …',
  settingsShortcutUnsupported: 'Hier nicht verfügbar',
  settingsSaveFolder: 'Speicherordner',
  settingsSaveFolderDefault: 'Bilder',
  settingsChoose: 'Wählen …',
  settingsReset: 'Zurücksetzen',
  settingsDefaultColors: 'Standardfarben',
  settingsHighlightOpacity: 'Deckkraft des Textmarkers',
  settingsCloseAfterCopy: 'Fenster nach dem Kopieren schließen',
  close: 'Schließen',

  errors: {
    'permission-denied':
      'Bildschirmaufnahme ist nicht erlaubt. Erlaube sie in den Systemeinstellungen und starte die App neu.',
    'capture-unavailable': 'Der Bildschirm konnte nicht aufgenommen werden.',
    'portal-unavailable':
      'Das Screenshot-Portal des Desktops ist nicht erreichbar. Prüfe, ob xdg-desktop-portal läuft.',
    'no-display': 'Es wurde kein Bildschirm gefunden.',
    'selection-too-small': 'Die Auswahl ist zu klein. Ziehe einen größeren Bereich auf.',
    'no-shot': 'Dieser Screenshot ist nicht mehr vorhanden. Nimm einen neuen auf.',
    'clipboard-unavailable': 'Die Zwischenablage ist nicht verfügbar. Versuche es erneut.',
    'render-failed': 'Das Bild konnte nicht erstellt werden.',
    'save-failed': 'Speichern fehlgeschlagen. Prüfe Ordner und Schreibrechte.',
    'shortcut-invalid': 'Dieses Tastenkürzel braucht Strg, Alt oder Cmd und eine weitere Taste.',
    'shortcut-unavailable': 'Dieses Tastenkürzel ist bereits belegt. Wähle ein anderes.',
    'window-failed': 'Das Fenster konnte nicht angezeigt werden.',
    'settings-failed': 'Die Einstellungen konnten nicht gespeichert werden.',
    internal: 'Etwas ist schiefgegangen. Details stehen im Protokoll.',
  },
};

const en: Messages = {
  toolSelect: 'Select',
  toolText: 'Text',
  toolHighlight: 'Highlighter',
  toolArrow: 'Arrow',
  colorRed: 'Red',
  colorGreen: 'Green',
  colorYellow: 'Yellow',
  colorBlack: 'Black',
  colors: 'Colour',
  undo: 'Undo',
  redo: 'Redo',
  clear: 'Remove all annotations',
  copy: 'Copy',
  copied: 'PNG copied',
  save: 'Save as PNG',
  saved: 'PNG saved',
  newShot: 'New screenshot',
  settings: 'Settings',
  fontSmaller: 'Smaller text',
  fontLarger: 'Larger text',
  fontSize: 'Text size',
  opacity: 'Opacity',
  textPlaceholder: 'Text',

  emptyTitle: 'No screenshot yet',
  emptyWithShortcut: 'Press the shortcut and drag over the area you want.',
  emptyWithoutShortcut: 'Start a capture and drag over the area you want.',
  emptyAction: 'New screenshot',

  permissionTitle: 'Screen recording is not allowed',
  permissionText:
    'Allow “Screenshot Commander” in System Settings under Privacy & Security › Screen Recording, then restart the app.',
  permissionAction: 'Open System Settings',
  waylandShortcutNote:
    'Under Wayland the app cannot register a global shortcut. Add one in your desktop’s keyboard settings for the command “screenshot-commander --capture”.',
  shortcutSystemConflict:
    'macOS uses this shortcut itself. Turn it off in System Settings › Keyboard › Keyboard Shortcuts › Screenshots, or choose another one.',
  shortcutNotRegistered:
    'Another program already uses this shortcut. Choose a different one in the settings.',

  overlayHint: 'Drag to select an area. Esc cancels.',

  settingsShortcut: 'Shortcut',
  settingsShortcutRecord: 'Change',
  settingsShortcutRecording: 'Press a key combination …',
  settingsShortcutUnsupported: 'Not available here',
  settingsSaveFolder: 'Save folder',
  settingsSaveFolderDefault: 'Pictures',
  settingsChoose: 'Choose …',
  settingsReset: 'Reset',
  settingsDefaultColors: 'Default colours',
  settingsHighlightOpacity: 'Highlighter opacity',
  settingsCloseAfterCopy: 'Close the window after copying',
  close: 'Close',

  errors: {
    'permission-denied':
      'Screen recording is not allowed. Allow it in System Settings and restart the app.',
    'capture-unavailable': 'The screen could not be captured.',
    'portal-unavailable':
      'The desktop’s screenshot portal is not reachable. Check that xdg-desktop-portal is running.',
    'no-display': 'No display was found.',
    'selection-too-small': 'The selection is too small. Drag over a larger area.',
    'no-shot': 'This screenshot is no longer available. Take a new one.',
    'clipboard-unavailable': 'The clipboard is not available. Try again.',
    'render-failed': 'The image could not be created.',
    'save-failed': 'Saving failed. Check the folder and its permissions.',
    'shortcut-invalid': 'This shortcut needs Ctrl, Alt or Cmd plus another key.',
    'shortcut-unavailable': 'This shortcut is already in use. Choose another one.',
    'window-failed': 'The window could not be shown.',
    'settings-failed': 'The settings could not be saved.',
    internal: 'Something went wrong. The log has the details.',
  },
};

export type Language = 'de' | 'en';

export function languageFor(locale: string | null | undefined): Language {
  return (locale ?? '').toLowerCase().startsWith('de') ? 'de' : 'en';
}

export function messagesFor(language: Language): Messages {
  return language === 'de' ? de : en;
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
