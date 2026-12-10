[English](README.md) · [Deutsch](README-de.md) · **Français** · [Español](README-es.md) · [Polski](README-pl.md) · [Русский](README-ru.md)

<p align="center">
  <img src="src-tauri/icons/128x128.png" width="96" height="96" alt="Icône de Screenshot Commander">
</p>

<h1 align="center">Screenshot Commander</h1>

<p align="center">
  <b>Appuyez sur un raccourci, tracez une zone, annotez-la, copiez-la en PNG –<br>
  puis collez-la dans un chat IA ou dans n’importe quelle autre application. Pour macOS, Windows et Linux.</b>
</p>

Screenshot Commander est un petit outil rapide pour capturer l’écran et annoter la capture. Notes de texte, surlignages translucides, flèches et traits à main levée restent des objets distincts, que vous pouvez sélectionner, déplacer et modifier jusqu’au moment de copier ou d’enregistrer l’image. Ce n’est volontairement pas un éditeur d’images.

Développé avec Tauri 2 (Rust) et Angular 22 (zoneless, signals, composants standalone).

## Fonctionnement

1. Appuyez sur le **raccourci** (par défaut `Ctrl+Shift+4`, voir [Raccourci global](#raccourci-global)) ou choisissez « Nouvelle capture » dans le menu de la zone de notification.
2. L’écran se fige et s’assombrit. **Tracez une zone** ; sa taille en pixels s’affiche. `Esc` ou un clic droit annule, un simple clic est ignoré.
3. La zone s’ouvre dans l’**éditeur**. Choisissez un outil et lancez-vous.
4. **Copier** place l’image terminée dans le presse-papiers au format PNG. L’éditeur reste ouvert.

Fermer la fenêtre ne quitte pas l’app : elle continue de tourner dans la zone de notification ou dans la barre des menus, afin que le raccourci reste disponible. Pour quitter, passez par le menu de la zone de notification (sous macOS, `⌘Q` fonctionne aussi).

### Outils

| Outil              | Touche | Utilisation                                                                                                                       |
| ------------------ | ------ | --------------------------------------------------------------------------------------------------------------------------------- |
| Sélectionner       | `V`    | Cliquez sur un objet, faites-le glisser, modifiez-le à l’aide de ses poignées. Double-cliquez sur un texte pour le modifier.      |
| Texte              | `T`    | Cliquez pour placer un texte et tapez aussitôt. `Enter` commence une nouvelle ligne, `Esc` ou un clic ailleurs termine la saisie. |
| Surligneur         | `H`    | Tracez un rectangle ; jaune à 40 % d’opacité par défaut.                                                                          |
| Flèche             | `A`    | Tracez de l’origine vers la pointe. `Shift` aligne la flèche par pas de 45°. L’origine et la pointe ont chacune leur poignée.     |
| Trait à main levée | `P`    | Dessinez en maintenant le bouton de la souris enfoncé. Le trait est lissé ; son épaisseur est réglable (6 px par défaut).         |

- **Couleurs** `1`–`4` : rouge `#F04438`, vert `#16A34A`, jaune `#FACC15`, noir `#171717`. La couleur s’applique à l’outil actif (elle est mémorisée pour chaque outil) ou recolore l’objet sélectionné.
- La **taille du texte**, l’**opacité du surligneur** et l’**épaisseur du trait** apparaissent dans la barre d’outils lorsqu’elles s’appliquent. Faire glisser un coin d’un texte en modifie la taille de police.
- `Delete`/`Backspace` supprime l’objet sélectionné. `Esc` revient en arrière une étape à la fois (annuler un tracé en cours → désélectionner → outil Sélectionner).
- `⌘/Ctrl+Z` pour annuler, `⇧⌘Z` ou `Ctrl+Y` pour rétablir, `⌘/Ctrl+C` pour copier, `⌘/Ctrl+S` pour enregistrer (boîte de dialogue native).
- Avec un outil de dessin, seul l’objet actuellement sélectionné réagit à la souris : les objets existants ne gênent donc jamais lorsque vous en dessinez un nouveau par-dessus.

**Calques :** les surlignages sont toujours tout en bas, les flèches et les traits à main levée au-dessus, le texte tout en haut ; au sein d’un calque, l’objet le plus récent passe devant.

### Réglages

L’icône à curseurs de la barre d’outils donne accès aux réglages : raccourci global, dossier d’enregistrement, couleurs par défaut de la flèche, du texte, du surligneur et du trait à main levée, opacité du surligneur, épaisseur du trait à main levée, langue et « Fermer la fenêtre après la copie ». Chaque modification prend effet immédiatement. Les réglages sont enregistrés dans `settings.json`, dans le dossier de configuration de l’app.

### Raccourci global

- **Windows, Linux (X11) :** `Ctrl+Shift+4`.
- **macOS :** `⌘⇧4` est réservé à la capture d’écran du système. Tant que ce raccourci est actif dans Réglages Système, l’app utilise `⌃⇧4`. S’il y est désactivé (Clavier › Raccourcis clavier › Captures d’écran), l’app prend `⌘⇧4` au premier lancement. Si vous choisissez un raccourci que macOS utilise lui-même, l’app vous le signale.
- **Linux (Wayland) :** les apps ne peuvent pas y enregistrer de raccourci global. Créez plutôt, dans les réglages clavier de votre bureau, un raccourci pour la commande `screenshot-commander --capture` ; l’appel est transmis à l’instance en cours d’exécution.

Ligne de commande : `--capture` lance aussitôt une capture, `--hidden` démarre l’app dans la zone de notification, sans fenêtre.

### Langues

Allemand, anglais, espagnol, français, polonais et russe. L’app suit la langue du système et, à défaut, se rabat sur l’anglais ; la langue peut aussi être choisie dans les réglages.

## Plateformes

En toute honnêteté : **seule la version macOS a été lancée et vérifiée jusqu’ici.** Les versions Windows et Linux sont implémentées et compilent, mais n’ont encore jamais été démarrées sur un vrai système.

| Plateforme    | Capture                                          | Sélection d’une zone              | Raccourci             | Presse-papiers                     | État                                                                          |
| ------------- | ------------------------------------------------ | --------------------------------- | --------------------- | ---------------------------------- | ----------------------------------------------------------------------------- |
| macOS 12+     | CoreGraphics (via `xcap`)                        | overlay de l’app, un par écran    | oui                   | `public.png` dans le pasteboard    | **testé** sous macOS 27.2, Apple Silicon, un écran Retina (2x)                |
| Windows 10/11 | GDI (via `xcap`)                                 | overlay de l’app, un par moniteur | oui                   | `PNG` + `CF_DIBV5` (via `arboard`) | vérification des types réussie pour `x86_64-pc-windows-msvc`, **non exécuté** |
| Linux X11     | XCB (via `xcap`)                                 | overlay de l’app, un par moniteur | oui (grab X11)        | `image/png` (via `arboard`)        | compilé dans un conteneur Debian, tests Rust réussis, **non exécuté**         |
| Linux Wayland | portail de bureau XDG (`Screenshot`, interactif) | sélection fournie par le bureau   | non, voir `--capture` | protocole data-control ou XWayland | compilé, **non exécuté** ; dépend du portail et du compositeur                |

N’ont notamment pas été testés : plusieurs moniteurs, des facteurs d’échelle différents d’un écran à l’autre, Windows avec une mise à l’échelle (DPI) de 125/150 %, GNOME et KDE sous Wayland, ainsi que les gestionnaires de fenêtres X11 en dehors des bureaux standard.

### Limitations connues

- **Sélection par moniteur.** Chaque écran a son propre overlay ; une sélection ne peut pas franchir la limite entre deux moniteurs.
- **Autorisation macOS.** À la première capture, macOS demande l’autorisation « Enregistrement de l’écran ». Une fois celle-ci accordée, il faut relancer l’app. Sans autorisation, l’app affiche une explication et un bouton menant à Réglages Système. Les builds sans certificat de signature ne portent qu’une signature ad hoc : après chaque recompilation, l’autorisation ne vaut plus (`tccutil reset ScreenCapture com.krocon.screenshot-commander`, puis autoriser de nouveau). Si le trousseau du Mac contient un certificat de signature, `npm run app:build` signe l’app avec celui-ci, et l’autorisation survit aux recompilations.
- **macOS, API de capture obsolète.** `xcap` utilise `CGWindowListCreateImage`. Cette API fonctionne sous macOS 27, mais Apple l’a déclarée obsolète ; passer à ScreenCaptureKit serait la prochaine étape et ne toucherait que `capture.rs`.
- **Profil de couleur.** Les pixels sont repris tels quels et aucun profil ICC n’est incorporé. Sur les écrans à gamut étendu, les couleurs peuvent paraître légèrement différentes dans d’autres programmes. Ce point n’a pas été étudié.
- **Écran verrouillé ou en veille.** L’app indique « Aucun écran n’a été trouvé ».
- **Wayland.** La sélection et la capture sont assurées par le portail du bureau : l’apparence et le maniement de cette étape dépendent donc de GNOME/KDE. La capture fournie par le portail ne comporte pas de facteur d’échelle ; l’éditeur utilise celui de sa propre fenêtre. Sans XWayland, le presse-papiers ne fonctionne que si le compositeur propose le protocole data-control.
- **Zone de notification sous Linux.** L’icône nécessite la prise en charge d’AppIndicator (une extension sous GNOME). Sans icône, relancer l’app fait réapparaître la fenêtre.
- **Texte.** Pas de retour à la ligne automatique ; « redimensionner la zone de texte » modifie la taille de police.
- **Les traits à main levée** peuvent être déplacés, recolorés, épaissis ou affinés, mais pas remodelés.
- **L’overlay au-dessus des apps en plein écran et sur d’autres Spaces (macOS)** est prévu, mais n’a pas été testé.

## Installation

La **version 0.1.0** se trouve sur la [page des releases GitHub](https://github.com/krocon/screenshot-commander/releases). C’est une première publication : seul macOS a été testé jusqu’ici (voir [Plateformes](#plateformes)).

| Système | Prérequis | Paquet |
| --- | --- | --- |
| macOS | 12 Monterey ou plus récent, Apple Silicon ou Intel | `.dmg` (universel) |
| Windows | 10 / 11 (x64) | `-setup.exe` (sans droits d’administrateur) ou `.msi` |
| Linux | x86_64, WebKitGTK 4.1, PipeWire – Ubuntu 24.04+, Debian 13+, Fedora 40+ | `.deb`, `.rpm`, `.AppImage` |

Les paquets ne sont **pas signés avec un certificat de développeur** :

- **macOS :** il faut confirmer le premier lancement : clic droit sur l’app → _Ouvrir_, ou Réglages Système → Confidentialité et sécurité → _Ouvrir quand même_. Si macOS indique que l’app « est endommagée », supprimez la marque posée par le téléchargement : `xattr -dr com.apple.quarantine "/Applications/Screenshot Commander.app"`.
- **Windows :** SmartScreen affiche un avertissement : _Informations complémentaires_ → _Exécuter quand même_.

À la première capture, macOS demande l’autorisation « Enregistrement de l’écran » ; après une mise à jour de l’app, il faut l’accorder de nouveau (voir [Limitations connues](#limitations-connues)).

## Développement

Prérequis : Node.js 22 ou plus récent, Rust 1.92 ou plus récent, ainsi que les [prérequis de Tauri](https://tauri.app/start/prerequisites/) pour votre plateforme.

Sous Linux, en plus (Debian/Ubuntu) :

```bash
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev libpipewire-0.3-dev libclang-dev clang pkg-config libxcb1-dev libxcb-randr0-dev libxcb-shm0-dev libwayland-dev libdbus-1-dev libgbm-dev libegl-dev
```

```bash
npm install
```

```bash
npm run dev
```

`npm run dev` lance l’app avec rechargement à chaud. Autres commandes :

| Commande             | Rôle                                                                                                  |
| -------------------- | ----------------------------------------------------------------------------------------------------- |
| `npm start`          | Uniquement le frontend dans le navigateur (`http://localhost:4200`), avec le backend de démonstration |
| `npm test`           | Tests du frontend (Vitest via `ng test`)                                                              |
| `npm run test:rust`  | Tests Rust                                                                                            |
| `npm run scripts:test` | Vérifie la version, les scripts de release et la page de présentation |
| `npm run site:test`  | Vérifie la page de présentation dans `site/`                                                          |
| `npm run site:shots` | Régénère les images de la page de présentation (nécessite `npm start` et Chrome)                      |
| `npm run app:build`  | Build de release avec les installeurs pour la plateforme courante                                     |

Dans le navigateur, un backend de démonstration fournit une « capture » dessinée. `?overlay` affiche l’overlay de sélection, `?empty` l’état vide, `?scale=1` simule un écran 1x, `?lang=fr` force une langue.

Selon le système, `npm run app:build` produit `.app`/`.dmg`, `.msi`/installeur NSIS ou `.deb`/`.rpm`/AppImage dans `src-tauri/target/release/bundle/`. Sur Mac, la commande signe l’app avec un certificat du trousseau s’il y en a un (« Developer ID Application », sinon « Apple Development ») ; `APPLE_SIGNING_IDENTITY=-` désactive ce comportement. Sans certificat, et dans les builds de GitHub, l’app ne reçoit qu’une signature ad hoc. `.github/workflows/build.yml` compile et teste sur les trois systèmes.

Releases : `.github/workflows/release.yml` compile les paquets pour les trois systèmes (macOS en app universelle) et les joint à un brouillon de release sur GitHub. La version, la liste de contrôle et la signature sont décrites dans [docs/release.md](docs/release.md) (en anglais).

## Architecture

Angular se charge de l’interface, des outils et des annotations. Rust s’occupe de tout ce qui touche au système d’exploitation. Les webviews n’ont accès ni au système de fichiers, ni à un shell, ni à des plugins : uniquement aux commandes mentionnées ci-dessous.

```text
src/app/
  core/backend/      Backend (frontière abstraite avec le côté natif), implémentations Tauri et démo
  core/i18n/         tous les textes, un fichier par langue
  core/shortcut/     enregistrement et affichage des raccourcis
  capture/           overlay de sélection et ses calculs de coordonnées
  editor/
    models/          types d’annotation, géométrie, mise en page du texte, palette (fonctions pures)
    services/        document + annuler/rétablir, état de l’interface, moteur de rendu d’export, mesure du texte
    stage/           zone de travail : capture + calque SVG + logique du pointeur
    toolbar/         barre d’outils
  settings/          popover des réglages
src-tauri/src/
  capture.rs         déroulement : figer → overlay → rogner → éditeur
  shell.rs           afficher, masquer et ajuster la fenêtre de l’éditeur
  shortcut.rs        raccourci global (plugin officiel), Esc pendant la sélection
  clipboard.rs       données d’image vers le presse-papiers
  imaging.rs         rognage, composition, PNG (pur, testé)
  geometry.rs        coordonnées, taille de fenêtre, correspondance des moniteurs (pur, testé)
  settings.rs        charger, vérifier et enregistrer les réglages
  i18n.rs            les quelques textes natifs (menu de la zone de notification, boîtes de dialogue)
  platform/          tout ce qui est propre à un OS, derrière une seule interface
  commands.rs        les commandes destinées au frontend
site/                la page de présentation statique (six langues)
```

**Capture.** Au déclenchement du raccourci, la fenêtre de l’éditeur est masquée, puis chaque écran est capturé ; c’est seulement ensuite que les fenêtres d’overlay apparaissent avec l’image figée. L’overlay et l’app ne peuvent donc jamais se retrouver dans la capture. Les fenêtres d’overlay sont préparées au démarrage et ne s’affichent qu’une fois leur image décodée. La sélection est convertie en pixels d’image à partir des tailles réelles de la fenêtre et de l’image, et non via `devicePixelRatio`.

**Document.** Les annotations sont des objets immuables dotés d’un identifiant stable, exprimés en **coordonnées de pixels d’image**. L’historique annuler/rétablir stocke des étapes nommées (`add-arrow`, `move`, `recolor` …) sous forme de références à ces objets, jamais la capture. Le glisser et la saisie se déroulent comme un « geste » : aperçu sans historique, puis une seule étape à la fin.

**Export.** La capture reste un calque matriciel intact dans le processus Rust. Pour copier ou enregistrer, le frontend dessine uniquement les annotations sur un canvas transparent, exactement à la taille de la capture, et l’envoie à Rust au format PNG. Là, ce calque est fusionné par-dessus l’original, encodé en PNG, puis écrit dans le presse-papiers ou dans un fichier. Les zones sans annotation restent identiques au bit près, et Rust refuse tout calque d’une autre taille. Le calque SVG et l’export s’appuient sur les mêmes fonctions de géométrie et de mise en page ; le moteur de rendu d’export ne reçoit que le document, il lui est donc impossible de dessiner des poignées de sélection.

**Autorisations.** `build.rs` déclare les commandes de l’app ; `capabilities/main.json` et `capabilities/overlay.json` n’accordent à chaque type de fenêtre que les siennes. Le seul processus externe est `open` (Réglages Système de macOS), avec des arguments fixes.

## Tests

- **Frontend (169 tests) :** modèle de données, ordre des calques, géométrie (flèche, poignées, tracé à main levée), mise en page du texte, couleurs et opacité, annuler/rétablir, conversion de coordonnées, y compris Retina et mise à l’échelle à 150 %, enregistrement des raccourcis, langues, moteur de rendu d’export, ainsi que des tests d’intégration pour la zone de travail, l’éditeur et l’overlay (changer d’outil, créer/modifier/déplacer un texte, dessiner et modifier des surlignages, des flèches et des traits à main levée, supprimer, annuler/rétablir, export sans interface de l’éditeur, messages d’erreur).
- **Rust (46 tests sous macOS, dont 41 indépendants de la plateforme) :** vérification et bornage d’une sélection, rognage, composition alpha, aller-retour PNG et taille d’image, export avec et sans calque d’annotations, réglages, langues, validation des raccourcis, détection des conflits avec les raccourcis système de macOS, écriture d’un PNG dans un pasteboard (privé).
- **Vérifié dans l’app en cours d’exécution sous macOS :** démarrage, capture, overlay couvrant tout l’écran, sélection, éditeur avec la bonne zone, dessin de surlignages et de flèches, annulation avec `Esc`, fermeture de la fenêtre (l’app continue de tourner dans la barre des menus), comportement sans autorisation et avec un écran verrouillé, mode développement (`npm run dev`).
- **Pas encore vérifié dans l’app en cours d’exécution :** le clic sur « Copier » suivi d’un collage dans une autre application, « Enregistrer » via la boîte de dialogue native, les raccourcis clavier de l’éditeur dans l’enveloppe native, le menu de la zone de notification, l’enregistrement d’un nouveau raccourci global, ainsi que l’outil à main levée et le changement de langue, ajoutés en dernier. Ces parcours sont couverts par les tests automatiques ci-dessus, mais n’ont pas été confirmés à la main.
- **L’éditeur correspond à l’export :** dans Chromium, le calque SVG a été rastérisé à la résolution de l’image puis comparé à l’export : 14 pixels sur 972 800 diffèrent de plus de 8/255 (anticrénelage).

## Page de présentation

`site/` contient la page statique destinée à `https://krocon.de/products/screenshot-commander/`, en six langues. Elle ne nécessite aucune étape de build ; voir [site/README.md](site/README.md).
