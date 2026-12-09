import { Messages } from '../messages';

export const pl: Messages = {
  toolSelect: 'Zaznaczanie',
  toolText: 'Tekst',
  toolHighlight: 'Zakreślacz',
  toolArrow: 'Strzałka',
  toolPen: 'Linia odręczna',
  colorRed: 'Czerwony',
  colorGreen: 'Zielony',
  colorYellow: 'Żółty',
  colorBlack: 'Czarny',
  colors: 'Kolor',
  undo: 'Cofnij',
  redo: 'Ponów',
  clear: 'Usuń wszystkie adnotacje',
  copy: 'Kopiuj',
  copied: 'Skopiowano PNG',
  save: 'Zapisz jako PNG',
  saved: 'Zapisano PNG',
  newShot: 'Nowy zrzut ekranu',
  settings: 'Ustawienia',
  fontSmaller: 'Mniejszy tekst',
  fontLarger: 'Większy tekst',
  fontSize: 'Rozmiar tekstu',
  opacity: 'Krycie',
  lineWidth: 'Grubość linii',

  emptyTitle: 'Nie ma jeszcze zrzutu ekranu',
  emptyWithShortcut: 'Naciśnij skrót i przeciągnij po wybranym obszarze.',
  emptyWithoutShortcut: 'Rozpocznij przechwytywanie i przeciągnij po wybranym obszarze.',
  emptyAction: 'Nowy zrzut ekranu',

  permissionTitle: 'Nagrywanie ekranu nie jest dozwolone',
  permissionText:
    'Zezwól aplikacji „Screenshot Commander” w Ustawieniach systemowych, w sekcji Prywatność i ochrona › Nagrywanie ekranu, a potem uruchom ją ponownie.',
  permissionAction: 'Otwórz Ustawienia systemowe',
  waylandShortcutNote:
    'W Waylandzie aplikacja nie może zarejestrować skrótu globalnego. Dodaj w ustawieniach klawiatury pulpitu skrót dla polecenia „screenshot-commander --capture”.',
  shortcutSystemConflict:
    'Z tego skrótu korzysta sam macOS. Wyłącz go w Ustawieniach systemowych › Klawiatura › Skróty klawiszowe › Zrzuty ekranu albo wybierz inny.',
  shortcutNotRegistered: 'Tego skrótu używa już inny program. Wybierz inny w ustawieniach.',

  overlayHint: 'Przeciągnij, aby zaznaczyć obszar. Esc anuluje.',

  settingsShortcut: 'Skrót',
  settingsShortcutRecord: 'Zmień',
  settingsShortcutRecording: 'Naciśnij kombinację klawiszy …',
  settingsSaveFolder: 'Folder zapisu',
  settingsSaveFolderDefault: 'Obrazy',
  settingsChoose: 'Wybierz …',
  settingsReset: 'Przywróć',
  settingsDefaultColors: 'Kolory domyślne',
  settingsHighlightOpacity: 'Krycie zakreślacza',
  settingsPenWidth: 'Grubość linii odręcznej',
  settingsLanguage: 'Język',
  settingsLanguageAuto: 'Taki jak w systemie',
  settingsCloseAfterCopy: 'Zamknij okno po skopiowaniu',
  close: 'Zamknij',

  errors: {
    'permission-denied':
      'Nagrywanie ekranu nie jest dozwolone. Zezwól na nie w Ustawieniach systemowych i uruchom aplikację ponownie.',
    'capture-unavailable': 'Nie udało się przechwycić ekranu.',
    'portal-unavailable':
      'Portal zrzutów ekranu pulpitu jest niedostępny. Sprawdź, czy działa xdg-desktop-portal.',
    'no-display': 'Nie znaleziono żadnego ekranu.',
    'selection-too-small': 'Zaznaczenie jest za małe. Przeciągnij po większym obszarze.',
    'no-shot': 'Ten zrzut ekranu nie jest już dostępny. Zrób nowy.',
    'clipboard-unavailable': 'Schowek jest niedostępny. Spróbuj ponownie.',
    'render-failed': 'Nie udało się utworzyć obrazu.',
    'save-failed': 'Zapis się nie powiódł. Sprawdź folder i uprawnienia.',
    'shortcut-invalid': 'Ten skrót wymaga klawisza Ctrl, Alt lub Cmd i jeszcze jednego klawisza.',
    'shortcut-unavailable': 'Ten skrót jest już zajęty. Wybierz inny.',
    'window-failed': 'Nie udało się wyświetlić okna.',
    'settings-failed': 'Nie udało się zapisać ustawień.',
    internal: 'Coś poszło nie tak. Szczegóły są w dzienniku.',
  },
};
