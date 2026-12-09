import { Messages } from '../messages';

export const es: Messages = {
  toolSelect: 'Seleccionar',
  toolText: 'Texto',
  toolHighlight: 'Marcador',
  toolArrow: 'Flecha',
  toolPen: 'Línea a mano alzada',
  colorRed: 'Rojo',
  colorGreen: 'Verde',
  colorYellow: 'Amarillo',
  colorBlack: 'Negro',
  colors: 'Color',
  undo: 'Deshacer',
  redo: 'Rehacer',
  clear: 'Quitar todas las anotaciones',
  copy: 'Copiar',
  copied: 'PNG copiado',
  save: 'Guardar como PNG',
  saved: 'PNG guardado',
  newShot: 'Nueva captura',
  settings: 'Ajustes',
  fontSmaller: 'Texto más pequeño',
  fontLarger: 'Texto más grande',
  fontSize: 'Tamaño del texto',
  opacity: 'Opacidad',
  lineWidth: 'Grosor de línea',

  emptyTitle: 'Todavía no hay ninguna captura',
  emptyWithShortcut: 'Pulsa el atajo y arrastra sobre la zona que quieras.',
  emptyWithoutShortcut: 'Inicia una captura y arrastra sobre la zona que quieras.',
  emptyAction: 'Nueva captura',

  permissionTitle: 'La grabación de pantalla no está permitida',
  permissionText:
    'Permite «Screenshot Commander» en Ajustes del Sistema, en Privacidad y seguridad › Grabación de pantalla, y reinicia la app.',
  permissionAction: 'Abrir Ajustes del Sistema',
  waylandShortcutNote:
    'En Wayland la app no puede registrar un atajo global. Crea uno en los ajustes de teclado de tu escritorio para el comando «screenshot-commander --capture».',
  shortcutSystemConflict:
    'macOS usa este atajo. Desactívalo en Ajustes del Sistema › Teclado › Funciones rápidas de teclado › Capturas de pantalla o elige otro.',
  shortcutNotRegistered: 'Otro programa ya usa este atajo. Elige otro en los ajustes.',

  overlayHint: 'Arrastra para seleccionar una zona. Esc cancela.',

  settingsShortcut: 'Atajo',
  settingsShortcutRecord: 'Cambiar',
  settingsShortcutRecording: 'Pulsa una combinación de teclas …',
  settingsSaveFolder: 'Carpeta para guardar',
  settingsSaveFolderDefault: 'Imágenes',
  settingsChoose: 'Elegir …',
  settingsReset: 'Restablecer',
  settingsDefaultColors: 'Colores predeterminados',
  settingsHighlightOpacity: 'Opacidad del marcador',
  settingsPenWidth: 'Grosor de la línea a mano alzada',
  settingsLanguage: 'Idioma',
  settingsLanguageAuto: 'El del sistema',
  settingsCloseAfterCopy: 'Cerrar la ventana después de copiar',
  close: 'Cerrar',

  errors: {
    'permission-denied':
      'La grabación de pantalla no está permitida. Permítela en Ajustes del Sistema y reinicia la app.',
    'capture-unavailable': 'No se pudo capturar la pantalla.',
    'portal-unavailable':
      'No se puede acceder al portal de capturas del escritorio. Comprueba que xdg-desktop-portal esté en marcha.',
    'no-display': 'No se encontró ninguna pantalla.',
    'selection-too-small': 'La selección es demasiado pequeña. Arrastra sobre una zona mayor.',
    'no-shot': 'Esta captura ya no está disponible. Haz una nueva.',
    'clipboard-unavailable': 'El portapapeles no está disponible. Inténtalo de nuevo.',
    'render-failed': 'No se pudo crear la imagen.',
    'save-failed': 'No se pudo guardar. Comprueba la carpeta y sus permisos.',
    'shortcut-invalid': 'Este atajo necesita Ctrl, Alt o Cmd y otra tecla.',
    'shortcut-unavailable': 'Este atajo ya está en uso. Elige otro.',
    'window-failed': 'No se pudo mostrar la ventana.',
    'settings-failed': 'No se pudieron guardar los ajustes.',
    internal: 'Algo ha fallado. El registro contiene los detalles.',
  },
};
