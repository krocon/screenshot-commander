#!/usr/bin/env node
/*
 * Re-creates the pictures of the promo page (site/img/*.png).
 *
 * The pictures show the app's real frontend, driven with real mouse and key
 * input in a headless Chrome. The frontend runs with its demo backend, which
 * supplies a drawn "screenshot" instead of capturing a screen, so the
 * pictures are the same on every machine and show nobody's desktop.
 *
 *   npm start                 (in another terminal)
 *   npm run site:shots                  all pictures
 *   npm run site:shots -- stage         only one set: editor, freehand, select, stage
 *   npm run site:shots -- stage --marks also print the geometry of the hero demo
 *
 * Environment: CHROME_PATH (Chrome or Chromium binary), SITE_SHOTS_URL
 * (default http://localhost:4200).
 */
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = (process.env.SITE_SHOTS_URL ?? 'http://localhost:4200').replace(/\/$/, '');
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'site', 'img');

/** Window content in CSS pixels; the pictures have twice as many pixels. */
const WIDTH = 1000;
const HEIGHT = 700;
const SCALE = 2;

/** The demo screenshot is 640 × 380 CSS pixels, centred below the toolbar. */
const SHOT = { width: 640, height: 380 };
const TOOLBAR = 52;
const ORIGIN = {
  x: (WIDTH - SHOT.width) / 2,
  y: TOOLBAR + (HEIGHT - TOOLBAR - SHOT.height) / 2,
};
/** A point of the demo screenshot as a point of the window. */
const at = (x, y) => [ORIGIN.x + x, ORIGIN.y + y];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  if (process.platform === 'darwin') {
    return '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  }
  if (process.platform === 'win32') {
    return 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  }
  return 'google-chrome';
}

