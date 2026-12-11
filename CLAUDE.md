# CLAUDE.md – Screenshot Commander

## Promo-Webseite (`site/`) synchronisieren

- Die Promo-Webseite liegt in diesem Repo unter `site/` (`npm run site:test` prüft Bilder, Sprachen und Links) und
  wird auf `krocon.de` über das lokale Astro-CV-Projekt unter
  `/Users/marckronberg/dev.nosync/astro-krocon-de/public/products/screenshot-commander/` ausgeliefert.
- **Pflicht bei jeder Änderung an `site/`:** Nach Änderungen an der Webseite (und bestandenem `npm run site:test`) den
  Inhalt von `site/` als Kopie nach
  `/Users/marckronberg/dev.nosync/astro-krocon-de/public/products/screenshot-commander/` synchronisieren (sofern der
  Zielpfad lokal vorhanden ist), z. B. mit
  `rsync -a --delete site/ /Users/marckronberg/dev.nosync/astro-krocon-de/public/products/screenshot-commander/`.
