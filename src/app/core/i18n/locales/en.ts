import { Messages } from '../messages';

export const en: Messages = {
  toolSelect: 'Select',
  toolText: 'Text',
  toolHighlight: 'Highlighter',
  toolArrow: 'Arrow',
  toolPen: 'Freehand line',
  toolCross: 'Cross',
  toolLine: 'Line',
  colorRed: 'Red',
  colorGreen: 'Green',
  colorYellow: 'Yellow',
  colorBlack: 'Black',
  colors: 'Colour',
  undo: 'Undo',
  redo: 'Redo',
  clearAll: 'Remove all annotations',
  copy: 'Copy',
  copied: 'PNG copied',
  save: 'Save as PNG',
  saved: 'PNG saved',
  newShot: 'New screenshot',
  newShotLabel: 'New',
  settings: 'Settings',
  fontSmaller: 'Smaller text',
  fontLarger: 'Larger text',
  fontSize: 'Text size',
  opacity: 'Opacity',
  lineWidth: 'Line width',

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
  settingsSaveFolder: 'Save folder',
  settingsSaveFolderDefault: 'Pictures',
  settingsChoose: 'Choose …',
  settingsReset: 'Reset',
  settingsDefaultColors: 'Default colours',
  settingsHighlightOpacity: 'Highlighter opacity',
  settingsPenWidth: 'Freehand line width',
  settingsLanguage: 'Language',
  settingsLanguageAuto: 'Same as the system',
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