/** Starts a headless Chrome with its own empty profile. */
async function launchChrome() {
  const profile = await mkdtemp(path.join(tmpdir(), 'screenshot-commander-shots-'));
  const child = spawn(
    chromePath(),
    [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${profile}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--hide-scrollbars',
      '--lang=en-US',
      `--window-size=${WIDTH},${HEIGHT}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );
  const endpoint = await new Promise((resolve, reject) => {
    let log = '';
    const timer = setTimeout(() => reject(new Error(`Chrome did not start:\n${log}`)), 20_000);
    child.stderr.on('data', (chunk) => {
      log += chunk;
      const match = /DevTools listening on (ws:\/\/\S+)/.exec(log);
      if (match) {
        clearTimeout(timer);
        resolve(match[1]);
      }
    });
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(new Error(`Cannot start Chrome (${chromePath()}): ${error.message}`));
    });
  });
  return {
    endpoint,
    async close() {
      child.kill();
      await sleep(300);
      await rm(profile, { recursive: true, force: true }).catch(() => undefined);
    },
  };
}

/** A minimal Chrome DevTools Protocol client. */
async function connect(endpoint) {
  const socket = new WebSocket(endpoint);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', () => reject(new Error('DevTools connection failed')), {
      once: true,
    });
  });
  let nextId = 0;
  const pending = new Map();
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    const entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    if (message.error) entry.reject(new Error(`${entry.method}: ${message.error.message}`));
    else entry.resolve(message.result);
  });
  return {
    send(method, params = {}, sessionId) {
      const id = ++nextId;
      socket.send(JSON.stringify({ id, method, params, sessionId }));
      return new Promise((resolve, reject) => pending.set(id, { resolve, reject, method }));
    },
    close: () => socket.close(),
  };
}

/** One browser tab with the few gestures the pictures need. */
async function openPage(browser) {
  const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await browser.send('Target.attachToTarget', { targetId, flatten: true });
  const send = (method, params) => browser.send(method, params, sessionId);

  await send('Emulation.setDeviceMetricsOverride', {
    width: WIDTH,
    height: HEIGHT,
    deviceScaleFactor: SCALE,
    mobile: false,
  });
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-color-scheme', value: 'light' }],
  });

  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (exceptionDetails) throw new Error(`Page script failed: ${exceptionDetails.text}`);
    return result.value;
  };

  const mouse = (type, [x, y], buttons) =>
    send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons, clickCount: 1 });

  const page = {
    async goto(query, readySelector) {
      await send('Page.navigate', { url: `${BASE}/${query}` });
      for (let attempt = 0; attempt < 100; attempt++) {
        await sleep(100);
        if (await evaluate(`!!document.querySelector(${JSON.stringify(readySelector)})`)) {
          await sleep(300);
          return;
        }
      }
      throw new Error(`${BASE}/${query} did not show ${readySelector}. Is "npm start" running?`);
    },
    async key(key, code = key.length === 1 ? `Key${key.toUpperCase()}` : key) {
      const event = { key, code, windowsVirtualKeyCode: key === 'Escape' ? 27 : 0 };
      await send('Input.dispatchKeyEvent', { type: 'keyDown', ...event });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', ...event });
      await sleep(80);
    },
    digit: (digit) => page.key(String(digit), `Digit${digit}`),
    /** Press, move through all points, release. `hold` keeps the button down. */
    async drag(points, { hold = false } = {}) {
      await mouse('mouseMoved', points[0], 0);
      await mouse('mousePressed', points[0], 1);
      for (const point of points.slice(1)) {
        await mouse('mouseMoved', point, 1);
        await sleep(12);
      }
      if (!hold) {
        await mouse('mouseReleased', points[points.length - 1], 0);
      }
      await sleep(120);
    },
    async release(point) {
      await mouse('mouseReleased', point, 0);
    },
    click: (point) => page.drag([point]),
    async type(text) {
      await sleep(200);
      await send('Input.insertText', { text });
      await sleep(80);
    },
    clickElement: async (selector) => {
      await evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
      await sleep(250);
    },
    /** The whole window, or only `clip` (CSS pixels: x, y, width, height). */
    async capture(name, clip) {
      await sleep(150);
      const { data } = await send('Page.captureScreenshot', {
        format: 'png',
        ...(clip ? { clip: { ...clip, scale: 1 } } : {}),
      });
      const file = path.join(OUT, `${name}.png`);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, Buffer.from(data, 'base64'));
      console.log(`  ${path.relative(process.cwd(), file)}`);
    },
    evaluate,
    /** Waits until the page shows an element. */
    async waitFor(selector) {
      for (let attempt = 0; attempt < 50; attempt++) {
        if (await evaluate(`!!document.querySelector(${JSON.stringify(selector)})`)) return;
        await sleep(100);
      }
      throw new Error(`The page never showed ${selector}`);
    },
  };
  return page;
}

/** Points on an ellipse, starting at the left and overlapping a little. */
function ellipse([cx, cy], rx, ry, steps = 44) {
  const points = [];
  for (let step = 0; step <= steps + 3; step++) {
    const angle = Math.PI + (step / steps) * 2 * Math.PI;
    points.push([cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry * (1 + step / 400)]);
  }
  return points;
}

/** A straight stroke with intermediate points, as a hand would make it. */
function stroke(from, to, steps = 12, wobble = 0) {
  const points = [];
  for (let step = 0; step <= steps; step++) {
    const t = step / steps;
    points.push([
      from[0] + (to[0] - from[0]) * t,
      from[1] + (to[1] - from[1]) * t + Math.sin(t * Math.PI * 2) * wobble,
    ]);
  }
  return points;
}

async function editorShots(page) {
  await page.goto('?lang=en', 'svg.layer');

  // Yellow highlight over the second task.
  await page.key('h');
  await page.drag(stroke(at(220, 158), at(482, 186)));
  // Red arrow to the "Add task" button.
  await page.key('a');
  await page.drag(stroke(at(606, 170), at(566, 106)));
  // A note next to the list.
  await page.key('t');
  await page.click(at(480, 224));
  await page.type('Fix this first');
  await page.key('Escape');
  await page.key('Escape');
  // Green freehand circle around the command at the bottom.
  await page.key('p');
  await page.digit(2);
  await page.drag(ellipse(at(326, 331), 140, 20));
  await page.key('a');
  await page.capture('main');

  await page.clickElement('button.copy');
  await page.capture('copied');
  await sleep(2200);

  // Select the highlight: handles and the opacity slider appear.
  await page.key('v');
  await page.click(at(350, 172));
  await page.capture('objects');

  await page.key('Escape');
  await page.clickElement('app-editor-toolbar .group:nth-last-of-type(1) button:last-child');
  await page.capture('settings');
}

async function freehandShot(page) {
  await page.goto('?lang=en', 'svg.layer');
  const tick = (row) => {
    const y = 124 + row * 44;
    return [
      ...stroke(at(195, y + 6), at(203, y + 15), 5),
      ...stroke(at(203, y + 15), at(218, y - 4), 8),
    ];
  };
  await page.key('p');
  await page.digit(2);
  await page.drag(tick(0));
  await page.drag(tick(1));
  await page.digit(4);
  await page.drag(stroke(at(196, 101), at(364, 102), 16, 1.2));
  await page.key('h');
  await page.drag(stroke(at(220, 202), at(476, 230)));
  await page.key('p');
  await page.capture('tools');
}

async function selectionShot(page) {
  await page.goto('?overlay&lang=en', '.hint');
  const end = [786, 472];
  await page.drag(stroke([214, 118], end, 14), { hold: true });
  await page.capture('select');
  await page.release(end);
}

/**
 * The layers of the animated demo at the top of the page: the empty editor,
 * the toolbar in every state the demo passes through, and the toast. The
 * marks themselves are drawn by the page as SVG; `--marks` prints the
 * geometry the app produces for them, to keep both in step.
 */
async function stageShots(page) {
  const bar = { x: 0, y: 0, width: WIDTH, height: TOOLBAR };
  await page.goto('?lang=en', 'svg.layer');
  await page.capture('stage/editor');

  await page.key('h');
  await page.capture('stage/bar-highlight', bar);
  await page.drag(stroke(at(220, 158), at(482, 186)));

  await page.key('a');
  await page.capture('stage/bar-arrow', bar);
  await page.drag(stroke(at(606, 170), at(566, 106)));

  await page.key('t');
  await page.capture('stage/bar-text', bar);
  await page.click(at(480, 224));
  await page.type('Fix this first');
  await page.key('Escape');
  await page.key('Escape');

  await page.key('p');
  await page.digit(2);
  await page.capture('stage/bar-pen', bar);
  await page.drag(ellipse(at(326, 331), 140, 20));

  const marks = await page.evaluate(`(() => {
    const rect = (element) => {
      const box = element.getBoundingClientRect();
      return [box.x, box.y, box.width, box.height].map((value) => Math.round(value * 10) / 10);
    };
    const layer = document.querySelector('svg.layer');
    return {
      layer: { viewBox: layer.getAttribute('viewBox'), rect: rect(layer) },
      buttons: Object.fromEntries(
        [...document.querySelectorAll('app-editor-toolbar button')].map((button) => [
          button.getAttribute('aria-label'),
          rect(button),
        ]),
      ),
      svg: layer.innerHTML
        .replace(/<!--[^>]*-->/g, '')
        .replace(/ _ng[\\w-]+=""/g, '')
        .replace(/ (class|style|data-[\\w-]+|pointer-events)="[^"]*"/g, ''),
    };
  })()`);

  await page.clickElement('button.copy');
  await page.waitFor('.toast');
  const toast = await page.evaluate(`(() => {
    const box = document.querySelector('.toast').getBoundingClientRect();
    return { x: box.x, y: box.y, width: box.width, height: box.height };
  })()`);
  // Some of the surrounding canvas goes along, so the shadow is complete.
  const margin = 20;
  const top = Math.floor(toast.y) - margin;
  const clip = {
    x: Math.floor(toast.x) - margin,
    y: top,
    width: Math.ceil(toast.width) + 2 * margin,
    // Never beyond the window: Chrome would pad the picture with white.
    height: Math.min(Math.ceil(toast.height) + 2 * margin, HEIGHT - top),
  };
  await sleep(300);
  await page.capture('stage/toast', clip);

  if (process.argv.includes('--marks')) {
    console.log(JSON.stringify({ ...marks, toast: clip }, null, 2));
  }
}

const SETS = {
  editor: editorShots,
  freehand: freehandShot,
  select: selectionShot,
  stage: stageShots,
};

async function main() {
  const wanted = process.argv.slice(2).filter((argument) => !argument.startsWith('--'));
  for (const name of wanted) {
    if (!(name in SETS)) {
      throw new Error(`Unknown set "${name}". Sets: ${Object.keys(SETS).join(', ')}`);
    }
  }
  const sets = wanted.length > 0 ? wanted : Object.keys(SETS);
  await mkdir(OUT, { recursive: true });
  const chrome = await launchChrome();
  try {
    const browser = await connect(chrome.endpoint);
    await browser.send('Browser.grantPermissions', {
      origin: BASE,
      permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'],
    });
    console.log(`Pictures of ${BASE} at ${WIDTH * SCALE} × ${HEIGHT * SCALE} px:`);
    for (const name of sets) {
      await SETS[name](await openPage(browser));
    }
    browser.close();
  } finally {
    await chrome.close();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
