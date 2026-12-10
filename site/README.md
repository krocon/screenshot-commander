# Werbeseite krocon.de/products/screenshot-commander

Eine statische Seite: `index.html` mit CSS inline, **ohne Webfonts, ohne Tracker, ohne Cookies, ohne Anfragen an
fremde Server**, hell/dunkel nach System. Die Seite ist vollständiges englisches HTML und funktioniert ohne
JavaScript. Zwei kleine lokale Skripte kommen dazu: `i18n.js` schaltet zwischen sechs Sprachen um (en, de, fr, es,
pl, ru), `motion.js` spielt die Demo oben auf der Seite und steuert die Bewegungen beim Scrollen.
`favicon.png` ist das App-Icon, die Bilder liegen in `img/`. Farben wie in der App: kühles Grau, das Blau der
Griffe und Knöpfe und die vier Tinten der Werkzeugleiste (`#F04438`, `#16A34A`, `#FACC15`, `#171717`).

## Hochladen

```
/products/screenshot-commander/index.html
/products/screenshot-commander/i18n.js
/products/screenshot-commander/motion.js
/products/screenshot-commander/favicon.png
/products/screenshot-commander/img/*.png        (6 Bilder, zusammen ~0,7 MB)
/products/screenshot-commander/img/stage/*.png  (6 Ebenen der Demo, zusammen ~0,2 MB)
```

Kein Build-Schritt. Alle Verweise innerhalb der Seite sind relativ.

## Sprachen

- Texte stehen in `i18n.js` unter `TRANSLATIONS`, je Sprache dieselben Schlüssel. Ein Text ist eine Zeichenkette
  oder eine Liste aus Zeichenketten und `{ tag, text }`-Teilen (`b`, `i`, `code`, `kbd`, `a`, `mark`); eingefügt
  wird nie als HTML.
- Vorgabe ist die Sprache des Browsers: die erste unterstützte aus seiner Sprachliste, sonst Englisch. Vorrang
  haben nur `?lang=xx` in der Adresse und eine Sprache, die der Besucher hier schon einmal selbst gewählt hat
  (localStorage `screenshot-commander-site-lang`).
- **Englisch steht zweimal da:** im HTML (für Besucher ohne JavaScript und Suchmaschinen) und in `i18n.js`.
  Wer einen englischen Text ändert, ändert beide Stellen.
- Die Texte sollen zur README passen, vor allem der ehrliche Stand der Plattformen (getestet ist nur macOS).

## Bewegung

- **Die Demo** oben spielt den Ablauf einmal vor: Tastenkürzel, Bereich aufziehen, markieren, kopieren und
  einfügen. Sie ist eine einzige SVG-Zeichnung (2000 × 1400 Einheiten) aus echten Bildern der App (`img/stage/`),
  darüber zeichnet die Seite Markierungen, Mauszeiger, Auswahlrahmen und Tasten. Das Drehbuch steht in
  `motion.js` (`initDemo`): jede Zeile sagt, wann sich welcher Teil des Bildes wie ändert. Weil das Bild für jeden
  Zeitpunkt berechnet wird, sind Abspielen, Springen und der fertige Zustand derselbe Code.
- **Die vier Schritte** darunter sind zugleich die Steuerung: der Balken füllt sich, während ein Schritt läuft,
  ein Klick spielt die Demo ab diesem Schritt. Der Knopf daneben hält an und setzt fort. Die Demo startet einmal
  von selbst, sobald sie zur Hälfte im Bild ist, und pausiert, wenn sie aus dem Bild scrollt.
- **Beim Scrollen:** Bilder kommen so ins Bild, wie die App eines aufnimmt (abgedunkelt, dann zieht ein Rahmen
  mit Pixelmaß darüber). Überschriften bekommen einen Textmarker-Strich, die Leiste oben markiert den aktuellen
  Abschnitt und zeigt mit einer gelben Linie, wie weit man gelesen hat.
- **Ohne Skript** zeigt die Seite das fertige Bild und alle Inhalte; nichts ist versteckt, solange `motion.js`
  nicht die Klasse `anim` an `<html>` gesetzt hat (der Test prüft das).
- **„Bewegung reduzieren“** im System: nichts bewegt sich von selbst, die Demo zeigt das fertige Bild und läuft
  nur, wenn man sie selbst startet.

## Bilder

- `npm run site:shots` erzeugt alle Bilder neu (vorher `npm start` in einem zweiten Terminal; braucht Chrome).
  Das Skript `scripts/site-shots.mjs` bedient die echte Oberfläche der App mit Maus und Tastatur in einem
  Headless-Chrome. Als Inhalt dient der gezeichnete Beispiel-„Screenshot“ des Demo-Backends, es ist also kein
  echter Bildschirm zu sehen.
- Format: 2000 × 1400 px (Fensterinhalt 1000 × 700 bei doppelter Dichte), Englisch, helles Design. Den
  Fensterrahmen mit Titelleiste zeichnet die Seite per CSS (`.shot.window`).
- `main` (alle Werkzeuge; Vorschaubild für Links und das kleine Bild am Ende der Demo), `select`
  (Auswahl-Overlay), `tools` (Freihandlinie), `objects` (ausgewählte Markierung mit Griffen), `copied` (Meldung
  nach dem Kopieren), `settings` (Einstellungen).
- `stage/`: die Ebenen der Demo. `editor` (leerer Editor), `bar-highlight`, `bar-arrow`, `bar-text`, `bar-pen`
  (die Werkzeugleiste in dem Zustand, den die Demo gerade zeigt, je 2000 × 104 px) und `toast` (die Meldung
  „PNG copied“).
- Einzelne Gruppen: `npm run site:shots -- stage` (auch `editor`, `freehand`, `select`). Mit
  `npm run site:shots -- stage --marks` gibt das Skript zusätzlich aus, welche Geometrie die App für die
  Markierungen der Demo erzeugt, dazu die Lage der Knöpfe und der Meldung. Ändert sich daran etwas, die Werte in
  `index.html` (Gruppe „The marks“) und in `motion.js` nachziehen.
- Bei anderem Maß `width`/`height` im HTML und `og:image:width`/`height` anpassen (der Test prüft das).

## Hinweise

- `npm run site:test` prüft: Bilder und Demo-Ebenen vorhanden und Größe = `width`/`height`, Alt-Texte, Demo mit
  Beschreibung und Pause-Knopf, nichts ohne Skript versteckt, keine fremden Anfragen, Anker, alle sechs Sprachen
  vollständig, Tasten und Befehle in allen Sprachen gleich.
- **Version und Downloads:** Die Knöpfe zeigen immer auf `https://github.com/krocon/screenshot-commander/releases`,
  nie auf einzelne Dateien. Der Hinweis unter den Knöpfen (`hero.note`) nennt die Version, den Teststand und
  verweist auf den Abschnitt „Installation“ der README (unsignierte Pakete öffnen). Bei jeder neuen Version die
  Nummer dort in allen sechs Sprachen und im HTML anpassen (`docs/release.md`, Checkliste).
- **Lizenz:** Das Repository hat noch keine Lizenzdatei, deshalb nennt die Seite keine. Nach der Entscheidung
  ergänzen (FAQ, Fußzeile).
- **Open Graph:** `og:url`/`og:image` zeigen auf `https://krocon.de/products/screenshot-commander/` – bei anderem
  Ort anpassen.
- **Datenschutz:** keine Cookies, kein Tracking; Impressum und Datenschutz über den Link auf `https://krocon.de`.
