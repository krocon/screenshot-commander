/*
 * Checks the promo page in site/: pictures, links, privacy rules, that all
 * six languages are complete and that the page stays usable without its
 * scripts. Run with `npm run site:test`.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SITE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'site');
const LANGUAGES = ['en', 'de', 'fr', 'es', 'pl', 'ru'];
const ALLOWED_TAGS = new Set(['b', 'i', 'code', 'kbd', 'a', 'mark']);

/**
 * A text file of the page. On Windows, Git may check the files out with
 * CRLF line ends; the checks below are written for LF.
 */
const read = (name) => readFileSync(path.join(SITE, name), 'utf8').replace(/\r\n/g, '\n');

const html = read('index.html');
const script = read('i18n.js');
const motion = read('motion.js');

/** Attributes of every `<tag …>` in the page. */
function tags(name) {
  const found = [];
  for (const match of html.matchAll(new RegExp(`<${name}\\b([^>]*)>`, 'g'))) {
    const attributes = {};
    for (const attribute of match[1].matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) {
      attributes[attribute[1]] = attribute[2] ?? '';
    }
    found.push(attributes);
  }
  return found;
}

/** Width and height from the header of a PNG file. */
function pngSize(file) {
  const data = readFileSync(file);
  assert.equal(data.toString('latin1', 1, 4), 'PNG', `${file} is not a PNG`);
  return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
}

/** The translation table: a JSON literal inside i18n.js. */
function translations() {
  const start = script.indexOf('const TRANSLATIONS = ') + 'const TRANSLATIONS = '.length;
  const end = script.indexOf('\n  };\n', start) + '\n  }'.length;
  return JSON.parse(script.slice(start, end));
}

const table = translations();
const parts = (value) => (Array.isArray(value) ? value : [value]);
const keysOfKind = (value, tag) =>
  parts(value)
    .filter((part) => typeof part === 'object' && part.tag === tag)
    .map((part) => part.text)
    .sort();

