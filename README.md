**English** · [Deutsch](README-de.md) · [Français](README-fr.md) · [Español](README-es.md) · [Polski](README-pl.md) · [Русский](README-ru.md)

<p align="center">
  <img src="src-tauri/icons/128x128.png" width="96" height="96" alt="Screenshot Commander icon">
</p>

<h1 align="center">Screenshot Commander</h1>

<p align="center">
  <b>Press a shortcut, drag over an area, mark it up, copy it as PNG –<br>
  and paste it into an AI chat or any other app. For macOS, Windows and Linux.</b>
</p>

Screenshot Commander is a small, fast screenshot and markup helper. Text notes, translucent highlights, arrows and freehand lines stay separate objects that you can select, move and change until you copy or save the picture. It is deliberately not an image editor.

Built with Tauri 2 (Rust) and Angular 22 (zoneless, signals, standalone components).

## How it works

1. Press the **shortcut** (default `Ctrl+Shift+4`, see [Global shortcut](#global-shortcut)) or choose “New Screenshot” in the tray menu.
2. The screen freezes and dims. **Drag over an area**; its size in pixels is shown. `Esc` or a right click cancels, a mere click is ignored.
3. The area opens in the **editor**. Pick a tool and start.
4. **Copy** puts the finished picture on the clipboard as PNG. The editor stays open.

Closing the window does not quit the app: it keeps running in the tray or menu bar so the shortcut stays available. Quit from the tray menu (on macOS also `⌘Q`).

### Tools

| Tool          | Key | What it does                                                                                                           |
| ------------- | --- | ---------------------------------------------------------------------------------------------------------------------- |
| Select        | `V` | Click an object, drag it, change it with its handles. Double-click a text to edit it.                                  |
| Text          | `T` | Click to place a text and type right away. `Enter` starts a new line, `Esc` or a click elsewhere finishes.             |
| Highlighter   | `H` | Drag a rectangle; yellow at 40 % opacity by default.                                                                   |
| Arrow         | `A` | Drag from tail to tip. `Shift` snaps to 45° steps. Tail and tip have their own handles.                                |
| Freehand line | `P` | Draw with the mouse button held down. The line is smoothed; its width is adjustable (6 px by default).                 |

- **Colours** `1`–`4`: red `#F04438`, green `#16A34A`, yellow `#FACC15`, black `#171717`. A colour applies to the active tool (and is remembered per tool) or recolours the selected object.
- **Text size**, **highlighter opacity** and **line width** appear in the toolbar while they apply. Dragging a corner of a text scales its font.
- `Delete`/`Backspace` removes the selected object. `Esc` backs out one step at a time (cancel a drag → clear the selection → select tool).
- `⌘/Ctrl+Z` undo, `⇧⌘Z` or `Ctrl+Y` redo, `⌘/Ctrl+C` copy, `⌘/Ctrl+S` save (native dialog).
- With a drawing tool only the currently selected object reacts to the mouse, so existing objects never get in the way of drawing a new one on top.

**Layers:** highlights are always at the bottom, arrows and freehand lines above them, text on top; within a layer the newer object is in front.

### Settings

The sliders icon in the toolbar: global shortcut, save folder, default colours for arrow, text, highlighter and freehand line, highlighter opacity, freehand line width, language, and “close the window after copying”. Every change takes effect immediately. Settings are stored in `settings.json` in the app's configuration folder.

### Global shortcut

- **Windows, Linux (X11):** `Ctrl+Shift+4`.
- **macOS:** `⌘⇧4` belongs to the system screenshot. As long as that shortcut is active in System Settings, the app uses `⌃⇧4`. If it is switched off there (Keyboard › Keyboard Shortcuts › Screenshots), the app takes `⌘⇧4` on first start. If you choose a shortcut that macOS uses itself, the app tells you.
- **Linux (Wayland):** apps cannot register global shortcuts there. Add a shortcut for the command `screenshot-commander --capture` in your desktop's keyboard settings instead; the call is passed on to the running instance.

Command line: `--capture` starts a capture right away, `--hidden` starts in the tray without a window.

### Languages

German, English, Spanish, French, Polish and Russian. The app follows the system language and falls back to English; the language can also be chosen in the settings.

## Platforms

Honest status: **only macOS has been run and checked so far.** Windows and Linux are implemented and compile, but have not been started on a real system yet.

| Platform      | Capture                                        | Selecting an area            | Shortcut            | Clipboard                             | Status                                                                 |
| ------------- | ---------------------------------------------- | ---------------------------- | ------------------- | ------------------------------------- | ---------------------------------------------------------------------- |
| macOS 12+     | CoreGraphics (via `xcap`)                      | own overlay per display      | yes                 | `public.png` on the pasteboard        | **tested** on macOS 27.2, Apple Silicon, one Retina display (2x)       |
| Windows 10/11 | GDI (via `xcap`)                               | own overlay per monitor      | yes                 | `PNG` + `CF_DIBV5` (via `arboard`)    | type-checks for `x86_64-pc-windows-msvc`, **not run**                  |
| Linux X11     | XCB (via `xcap`)                               | own overlay per monitor      | yes (X11 grab)      | `image/png` (via `arboard`)           | compiled in a Debian container, Rust tests pass, **not run**           |
| Linux Wayland | XDG desktop portal (`Screenshot`, interactive) | the desktop's own selection  | no, see `--capture` | data-control protocol or XWayland     | compiled, **not run**; depends on portal and compositor                |

Not tested in particular: several monitors, mixed scale factors, Windows at 125/150 % DPI, GNOME and KDE under Wayland, and X11 window managers outside the standard desktops.

### Known limitations

- **Selection per monitor.** Each display gets its own overlay; a selection cannot cross a monitor border.
- **macOS permission.** On the first capture macOS asks for “Screen Recording”. After allowing it the app has to be restarted. Without the permission the app shows an explanation with a button to System Settings. Builds without a signing certificate are only ad-hoc signed: after every rebuild the permission no longer applies (`tccutil reset ScreenCapture com.krocon.screenshot-commander`, then allow again). On a Mac with a signing certificate in the keychain, `npm run app:build` signs the app, and the permission survives rebuilds.
- **macOS, deprecated capture API.** `xcap` uses `CGWindowListCreateImage`. It works on macOS 27 but is deprecated by Apple; moving to ScreenCaptureKit would be the next step and only affects `capture.rs`.
- **Colour profile.** Pixels are taken as they are and no ICC profile is embedded. On wide-gamut displays colours may look slightly different in other programs. Not investigated.
- **Locked or sleeping screen.** The app reports “no display found”.
- **Wayland.** Selection and capture are done by the desktop's portal, so look and handling of that step are up to GNOME/KDE. The portal capture carries no scale factor; the editor uses the one of its own window. Whether the clipboard works without XWayland depends on the compositor offering the data-control protocol.
- **Linux tray.** The tray icon needs AppIndicator support (an extension under GNOME). Without an icon, starting the app again brings the window back.
- **Text.** No automatic line wrapping; “resizing the text box” changes the font size.
- **Freehand lines** can be moved, recoloured and made thicker or thinner, but not reshaped.
- **Overlay above full-screen apps and on other Spaces (macOS)** is intended but untested.

## Installation

**Version 0.1.0** is on the [GitHub releases page](https://github.com/krocon/screenshot-commander/releases). It is a first release: only macOS has been tested so far (see [Platforms](#platforms)).

| System | Needs | Package |
| --- | --- | --- |
| macOS | 12 Monterey or newer, Apple Silicon or Intel | `.dmg` (universal) |
| Windows | 10 / 11 (x64) | `-setup.exe` (no admin rights) or `.msi` |
| Linux | x86_64, WebKitGTK 4.1, PipeWire – Ubuntu 24.04+, Debian 13+, Fedora 40+ | `.deb`, `.rpm`, `.AppImage` |

The packages are **not signed with a developer certificate**:

- **macOS:** the first start has to be confirmed: right-click the app → _Open_, or System Settings → Privacy & Security → _Open Anyway_. If macOS says the app “is damaged”, remove the mark the download set: `xattr -dr com.apple.quarantine "/Applications/Screenshot Commander.app"`.
- **Windows:** SmartScreen warns: _More info_ → _Run anyway_.

On the first capture macOS asks for “Screen Recording”; after an update of the app the permission has to be given again (see [Known limitations](#known-limitations)).

## Development

Requirements: Node.js 22 or newer, Rust 1.92 or newer, plus the [Tauri prerequisites](https://tauri.app/start/prerequisites/) of your platform.

On Linux additionally (Debian/Ubuntu):

```bash
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev libpipewire-0.3-dev libclang-dev clang pkg-config libxcb1-dev libxcb-randr0-dev libxcb-shm0-dev libwayland-dev libdbus-1-dev libgbm-dev libegl-dev
```

```bash
npm install
```

```bash
npm run dev
```

`npm run dev` starts the app with hot reload. More commands:

| Command              | Purpose                                                                     |
| -------------------- | --------------------------------------------------------------------------- |
| `npm start`          | Only the frontend in the browser (`http://localhost:4200`), demo backend    |
| `npm test`           | Frontend tests (Vitest via `ng test`)                                       |
| `npm run test:rust`  | Rust tests                                                                  |
| `npm run scripts:test` | Checks the version, the release scripts and the promo page |
| `npm run site:test`  | Checks the promo page in `site/`                                            |
| `npm run site:shots` | Re-creates the pictures of the promo page (needs `npm start` and Chrome)    |
| `npm run app:build`  | Release build with installers for the current platform                      |

In the browser a demo backend supplies a drawn “screenshot”. `?overlay` shows the selection overlay, `?empty` the empty state, `?scale=1` simulates a 1x display, `?lang=fr` forces a language.

`npm run app:build` creates `.app`/`.dmg`, `.msi`/NSIS installer or `.deb`/`.rpm`/AppImage under `src-tauri/target/release/bundle/`, depending on the system. On a Mac it signs the app with a certificate from the keychain if there is one (“Developer ID Application”, otherwise “Apple Development”); `APPLE_SIGNING_IDENTITY=-` turns that off. Without a certificate, and in the builds from GitHub, the app only gets an ad-hoc signature. `.github/workflows/build.yml` builds and tests on all three systems.

Releases: `.github/workflows/release.yml` builds the packages for all three systems (macOS as a universal app) and attaches them to a draft release on GitHub. The version, the checklist and signing are described in [docs/release.md](docs/release.md).

## Architecture

Angular is responsible for the interface, the tools and the annotations. Rust does everything that touches the operating system. The webviews have no access to the file system, a shell or plugins, only to the commands named below.

```text
src/app/
  core/backend/      Backend (abstract boundary to the native side), Tauri and demo implementation
  core/i18n/         all texts, one file per language
  core/shortcut/     recording and displaying shortcuts
  capture/           selection overlay and its coordinate maths
  editor/
    models/          annotation types, geometry, text layout, palette (pure functions)
    services/        document + undo/redo, UI state, export renderer, text measuring
    stage/           working area: screenshot + SVG layer + pointer logic
    toolbar/         toolbar
  settings/          settings popover
src-tauri/src/
  capture.rs         flow: freeze → overlay → crop → editor
  shell.rs           show, hide and fit the editor window
  shortcut.rs        global shortcut (official plugin), Esc during selection
  clipboard.rs       image data to the clipboard
  imaging.rs         crop, composite, PNG (pure, tested)
  geometry.rs        coordinates, window size, monitor matching (pure, tested)
  settings.rs        load, check and store settings
  i18n.rs            the few native texts (tray menu, dialogs)
  platform/          everything OS specific behind one interface
  commands.rs        the commands for the frontend
site/                the static promo page (six languages)
```

**Capture.** On the shortcut the editor window is hidden, then every display is captured, and only then do the overlay windows appear with the frozen picture. Overlay and app can therefore never end up in the screenshot. The overlay windows are prepared at startup and show themselves only once their picture is decoded. The selection is converted to image pixels from the real sizes of window and picture, not via `devicePixelRatio`.

**Document.** Annotations are immutable objects with a stable id in **image-pixel coordinates**. Undo/redo stores named steps (`add-arrow`, `move`, `recolor` …) as references to these objects, never the screenshot. Dragging and typing run as a “gesture”: preview without history, one single step at the end.

**Export.** The screenshot stays an untouched raster layer in the Rust process. To copy or save, the frontend draws only the annotations onto a transparent canvas of exactly the screenshot's size and sends it to Rust as PNG. There it is blended over the original, encoded as PNG and written to the clipboard or a file. Areas without annotations stay bit-identical, and Rust rejects a layer of a different size. The SVG layer and the export draw from the same geometry and layout functions; the export renderer only gets the document, so it cannot draw selection handles at all.

**Permissions.** `build.rs` declares the app's commands, `capabilities/main.json` and `capabilities/overlay.json` allow each kind of window only its own. The only external process is `open` (macOS System Settings) with fixed arguments.

## Tests

- **Frontend (169 tests):** data model, layer order, geometry (arrow, handles, freehand path), text layout, colours and opacity, undo/redo, coordinate conversion including Retina and 150 % scaling, shortcut recording, languages, export renderer, plus integration tests for the working area, editor and overlay (switching tools, creating/editing/moving text, drawing and changing highlights, arrows and freehand lines, deleting, undo/redo, export without editor UI, error messages).
- **Rust (46 tests on macOS, 41 of them platform independent):** checking and clamping a selection, cropping, alpha compositing, PNG round trip and image size, export with and without an annotation layer, settings, languages, shortcut validation, conflict detection with the macOS system shortcuts, writing PNG to a (private) pasteboard.
- **Checked in the running app on macOS:** start, capture, overlay covering the whole display, selection, editor with the right area, drawing highlights and arrows, cancelling with `Esc`, closing the window (keeps running in the tray), behaviour without permission and with a locked screen, development mode (`npm run dev`).
- **Not yet checked in the running app:** clicking “Copy” and pasting into another application, “Save” through the native dialog, the editor's keyboard shortcuts in the native shell, the tray menu, recording a new global shortcut, and the freehand tool and language switch added last. These paths are covered by the automatic tests above, but not confirmed by hand.
- **Editor equals export:** in Chromium the SVG layer was rasterised at image resolution and compared with the export: 14 of 972,800 pixels differ by more than 8/255 (anti-aliasing).

## Promo page

`site/` contains the static page for `https://krocon.de/products/screenshot-commander/` in six languages. It has no build step; see [site/README.md](site/README.md).
