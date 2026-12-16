import { Messages } from '../messages';

export const de: Messages = {
  toolSelect: 'Auswählen',
  toolText: 'Text',
  toolHighlight: 'Textmarker',
  toolArrow: 'Pfeil',
  toolPen: 'Freihandlinie',
  toolCross: 'Kreuz',
  toolLine: 'Linie',
  colorRed: 'Rot',
  colorGreen: 'Grün',
  colorYellow: 'Gelb',
  colorBlack: 'Schwarz',
  colors: 'Farbe',
  undo: 'Rückgängig',
  redo: 'Wiederholen',
  clearAll: 'Alle Markierungen entfernen',
  copy: 'Kopieren',
  copied: 'PNG kopiert',
  save: 'Als PNG speichern',
  saved: 'PNG gespeichert',
  newShot: 'Neuer Screenshot',
  newShotLabel: 'Neu',
  settings: 'Einstellungen',
  fontSmaller: 'Schrift kleiner',
  fontLarger: 'Schrift größer',
  fontSize: 'Schriftgröße',
  opacity: 'Deckkraft',
  lineWidth: 'Strichstärke',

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
  settingsSaveFolder: 'Speicherordner',
  settingsSaveFolderDefault: 'Bilder',
  settingsChoose: 'Wählen …',
  settingsReset: 'Zurücksetzen',
  settingsDefaultColors: 'Standardfarben',
  settingsHighlightOpacity: 'Deckkraft des Textmarkers',
  settingsPenWidth: 'Strichstärke der Freihandlinie',
  settingsLanguage: 'Sprache',
  settingsLanguageAuto: 'Wie das System',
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
