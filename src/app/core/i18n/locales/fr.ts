import { Messages } from '../messages';

export const fr: Messages = {
  toolSelect: 'Sélectionner',
  toolText: 'Texte',
  toolHighlight: 'Surligneur',
  toolArrow: 'Flèche',
  toolPen: 'Trait à main levée',
  toolCross: 'Croix',
  toolLine: 'Ligne',
  colorRed: 'Rouge',
  colorGreen: 'Vert',
  colorYellow: 'Jaune',
  colorBlack: 'Noir',
  colors: 'Couleur',
  undo: 'Annuler',
  redo: 'Rétablir',
  clearAll: 'Supprimer toutes les annotations',
  copy: 'Copier',
  copied: 'PNG copié',
  save: 'Enregistrer en PNG',
  saved: 'PNG enregistré',
  newShot: 'Nouvelle capture',
  newShotLabel: 'Nouveau',
  settings: 'Réglages',
  fontSmaller: 'Texte plus petit',
  fontLarger: 'Texte plus grand',
  fontSize: 'Taille du texte',
  opacity: 'Opacité',
  lineWidth: 'Épaisseur du trait',

  emptyTitle: 'Pas encore de capture',
  emptyWithShortcut: 'Appuyez sur le raccourci et tracez la zone voulue.',
  emptyWithoutShortcut: 'Lancez une capture et tracez la zone voulue.',
  emptyAction: 'Nouvelle capture',

  permissionTitle: 'L’enregistrement de l’écran n’est pas autorisé',
  permissionText:
    'Autorisez « Screenshot Commander » dans Réglages Système, sous Confidentialité et sécurité › Enregistrement de l’écran, puis relancez l’app.',
  permissionAction: 'Ouvrir Réglages Système',
  waylandShortcutNote:
    'Sous Wayland, l’app ne peut pas enregistrer de raccourci global. Créez-en un dans les réglages clavier de votre bureau pour la commande « screenshot-commander --capture ».',
  shortcutSystemConflict:
    'macOS utilise lui-même ce raccourci. Désactivez-le dans Réglages Système › Clavier › Raccourcis clavier › Captures d’écran, ou choisissez-en un autre.',
  shortcutNotRegistered:
    'Un autre programme utilise déjà ce raccourci. Choisissez-en un autre dans les réglages.',

  overlayHint: 'Tracez une zone. Échap pour annuler.',

  settingsShortcut: 'Raccourci',
  settingsShortcutRecord: 'Modifier',
  settingsShortcutRecording: 'Appuyez sur une combinaison de touches …',
  settingsSaveFolder: 'Dossier d’enregistrement',
  settingsSaveFolderDefault: 'Images',
  settingsChoose: 'Choisir …',
  settingsReset: 'Réinitialiser',
  settingsDefaultColors: 'Couleurs par défaut',
  settingsHighlightOpacity: 'Opacité du surligneur',
  settingsPenWidth: 'Épaisseur du trait à main levée',
  settingsLanguage: 'Langue',
  settingsLanguageAuto: 'Comme le système',
  settingsCloseAfterCopy: 'Fermer la fenêtre après la copie',
  close: 'Fermer',

  errors: {
    'permission-denied':
      'L’enregistrement de l’écran n’est pas autorisé. Autorisez-le dans Réglages Système et relancez l’app.',
    'capture-unavailable': 'L’écran n’a pas pu être capturé.',
    'portal-unavailable':
      'Le portail de capture du bureau est injoignable. Vérifiez que xdg-desktop-portal est lancé.',
    'no-display': 'Aucun écran n’a été trouvé.',
    'selection-too-small': 'La sélection est trop petite. Tracez une zone plus grande.',
    'no-shot': 'Cette capture n’est plus disponible. Faites-en une nouvelle.',
    'clipboard-unavailable': 'Le presse-papiers n’est pas disponible. Réessayez.',
    'render-failed': 'L’image n’a pas pu être créée.',
    'save-failed': 'L’enregistrement a échoué. Vérifiez le dossier et ses droits d’accès.',
    'shortcut-invalid': 'Ce raccourci doit contenir Ctrl, Alt ou Cmd et une autre touche.',
    'shortcut-unavailable': 'Ce raccourci est déjà utilisé. Choisissez-en un autre.',
    'window-failed': 'La fenêtre n’a pas pu être affichée.',
    'settings-failed': 'Les réglages n’ont pas pu être enregistrés.',
    internal: 'Une erreur s’est produite. Le journal contient les détails.',
  },
};
