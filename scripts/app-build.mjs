#!/usr/bin/env node
/*
 * Builds the app with its installers for this machine: `npm run app:build`.
 * Arguments are passed on to `tauri build`, for example
 * `npm run app:build -- --bundles app`.
 *
 * On a Mac the app is signed with a certificate from the keychain if there
 * is one. macOS ties permissions such as Screen Recording to the signature:
 * without a certificate every rebuild counts as a new app and has to be
 * allowed again, with the same certificate the permission stays.
 *
 *   APPLE_SIGNING_IDENTITY="…"   sign with this identity (Tauri reads it itself)
 *   APPLE_SIGNING_IDENTITY=-     no certificate, only an ad-hoc signature
 *
 * No name of a certificate is stored in the repository. The CI workflow
 * calls `tauri build` directly and is not affected by this script.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

/** Kinds of certificates that can sign an app, the preferred one first. */
const KINDS = ['Developer ID Application', 'Apple Development'];

/** The valid signing identities of the keychain, as `security` lists them. */
function identitiesIn(listing) {
  return [...listing.matchAll(/^\s*\d+\) [0-9A-F]{40} "([^"]+)"/gm)].map((match) => match[1]);
}

/** The identity to sign with: the first one of the most suitable kind. */
function pickIdentity(names) {
  for (const kind of KINDS) {
    const found = names.find((name) => name.startsWith(`${kind}:`));
    if (found) return found;
  }
  return null;
}

function keychainIdentity() {
  try {
    const listing = execFileSync(
      '/usr/bin/security',
      ['find-identity', '-v', '-p', 'codesigning'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    );
    return pickIdentity(identitiesIn(listing));
  } catch {
    return null;
  }
}

function main() {
  const env = { ...process.env };
  // An identity that is already set, also an empty one, is the caller's decision.
  if (process.platform === 'darwin' && !env.CI && env.APPLE_SIGNING_IDENTITY === undefined) {
    const identity = keychainIdentity();
    if (identity) {
      env.APPLE_SIGNING_IDENTITY = identity;
      console.log(
        `Signing with the “${identity.split(':')[0]}” certificate from the keychain. ` +
          'macOS may ask once whether codesign may use its key.',
      );
    } else {
      console.log(
        'No signing certificate in the keychain: the app only gets an ad-hoc signature, ' +
          'and macOS will ask for Screen Recording again after every rebuild.',
      );
    }
  }

  const cli = createRequire(import.meta.url).resolve('@tauri-apps/cli/tauri.js');
  const result = spawnSync(process.execPath, [cli, 'build', ...process.argv.slice(2)], {
    stdio: 'inherit',
    env,
  });
  process.exitCode = result.status ?? 1;
}

main();