test('every picture exists, is local and has the stated size', () => {
  const images = tags('img');
  assert.ok(images.length >= 6, 'the page has pictures');
  for (const image of images) {
    assert.ok(!/^[a-z]+:|^\/\//.test(image.src), `${image.src} must be a local file`);
    const file = path.join(SITE, image.src);
    assert.ok(existsSync(file), `${image.src} is missing`);
    const size = pngSize(file);
    assert.equal(Number(image.width), size.width, `${image.src}: width attribute`);
    assert.equal(Number(image.height), size.height, `${image.src}: height attribute`);
  }
});

test('the layers of the demo exist, are local and have the stated size', () => {
  const layers = tags('image');
  assert.ok(layers.length >= 6, 'the demo is built from pictures of the app');
  for (const layer of layers) {
    assert.match(layer.href, /^img\//, `${layer.href} must be a local picture`);
    const file = path.join(SITE, layer.href);
    assert.ok(existsSync(file), `${layer.href} is missing`);
    const size = pngSize(file);
    assert.equal(Number(layer.width), size.width, `${layer.href}: width attribute`);
    assert.equal(Number(layer.height), size.height, `${layer.href}: height attribute`);
  }
});

test('the demo has a text alternative and can be paused', () => {
  const stage = tags('div').find((entry) => entry.class === 'stage');
  assert.ok(stage, 'the demo stage');
  assert.equal(stage.role, 'img');
  assert.ok(stage['aria-label'].length > 20, 'the stage describes its picture');
  assert.ok(stage['data-i18n-aria'] in table.en, 'the description is translatable');
  assert.match(
    html,
    /<svg viewBox="0 0 2000 1400" aria-hidden="true"/,
    'the drawing itself is hidden',
  );
  const controls = tags('button').filter((button) => button.class === 'demo-btn');
  assert.deepEqual(
    controls.map((button) => button.id),
    ['demo-pause', 'demo-play'],
  );
  for (const button of controls) {
    assert.ok('hidden' in button, `${button.id} only appears once the script runs`);
    assert.ok(button['data-i18n-aria'] in table.en, `${button.id} has a translatable name`);
  }
});

test('nothing is hidden or moving unless the script has switched it on', () => {
  // Hidden start states belong to html.anim, which only motion.js sets.
  const css = /<style>([\s\S]*?)<\/style>/.exec(html)[1].replace(/\/\*[\s\S]*?\*\//g, '');
  for (const rule of css.matchAll(/([^{}]+)\{[^{}]*(?:opacity: 0;|scale[XY]?\(0\))[^{}]*\}/g)) {
    const selector = rule[1].trim();
    if (/^(from|to|\d+%)$/.test(selector)) continue; // keyframes
    if (/^\.(site-bar::after|nav-marker|cap\.is-done)$/.test(selector)) continue; // decoration only
    assert.match(selector, /html\.anim /, `"${selector}" hides content without the script`);
  }
  assert.match(motion, /prefers-reduced-motion: reduce/, 'the script honours reduced motion');
  assert.match(
    html,
    /@media \(prefers-reduced-motion: reduce\)/,
    'the styles honour reduced motion',
  );
});

test('every content picture has an alternative text in the page and a translated one', () => {
  for (const image of tags('img').filter((image) => image.src.startsWith('img/'))) {
    assert.ok(image.alt.trim().length > 20, `${image.src} needs a descriptive alt text`);
    assert.ok(image['data-i18n-alt'] in table.en, `${image.src}: alt text is not translatable`);
  }
});

test('the page loads nothing from other servers', () => {
  const scripts = tags('script');
  assert.deepEqual(
    scripts.map((entry) => entry.src),
    ['i18n.js', 'motion.js'],
    'only the two local scripts',
  );
  for (const link of tags('link')) {
    assert.ok(!/^[a-z]+:|^\/\//.test(link.href), `<link href="${link.href}"> must be local`);
  }
  assert.ok(!/@import|url\(\s*['"]?(https?:)?\/\//.test(html), 'no external CSS resources');
  assert.ok(!/<iframe|<object|<embed/.test(html), 'no embedded third-party content');
  for (const [name, source] of [
    ['i18n.js', script],
    ['motion.js', motion],
  ]) {
    assert.ok(
      !/fetch\(|XMLHttpRequest|sendBeacon|document\.cookie|import\(|https?:\/\//.test(
        source.replace(/const LINKS = Object\.freeze\(\{[^}]*\}\);/, ''),
      ),
      `${name} stays local`,
    );
  }
  assert.ok(!/localStorage|sessionStorage|indexedDB/.test(motion), 'motion.js stores nothing');
  const preview =
    /<meta property="og:image" content="https:\/\/krocon\.de\/products\/screenshot-commander\/(img\/[\w.-]+)">/.exec(
      html,
    );
  assert.ok(preview && existsSync(path.join(SITE, preview[1])), 'the preview picture exists');
});

test('in-page links lead somewhere', () => {
  const ids = new Set(
    tags('[a-z0-9]+')
      .map((entry) => entry.id)
      .filter(Boolean),
  );
  for (const anchor of tags('a')) {
    if (anchor.href.startsWith('#')) {
      assert.ok(ids.has(anchor.href.slice(1)), `no element with id "${anchor.href.slice(1)}"`);
    } else {
      assert.match(anchor.href, /^https:\/\//, `${anchor.href} must be an https link`);
    }
  }
});

test('download links point to the releases page, never to single files', () => {
  const releases = tags('a').filter((anchor) => anchor.href.includes('/releases'));
  assert.ok(releases.length > 0);
  for (const anchor of releases) {
    assert.equal(anchor.href, 'https://github.com/krocon/screenshot-commander/releases');
  }
});

test('all six languages are offered and complete', () => {
  assert.deepEqual(Object.keys(table).sort(), [...LANGUAGES].sort());
  assert.deepEqual(
    tags('option').map((option) => option.value),
    LANGUAGES,
  );
  const reference = Object.keys(table.en);
  for (const language of LANGUAGES) {
    assert.deepEqual(Object.keys(table[language]), reference, `${language}: keys differ from en`);
    for (const [key, value] of Object.entries(table[language])) {
      for (const part of parts(value)) {
        const text = typeof part === 'string' ? part : part.text;
        assert.equal(typeof text, 'string', `${language}/${key}`);
        if (typeof part === 'object') {
          assert.ok(ALLOWED_TAGS.has(part.tag), `${language}/${key}: tag ${part.tag}`);
          assert.ok(text.trim().length > 0, `${language}/${key}: empty ${part.tag}`);
        }
      }
      const whole = parts(value)
        .map((part) => (typeof part === 'string' ? part : part.text))
        .join('');
      assert.ok(whole.trim().length > 0, `${language}/${key} is empty`);
    }
  }
});

test('every text of the page is translatable, and no translation is unused', () => {
  const used = new Set(
    [...html.matchAll(/data-i18n(?:-alt|-aria)?="([^"]+)"/g)].map((match) => match[1]),
  );
  for (const key of used) {
    assert.ok(key in table.en, `the page uses the unknown key "${key}"`);
  }
  const meta = ['meta.title', 'meta.description', 'meta.ogDescription'];
  for (const key of Object.keys(table.en)) {
    assert.ok(used.has(key) || meta.includes(key), `"${key}" is not used by the page`);
  }
});

test('keys, commands and links are the same in every language', () => {
  for (const [key, english] of Object.entries(table.en)) {
    for (const language of LANGUAGES) {
      const value = table[language][key];
      for (const tag of ['kbd', 'code']) {
        assert.deepEqual(
          keysOfKind(value, tag),
          keysOfKind(english, tag),
          `${language}/${key}: <${tag}>`,
        );
      }
      const links = (entry) =>
        parts(entry)
          .filter((part) => typeof part === 'object' && part.tag === 'a')
          .map((part) => part.link)
          .sort();
      assert.deepEqual(links(value), links(english), `${language}/${key}: links`);
    }
  }
});

test('the page says what is tested and what is not', () => {
  assert.match(html, /class="status tested"/);
  assert.equal([...html.matchAll(/class="status untested"/g)].length, 3);
});
