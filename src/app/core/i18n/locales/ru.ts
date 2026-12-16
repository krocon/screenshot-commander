import { Messages } from '../messages';

export const ru: Messages = {
  toolSelect: 'Выделение',
  toolText: 'Текст',
  toolHighlight: 'Маркер',
  toolArrow: 'Стрелка',
  toolPen: 'Линия от руки',
  toolCross: 'Крест',
  toolLine: 'Линия',
  colorRed: 'Красный',
  colorGreen: 'Зелёный',
  colorYellow: 'Жёлтый',
  colorBlack: 'Чёрный',
  colors: 'Цвет',
  undo: 'Отменить',
  redo: 'Повторить',
  clearAll: 'Удалить все пометки',
  copy: 'Копировать',
  copied: 'PNG скопирован',
  save: 'Сохранить как PNG',
  saved: 'PNG сохранён',
  newShot: 'Новый снимок экрана',
  newShotLabel: 'Новый',
  settings: 'Настройки',
  fontSmaller: 'Уменьшить текст',
  fontLarger: 'Увеличить текст',
  fontSize: 'Размер текста',
  opacity: 'Непрозрачность',
  lineWidth: 'Толщина линии',

  emptyTitle: 'Снимка экрана пока нет',
  emptyWithShortcut: 'Нажмите сочетание клавиш и выделите нужную область.',
  emptyWithoutShortcut: 'Начните съёмку и выделите нужную область.',
  emptyAction: 'Новый снимок экрана',

  permissionTitle: 'Запись экрана не разрешена',
  permissionText:
    'Разрешите «Screenshot Commander» в Системных настройках, в разделе «Конфиденциальность и безопасность» › «Запись экрана», и перезапустите приложение.',
  permissionAction: 'Открыть Системные настройки',
  waylandShortcutNote:
    'В Wayland приложение не может зарегистрировать глобальное сочетание клавиш. Задайте его в настройках клавиатуры рабочего стола для команды «screenshot-commander --capture».',
  shortcutSystemConflict:
    'Это сочетание использует сама macOS. Отключите его в Системных настройках › Клавиатура › Сочетания клавиш › Снимки экрана или выберите другое.',
  shortcutNotRegistered:
    'Это сочетание уже использует другая программа. Выберите другое в настройках.',

  overlayHint: 'Выделите область мышью. Esc — отмена.',

  settingsShortcut: 'Сочетание клавиш',
  settingsShortcutRecord: 'Изменить',
  settingsShortcutRecording: 'Нажмите сочетание клавиш …',
  settingsSaveFolder: 'Папка для сохранения',
  settingsSaveFolderDefault: 'Изображения',
  settingsChoose: 'Выбрать …',
  settingsReset: 'Сбросить',
  settingsDefaultColors: 'Цвета по умолчанию',
  settingsHighlightOpacity: 'Непрозрачность маркера',
  settingsPenWidth: 'Толщина линии от руки',
  settingsLanguage: 'Язык',
  settingsLanguageAuto: 'Как в системе',
  settingsCloseAfterCopy: 'Закрывать окно после копирования',
  close: 'Закрыть',

  errors: {
    'permission-denied':
      'Запись экрана не разрешена. Разрешите её в Системных настройках и перезапустите приложение.',
    'capture-unavailable': 'Не удалось сделать снимок экрана.',
    'portal-unavailable':
      'Портал снимков экрана рабочего стола недоступен. Проверьте, запущен ли xdg-desktop-portal.',
    'no-display': 'Экран не найден.',
    'selection-too-small': 'Выделенная область слишком мала. Выделите область побольше.',
    'no-shot': 'Этот снимок больше недоступен. Сделайте новый.',
    'clipboard-unavailable': 'Буфер обмена недоступен. Попробуйте ещё раз.',
    'render-failed': 'Не удалось создать изображение.',
    'save-failed': 'Не удалось сохранить. Проверьте папку и права доступа.',
    'shortcut-invalid': 'В сочетании должны быть Ctrl, Alt или Cmd и ещё одна клавиша.',
    'shortcut-unavailable': 'Это сочетание уже занято. Выберите другое.',
    'window-failed': 'Не удалось показать окно.',
    'settings-failed': 'Не удалось сохранить настройки.',
    internal: 'Что-то пошло не так. Подробности в журнале.',
  },
};
