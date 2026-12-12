/*
 * Language switching for the Screenshot Commander page.
 *
 * The page itself is complete English HTML and works without this script.
 * Here every element marked with data-i18n (text), data-i18n-alt (alt text)
 * or data-i18n-aria (aria-label) gets the text of the chosen language.
 *
 * A text is a string, or a list of strings and { tag, text } parts for the
 * few inline elements that are allowed (see ALLOWED_TAGS). Nothing is ever
 * inserted as HTML.
 */
(() => {
  'use strict';

  const STORAGE_KEY = 'screenshot-commander-site-lang';
  const SUPPORTED = ['en', 'de', 'fr', 'es', 'pl', 'ru'];

  const LINKS = Object.freeze({
    releases: 'https://github.com/krocon/screenshot-commander/releases',
    install: 'https://github.com/krocon/screenshot-commander#installation',
  });

  const ALLOWED_TAGS = new Set(['b', 'i', 'code', 'kbd', 'a', 'mark']);

  const TRANSLATIONS = {
    "en": {
      "meta.title": "Screenshot Commander – screenshot, mark up, copy. For macOS, Windows and Linux",
      "meta.description": "Press a shortcut, drag over an area, add arrows, text, highlights and freehand lines, and copy the result as PNG – ready to paste into an AI chat or any other app. For macOS, Windows and Linux.",
      "meta.ogDescription": "One shortcut, drag over an area, mark it up, copy it as PNG. A small screenshot helper for macOS, Windows and Linux.",
      "skip": "Skip to the features",
      "lang.label": "Language",
      "nav.ariaLabel": "Sections",
      "nav.features": "Features",
      "nav.keys": "Keys",
      "nav.platforms": "Platforms",
      "nav.faq": "Questions",
      "hero.h1": [
        "Take a screenshot, ",
        {
          "tag": "mark",
          "text": "mark what matters"
        },
        ", paste it."
      ],
      "hero.pitch": "Screenshot Commander is a small helper for macOS, Windows and Linux: one shortcut, drag over an area, add an arrow, a note, a highlight or a freehand line – and the picture is on your clipboard as PNG, ready for an AI chat, a ticket or a mail.",
      "hero.ctaReleases": "Releases on GitHub",
      "hero.ctaSource": "Source on GitHub",
      "hero.note": [
        "Version 0.1.1 is an early release: macOS is tested, the Windows and Linux packages have not been used on real machines yet. The macOS app is signed and notarized by Apple, the Windows and Linux packages are not signed – ",
        {
          "tag": "a",
          "link": "install",
          "text": "how to open them"
        },
        "."
      ],
      "hero.imgAlt": "The Screenshot Commander editor with a screenshot of a task list: one line highlighted in yellow, a red arrow pointing at a button, the note “Fix this first” in red and a green freehand circle around a command",
      "steps.title": "Four steps, a few seconds",
      "demo.play": "Play the demo",
      "demo.pause": "Pause the demo",
      "steps.1.title": "Press the shortcut",
      "steps.1.body": [
        {
          "tag": "kbd",
          "text": "Ctrl+Shift+4"
        },
        " by default, ",
        {
          "tag": "kbd",
          "text": "⌃⇧4"
        },
        " on the Mac. It works from any app, and you can change it."
      ],
      "steps.2.title": "Drag over an area",
      "steps.2.body": "The screen freezes and dims, the area you drag stays bright, its size in pixels right next to it.",
      "steps.3.title": "Mark it up",
      "steps.3.body": "Arrow, text, highlighter or a freehand line – in red, green, yellow or black.",
      "steps.4.title": "Copy and paste",
      "steps.4.body": [
        "One click on Copy puts a real PNG on the clipboard. Paste it with ",
        {
          "tag": "kbd",
          "text": "Ctrl+V"
        },
        " or ",
        {
          "tag": "kbd",
          "text": "⌘V"
        },
        "."
      ],
      "features.title": "What it does",
      "keys.winLinux": "Windows, Linux",
      "keys.mac": "macOS",
      "f.select.title": "Select exactly the area you need",
      "f.select.lead": "You aim at a frozen picture of the screen, so nothing moves while you drag.",
      "f.select.body": "Menus, tooltips and hover states stay the way they were when you pressed the shortcut. The frame snaps to whole pixels, and the picture you get has exactly the size shown next to it. With several monitors each display gets its own overlay.",
      "f.select.keysStart": "Start",
      "f.select.keysCancel": "Cancel",
      "f.select.cancelValue": [
        {
          "tag": "kbd",
          "text": "Esc"
        },
        " or right click"
      ],
      "f.select.alt": "The dimmed screen with a bright selection frame around part of a window; a small label below the frame shows its size in pixels",
      "f.tools.title": "Five tools, four colours",
      "f.tools.lead": "Everything is one click away, nothing hides in a menu.",
      "f.tools.body": "Arrows with a clear head, bold text with an outline that stays readable on any background, a translucent highlighter and a freehand line for circling and ticking things off. Red, green, yellow and black are always visible in the toolbar, and each tool remembers its colour.",
      "f.tools.keysTools": "Tools",
      "f.tools.keysColours": "Colours",
      "f.tools.alt": "The freehand tool in use: green ticks drawn next to two tasks and a black line under the heading; the toolbar shows the line width slider at 6 px",
      "f.objects.title": "Change your mind as often as you like",
      "f.objects.lead": "Every mark stays an object until the next screenshot.",
      "f.objects.body": "Move the tip of an arrow, drag a highlight to another line, double-click a note to reword it, pick a different colour afterwards. Undo and redo cover every step, and a whole drag counts as one.",
      "f.objects.keysUndo": "Undo, redo",
      "f.objects.keysDelete": "Delete",
      "f.objects.alt": "A yellow highlight is selected and shows eight handles; the toolbar offers an opacity slider at 40 percent",
      "f.copy.title": "A real PNG on the clipboard",
      "f.copy.lead": "Not a file path and not a link: the picture itself.",
      "f.copy.body": "The picture has exactly the pixels of your selection – on a Retina display twice as many as points. Selection handles and other parts of the editor never end up in it. Saving as PNG goes through the normal save dialog.",
      "f.copy.keysCopy": "Copy",
      "f.copy.keysSave": "Save",
      "f.copy.alt": "After a click on Copy the editor shows the message “PNG copied” at the bottom and stays open",
      "f.settings.title": "Few settings, sensible defaults",
      "f.settings.lead": "It is ready to use right after the first start.",
      "f.settings.body": "You can change the shortcut, the save folder, the default colours, the highlighter opacity, the freehand line width and the language. Six languages are built in: English, German, French, Spanish, Polish and Russian.",
      "f.settings.alt": "The settings: shortcut, save folder, default colours for arrow, text, highlighter and freehand line, two sliders and the language",
      "more.title": "And a few small things",
      "more.1": [
        {
          "tag": "b",
          "text": "Stays out of the way."
        },
        " Closing the window keeps the app in the tray or menu bar, and the shortcut keeps working."
      ],
      "more.2": [
        {
          "tag": "b",
          "text": "Never in its own picture."
        },
        " The screen is captured before the overlay appears."
      ],
      "more.3": [
        {
          "tag": "b",
          "text": "Straight arrows."
        },
        " Hold ",
        {
          "tag": "kbd",
          "text": "Shift"
        },
        " and an arrow snaps to 45° steps."
      ],
      "more.4": [
        {
          "tag": "b",
          "text": "Layers that make sense."
        },
        " Highlights lie at the bottom, arrows and lines above them, text on top."
      ],
      "more.5": [
        {
          "tag": "b",
          "text": "Light and dark."
        },
        " The app follows the system."
      ],
      "more.6": [
        {
          "tag": "b",
          "text": "No account, no cloud."
        },
        " Nothing leaves your computer."
      ],
      "keys.title": "Keys",
      "keys.lead": "The whole app in one table.",
      "keys.colAction": "Action",
      "keys.newShot": "New screenshot",
      "keys.tools": "Select, text, highlighter, arrow, freehand line",
      "keys.colours": "Red, green, yellow, black",
      "keys.copy": "Copy as PNG",
      "keys.save": "Save as PNG",
      "keys.undo": "Undo",
      "keys.redo": "Redo",
      "keys.delete": "Delete the selected object",
      "keys.back": "Cancel, deselect, back to the select tool",
      "keys.newLine": "New line in a text",
      "keys.finishText": "Finish a text",
      "keys.snap": "Snap an arrow to 45°",
      "keys.snapValue": [
        {
          "tag": "kbd",
          "text": "Shift"
        },
        " while dragging"
      ],
      "platforms.title": "Platforms",
      "platforms.lead": "One app for three systems – but only one of them is tested so far.",
      "platforms.colSystem": "System",
      "platforms.colHow": "How you select",
      "platforms.colStatus": "Status",
      "platforms.mac.how": "Own overlay on every display. macOS asks once for the Screen Recording permission.",
      "platforms.mac.status": "Tested on macOS 27, Apple Silicon, Retina display",
      "platforms.win.how": "Own overlay on every monitor.",
      "platforms.win.status": "Builds, not yet run on a real machine",
      "platforms.x11.how": "Own overlay on every monitor.",
      "platforms.x11.status": "Builds, not yet run on a real machine",
      "platforms.wayland.how": [
        "The desktop's own selection through the XDG portal. Shortcut through the command ",
        {
          "tag": "code",
          "text": "screenshot-commander --capture"
        },
        "."
      ],
      "platforms.wayland.status": "Builds, not yet run on a real machine",
      "faq.title": "Questions",
      "faq.q1": "Why does macOS ask for Screen Recording?",
      "faq.a1": "Every app that takes screenshots needs that permission. Allow Screenshot Commander under System Settings › Privacy & Security › Screen Recording and restart it. The app only looks at the screen when you start a capture.",
      "faq.q2": "Why ⌃⇧4 and not ⌘⇧4 on the Mac?",
      "faq.a2": "⌘⇧4 belongs to the screenshot function of macOS. If you switch that off under System Settings › Keyboard › Keyboard Shortcuts › Screenshots, Screenshot Commander takes ⌘⇧4 on its first start. You can also choose any other shortcut in the settings.",
      "faq.q3": "Does it send anything anywhere?",
      "faq.a3": "No. No telemetry, no account, no update checks. A screenshot only exists in memory until you copy or save it.",
      "faq.q4": "Can I select across two monitors?",
      "faq.a4": "No. Each display has its own overlay, and a selection stays on one display.",
      "faq.q5": "The shortcut does nothing under Wayland.",
      "faq.a5": [
        "Wayland does not let apps register global shortcuts. Add a shortcut for ",
        {
          "tag": "code",
          "text": "screenshot-commander --capture"
        },
        " in the keyboard settings of your desktop; it starts a capture in the running app."
      ],
      "faq.q6": "Can I change the marks later?",
      "faq.a6": "As long as the screenshot is open in the editor, yes. The copied or saved PNG is a finished picture, and the next screenshot starts with an empty sheet.",
      "footer.navAria": "More",
      "footer.source": "Source",
      "footer.issues": "Issues",
      "footer.imprint": "Imprint and privacy (krocon.de)",
      "footer.fine": "© Marc Kronberg. This page sets no cookies and loads nothing from other servers; two small local scripts switch the language and play the demo. macOS and Windows are trademarks of their owners."
    },
    "de": {
      "meta.title": "Screenshot Commander – Screenshot, markieren, kopieren. Für macOS, Windows und Linux",
      "meta.description": "Tastenkürzel drücken, Bereich aufziehen, Pfeile, Text, Markierungen und Freihandlinien ergänzen und das Ergebnis als PNG kopieren – fertig zum Einfügen in einen KI-Chat oder jede andere Anwendung. Für macOS, Windows und Linux.",
      "meta.ogDescription": "Ein Tastenkürzel, Bereich aufziehen, markieren, als PNG kopieren. Ein kleiner Screenshot-Helfer für macOS, Windows und Linux.",
      "skip": "Zu den Funktionen springen",
      "lang.label": "Sprache",
      "nav.ariaLabel": "Abschnitte",
      "nav.features": "Funktionen",
      "nav.keys": "Tasten",
      "nav.platforms": "Plattformen",
      "nav.faq": "Fragen",
      "hero.h1": [
        "Screenshot machen, ",
        {
          "tag": "mark",
          "text": "das Wichtige markieren"
        },
        ", einfügen."
      ],
      "hero.pitch": "Screenshot Commander ist ein kleiner Helfer für macOS, Windows und Linux: ein Tastenkürzel, einen Bereich aufziehen, einen Pfeil, eine Notiz, eine Markierung oder eine Freihandlinie ergänzen – und das Bild liegt als PNG in der Zwischenablage, bereit für einen KI-Chat, ein Ticket oder eine Mail.",
      "hero.ctaReleases": "Releases auf GitHub",
      "hero.ctaSource": "Quelltext auf GitHub",
      "hero.note": [
        "Version 0.1.1 ist ein frühes Release: macOS ist getestet, die Pakete für Windows und Linux wurden noch auf keinem echten Rechner benutzt. Die macOS-App ist signiert und von Apple notarisiert, die Pakete für Windows und Linux sind nicht signiert – ",
        {
          "tag": "a",
          "link": "install",
          "text": "so lassen sie sich öffnen"
        },
        "."
      ],
      "hero.imgAlt": "Der Editor von Screenshot Commander mit dem Screenshot einer Aufgabenliste: eine Zeile gelb markiert, ein roter Pfeil zeigt auf einen Knopf, daneben die rote Notiz „Fix this first“ und ein grüner Freihandkreis um einen Befehl",
      "steps.title": "Vier Schritte, wenige Sekunden",
      "demo.play": "Demo abspielen",
      "demo.pause": "Demo anhalten",
      "steps.1.title": "Tastenkürzel drücken",
      "steps.1.body": [
        "Standardmäßig ",
        {
          "tag": "kbd",
          "text": "Ctrl+Shift+4"
        },
        ", auf dem Mac ",
        {
          "tag": "kbd",
          "text": "⌃⇧4"
        },
        ". Es funktioniert aus jeder App heraus und lässt sich ändern."
      ],
      "steps.2.title": "Bereich aufziehen",
      "steps.2.body": "Der Bildschirm wird eingefroren und abgedunkelt, der aufgezogene Bereich bleibt hell, seine Größe in Pixeln steht direkt daneben.",
      "steps.3.title": "Markieren",
      "steps.3.body": "Pfeil, Text, Textmarker oder Freihandlinie – in Rot, Grün, Gelb oder Schwarz.",
      "steps.4.title": "Kopieren und einfügen",
      "steps.4.body": [
        "Ein Klick auf Kopieren legt ein echtes PNG in die Zwischenablage. Einfügen mit ",
        {
          "tag": "kbd",
          "text": "Ctrl+V"
        },
        " oder ",
        {
          "tag": "kbd",
          "text": "⌘V"
        },
        "."
      ],
      "features.title": "Was die App kann",
      "keys.winLinux": "Windows, Linux",
      "keys.mac": "macOS",
      "f.select.title": "Genau den Bereich auswählen, den du brauchst",
      "f.select.lead": "Du zielst auf ein eingefrorenes Bild des Bildschirms, es bewegt sich also nichts, während du ziehst.",
      "f.select.body": "Menüs, Tooltips und Hover-Zustände bleiben so, wie sie beim Drücken des Kürzels waren. Der Rahmen rastet auf ganze Pixel, und das Bild hat genau die Größe, die daneben steht. Bei mehreren Monitoren bekommt jedes Display ein eigenes Overlay.",
      "f.select.keysStart": "Start",
      "f.select.keysCancel": "Abbrechen",
      "f.select.cancelValue": [
        {
          "tag": "kbd",
          "text": "Esc"
        },
        " oder Rechtsklick"
      ],
      "f.select.alt": "Der abgedunkelte Bildschirm mit einem hellen Auswahlrahmen um einen Teil eines Fensters; ein kleines Schild unter dem Rahmen zeigt die Größe in Pixeln",
      "f.tools.title": "Fünf Werkzeuge, vier Farben",
      "f.tools.lead": "Alles ist einen Klick entfernt, nichts versteckt sich in einem Menü.",
      "f.tools.body": "Pfeile mit klarer Spitze, fetter Text mit einer Kontur, die auf jedem Hintergrund lesbar bleibt, ein halbtransparenter Textmarker und eine Freihandlinie zum Einkreisen und Abhaken. Rot, Grün, Gelb und Schwarz sind immer in der Leiste sichtbar, und jedes Werkzeug merkt sich seine Farbe.",
      "f.tools.keysTools": "Werkzeuge",
      "f.tools.keysColours": "Farben",
      "f.tools.alt": "Das Freihand-Werkzeug im Einsatz: grüne Haken neben zwei Aufgaben und eine schwarze Linie unter der Überschrift; die Leiste zeigt den Regler für die Strichstärke bei 6 px",
      "f.objects.title": "Überleg es dir so oft anders, wie du willst",
      "f.objects.lead": "Jede Markierung bleibt bis zum nächsten Screenshot ein Objekt.",
      "f.objects.body": "Die Spitze eines Pfeils verschieben, eine Markierung auf eine andere Zeile ziehen, eine Notiz per Doppelklick umformulieren, nachträglich eine andere Farbe wählen. Rückgängig und Wiederholen decken jeden Schritt ab, und ein ganzes Ziehen zählt als einer.",
      "f.objects.keysUndo": "Rückgängig, Wiederholen",
      "f.objects.keysDelete": "Löschen",
      "f.objects.alt": "Eine gelbe Markierung ist ausgewählt und zeigt acht Griffe; die Leiste bietet einen Deckkraft-Regler bei 40 Prozent",
      "f.copy.title": "Ein echtes PNG in der Zwischenablage",
      "f.copy.lead": "Kein Dateipfad und kein Link: das Bild selbst.",
      "f.copy.body": "Das Bild hat genau die Pixel deiner Auswahl – auf einem Retina-Display doppelt so viele wie Punkte. Auswahlgriffe und andere Teile des Editors landen nie darin. Speichern als PNG läuft über den normalen Speichern-Dialog.",
      "f.copy.keysCopy": "Kopieren",
      "f.copy.keysSave": "Speichern",
      "f.copy.alt": "Nach einem Klick auf Kopieren zeigt der Editor unten die Meldung „PNG copied“ und bleibt geöffnet",
      "f.settings.title": "Wenige Einstellungen, sinnvolle Vorgaben",
      "f.settings.lead": "Die App ist direkt nach dem ersten Start benutzbar.",
      "f.settings.body": "Ändern lassen sich das Tastenkürzel, der Speicherordner, die Standardfarben, die Deckkraft des Textmarkers, die Strichstärke der Freihandlinie und die Sprache. Sechs Sprachen sind eingebaut: Englisch, Deutsch, Französisch, Spanisch, Polnisch und Russisch.",
      "f.settings.alt": "Die Einstellungen: Tastenkürzel, Speicherordner, Standardfarben für Pfeil, Text, Textmarker und Freihandlinie, zwei Regler und die Sprache",
      "more.title": "Und ein paar Kleinigkeiten",
      "more.1": [
        {
          "tag": "b",
          "text": "Bleibt aus dem Weg."
        },
        " Wird das Fenster geschlossen, läuft die App im Tray bzw. in der Menüleiste weiter, und das Kürzel funktioniert weiterhin."
      ],
      "more.2": [
        {
          "tag": "b",
          "text": "Nie im eigenen Bild."
        },
        " Der Bildschirm wird aufgenommen, bevor das Overlay erscheint."
      ],
      "more.3": [
        {
          "tag": "b",
          "text": "Gerade Pfeile."
        },
        " Mit gedrückter ",
        {
          "tag": "kbd",
          "text": "Shift"
        },
        "-Taste rastet ein Pfeil auf 45°-Schritte."
      ],
      "more.4": [
        {
          "tag": "b",
          "text": "Ebenen, die Sinn ergeben."
        },
        " Markierungen liegen unten, Pfeile und Linien darüber, Text ganz oben."
      ],
      "more.5": [
        {
          "tag": "b",
          "text": "Hell und dunkel."
        },
        " Die App folgt dem System."
      ],
      "more.6": [
        {
          "tag": "b",
          "text": "Kein Konto, keine Cloud."
        },
        " Nichts verlässt deinen Rechner."
      ],
      "keys.title": "Tasten",
      "keys.lead": "Die ganze App in einer Tabelle.",
      "keys.colAction": "Aktion",
      "keys.newShot": "Neuer Screenshot",
      "keys.tools": "Auswählen, Text, Textmarker, Pfeil, Freihandlinie",
      "keys.colours": "Rot, Grün, Gelb, Schwarz",
      "keys.copy": "Als PNG kopieren",
      "keys.save": "Als PNG speichern",
      "keys.undo": "Rückgängig",
      "keys.redo": "Wiederholen",
      "keys.delete": "Ausgewähltes Objekt löschen",
      "keys.back": "Abbrechen, Auswahl aufheben, zurück zum Auswahlwerkzeug",
      "keys.newLine": "Neue Zeile in einem Text",
      "keys.finishText": "Text abschließen",
      "keys.snap": "Pfeil auf 45° einrasten",
      "keys.snapValue": [
        {
          "tag": "kbd",
          "text": "Shift"
        },
        " beim Ziehen"
      ],
      "platforms.title": "Plattformen",
      "platforms.lead": "Eine App für drei Systeme – getestet ist bisher aber nur eines davon.",
      "platforms.colSystem": "System",
      "platforms.colHow": "So wählst du aus",
      "platforms.colStatus": "Stand",
      "platforms.mac.how": "Eigenes Overlay auf jedem Display. macOS fragt einmal nach der Berechtigung „Bildschirmaufnahme“.",
      "platforms.mac.status": "Getestet auf macOS 27, Apple Silicon, Retina-Display",
      "platforms.win.how": "Eigenes Overlay auf jedem Monitor.",
      "platforms.win.status": "Baut, lief noch auf keinem echten Rechner",
      "platforms.x11.how": "Eigenes Overlay auf jedem Monitor.",
      "platforms.x11.status": "Baut, lief noch auf keinem echten Rechner",
      "platforms.wayland.how": [
        "Die Auswahl des Desktops über das XDG-Portal. Tastenkürzel über den Befehl ",
        {
          "tag": "code",
          "text": "screenshot-commander --capture"
        },
        "."
      ],
      "platforms.wayland.status": "Baut, lief noch auf keinem echten Rechner",
      "faq.title": "Fragen",
      "faq.q1": "Warum fragt macOS nach „Bildschirmaufnahme“?",
      "faq.a1": "Jede App, die Screenshots macht, braucht diese Berechtigung. Erlaube Screenshot Commander unter Systemeinstellungen › Datenschutz & Sicherheit › Bildschirmaufnahme und starte die App neu. Sie sieht nur dann auf den Bildschirm, wenn du eine Aufnahme startest.",
      "faq.q2": "Warum ⌃⇧4 und nicht ⌘⇧4 auf dem Mac?",
      "faq.a2": "⌘⇧4 gehört der Screenshot-Funktion von macOS. Schaltest du sie unter Systemeinstellungen › Tastatur › Tastaturkurzbefehle › Bildschirmfotos ab, nimmt Screenshot Commander beim ersten Start ⌘⇧4. In den Einstellungen lässt sich auch jedes andere Kürzel wählen.",
      "faq.q3": "Schickt die App irgendetwas irgendwohin?",
      "faq.a3": "Nein. Keine Telemetrie, kein Konto, keine Update-Abfragen. Ein Screenshot existiert nur im Arbeitsspeicher, bis du ihn kopierst oder speicherst.",
      "faq.q4": "Kann ich über zwei Monitore hinweg auswählen?",
      "faq.a4": "Nein. Jedes Display hat sein eigenes Overlay, und eine Auswahl bleibt auf einem Display.",
      "faq.q5": "Unter Wayland passiert beim Tastenkürzel nichts.",
      "faq.a5": [
        "Wayland lässt Apps keine globalen Tastenkürzel registrieren. Lege in den Tastatureinstellungen deines Desktops ein Kürzel für ",
        {
          "tag": "code",
          "text": "screenshot-commander --capture"
        },
        " an; es startet eine Aufnahme in der laufenden App."
      ],
      "faq.q6": "Kann ich die Markierungen später noch ändern?",
      "faq.a6": "Solange der Screenshot im Editor geöffnet ist, ja. Das kopierte oder gespeicherte PNG ist ein fertiges Bild, und der nächste Screenshot beginnt mit einem leeren Blatt.",
      "footer.navAria": "Mehr",
      "footer.source": "Quelltext",
      "footer.issues": "Issues",
      "footer.imprint": "Impressum und Datenschutz (krocon.de)",
      "footer.fine": "© Marc Kronberg. Diese Seite setzt keine Cookies und lädt nichts von fremden Servern; zwei kleine lokale Skripte schalten die Sprache um und spielen die Demo ab. macOS und Windows sind Marken ihrer Inhaber."
    },
    "fr": {
      "meta.title": "Screenshot Commander – capturer, annoter, copier. Pour macOS, Windows et Linux",
      "meta.description": "Appuyez sur un raccourci, tracez une zone, ajoutez flèches, texte, surlignages et traits à main levée, puis copiez le résultat en PNG – prêt à être collé dans un chat IA ou dans n’importe quelle autre application. Pour macOS, Windows et Linux.",
      "meta.ogDescription": "Un raccourci, une zone à tracer, quelques annotations, une copie en PNG. Un petit outil de capture d’écran pour macOS, Windows et Linux.",
      "skip": "Aller aux fonctionnalités",
      "lang.label": "Langue",
      "nav.ariaLabel": "Rubriques",
      "nav.features": "Fonctionnalités",
      "nav.keys": "Raccourcis",
      "nav.platforms": "Plateformes",
      "nav.faq": "Questions",
      "hero.h1": [
        "Capturez l’écran, ",
        {
          "tag": "mark",
          "text": "annotez l’essentiel"
        },
        ", collez l’image."
      ],
      "hero.pitch": "Screenshot Commander est un petit utilitaire pour macOS, Windows et Linux : un raccourci, vous tracez une zone, vous ajoutez une flèche, une note, un surlignage ou un trait à main levée – et l’image se retrouve dans votre presse-papiers au format PNG, prête pour un chat IA, un ticket ou un e-mail.",
      "hero.ctaReleases": "Releases sur GitHub",
      "hero.ctaSource": "Code source sur GitHub",
      "hero.note": [
        "La version 0.1.1 est une publication précoce : la version macOS est testée, les paquets Windows et Linux n’ont pas encore été utilisés sur de vraies machines. L’app macOS est signée et notarisée par Apple, les paquets Windows et Linux ne sont pas signés – ",
        {
          "tag": "a",
          "link": "install",
          "text": "voici comment les ouvrir"
        },
        "."
      ],
      "hero.imgAlt": "L’éditeur de Screenshot Commander avec la capture d’une liste de tâches : une ligne surlignée en jaune, une flèche rouge pointant vers un bouton, la note « Fix this first » en rouge et un cercle vert tracé à main levée autour d’une commande",
      "steps.title": "Quatre étapes, quelques secondes",
      "demo.play": "Lire la démo",
      "demo.pause": "Mettre la démo en pause",
      "steps.1.title": "Appuyez sur le raccourci",
      "steps.1.body": [
        {
          "tag": "kbd",
          "text": "Ctrl+Shift+4"
        },
        " par défaut, ",
        {
          "tag": "kbd",
          "text": "⌃⇧4"
        },
        " sur Mac. Il fonctionne depuis n’importe quelle app, et vous pouvez le modifier."
      ],
      "steps.2.title": "Tracez une zone",
      "steps.2.body": "L’écran se fige et s’assombrit ; la zone que vous tracez reste claire, avec sa taille en pixels juste à côté.",
      "steps.3.title": "Annotez",
      "steps.3.body": "Flèche, texte, surligneur ou trait à main levée – en rouge, vert, jaune ou noir.",
      "steps.4.title": "Copiez et collez",
      "steps.4.body": [
        "Un clic sur « Copier » place un vrai PNG dans le presse-papiers. Collez-le avec ",
        {
          "tag": "kbd",
          "text": "Ctrl+V"
        },
        " ou ",
        {
          "tag": "kbd",
          "text": "⌘V"
        },
        "."
      ],
      "features.title": "Ce que fait l’app",
      "keys.winLinux": "Windows, Linux",
      "keys.mac": "macOS",
      "f.select.title": "Sélectionnez exactement la zone qu’il vous faut",
      "f.select.lead": "Vous visez une image figée de l’écran : rien ne bouge pendant que vous tracez.",
      "f.select.body": "Menus, infobulles et états de survol restent tels qu’ils étaient au moment où vous avez appuyé sur le raccourci. Le cadre s’aligne sur des pixels entiers, et l’image obtenue a exactement la taille affichée à côté. Avec plusieurs moniteurs, chaque écran a son propre overlay.",
      "f.select.keysStart": "Lancer",
      "f.select.keysCancel": "Annuler",
      "f.select.cancelValue": [
        {
          "tag": "kbd",
          "text": "Esc"
        },
        " ou clic droit"
      ],
      "f.select.alt": "L’écran assombri avec un cadre de sélection clair autour d’une partie de fenêtre ; une petite étiquette sous le cadre indique sa taille en pixels",
      "f.tools.title": "Cinq outils, quatre couleurs",
      "f.tools.lead": "Tout est à un clic, rien ne se cache dans un menu.",
      "f.tools.body": "Des flèches à la pointe bien nette, du texte en gras avec un contour qui reste lisible sur n’importe quel fond, un surligneur translucide et un trait à main levée pour entourer et cocher. Rouge, vert, jaune et noir sont toujours visibles dans la barre d’outils, et chaque outil mémorise sa couleur.",
      "f.tools.keysTools": "Outils",
      "f.tools.keysColours": "Couleurs",
      "f.tools.alt": "L’outil de trait à main levée en action : des coches vertes dessinées à côté de deux tâches et un trait noir sous le titre ; la barre d’outils affiche le curseur d’épaisseur du trait, réglé sur 6 px",
      "f.objects.title": "Changez d’avis aussi souvent que vous voulez",
      "f.objects.lead": "Chaque annotation reste un objet jusqu’à la capture suivante.",
      "f.objects.body": "Déplacez la pointe d’une flèche, faites glisser un surlignage sur une autre ligne, double-cliquez sur une note pour la reformuler, changez de couleur après coup. Annuler et rétablir couvrent chaque étape, et un glissement entier compte pour une seule.",
      "f.objects.keysUndo": "Annuler, rétablir",
      "f.objects.keysDelete": "Supprimer",
      "f.objects.alt": "Un surlignage jaune est sélectionné et présente huit poignées ; la barre d’outils propose un curseur d’opacité réglé sur 40 %",
      "f.copy.title": "Un vrai PNG dans le presse-papiers",
      "f.copy.lead": "Ni un chemin de fichier ni un lien : l’image elle-même.",
      "f.copy.body": "L’image contient exactement les pixels de votre sélection – sur un écran Retina, deux fois plus de pixels que de points. Les poignées de sélection et les autres éléments de l’éditeur ne s’y retrouvent jamais. L’enregistrement en PNG passe par la boîte de dialogue d’enregistrement habituelle.",
      "f.copy.keysCopy": "Copier",
      "f.copy.keysSave": "Enregistrer",
      "f.copy.alt": "Après un clic sur « Copier », l’éditeur affiche en bas le message « PNG copied » et reste ouvert",
      "f.settings.title": "Peu de réglages, des valeurs par défaut sensées",
      "f.settings.lead": "L’app est prête à l’emploi dès le premier lancement.",
      "f.settings.body": "Vous pouvez modifier le raccourci, le dossier d’enregistrement, les couleurs par défaut, l’opacité du surligneur, l’épaisseur du trait à main levée et la langue. Six langues sont intégrées : anglais, allemand, français, espagnol, polonais et russe.",
      "f.settings.alt": "Les réglages : raccourci, dossier d’enregistrement, couleurs par défaut de la flèche, du texte, du surligneur et du trait à main levée, deux curseurs et la langue",
      "more.title": "Et quelques petites choses",
      "more.1": [
        {
          "tag": "b",
          "text": "Sait se faire discrète."
        },
        " Quand vous fermez la fenêtre, l’app reste dans la zone de notification ou dans la barre des menus, et le raccourci continue de fonctionner."
      ],
      "more.2": [
        {
          "tag": "b",
          "text": "Jamais sur sa propre image."
        },
        " L’écran est capturé avant que l’overlay n’apparaisse."
      ],
      "more.3": [
        {
          "tag": "b",
          "text": "Des flèches bien droites."
        },
        " Maintenez ",
        {
          "tag": "kbd",
          "text": "Shift"
        },
        " enfoncée et la flèche s’aligne par pas de 45°."
      ],
      "more.4": [
        {
          "tag": "b",
          "text": "Des calques bien ordonnés."
        },
        " Les surlignages sont tout en bas, les flèches et les traits au-dessus, le texte tout en haut."
      ],
      "more.5": [
        {
          "tag": "b",
          "text": "Clair et sombre."
        },
        " L’app suit l’apparence du système."
      ],
      "more.6": [
        {
          "tag": "b",
          "text": "Ni compte ni cloud."
        },
        " Rien ne quitte votre ordinateur."
      ],
      "keys.title": "Raccourcis clavier",
      "keys.lead": "Toute l’app en un seul tableau.",
      "keys.colAction": "Action",
      "keys.newShot": "Nouvelle capture",
      "keys.tools": "Sélectionner, texte, surligneur, flèche, trait à main levée",
      "keys.colours": "Rouge, vert, jaune, noir",
      "keys.copy": "Copier en PNG",
      "keys.save": "Enregistrer en PNG",
      "keys.undo": "Annuler",
      "keys.redo": "Rétablir",
      "keys.delete": "Supprimer l’objet sélectionné",
      "keys.back": "Annuler, désélectionner, revenir à l’outil Sélectionner",
      "keys.newLine": "Nouvelle ligne dans un texte",
      "keys.finishText": "Terminer un texte",
      "keys.snap": "Aligner une flèche par pas de 45°",
      "keys.snapValue": [
        {
          "tag": "kbd",
          "text": "Shift"
        },
        " pendant le tracé"
      ],
      "platforms.title": "Plateformes",
      "platforms.lead": "Une seule app pour trois systèmes – mais un seul d’entre eux a été testé jusqu’ici.",
      "platforms.colSystem": "Système",
      "platforms.colHow": "Mode de sélection",
      "platforms.colStatus": "État",
      "platforms.mac.how": "Overlay de l’app sur chaque écran. macOS demande une fois l’autorisation « Enregistrement de l’écran ».",
      "platforms.mac.status": "Testé sous macOS 27, Apple Silicon, écran Retina",
      "platforms.win.how": "Overlay de l’app sur chaque moniteur.",
      "platforms.win.status": "Compile, pas encore lancé sur une vraie machine",
      "platforms.x11.how": "Overlay de l’app sur chaque moniteur.",
      "platforms.x11.status": "Compile, pas encore lancé sur une vraie machine",
      "platforms.wayland.how": [
        "Sélection fournie par le bureau, via le portail XDG. Raccourci via la commande ",
        {
          "tag": "code",
          "text": "screenshot-commander --capture"
        },
        "."
      ],
      "platforms.wayland.status": "Compile, pas encore lancé sur une vraie machine",
      "faq.title": "Questions",
      "faq.q1": "Pourquoi macOS demande-t-il l’autorisation « Enregistrement de l’écran » ?",
      "faq.a1": "Toute app qui réalise des captures d’écran a besoin de cette autorisation. Autorisez Screenshot Commander dans Réglages Système › Confidentialité et sécurité › Enregistrement de l’écran, puis relancez-le. L’app ne regarde l’écran que lorsque vous lancez une capture.",
      "faq.q2": "Pourquoi ⌃⇧4 et non ⌘⇧4 sur Mac ?",
      "faq.a2": "⌘⇧4 est réservé à la fonction de capture d’écran de macOS. Si vous désactivez ce raccourci dans Réglages Système › Clavier › Raccourcis clavier › Captures d’écran, Screenshot Commander prend ⌘⇧4 à son premier lancement. Vous pouvez aussi choisir n’importe quel autre raccourci dans les réglages.",
      "faq.q3": "L’app envoie-t-elle quoi que ce soit quelque part ?",
      "faq.a3": "Non. Pas de télémétrie, pas de compte, pas de recherche de mises à jour. Une capture n’existe qu’en mémoire jusqu’à ce que vous la copiiez ou l’enregistriez.",
      "faq.q4": "Puis-je sélectionner une zone à cheval sur deux moniteurs ?",
      "faq.a4": "Non. Chaque écran a son propre overlay, et une sélection reste sur un seul écran.",
      "faq.q5": "Le raccourci ne fait rien sous Wayland.",
      "faq.a5": [
        "Wayland ne permet pas aux apps d’enregistrer des raccourcis globaux. Ajoutez un raccourci pour ",
        {
          "tag": "code",
          "text": "screenshot-commander --capture"
        },
        " dans les réglages clavier de votre bureau ; il lance une capture dans l’app en cours d’exécution."
      ],
      "faq.q6": "Puis-je modifier les annotations plus tard ?",
      "faq.a6": "Oui, tant que la capture est ouverte dans l’éditeur. Le PNG copié ou enregistré est une image définitive, et la capture suivante repart d’une feuille vierge.",
      "footer.navAria": "Autres liens",
      "footer.source": "Code source",
      "footer.issues": "Tickets",
      "footer.imprint": "Mentions légales et confidentialité (krocon.de)",
      "footer.fine": "© Marc Kronberg. Cette page ne dépose aucun cookie et ne charge rien depuis d’autres serveurs ; deux petits scripts locaux changent la langue et jouent la démo. macOS et Windows sont des marques de leurs propriétaires respectifs."
    },
    "es": {
      "meta.title": "Screenshot Commander – captura, anota y copia. Para macOS, Windows y Linux",
      "meta.description": "Pulsa un atajo, arrastra sobre una zona, añade flechas, texto, resaltados y líneas a mano alzada, y copia el resultado como PNG, listo para pegarlo en un chat de IA o en cualquier otra app. Para macOS, Windows y Linux.",
      "meta.ogDescription": "Un atajo, arrastrar sobre una zona, anotarla y copiarla como PNG. Una pequeña herramienta de capturas de pantalla para macOS, Windows y Linux.",
      "skip": "Saltar a las funciones",
      "lang.label": "Idioma",
      "nav.ariaLabel": "Secciones",
      "nav.features": "Funciones",
      "nav.keys": "Teclas",
      "nav.platforms": "Plataformas",
      "nav.faq": "Preguntas",
      "hero.h1": [
        "Haz una captura, ",
        {
          "tag": "mark",
          "text": "marca lo importante"
        },
        " y pégala."
      ],
      "hero.pitch": "Screenshot Commander es una pequeña herramienta para macOS, Windows y Linux: pulsas un atajo, arrastras sobre una zona, añades una flecha, una nota, un resaltado o una línea a mano alzada, y la imagen ya está en tu portapapeles como PNG, lista para un chat de IA, un ticket o un correo.",
      "hero.ctaReleases": "Versiones en GitHub",
      "hero.ctaSource": "Código fuente en GitHub",
      "hero.note": [
        "La versión 0.1.1 es una publicación temprana: está probada en macOS; los paquetes para Windows y Linux aún no se han usado en equipos reales. La app de macOS está firmada y notarizada por Apple; los paquetes para Windows y Linux no están firmados: ",
        {
          "tag": "a",
          "link": "install",
          "text": "cómo abrirlos"
        },
        "."
      ],
      "hero.imgAlt": "El editor de Screenshot Commander con una captura de una lista de tareas: una línea resaltada en amarillo, una flecha roja que apunta a un botón, la nota «Fix this first» en rojo y un círculo verde a mano alzada alrededor de un comando",
      "steps.title": "Cuatro pasos, unos segundos",
      "demo.play": "Reproducir la demo",
      "demo.pause": "Pausar la demo",
      "steps.1.title": "Pulsa el atajo",
      "steps.1.body": [
        {
          "tag": "kbd",
          "text": "Ctrl+Shift+4"
        },
        " por defecto, ",
        {
          "tag": "kbd",
          "text": "⌃⇧4"
        },
        " en el Mac. Funciona desde cualquier app y puedes cambiarlo."
      ],
      "steps.2.title": "Arrastra sobre una zona",
      "steps.2.body": "La pantalla se congela y se oscurece, la zona que arrastras se mantiene clara y su tamaño en píxeles aparece justo al lado.",
      "steps.3.title": "Anótala",
      "steps.3.body": "Flecha, texto, marcador o una línea a mano alzada, en rojo, verde, amarillo o negro.",
      "steps.4.title": "Copia y pega",
      "steps.4.body": [
        "Un clic en Copiar pone un PNG de verdad en el portapapeles. Pégalo con ",
        {
          "tag": "kbd",
          "text": "Ctrl+V"
        },
        " o ",
        {
          "tag": "kbd",
          "text": "⌘V"
        },
        "."
      ],
      "features.title": "Qué hace",
      "keys.winLinux": "Windows, Linux",
      "keys.mac": "macOS",
      "f.select.title": "Selecciona justo la zona que necesitas",
      "f.select.lead": "Apuntas sobre una imagen congelada de la pantalla, así que nada se mueve mientras arrastras.",
      "f.select.body": "Los menús, las descripciones emergentes y los efectos al pasar el ratón se quedan tal como estaban cuando pulsaste el atajo. El marco se ajusta a píxeles enteros y la imagen que obtienes tiene exactamente el tamaño que se muestra a su lado. Con varios monitores, cada pantalla tiene su propia superposición.",
      "f.select.keysStart": "Iniciar",
      "f.select.keysCancel": "Cancelar",
      "f.select.cancelValue": [
        {
          "tag": "kbd",
          "text": "Esc"
        },
        " o clic derecho"
      ],
      "f.select.alt": "La pantalla oscurecida con un marco de selección claro alrededor de parte de una ventana; una pequeña etiqueta bajo el marco muestra su tamaño en píxeles",
      "f.tools.title": "Cinco herramientas, cuatro colores",
      "f.tools.lead": "Todo está a un clic, nada se esconde en un menú.",
      "f.tools.body": "Flechas con una punta bien definida, texto en negrita con un contorno que se lee sobre cualquier fondo, un marcador translúcido y una línea a mano alzada para rodear cosas con un círculo o marcarlas como hechas. El rojo, el verde, el amarillo y el negro están siempre a la vista en la barra de herramientas, y cada herramienta recuerda su color.",
      "f.tools.keysTools": "Herramientas",
      "f.tools.keysColours": "Colores",
      "f.tools.alt": "La herramienta de línea a mano alzada en uso: marcas de verificación verdes dibujadas junto a dos tareas y una línea negra bajo el título; la barra de herramientas muestra el control deslizante del grosor de línea en 6 px",
      "f.objects.title": "Cambia de idea tantas veces como quieras",
      "f.objects.lead": "Cada marca sigue siendo un objeto hasta la siguiente captura.",
      "f.objects.body": "Mueve la punta de una flecha, arrastra un resaltado a otra línea, haz doble clic en una nota para reformularla o elige otro color después. Deshacer y rehacer abarcan todos los pasos, y un arrastre completo cuenta como uno solo.",
      "f.objects.keysUndo": "Deshacer, rehacer",
      "f.objects.keysDelete": "Eliminar",
      "f.objects.alt": "Un resaltado amarillo está seleccionado y muestra ocho tiradores; la barra de herramientas ofrece un control deslizante de opacidad en el 40 por ciento",
      "f.copy.title": "Un PNG de verdad en el portapapeles",
      "f.copy.lead": "Ni una ruta de archivo ni un enlace: la imagen en sí.",
      "f.copy.body": "La imagen tiene exactamente los píxeles de tu selección; en una pantalla Retina, el doble de píxeles que de puntos. Los tiradores de selección y otras partes del editor nunca acaban en ella. Para guardar como PNG se usa el diálogo de guardado habitual.",
      "f.copy.keysCopy": "Copiar",
      "f.copy.keysSave": "Guardar",
      "f.copy.alt": "Tras hacer clic en Copiar, el editor muestra el mensaje «PNG copied» en la parte inferior y sigue abierto",
      "f.settings.title": "Pocos ajustes, valores predeterminados sensatos",
      "f.settings.lead": "Está lista para usar justo después del primer inicio.",
      "f.settings.body": "Puedes cambiar el atajo, la carpeta para guardar, los colores predeterminados, la opacidad del marcador, el grosor de la línea a mano alzada y el idioma. Incluye seis idiomas: inglés, alemán, francés, español, polaco y ruso.",
      "f.settings.alt": "Los ajustes: atajo, carpeta para guardar, colores predeterminados de flecha, texto, marcador y línea a mano alzada, dos controles deslizantes y el idioma",
      "more.title": "Y algunos detalles más",
      "more.1": [
        {
          "tag": "b",
          "text": "No estorba."
        },
        " Al cerrar la ventana, la app se queda en la bandeja del sistema o en la barra de menús, y el atajo sigue funcionando."
      ],
      "more.2": [
        {
          "tag": "b",
          "text": "Nunca sale en su propia imagen."
        },
        " La pantalla se captura antes de que aparezca la superposición."
      ],
      "more.3": [
        {
          "tag": "b",
          "text": "Flechas rectas."
        },
        " Mantén pulsada ",
        {
          "tag": "kbd",
          "text": "Shift"
        },
        " y la flecha se ajusta en pasos de 45°."
      ],
      "more.4": [
        {
          "tag": "b",
          "text": "Capas con sentido."
        },
        " Los resaltados quedan al fondo, las flechas y las líneas por encima y el texto arriba del todo."
      ],
      "more.5": [
        {
          "tag": "b",
          "text": "Claro y oscuro."
        },
        " La app sigue el ajuste del sistema."
      ],
      "more.6": [
        {
          "tag": "b",
          "text": "Sin cuenta, sin nube."
        },
        " Nada sale de tu equipo."
      ],
      "keys.title": "Teclas",
      "keys.lead": "Toda la app en una tabla.",
      "keys.colAction": "Acción",
      "keys.newShot": "Nueva captura",
      "keys.tools": "Seleccionar, texto, marcador, flecha, línea a mano alzada",
      "keys.colours": "Rojo, verde, amarillo, negro",
      "keys.copy": "Copiar como PNG",
      "keys.save": "Guardar como PNG",
      "keys.undo": "Deshacer",
      "keys.redo": "Rehacer",
      "keys.delete": "Eliminar el objeto seleccionado",
      "keys.back": "Cancelar, quitar la selección, volver a la herramienta Seleccionar",
      "keys.newLine": "Nueva línea en un texto",
      "keys.finishText": "Terminar un texto",
      "keys.snap": "Ajustar una flecha a 45°",
      "keys.snapValue": [
        {
          "tag": "kbd",
          "text": "Shift"
        },
        " mientras arrastras"
      ],
      "platforms.title": "Plataformas",
      "platforms.lead": "Una app para tres sistemas, aunque por ahora solo uno de ellos está probado.",
      "platforms.colSystem": "Sistema",
      "platforms.colHow": "Cómo seleccionas",
      "platforms.colStatus": "Estado",
      "platforms.mac.how": "Superposición propia en cada pantalla. macOS pide una sola vez el permiso de Grabación de pantalla.",
      "platforms.mac.status": "Probado en macOS 27, Apple Silicon, pantalla Retina",
      "platforms.win.how": "Superposición propia en cada monitor.",
      "platforms.win.status": "Compila; aún no se ha ejecutado en un equipo real",
      "platforms.x11.how": "Superposición propia en cada monitor.",
      "platforms.x11.status": "Compila; aún no se ha ejecutado en un equipo real",
      "platforms.wayland.how": [
        "La selección propia del escritorio, a través del portal XDG. El atajo se configura con el comando ",
        {
          "tag": "code",
          "text": "screenshot-commander --capture"
        },
        "."
      ],
      "platforms.wayland.status": "Compila; aún no se ha ejecutado en un equipo real",
      "faq.title": "Preguntas",
      "faq.q1": "¿Por qué macOS pide el permiso de Grabación de pantalla?",
      "faq.a1": "Todas las apps que hacen capturas de pantalla necesitan ese permiso. Permite Screenshot Commander en Ajustes del Sistema › Privacidad y seguridad › Grabación de pantalla y reinicia la app. La app solo mira la pantalla cuando inicias una captura.",
      "faq.q2": "¿Por qué ⌃⇧4 y no ⌘⇧4 en el Mac?",
      "faq.a2": "⌘⇧4 pertenece a la función de captura de pantalla de macOS. Si la desactivas en Ajustes del Sistema › Teclado › Funciones rápidas de teclado › Capturas de pantalla, Screenshot Commander adopta ⌘⇧4 en su primer inicio. También puedes elegir cualquier otro atajo en los ajustes.",
      "faq.q3": "¿Envía algo a alguna parte?",
      "faq.a3": "No. Sin telemetría, sin cuenta, sin comprobación de actualizaciones. Una captura solo existe en la memoria hasta que la copias o la guardas.",
      "faq.q4": "¿Puedo hacer una selección que abarque dos monitores?",
      "faq.a4": "No. Cada pantalla tiene su propia superposición, y una selección se queda en una sola pantalla.",
      "faq.q5": "El atajo no hace nada en Wayland.",
      "faq.a5": [
        "Wayland no permite que las apps registren atajos globales. Añade un atajo para ",
        {
          "tag": "code",
          "text": "screenshot-commander --capture"
        },
        " en los ajustes de teclado de tu escritorio; ese comando inicia una captura en la app en ejecución."
      ],
      "faq.q6": "¿Puedo cambiar las marcas más tarde?",
      "faq.a6": "Sí, mientras la captura esté abierta en el editor. El PNG copiado o guardado es una imagen terminada, y la siguiente captura empieza con una hoja en blanco.",
      "footer.navAria": "Más",
      "footer.source": "Código fuente",
      "footer.issues": "Incidencias",
      "footer.imprint": "Aviso legal y privacidad (krocon.de)",
      "footer.fine": "© Marc Kronberg. Esta página no instala cookies ni carga nada de otros servidores; dos pequeños scripts locales cambian el idioma y reproducen la demo. macOS y Windows son marcas comerciales de sus respectivos propietarios."
    },
    "pl": {
      "meta.title": "Screenshot Commander – zrzut ekranu, adnotacje, kopiowanie. Dla macOS, Windows i Linuksa",
      "meta.description": "Naciśnij skrót, przeciągnij po obszarze, dodaj strzałki, tekst, zakreślenia i linie odręczne, a potem skopiuj wynik jako PNG – gotowy do wklejenia do czatu z AI albo dowolnej innej aplikacji. Dla macOS, Windows i Linuksa.",
      "meta.ogDescription": "Jeden skrót, przeciągnij po obszarze, dodaj adnotacje, skopiuj jako PNG. Mały pomocnik do zrzutów ekranu dla macOS, Windows i Linuksa.",
      "skip": "Przejdź do funkcji",
      "lang.label": "Język",
      "nav.ariaLabel": "Sekcje",
      "nav.features": "Funkcje",
      "nav.keys": "Klawisze",
      "nav.platforms": "Platformy",
      "nav.faq": "Pytania",
      "hero.h1": [
        "Zrób zrzut ekranu, ",
        {
          "tag": "mark",
          "text": "oznacz to, co ważne"
        },
        ", wklej."
      ],
      "hero.pitch": "Screenshot Commander to mały pomocnik dla macOS, Windows i Linuksa: jeden skrót, przeciągnięcie po obszarze, do tego strzałka, notatka, zakreślenie albo linia odręczna – i obraz jest w schowku jako PNG, gotowy do wklejenia do czatu z AI, zgłoszenia albo e-maila.",
      "hero.ctaReleases": "Wydania na GitHubie",
      "hero.ctaSource": "Kod źródłowy na GitHubie",
      "hero.note": [
        "Wersja 0.1.1 to wczesne wydanie: wersja dla macOS jest przetestowana, pakietów dla Windows i Linuksa nikt jeszcze nie używał na prawdziwych komputerach. Aplikacja dla macOS jest podpisana i notaryzowana przez Apple, pakiety dla Windows i Linuksa nie są podpisane – ",
        {
          "tag": "a",
          "link": "install",
          "text": "zobacz, jak je otworzyć"
        },
        "."
      ],
      "hero.imgAlt": "Edytor Screenshot Commander ze zrzutem ekranu listy zadań: jeden wiersz zakreślony na żółto, czerwona strzałka wskazująca przycisk, czerwona notatka „Fix this first” i zielony okrąg narysowany odręcznie wokół polecenia",
      "steps.title": "Cztery kroki, kilka sekund",
      "demo.play": "Odtwórz demo",
      "demo.pause": "Wstrzymaj demo",
      "steps.1.title": "Naciśnij skrót",
      "steps.1.body": [
        "Domyślnie ",
        {
          "tag": "kbd",
          "text": "Ctrl+Shift+4"
        },
        ", na Macu ",
        {
          "tag": "kbd",
          "text": "⌃⇧4"
        },
        ". Działa z poziomu każdej aplikacji i można go zmienić."
      ],
      "steps.2.title": "Przeciągnij po obszarze",
      "steps.2.body": "Ekran zostaje zamrożony i przyciemniony, przeciągany obszar pozostaje jasny, a tuż obok widać jego rozmiar w pikselach.",
      "steps.3.title": "Dodaj adnotacje",
      "steps.3.body": "Strzałka, tekst, zakreślacz albo linia odręczna – w kolorze czerwonym, zielonym, żółtym lub czarnym.",
      "steps.4.title": "Skopiuj i wklej",
      "steps.4.body": [
        "Jedno kliknięcie przycisku „Kopiuj” umieszcza w schowku prawdziwy obraz PNG. Wklej go skrótem ",
        {
          "tag": "kbd",
          "text": "Ctrl+V"
        },
        " lub ",
        {
          "tag": "kbd",
          "text": "⌘V"
        },
        "."
      ],
      "features.title": "Co potrafi aplikacja",
      "keys.winLinux": "Windows, Linux",
      "keys.mac": "macOS",
      "f.select.title": "Zaznacz dokładnie ten obszar, którego potrzebujesz",
      "f.select.lead": "Celujesz w zamrożony obraz ekranu, więc podczas przeciągania nic się nie rusza.",
      "f.select.body": "Menu, podpowiedzi i stany po najechaniu kursorem pozostają takie, jakie były w chwili naciśnięcia skrótu. Ramka przyciąga się do pełnych pikseli, a otrzymany obraz ma dokładnie taki rozmiar, jaki widać obok niej. Przy kilku monitorach każdy ekran dostaje własną nakładkę.",
      "f.select.keysStart": "Start",
      "f.select.keysCancel": "Anuluj",
      "f.select.cancelValue": [
        {
          "tag": "kbd",
          "text": "Esc"
        },
        " lub kliknięcie prawym przyciskiem"
      ],
      "f.select.alt": "Przyciemniony ekran z jasną ramką zaznaczenia wokół fragmentu okna; mała etykieta pod ramką pokazuje jej rozmiar w pikselach",
      "f.tools.title": "Pięć narzędzi, cztery kolory",
      "f.tools.lead": "Do wszystkiego wystarczy jedno kliknięcie, nic nie jest schowane w menu.",
      "f.tools.body": "Strzałki z wyraźnym grotem, pogrubiony tekst z konturem, czytelny na każdym tle, półprzezroczysty zakreślacz i linia odręczna do otaczania kółkiem i odhaczania. Czerwony, zielony, żółty i czarny są zawsze widoczne na pasku narzędzi, a każde narzędzie pamięta swój kolor.",
      "f.tools.keysTools": "Narzędzia",
      "f.tools.keysColours": "Kolory",
      "f.tools.alt": "Narzędzie linii odręcznej w użyciu: zielone ptaszki narysowane przy dwóch zadaniach i czarna linia pod nagłówkiem; na pasku narzędzi widać suwak grubości linii ustawiony na 6 px",
      "f.objects.title": "Zmieniaj zdanie tak często, jak chcesz",
      "f.objects.lead": "Każda adnotacja pozostaje obiektem aż do następnego zrzutu ekranu.",
      "f.objects.body": "Przesuń grot strzałki, przeciągnij zakreślenie na inny wiersz, kliknij notatkę dwukrotnie, żeby ją przeredagować, wybierz później inny kolor. Cofanie i ponawianie obejmują każdy krok, a całe przeciągnięcie liczy się jako jeden.",
      "f.objects.keysUndo": "Cofnij, ponów",
      "f.objects.keysDelete": "Usuń",
      "f.objects.alt": "Żółte zakreślenie jest zaznaczone i ma osiem uchwytów; na pasku narzędzi widać suwak krycia ustawiony na 40 procent",
      "f.copy.title": "Prawdziwy obraz PNG w schowku",
      "f.copy.lead": "Nie ścieżka do pliku i nie link: sam obraz.",
      "f.copy.body": "Obraz ma dokładnie te piksele, które obejmuje twoje zaznaczenie – na ekranie Retina jest ich dwa razy więcej niż punktów. Uchwyty zaznaczenia i inne elementy edytora nigdy do niego nie trafiają. Zapis jako PNG odbywa się przez zwykłe okno zapisywania.",
      "f.copy.keysCopy": "Kopiuj",
      "f.copy.keysSave": "Zapisz",
      "f.copy.alt": "Po kliknięciu przycisku „Kopiuj” edytor wyświetla u dołu komunikat „PNG copied” i pozostaje otwarty",
      "f.settings.title": "Mało ustawień, rozsądne wartości domyślne",
      "f.settings.lead": "Aplikacja jest gotowa do użycia zaraz po pierwszym uruchomieniu.",
      "f.settings.body": "Możesz zmienić skrót, folder zapisu, kolory domyślne, krycie zakreślacza, grubość linii odręcznej i język. Wbudowanych jest sześć języków: angielski, niemiecki, francuski, hiszpański, polski i rosyjski.",
      "f.settings.alt": "Ustawienia: skrót, folder zapisu, kolory domyślne strzałki, tekstu, zakreślacza i linii odręcznej, dwa suwaki oraz język",
      "more.title": "I jeszcze kilka drobiazgów",
      "more.1": [
        {
          "tag": "b",
          "text": "Nie wchodzi w drogę."
        },
        " Po zamknięciu okna aplikacja zostaje w zasobniku systemowym lub na pasku menu, a skrót działa dalej."
      ],
      "more.2": [
        {
          "tag": "b",
          "text": "Nigdy na własnym zrzucie."
        },
        " Ekran jest przechwytywany, zanim pojawi się nakładka."
      ],
      "more.3": [
        {
          "tag": "b",
          "text": "Proste strzałki."
        },
        " Przytrzymaj ",
        {
          "tag": "kbd",
          "text": "Shift"
        },
        ", a strzałka będzie przyciągana do kroków co 45°."
      ],
      "more.4": [
        {
          "tag": "b",
          "text": "Warstwy, które mają sens."
        },
        " Zakreślenia leżą na dole, strzałki i linie nad nimi, tekst na wierzchu."
      ],
      "more.5": [
        {
          "tag": "b",
          "text": "Tryb jasny i ciemny."
        },
        " Aplikacja dopasowuje się do systemu."
      ],
      "more.6": [
        {
          "tag": "b",
          "text": "Bez konta, bez chmury."
        },
        " Nic nie opuszcza twojego komputera."
      ],
      "keys.title": "Klawisze",
      "keys.lead": "Cała aplikacja w jednej tabeli.",
      "keys.colAction": "Czynność",
      "keys.newShot": "Nowy zrzut ekranu",
      "keys.tools": "Zaznaczanie, tekst, zakreślacz, strzałka, linia odręczna",
      "keys.colours": "Czerwony, zielony, żółty, czarny",
      "keys.copy": "Kopiuj jako PNG",
      "keys.save": "Zapisz jako PNG",
      "keys.undo": "Cofnij",
      "keys.redo": "Ponów",
      "keys.delete": "Usuń zaznaczony obiekt",
      "keys.back": "Anuluj, odznacz, wróć do narzędzia zaznaczania",
      "keys.newLine": "Nowy wiersz w tekście",
      "keys.finishText": "Zakończ edycję tekstu",
      "keys.snap": "Przyciągnij strzałkę do 45°",
      "keys.snapValue": [
        {
          "tag": "kbd",
          "text": "Shift"
        },
        " podczas przeciągania"
      ],
      "platforms.title": "Platformy",
      "platforms.lead": "Jedna aplikacja na trzy systemy – ale na razie przetestowano ją tylko na jednym z nich.",
      "platforms.colSystem": "System",
      "platforms.colHow": "Jak zaznaczasz",
      "platforms.colStatus": "Stan",
      "platforms.mac.how": "Własna nakładka na każdym ekranie. macOS jednorazowo prosi o uprawnienie „Nagrywanie ekranu”.",
      "platforms.mac.status": "Przetestowano w macOS 27, Apple Silicon, ekran Retina",
      "platforms.win.how": "Własna nakładka na każdym monitorze.",
      "platforms.win.status": "Kompiluje się, nie uruchomiono jeszcze na prawdziwym komputerze",
      "platforms.x11.how": "Własna nakładka na każdym monitorze.",
      "platforms.x11.status": "Kompiluje się, nie uruchomiono jeszcze na prawdziwym komputerze",
      "platforms.wayland.how": [
        "Zaznaczanie zapewnia sam pulpit przez portal XDG. Skrót za pomocą polecenia ",
        {
          "tag": "code",
          "text": "screenshot-commander --capture"
        },
        "."
      ],
      "platforms.wayland.status": "Kompiluje się, nie uruchomiono jeszcze na prawdziwym komputerze",
      "faq.title": "Pytania",
      "faq.q1": "Dlaczego macOS prosi o zgodę na „Nagrywanie ekranu”?",
      "faq.a1": "Każda aplikacja, która robi zrzuty ekranu, potrzebuje tego uprawnienia. Zezwól aplikacji Screenshot Commander w sekcji Ustawienia systemowe › Prywatność i ochrona › Nagrywanie ekranu i uruchom ją ponownie. Aplikacja patrzy na ekran tylko wtedy, gdy rozpoczynasz przechwytywanie.",
      "faq.q2": "Dlaczego na Macu ⌃⇧4, a nie ⌘⇧4?",
      "faq.a2": "⌘⇧4 należy do funkcji zrzutów ekranu systemu macOS. Jeśli wyłączysz ją w sekcji Ustawienia systemowe › Klawiatura › Skróty klawiszowe › Zrzuty ekranu, Screenshot Commander przejmie ⌘⇧4 przy pierwszym uruchomieniu. W ustawieniach możesz też wybrać dowolny inny skrót.",
      "faq.q3": "Czy aplikacja cokolwiek dokądkolwiek wysyła?",
      "faq.a3": "Nie. Żadnej telemetrii, żadnego konta, żadnego sprawdzania aktualizacji. Zrzut ekranu istnieje wyłącznie w pamięci, dopóki go nie skopiujesz lub nie zapiszesz.",
      "faq.q4": "Czy mogę zaznaczyć obszar na dwóch monitorach naraz?",
      "faq.a4": "Nie. Każdy ekran ma własną nakładkę, a zaznaczenie pozostaje na jednym ekranie.",
      "faq.q5": "W Waylandzie skrót nic nie robi.",
      "faq.a5": [
        "Wayland nie pozwala aplikacjom rejestrować skrótów globalnych. Dodaj w ustawieniach klawiatury swojego pulpitu skrót dla polecenia ",
        {
          "tag": "code",
          "text": "screenshot-commander --capture"
        },
        "; uruchamia ono przechwytywanie w działającej aplikacji."
      ],
      "faq.q6": "Czy mogę później zmienić adnotacje?",
      "faq.a6": "Tak, dopóki zrzut ekranu jest otwarty w edytorze. Skopiowany lub zapisany PNG to gotowy obraz, a następny zrzut ekranu zaczyna się od czystej kartki.",
      "footer.navAria": "Więcej",
      "footer.source": "Kod źródłowy",
      "footer.issues": "Zgłoszenia",
      "footer.imprint": "Nota prawna i prywatność (krocon.de)",
      "footer.fine": "© Marc Kronberg. Ta strona nie zapisuje plików cookie i nie ładuje niczego z innych serwerów; dwa małe lokalne skrypty przełączają język i odtwarzają demo. macOS i Windows są znakami towarowymi ich właścicieli."
    },
    "ru": {
      "meta.title": "Screenshot Commander — снимок экрана, пометки, копирование. Для macOS, Windows и Linux",
      "meta.description": "Нажмите сочетание клавиш, выделите область, добавьте стрелки, текст, пометки маркером и линии от руки и скопируйте результат как PNG — его можно сразу вставить в чат с ИИ или в любое другое приложение. Для macOS, Windows и Linux.",
      "meta.ogDescription": "Одно сочетание клавиш — выделить область, добавить пометки, скопировать как PNG. Небольшой помощник для снимков экрана на macOS, Windows и Linux.",
      "skip": "Перейти к возможностям",
      "lang.label": "Язык",
      "nav.ariaLabel": "Разделы",
      "nav.features": "Возможности",
      "nav.keys": "Клавиши",
      "nav.platforms": "Платформы",
      "nav.faq": "Вопросы",
      "hero.h1": [
        "Сделайте снимок экрана, ",
        {
          "tag": "mark",
          "text": "отметьте главное"
        },
        " и вставьте куда нужно."
      ],
      "hero.pitch": "Screenshot Commander — небольшой помощник для macOS, Windows и Linux: нажмите сочетание клавиш, выделите область, добавьте стрелку, заметку, пометку маркером или линию от руки — и изображение в формате PNG уже в буфере обмена, готовое для чата с ИИ, тикета или письма.",
      "hero.ctaReleases": "Релизы на GitHub",
      "hero.ctaSource": "Исходный код на GitHub",
      "hero.note": [
        "Версия 0.1.1 — ранний выпуск: в macOS приложение проверено, пакеты для Windows и Linux на реальных компьютерах ещё не использовались. Приложение для macOS подписано и нотаризовано Apple, пакеты для Windows и Linux не подписаны — ",
        {
          "tag": "a",
          "link": "install",
          "text": "как их открыть"
        },
        "."
      ],
      "hero.imgAlt": "Редактор Screenshot Commander со снимком экрана, на котором список задач: одна строка выделена жёлтым маркером, красная стрелка указывает на кнопку, рядом красная заметка «Fix this first», а одна из команд обведена от руки зелёной линией",
      "steps.title": "Четыре шага, несколько секунд",
      "demo.play": "Воспроизвести демо",
      "demo.pause": "Приостановить демо",
      "steps.1.title": "Нажмите сочетание клавиш",
      "steps.1.body": [
        "По умолчанию — ",
        {
          "tag": "kbd",
          "text": "Ctrl+Shift+4"
        },
        ", на Mac — ",
        {
          "tag": "kbd",
          "text": "⌃⇧4"
        },
        ". Оно работает из любого приложения, и его можно изменить."
      ],
      "steps.2.title": "Выделите область",
      "steps.2.body": "Экран замирает и затемняется, выделяемая область остаётся светлой, а рядом показан её размер в пикселях.",
      "steps.3.title": "Добавьте пометки",
      "steps.3.body": "Стрелка, текст, маркер или линия от руки — красным, зелёным, жёлтым или чёрным цветом.",
      "steps.4.title": "Скопируйте и вставьте",
      "steps.4.body": [
        "Один щелчок по кнопке «Копировать» помещает в буфер обмена настоящий PNG. Вставьте его сочетанием ",
        {
          "tag": "kbd",
          "text": "Ctrl+V"
        },
        " или ",
        {
          "tag": "kbd",
          "text": "⌘V"
        },
        "."
      ],
      "features.title": "Что умеет приложение",
      "keys.winLinux": "Windows, Linux",
      "keys.mac": "macOS",
      "f.select.title": "Выделяйте ровно ту область, которая нужна",
      "f.select.lead": "Вы целитесь в застывшее изображение экрана, поэтому во время выделения ничего не двигается.",
      "f.select.body": "Меню, всплывающие подсказки и состояния при наведении остаются такими, какими были в момент нажатия сочетания клавиш. Рамка привязывается к целым пикселям, а размер полученного изображения в точности совпадает с показанным рядом. Если мониторов несколько, у каждого дисплея свой оверлей.",
      "f.select.keysStart": "Запуск",
      "f.select.keysCancel": "Отмена",
      "f.select.cancelValue": [
        {
          "tag": "kbd",
          "text": "Esc"
        },
        " или щелчок правой кнопкой мыши"
      ],
      "f.select.alt": "Затемнённый экран со светлой рамкой выделения вокруг части окна; небольшая метка под рамкой показывает её размер в пикселях",
      "f.tools.title": "Пять инструментов, четыре цвета",
      "f.tools.lead": "Всё доступно в один щелчок, ничего не спрятано в меню.",
      "f.tools.body": "Стрелки с чётким наконечником, полужирный текст с обводкой, читаемый на любом фоне, полупрозрачный маркер и линия от руки, чтобы обвести нужное или поставить галочку. Красный, зелёный, жёлтый и чёрный всегда на виду на панели инструментов, и каждый инструмент запоминает свой цвет.",
      "f.tools.keysTools": "Инструменты",
      "f.tools.keysColours": "Цвета",
      "f.tools.alt": "Инструмент «Линия от руки» в работе: зелёные галочки, нарисованные рядом с двумя задачами, и чёрная линия под заголовком; на панели инструментов — ползунок толщины линии со значением 6 px",
      "f.objects.title": "Передумывайте сколько угодно",
      "f.objects.lead": "Каждая пометка остаётся объектом до следующего снимка экрана.",
      "f.objects.body": "Передвиньте наконечник стрелки, перетащите пометку маркером на другую строку, дважды щёлкните заметку, чтобы переформулировать её, или выберите другой цвет уже после. Отмена и повтор охватывают каждый шаг, а перетаскивание целиком считается за один.",
      "f.objects.keysUndo": "Отменить, повторить",
      "f.objects.keysDelete": "Удалить",
      "f.objects.alt": "Жёлтая пометка маркером выделена, у неё видны восемь ручек; на панели инструментов — ползунок непрозрачности со значением 40 процентов",
      "f.copy.title": "Настоящий PNG в буфере обмена",
      "f.copy.lead": "Не путь к файлу и не ссылка, а само изображение.",
      "f.copy.body": "В изображении ровно те пиксели, что были в выделенной области, — на дисплее Retina их вдвое больше, чем точек. Ручки выделения и другие элементы редактора в него никогда не попадают. Сохранение в PNG идёт через обычный диалог сохранения.",
      "f.copy.keysCopy": "Копировать",
      "f.copy.keysSave": "Сохранить",
      "f.copy.alt": "После щелчка по кнопке «Копировать» редактор показывает внизу сообщение «PNG copied» и остаётся открытым",
      "f.settings.title": "Мало настроек, разумные значения по умолчанию",
      "f.settings.lead": "Приложением можно пользоваться сразу после первого запуска.",
      "f.settings.body": "Можно изменить сочетание клавиш, папку для сохранения, цвета по умолчанию, непрозрачность маркера, толщину линии от руки и язык. Встроено шесть языков: английский, немецкий, французский, испанский, польский и русский.",
      "f.settings.alt": "Настройки: сочетание клавиш, папка для сохранения, цвета по умолчанию для стрелки, текста, маркера и линии от руки, два ползунка и язык",
      "more.title": "И ещё несколько мелочей",
      "more.1": [
        {
          "tag": "b",
          "text": "Не мешает."
        },
        " Когда вы закрываете окно, приложение остаётся в трее или в строке меню, а сочетание клавиш продолжает работать."
      ],
      "more.2": [
        {
          "tag": "b",
          "text": "Никогда не попадает в собственный снимок."
        },
        " Экран снимается до того, как появляется оверлей."
      ],
      "more.3": [
        {
          "tag": "b",
          "text": "Прямые стрелки."
        },
        " Удерживайте ",
        {
          "tag": "kbd",
          "text": "Shift"
        },
        " — и стрелка привязывается к шагу 45°."
      ],
      "more.4": [
        {
          "tag": "b",
          "text": "Понятные слои."
        },
        " Пометки маркером лежат внизу, стрелки и линии — над ними, текст — на самом верху."
      ],
      "more.5": [
        {
          "tag": "b",
          "text": "Светлая и тёмная тема."
        },
        " Приложение следует настройкам системы."
      ],
      "more.6": [
        {
          "tag": "b",
          "text": "Без учётной записи и без облака."
        },
        " Ничто не покидает ваш компьютер."
      ],
      "keys.title": "Клавиши",
      "keys.lead": "Всё приложение в одной таблице.",
      "keys.colAction": "Действие",
      "keys.newShot": "Новый снимок экрана",
      "keys.tools": "Выделение, текст, маркер, стрелка, линия от руки",
      "keys.colours": "Красный, зелёный, жёлтый, чёрный",
      "keys.copy": "Копировать как PNG",
      "keys.save": "Сохранить как PNG",
      "keys.undo": "Отменить",
      "keys.redo": "Повторить",
      "keys.delete": "Удалить выделенный объект",
      "keys.back": "Отмена, снятие выделения, возврат к инструменту «Выделение»",
      "keys.newLine": "Новая строка в тексте",
      "keys.finishText": "Завершить ввод текста",
      "keys.snap": "Привязать стрелку к шагу 45°",
      "keys.snapValue": [
        {
          "tag": "kbd",
          "text": "Shift"
        },
        " при перетаскивании"
      ],
      "platforms.title": "Платформы",
      "platforms.lead": "Одно приложение для трёх систем — но проверена пока только одна из них.",
      "platforms.colSystem": "Система",
      "platforms.colHow": "Как выделяется область",
      "platforms.colStatus": "Состояние",
      "platforms.mac.how": "Свой оверлей на каждом дисплее. macOS один раз запрашивает разрешение «Запись экрана».",
      "platforms.mac.status": "Проверено в macOS 27, Apple Silicon, дисплей Retina",
      "platforms.win.how": "Свой оверлей на каждом мониторе.",
      "platforms.win.status": "Собирается, на реальном компьютере ещё не запускалось",
      "platforms.x11.how": "Свой оверлей на каждом мониторе.",
      "platforms.x11.status": "Собирается, на реальном компьютере ещё не запускалось",
      "platforms.wayland.how": [
        "Выделение средствами рабочего стола через портал XDG. Сочетание клавиш — через команду ",
        {
          "tag": "code",
          "text": "screenshot-commander --capture"
        },
        "."
      ],
      "platforms.wayland.status": "Собирается, на реальном компьютере ещё не запускалось",
      "faq.title": "Вопросы",
      "faq.q1": "Почему macOS запрашивает разрешение «Запись экрана»?",
      "faq.a1": "Это разрешение нужно любому приложению, которое делает снимки экрана. Разрешите Screenshot Commander в разделе Системные настройки › Конфиденциальность и безопасность › Запись экрана и перезапустите приложение. Оно смотрит на экран только тогда, когда вы начинаете съёмку.",
      "faq.q2": "Почему на Mac ⌃⇧4, а не ⌘⇧4?",
      "faq.a2": "⌘⇧4 занято функцией снимка экрана самой macOS. Если отключить её в разделе Системные настройки › Клавиатура › Сочетания клавиш › Снимки экрана, Screenshot Commander при первом запуске возьмёт ⌘⇧4 себе. Кроме того, в настройках можно выбрать любое другое сочетание.",
      "faq.q3": "Приложение что-нибудь куда-нибудь отправляет?",
      "faq.a3": "Нет. Ни телеметрии, ни учётной записи, ни проверки обновлений. Снимок экрана существует только в оперативной памяти, пока вы его не скопируете или не сохраните.",
      "faq.q4": "Можно ли выделить область сразу на двух мониторах?",
      "faq.a4": "Нет. У каждого дисплея свой оверлей, и выделение остаётся в пределах одного дисплея.",
      "faq.q5": "В Wayland сочетание клавиш не срабатывает.",
      "faq.a5": [
        "Wayland не позволяет приложениям регистрировать глобальные сочетания клавиш. Назначьте сочетание для команды ",
        {
          "tag": "code",
          "text": "screenshot-commander --capture"
        },
        " в настройках клавиатуры рабочего стола; оно запустит съёмку в уже работающем приложении."
      ],
      "faq.q6": "Можно ли изменить пометки позже?",
      "faq.a6": "Да, пока снимок экрана открыт в редакторе. Скопированный или сохранённый PNG — это готовое изображение, а следующий снимок начинается с чистого листа.",
      "footer.navAria": "Ещё",
      "footer.source": "Исходный код",
      "footer.issues": "Issues",
      "footer.imprint": "Выходные данные и конфиденциальность (krocon.de)",
      "footer.fine": "© Marc Kronberg. Эта страница не устанавливает файлы cookie и ничего не загружает с других серверов; два небольших локальных скрипта переключают язык и воспроизводят демо. macOS и Windows — товарные знаки соответствующих владельцев."
    }
  };

  function normalizeExact(value) {
    if (typeof value !== 'string') return null;
    const code = value.trim().toLowerCase();
    return SUPPORTED.includes(code) ? code : null;
  }

  function matchPrefix(tag) {
    if (typeof tag !== 'string') return null;
    const base = tag.trim().toLowerCase().split(/[-_;]/)[0];
    return SUPPORTED.includes(base) ? base : null;
  }

  function readQueryLang() {
    try {
      return normalizeExact(new URLSearchParams(window.location.search).get('lang'));
    } catch {
      return null;
    }
  }

  function readStoredLang() {
    try {
      return normalizeExact(window.localStorage.getItem(STORAGE_KEY));
    } catch {
      return null;
    }
  }

  function writeStoredLang(lang) {
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Storage may be unavailable or blocked; the choice then lasts for this visit.
    }
  }

  function readNavigatorLang() {
    try {
      const list =
        Array.isArray(navigator.languages) && navigator.languages.length > 0
          ? navigator.languages
          : navigator.language
            ? [navigator.language]
            : [];
      for (const entry of list) {
        const matched = matchPrefix(entry);
        if (matched) return matched;
      }
    } catch {
      // No navigator: fall through to English.
    }
    return null;
  }

  function resolveInitialLanguage() {
    return readQueryLang() || readStoredLang() || readNavigatorLang() || 'en';
  }

  function updateUrlLang(lang) {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('lang', lang);
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch {
      // Opaque origins and file contexts may refuse; the page still switches.
    }
  }

  function renderContent(el, value) {
    if (typeof value === 'string') {
      el.textContent = value;
      return;
    }
    if (!Array.isArray(value)) return;
    const nodes = [];
    for (const part of value) {
      if (typeof part === 'string') {
        nodes.push(document.createTextNode(part));
      } else if (part && typeof part === 'object' && ALLOWED_TAGS.has(part.tag)) {
        const node = document.createElement(part.tag);
        node.textContent = typeof part.text === 'string' ? part.text : '';
        if (part.tag === 'a') {
          const href = Object.prototype.hasOwnProperty.call(LINKS, part.link) ? LINKS[part.link] : null;
          if (href) node.setAttribute('href', href);
        }
        nodes.push(node);
      }
    }
    el.replaceChildren(...nodes);
  }

  function plainText(value) {
    if (typeof value === 'string') return value;
    if (!Array.isArray(value)) return '';
    return value.map((part) => (typeof part === 'string' ? part : part.text || '')).join('');
  }

  function applyLanguage(lang) {
    const chosen = normalizeExact(lang) || 'en';
    const dict = TRANSLATIONS[chosen] || TRANSLATIONS.en;
    const fallback = TRANSLATIONS.en;
    const lookup = (key) =>
      Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : fallback[key];

    document.documentElement.lang = chosen;
    document.title = plainText(lookup('meta.title'));

    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) metaDescription.setAttribute('content', plainText(lookup('meta.description')));

    const ogDescription = document.querySelector('meta[property="og:description"]');
    if (ogDescription) ogDescription.setAttribute('content', plainText(lookup('meta.ogDescription')));

    for (const el of document.querySelectorAll('[data-i18n]')) {
      const value = lookup(el.getAttribute('data-i18n'));
      if (value !== undefined) renderContent(el, value);
    }
    for (const el of document.querySelectorAll('[data-i18n-aria]')) {
      const value = lookup(el.getAttribute('data-i18n-aria'));
      if (value !== undefined) el.setAttribute('aria-label', plainText(value));
    }
    for (const el of document.querySelectorAll('[data-i18n-alt]')) {
      const value = lookup(el.getAttribute('data-i18n-alt'));
      if (value !== undefined) el.setAttribute('alt', plainText(value));
    }

    const select = document.getElementById('site-lang-select');
    if (select && select.value !== chosen) select.value = chosen;
  }

  function init() {
    const initial = resolveInitialLanguage();
    applyLanguage(initial);

    const select = document.getElementById('site-lang-select');
    if (select) {
      select.value = initial;
      select.addEventListener('change', () => {
        const next = normalizeExact(select.value) || 'en';
        writeStoredLang(next);
        updateUrlLang(next);
        // Where the browser can, the old text fades into the new one.
        const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (typeof document.startViewTransition === 'function' && !calm) {
          document.startViewTransition(() => applyLanguage(next));
        } else {
          applyLanguage(next);
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
