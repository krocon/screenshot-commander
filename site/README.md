# Werbeseite krocon.de/products/screenshotcommander

Eine statische Seite: `index.html` mit CSS inline, **ohne Webfonts, ohne Tracker, ohne Cookies, ohne Anfragen an
fremde Server**, hell/dunkel nach System. Die Seite ist vollständiges englisches HTML und funktioniert ohne
JavaScript; ein kleines lokales Skript (`i18n.js`) schaltet zwischen sechs Sprachen um (en, de, fr, es, pl, ru).
`favicon.png` ist das App-Icon, die Bilder liegen in `img/`. Farben wie in der App: kühles Grau, das Blau der
Griffe und Knöpfe und die vier Tinten der Werkzeugleiste (`#F04438`, `#16A34A`, `#FACC15`, `#171717`).

## Hochladen

```
/products/screenshotcommander/index.html
/products/screenshotcommander/i18n.js
/products/screenshotcommander/favicon.png
/products/screenshotcommander/img/*.png        (6 Bilder, zusammen ~0,7 MB)
```

Kein Build-Schritt. Alle Verweise innerhalb der Seite sind relativ.

## Sprachen

- Texte stehen in `i18n.js` unter `TRANSLATIONS`, je Sprache dieselben Schlüssel. Ein Text ist eine Zeichenkette
  oder eine Liste aus Zeichenketten und `{ tag, text }`-Teilen (`b`, `i`, `code`, `kbd`, `a`, `mark`); eingefügt
  wird nie als HTML.
- Sprache: `?lang=xx`, sonst die zuletzt gewählte (localStorage `screenshot-commander-site-lang`), sonst die des
  Browsers, sonst Englisch.
- **Englisch steht zweimal da:** im HTML (für Besucher ohne JavaScript und Suchmaschinen) und in `i18n.js`.
  Wer einen englischen Text ändert, ändert beide Stellen.
- Die Texte sollen zur README passen, vor allem der ehrliche Stand der Plattformen (getestet ist nur macOS).

## Bilder

- `npm run site:shots` erzeugt alle Bilder neu (vorher `npm start` in einem zweiten Terminal; braucht Chrome).
  Das Skript `scripts/site-shots.mjs` bedient die echte Oberfläche der App mit Maus und Tastatur in einem
  Headless-Chrome. Als Inhalt dient der gezeichnete Beispiel-„Screenshot“ des Demo-Backends, es ist also kein
  echter Bildschirm zu sehen.
- Format: 2000 × 1400 px (Fensterinhalt 1000 × 700 bei doppelter Dichte), Englisch, helles Design. Den
  Fensterrahmen mit Titelleiste zeichnet die Seite per CSS (`.shot.window`).
- `main` (alle Werkzeuge), `select` (Auswahl-Overlay), `tools` (Freihandlinie), `objects` (ausgewählte
  Markierung mit Griffen), `copied` (Meldung nach dem Kopieren), `settings` (Einstellungen).
- Bei anderem Maß `width`/`height` im HTML und `og:image:width`/`height` anpassen (der Test prüft das).

## Hinweise

- `npm run site:test` prüft: Bilder vorhanden und Größe = `width`/`height`, Alt-Texte, keine fremden Anfragen,
  Anker, alle sechs Sprachen vollständig, Tasten und Befehle in allen Sprachen gleich.
- **Version und Downloads:** Die Knöpfe zeigen immer auf `https://github.com/krocon/screenshot-commander/releases`,
  nie auf einzelne Dateien. Bisher ist dort nichts veröffentlicht; der Hinweis unter den Knöpfen (`hero.note`)
  sagt das und verweist auf das Bauen aus dem Quelltext. Mit dem ersten Release diesen Text in allen Sprachen
  und im HTML anpassen.
- **Lizenz:** Das Repository hat noch keine Lizenzdatei, deshalb nennt die Seite keine. Nach der Entscheidung
  ergänzen (FAQ, Fußzeile).
- **Open Graph:** `og:url`/`og:image` zeigen auf `https://krocon.de/products/screenshotcommander/` – bei anderem
  Ort anpassen.
- **Datenschutz:** keine Cookies, kein Tracking; Impressum und Datenschutz über den Link auf `https://krocon.de`.
