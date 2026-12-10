# Release and distribution

How a version of Screenshot Commander gets from `main` to the
[GitHub releases page](https://github.com/krocon/screenshot-commander/releases). The setup follows the sibling
project Files and Folders. **Tags, releases and signing are deliberate steps: nothing is published automatically.**

## Version – one source

| File                                 | Version                                                    |
| ------------------------------------ | ---------------------------------------------------------- |
| `package.json`                       | **the source** (`"version"`)                               |
| `src-tauri/tauri.conf.json`          | `"version": "../package.json"` – Tauri reads it from there |
| `src-tauri/Cargo.toml`, `Cargo.lock` | copies, written by `scripts/version.mjs`                   |

```bash
npm run version:set 0.2.0
```

```bash
npm run version:check
```

`version:set` writes `package.json`, `Cargo.toml` and `Cargo.lock`; it creates no commit and no tag.
`version:check` fails if the files disagree. It runs in the Build workflow and at the start of every release.

## Checklist

1. `main` is green: the Build workflow has passed on macOS, Windows and Linux.
2. `npm run version:set X.Y.Z`. Update the places that name the version in prose: the note under the buttons of the
   promo page (`hero.note` in `site/index.html` and, in all six languages, in `site/i18n.js`). Run
   `npm run scripts:test` and commit.
3. Release notes: `npm run release:notes` lists the commits since the last tag as Markdown. Commits written as
   Conventional Commits are grouped (features, fixes, …), all others appear under “Other changes”. Edit the result
   into something a user wants to read.
4. Push the tag `vX.Y.Z` **or** start the workflow by hand (Actions → Release → Run workflow). The workflow creates a
   **draft** release with all packages.
5. Read the two checking steps of each build job (see below), install the packages from the draft on a real machine
   per system where you can, paste the release notes and publish the draft.

A version that is published is never built again: started by hand, the workflow then stops with an error and asks
for the next version. Publishing a draft that was built by hand creates its tag, which starts the workflow once more;
that run sees the published release and builds nothing.

Versions below 1.0 are marked as pre-release. GitHub then does not show them as “Latest”, but they are listed on the
releases page like any other.

## Packages (`bundle` in `src-tauri/tauri.conf.json`)

| System  | Packages                                                 | Settings                                                                                                                                                                                                                                 |
| ------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| macOS   | `.dmg`, `.app.tar.gz` (universal: Apple Silicon + Intel) | `minimumSystemVersion` 12.0 (the web view of macOS 11 is too old for Angular 22), Hardened Runtime, ad-hoc signature unless a certificate is given                                                                                       |
| Windows | `-setup.exe` (NSIS), `.msi` (WiX)                        | NSIS installs for the current user without admin rights, in the system's language (English, German, French, Spanish, Polish, Russian); WebView2 through the bootstrapper; fixed `upgradeCode`                                            |
| Linux   | `.deb`, `.rpm`, `.AppImage`                              | built on Ubuntu 24.04, so they need its glibc (2.39) or newer: Ubuntu 24.04+, Debian 13+, Fedora 40+. Ubuntu 22.04 cannot build the app: its PipeWire headers are too old for the capture library. `.deb` depends on `libpipewire-0.3-0` |

The `upgradeCode` of the `.msi` must never change: Windows uses it to recognise a newer version of the same app.

## What the workflow checks

`.github/workflows/release.yml` has a first job that compares the versions (and the tag, if there is one) and runs the
script tests. Each build job then ends with two steps:

- **Inspect the packages** lists the files with their sizes. On macOS it prints the processors of the app
  (`x86_64 arm64`), verifies the signature and the disk image and asks Gatekeeper; on Linux it prints the metadata of
  `.deb` and `.rpm` and the newest glibc version the program needs; on Windows it prints the signature status of the
  installers.
- **Start the app once** starts the built app with `--hidden` and looks whether it is still running after twelve
  seconds. It cannot take a screenshot there, but it shows that the app comes up on that system. A problem is a
  warning, not a failed release: a runner without a normal desktop is no proof that the app is broken.

Neither step replaces installing and trying the packages on a real machine.

On the macOS runners, creating the `.dmg` fails now and then with `hdiutil: create failed - Resource busy`. Both
workflows therefore try the packaging up to three times. If a job still fails with that message, run it again.

## Signing

### State today

- **macOS, releases from GitHub:** only an ad-hoc signature (`signingIdentity: "-"`), not notarised. Users have to
  confirm the first start (right-click → Open, or System Settings → Privacy & Security → Open Anyway). And because
  macOS ties the Screen Recording permission to the signature, **the permission has to be given again after every
  update** (`tccutil reset ScreenCapture com.krocon.screenshot-commander`, then allow again).
- **macOS, local builds:** `npm run app:build` signs with a certificate from the keychain if there is one, so the
  permission survives rebuilds on that Mac (`scripts/app-build.mjs`).
- **Windows:** unsigned; SmartScreen warns (More info → Run anyway).
- **Linux:** needs no signature.

### macOS: Developer ID and notarisation

This removes both the Gatekeeper warning and the repeated permission. It needs the Apple Developer Program (paid) and
a **Developer ID Application** certificate; an “Apple Development” certificate is not enough for downloads. The
workflow signs and notarises as soon as these repository secrets exist, and builds as today without them:

| Secret                                                       | Contents                                                             |
| ------------------------------------------------------------ | -------------------------------------------------------------------- |
| `APPLE_CERTIFICATE`                                          | the `.p12` of the certificate, base64 (`base64 -i cert.p12`)         |
| `APPLE_CERTIFICATE_PASSWORD`                                 | password of the `.p12`                                               |
| `APPLE_SIGNING_IDENTITY`                                     | name of the identity, `Developer ID Application: … (TEAMID)`         |
| `APPLE_API_ISSUER`, `APPLE_API_KEY`, `APPLE_API_PRIVATE_KEY` | App Store Connect API key for notarisation: issuer ID, key ID, `.p8` |
| `APPLE_ID`, `APPLE_PASSWORD`, `APPLE_TEAM_ID`                | alternative to the API key: Apple ID with an app-specific password   |

A step-by-step guide for the Apple side is in the sibling project: `files-and-folders-tauri/docs/macos-signing.md`.

### Windows: code signing

| Secret                         | Contents               |
| ------------------------------ | ---------------------- |
| `WINDOWS_CERTIFICATE`          | the `.pfx`, base64     |
| `WINDOWS_CERTIFICATE_PASSWORD` | password of the `.pfx` |

The workflow imports the certificate and sets `bundle.windows.certificateThumbprint`; Tauri then signs the program and
both installers (SHA-256, timestamp from `http://timestamp.digicert.com`).

## Not part of the setup

- **Updater.** The app does not update itself; users download a new version from the releases page.
- **Licence.** The repository has no licence file yet. Until that is decided, the packages carry no licence text.
