[English](README.md) · **Deutsch** · [Français](README-fr.md) · [Español](README-es.md) · [Polski](README-pl.md) · [Русский](README-ru.md)

<p align="center">
  <img src="src-tauri/icons/128x128.png" width="96" height="96" alt="Icon von Screenshot Commander">
</p>

<h1 align="center">Screenshot Commander</h1>

<p align="center">
  <b>Tastenkürzel drücken, Bereich aufziehen, markieren, als PNG kopieren –<br>
  und in einen KI-Chat oder jede andere Anwendung einfügen. Für macOS, Windows und Linux.</b>
</p>

Screenshot Commander ist ein kleiner, schneller Screenshot- und Markierungshelfer. Textkommentare, halbtransparente Marker, Pfeile und Freihandlinien bleiben einzelne Objekte, die sich auswählen, verschieben und ändern lassen, bis das Bild kopiert oder gespeichert wird. Die App ist bewusst kein Bildbearbeitungsprogramm.

Gebaut mit Tauri 2 (Rust) und Angular 22 (zoneless, Signals, Standalone Components).

## So funktioniert es

1. **Tastenkürzel** drücken (Standard `Ctrl+Shift+4`, siehe [Globales Tastenkürzel](#globales-tastenkürzel)) oder im Tray-Menü „Neuer Screenshot“ wählen.
2. Der Bildschirm wird eingefroren und abgedunkelt. **Bereich aufziehen**; die Größe in Pixeln wird angezeigt. `Esc` oder Rechtsklick bricht ab, ein bloßer Klick wird ignoriert.
3. Der Ausschnitt öffnet sich im **Editor**. Werkzeug wählen und loslegen.
4. **Kopieren** legt das fertige Bild als PNG in die Zwischenablage. Der Editor bleibt offen.

Das Fenster zu schließen beendet die App nicht: Sie läuft im Tray bzw. in der Menüleiste weiter, damit das Tastenkürzel verfügbar bleibt. Beenden über das Tray-Menü (macOS zusätzlich `⌘Q`).

### Werkzeuge

| Werkzeug      | Taste | Verhalten                                                                                                                    |
| ------------- | ----- | ---------------------------------------------------------------------------------------------------------------------------- |
| Auswählen     | `V`   | Objekt anklicken, ziehen, an den Griffen ändern. Doppelklick auf einen Text bearbeitet ihn.                                    |
| Text          | `T`   | Klick setzt einen Text, sofort tippen. `Enter` beginnt eine neue Zeile, `Esc` oder ein Klick daneben beendet.                  |
| Textmarker    | `H`   | Rechteck aufziehen, standardmäßig gelb mit 40 % Deckkraft.                                                                    |
| Pfeil         | `A`   | Vom Anfang zur Spitze ziehen. `Shift` rastet auf 45°-Schritte. Anfang und Spitze haben eigene Griffe.                         |
| Freihandlinie | `P`   | Mit gedrückter Maustaste zeichnen. Die Linie wird geglättet, ihre Stärke ist einstellbar (Standard 6 px).                     |

- **Farben** `1`–`4`: Rot `#F04438`, Grün `#16A34A`, Gelb `#FACC15`, Schwarz `#171717`. Die Farbe gilt für das aktive Werkzeug (und wird je Werkzeug gemerkt) oder färbt das ausgewählte Objekt um.
- **Textgröße**, **Marker-Deckkraft** und **Strichstärke** erscheinen in der Leiste, solange sie etwas bewirken. Ziehen an einer Ecke eines Textes skaliert die Schrift.
- `Entf`/`Backspace` löscht das ausgewählte Objekt. `Esc` geht schrittweise zurück (Ziehen abbrechen → Auswahl aufheben → Auswahlwerkzeug).
- `⌘/Ctrl+Z` rückgängig, `⇧⌘Z` bzw. `Ctrl+Y` wiederholen, `⌘/Ctrl+C` kopieren, `⌘/Ctrl+S` speichern (nativer Dialog).
- Mit einem Zeichenwerkzeug reagiert nur das gerade ausgewählte Objekt auf die Maus. Vorhandene Objekte stören also nie beim Zeichnen eines neuen darüber.

**Ebenen:** Marker liegen immer unten, Pfeile und Freihandlinien darüber, Text ganz oben; innerhalb einer Ebene liegt das neuere Objekt vorn.

### Einstellungen

Das Regler-Symbol in der Leiste: globales Tastenkürzel, Speicherordner, Standardfarben für Pfeil, Text, Textmarker und Freihandlinie, Marker-Deckkraft, Strichstärke der Freihandlinie, Sprache und „Fenster nach dem Kopieren schließen“. Jede Änderung gilt sofort. Gespeichert wird in `settings.json` im Konfigurationsordner der App.

### Globales Tastenkürzel

- **Windows, Linux (X11):** `Ctrl+Shift+4`.
- **macOS:** `⌘⇧4` gehört dem System-Screenshot. Solange dieser Kurzbefehl in den Systemeinstellungen aktiv ist, verwendet die App `⌃⇧4`. Ist er dort abgeschaltet (Tastatur › Tastaturkurzbefehle › Bildschirmfotos), nimmt die App beim ersten Start `⌘⇧4`. Wählt man ein Kürzel, das macOS selbst belegt, weist die App darauf hin.
- **Linux (Wayland):** Apps können dort keine globalen Kürzel registrieren. Stattdessen in den Tastatureinstellungen des Desktops ein Kürzel für den Befehl `screenshot-commander --capture` anlegen; der Aufruf wird an die laufende Instanz weitergereicht.

Kommandozeile: `--capture` startet sofort eine Aufnahme, `--hidden` startet ohne Fenster im Tray.

### Sprachen

Deutsch, Englisch, Spanisch, Französisch, Polnisch und Russisch. Die App folgt der Systemsprache und fällt auf Englisch zurück; die Sprache lässt sich auch in den Einstellungen wählen.

## Plattformen

Ehrlicher Stand: **Ausgeführt und geprüft wurde bisher nur macOS.** Windows und Linux sind implementiert und kompilieren, wurden aber noch auf keinem echten System gestartet.

| Plattform     | Aufnahme                                       | Bereichsauswahl              | Tastenkürzel            | Zwischenablage                         | Stand                                                                   |
| ------------- | ---------------------------------------------- | ---------------------------- | ----------------------- | -------------------------------------- | ----------------------------------------------------------------------- |
| macOS 12+     | CoreGraphics (über `xcap`)                     | eigenes Overlay je Display   | ja                      | `public.png` auf dem Pasteboard        | **getestet** auf macOS 27.2, Apple Silicon, ein Retina-Display (2x)     |
| Windows 10/11 | GDI (über `xcap`)                              | eigenes Overlay je Monitor   | ja                      | `PNG` + `CF_DIBV5` (über `arboard`)    | Typprüfung für `x86_64-pc-windows-msvc` bestanden, **nicht ausgeführt** |
| Linux X11     | XCB (über `xcap`)                              | eigenes Overlay je Monitor   | ja (X11-Grab)           | `image/png` (über `arboard`)           | im Debian-Container kompiliert, Rust-Tests grün, **nicht ausgeführt**   |
| Linux Wayland | XDG-Desktop-Portal (`Screenshot`, interaktiv)  | Auswahl-UI des Desktops      | nein, siehe `--capture` | data-control-Protokoll oder XWayland   | kompiliert, **nicht ausgeführt**; hängt von Portal und Compositor ab    |

Nicht getestet sind insbesondere: mehrere Monitore, gemischte Skalierungen, Windows mit 125/150 % DPI, GNOME und KDE unter Wayland sowie X11-Fenstermanager außerhalb der Standard-Desktops.

### Bekannte Einschränkungen

- **Auswahl pro Monitor.** Jedes Display bekommt ein eigenes Overlay; eine Auswahl kann keine Monitorgrenze überqueren.
- **macOS-Berechtigung.** Beim ersten Aufnahmeversuch fragt macOS nach „Bildschirmaufnahme“. Nach dem Erlauben muss die App neu gestartet werden. Ohne Berechtigung zeigt die App eine Erklärung mit Knopf zu den Systemeinstellungen. Builds ohne Signaturzertifikat sind nur ad hoc signiert: Nach jedem Neubau gilt die erteilte Berechtigung nicht mehr (`tccutil reset ScreenCapture com.krocon.screenshot-commander`, dann neu erlauben). Liegt auf dem Mac ein Signaturzertifikat im Schlüsselbund, signiert `npm run app:build` die App damit, und die Berechtigung übersteht Neubauten.
- **macOS, veraltete Aufnahme-API.** `xcap` nutzt `CGWindowListCreateImage`. Das funktioniert auf macOS 27, ist aber von Apple abgekündigt; ein Wechsel auf ScreenCaptureKit wäre der nächste Schritt und betrifft nur `capture.rs`.
- **Farbprofil.** Die Pixel werden unverändert übernommen, es wird kein ICC-Profil eingebettet. Auf Wide-Gamut-Displays können Farben in anderen Programmen minimal anders aussehen. Nicht untersucht.
- **Gesperrter oder schlafender Bildschirm.** Die App meldet „kein Bildschirm gefunden“.
- **Wayland.** Auswahl und Aufnahme übernimmt das Portal des Desktops; Aussehen und Bedienung dieses Schritts bestimmt also GNOME/KDE. Die Portal-Aufnahme liefert keinen Skalierungsfaktor, der Editor nimmt den des eigenen Fensters. Ob die Zwischenablage ohne XWayland funktioniert, hängt davon ab, ob der Compositor das data-control-Protokoll anbietet.
- **Linux-Tray.** Das Tray-Symbol braucht AppIndicator-Unterstützung (unter GNOME eine Erweiterung). Ohne Symbol holt ein erneuter Start der App das Fenster zurück.
- **Text.** Kein automatischer Zeilenumbruch; die „Textbox-Größe“ ändert die Schriftgröße.
- **Freihandlinien** lassen sich verschieben, umfärben und dicker oder dünner machen, aber nicht umformen.
- **Overlay über Vollbild-Apps und auf weiteren Spaces (macOS)** ist vorgesehen, aber ungetestet.

## Installation

**Version 0.1.0** steht auf der [Releases-Seite bei GitHub](https://github.com/krocon/screenshot-commander/releases). Es ist ein erstes Release: Getestet ist bisher nur macOS (siehe [Plattformen](#plattformen)).

| System | Voraussetzung | Paket |
| --- | --- | --- |
| macOS | 12 Monterey oder neuer, Apple Silicon oder Intel | `.dmg` (universell) |
| Windows | 10 / 11 (x64) | `-setup.exe` (ohne Adminrechte) oder `.msi` |
| Linux | x86_64, WebKitGTK 4.1, PipeWire – Ubuntu 24.04+, Debian 13+, Fedora 40+ | `.deb`, `.rpm`, `.AppImage` |

Die Pakete sind **nicht mit einem Entwicklerzertifikat signiert**:

- **macOS:** Der erste Start muss bestätigt werden: Rechtsklick auf die App → _Öffnen_ oder Systemeinstellungen → Datenschutz & Sicherheit → _Dennoch öffnen_. Meldet macOS, die App sei „beschädigt“, entfernt dieser Befehl die Markierung, die der Download gesetzt hat: `xattr -dr com.apple.quarantine "/Applications/Screenshot Commander.app"`.
- **Windows:** SmartScreen warnt: _Weitere Informationen_ → _Trotzdem ausführen_.

Bei der ersten Aufnahme fragt macOS nach „Bildschirmaufnahme“; nach einem Update der App muss die Berechtigung neu erteilt werden (siehe [Bekannte Einschränkungen](#bekannte-einschränkungen)).

## Entwicklung

Voraussetzungen: Node.js 22 oder neuer, Rust 1.92 oder neuer, dazu die [Tauri-Voraussetzungen](https://tauri.app/start/prerequisites/) der jeweiligen Plattform.

Linux zusätzlich (Debian/Ubuntu):

```bash
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev libpipewire-0.3-dev libclang-dev clang pkg-config libxcb1-dev libxcb-randr0-dev libxcb-shm0-dev libwayland-dev libdbus-1-dev libgbm-dev libegl-dev
```

```bash
npm install
```

```bash
npm run dev
```

`npm run dev` startet die App mit Hot Reload. Weitere Befehle:

| Befehl               | Zweck                                                                          |
| -------------------- | ------------------------------------------------------------------------------ |
| `npm start`          | Nur das Frontend im Browser (`http://localhost:4200`) mit einem Demo-Backend   |
| `npm test`           | Frontend-Tests (Vitest über `ng test`)                                         |
| `npm run test:rust`  | Rust-Tests                                                                     |
| `npm run scripts:test` | Prüft Version, Release-Skripte und die Werbeseite |
| `npm run site:test`  | Prüft die Werbeseite in `site/`                                                |
| `npm run site:shots` | Erzeugt die Bilder der Werbeseite neu (braucht `npm start` und Chrome)         |
| `npm run app:build`  | Release-Build mit Installern für die aktuelle Plattform                        |

Im Browser liefert ein Demo-Backend einen gezeichneten „Screenshot“. `?overlay` zeigt das Auswahl-Overlay, `?empty` den Leerzustand, `?scale=1` simuliert ein 1x-Display, `?lang=fr` erzwingt eine Sprache.

`npm run app:build` erzeugt unter `src-tauri/target/release/bundle/` je nach System `.app`/`.dmg`, `.msi`/NSIS-Installer oder `.deb`/`.rpm`/AppImage. Auf dem Mac signiert es die App mit einem Zertifikat aus dem Schlüsselbund, falls eines vorhanden ist („Developer ID Application“, sonst „Apple Development“); `APPLE_SIGNING_IDENTITY=-` schaltet das ab. Ohne Zertifikat und in den Builds von GitHub bekommt die App nur eine Ad-hoc-Signatur. `.github/workflows/build.yml` baut und testet auf allen drei Systemen.

Releases: `.github/workflows/release.yml` baut die Pakete für alle drei Systeme (macOS als universelle App) und hängt sie an einen Release-Entwurf auf GitHub. Version, Checkliste und Signieren beschreibt [docs/release.md](docs/release.md) (englisch).

## Architektur

Angular ist für Oberfläche, Werkzeuge und Annotationen zuständig. Rust übernimmt alles, was das Betriebssystem berührt. Die Webviews haben keinen Zugriff auf Dateisystem, Shell oder Plugins, nur auf die unten genannten Commands.

```text
src/app/
  core/backend/      Backend (abstrakte Grenze zur nativen Seite), Tauri- und Demo-Implementierung
  core/i18n/         alle Texte, eine Datei je Sprache
  core/shortcut/     Kürzel aufzeichnen und darstellen
  capture/           Auswahl-Overlay und seine Koordinatenmathematik
  editor/
    models/          Annotationstypen, Geometrie, Textlayout, Palette (reine Funktionen)
    services/        Dokument + Undo/Redo, UI-Zustand, Export-Renderer, Textmessung
    stage/           Arbeitsfläche: Screenshot + SVG-Ebene + Zeigerlogik
    toolbar/         Werkzeugleiste
  settings/          Einstellungs-Popover
src-tauri/src/
  capture.rs         Ablauf: einfrieren → Overlay → zuschneiden → Editor
  shell.rs           Editorfenster anzeigen, verstecken, an den Screenshot anpassen
  shortcut.rs        globales Kürzel (offizielles Plugin), Esc während der Auswahl
  clipboard.rs       Bilddaten in die Zwischenablage
  imaging.rs         Zuschnitt, Komposition, PNG (rein, getestet)
  geometry.rs        Koordinaten, Fenstergröße, Monitorzuordnung (rein, getestet)
  settings.rs        Einstellungen laden, prüfen, speichern
  i18n.rs            die wenigen nativen Texte (Tray-Menü, Dialoge)
  platform/          alles Betriebssystemspezifische hinter einer Schnittstelle
  commands.rs        die Commands für das Frontend
site/                die statische Werbeseite (sechs Sprachen)
```

**Aufnahme.** Auf das Kürzel hin wird das Editorfenster versteckt, dann jedes Display aufgenommen, und erst danach erscheinen die Overlay-Fenster mit dem eingefrorenen Bild. Overlay und App können deshalb nie im Screenshot landen. Die Overlay-Fenster werden beim Start vorbereitet und zeigen sich erst, wenn ihr Bild dekodiert ist. Die Auswahl wird aus den realen Größen von Fenster und Bild in Bildpixel umgerechnet, nicht über `devicePixelRatio`.

**Dokument.** Annotationen sind unveränderliche Objekte mit stabiler ID in **Bildpixel-Koordinaten**. Undo/Redo speichert benannte Schritte (`add-arrow`, `move`, `recolor` …) als Referenzen auf diese Objekte, nie den Screenshot. Ziehen und Tippen laufen als „Geste“: Vorschau ohne Verlauf, am Ende ein einziger Schritt.

**Export.** Der Screenshot bleibt eine unveränderte Rasterebene im Rust-Prozess. Zum Kopieren oder Speichern zeichnet das Frontend nur die Annotationen auf ein transparentes Canvas in exakter Screenshot-Größe und schickt es als PNG an Rust. Dort wird es über das Original geblendet, als PNG kodiert und in die Zwischenablage oder eine Datei geschrieben. Bereiche ohne Annotation bleiben dadurch bitgenau, und Rust lehnt eine Ebene mit abweichender Größe ab. SVG-Ebene und Export zeichnen aus denselben Geometrie- und Layoutfunktionen; der Export-Renderer bekommt nur das Dokument, Auswahlgriffe kann er gar nicht zeichnen.

**Berechtigungen.** `build.rs` deklariert die Commands der App, `capabilities/main.json` und `capabilities/overlay.json` geben jedem Fenstertyp nur seine eigenen frei. Der einzige externe Prozess ist `open` (macOS-Systemeinstellungen) mit festen Argumenten.

## Tests

- **Frontend (169 Tests):** Datenmodell, Ebenenreihenfolge, Geometrie (Pfeil, Griffe, Freihandpfad), Textlayout, Farben und Deckkraft, Undo/Redo, Koordinatenumrechnung inklusive Retina und 150 %-Skalierung, Kürzel-Aufzeichnung, Sprachen, Export-Renderer, dazu Integrationstests für Arbeitsfläche, Editor und Overlay (Werkzeug wechseln, Text anlegen/bearbeiten/verschieben, Marker, Pfeile und Freihandlinien zeichnen und ändern, Löschen, Undo/Redo, Export ohne Editor-UI, Fehlermeldungen).
- **Rust (46 Tests auf macOS, 41 davon plattformunabhängig):** Auswahl prüfen und klemmen, Zuschnitt, Alpha-Komposition, PNG-Roundtrip und Bildmaße, Export mit und ohne Annotationsebene, Einstellungen, Sprachen, Kürzel-Validierung, Konflikterkennung mit den macOS-Systemkürzeln, PNG auf ein (privates) Pasteboard schreiben.
- **Am laufenden Programm auf macOS geprüft:** Start, Aufnahme, Platzierung des Overlays über dem ganzen Display, Auswahl, Editor mit korrektem Ausschnitt, Marker und Pfeil zeichnen, Abbrechen mit `Esc`, Fenster schließen (läuft im Tray weiter), Verhalten ohne Berechtigung und bei gesperrtem Bildschirm, Entwicklungsmodus (`npm run dev`).
- **Am laufenden Programm noch nicht geprüft:** der Klick auf „Kopieren“ mit anschließendem Einfügen in eine andere Anwendung, „Speichern“ über den nativen Dialog, die Tastenkürzel des Editors in der nativen Hülle, das Tray-Menü, das Aufzeichnen eines neuen globalen Kürzels sowie das zuletzt ergänzte Freihand-Werkzeug und die Sprachumschaltung. Diese Wege sind durch die automatischen Tests oben abgedeckt, aber nicht von Hand bestätigt.
- **Gleichheit Editor/Export:** In Chromium wurde die SVG-Ebene in Bildauflösung gerastert und mit dem Export verglichen: 14 von 972 800 Pixeln weichen um mehr als 8/255 ab (Kantenglättung).

## Werbeseite

`site/` enthält die statische Seite für `https://krocon.de/products/screenshot-commander/` in sechs Sprachen. Sie braucht keinen Build-Schritt; siehe [site/README.md](site/README.md).
