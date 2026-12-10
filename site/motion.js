/*
 * Movement for the Screenshot Commander page: the demo at the top, the top
 * bar, and the things that come into view while scrolling.
 *
 * The page is complete without this script and shows the finished picture.
 * With it, <html> gets the class "motion", and "anim" as well unless the
 * visitor asked the system to reduce motion. In that case nothing moves on
 * its own; the demo still plays when it is started by hand.
 *
 * Nothing is loaded and nothing is stored.
 */
(() => {
  'use strict';

  const root = document.documentElement;
  const animated = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('motion');
  if (animated) root.classList.add('anim');
  // After the opening, a newly rendered headline (language switch) marks itself at once.
  window.setTimeout(() => root.classList.add('settled'), 2500);

  const clamp01 = (value) => Math.min(1, Math.max(0, value));
  const lerp = (from, to, p) => from + (to - from) * p;
  const ease = {
    linear: (p) => p,
    inOut: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
    out: (p) => 1 - Math.pow(1 - p, 3),
  };

  /* ----- top bar ----- */

  function initBar() {
    const bar = document.querySelector('.site-bar');
    const nav = bar && bar.querySelector('nav');
    if (!bar || !nav) return;

    const links = [...nav.querySelectorAll('a[href^="#"]')];
    const sections = links.map((link) => document.getElementById(link.hash.slice(1)));
    const marker = document.createElement('span');
    marker.className = 'nav-marker';
    marker.setAttribute('aria-hidden', 'true');
    nav.append(marker);

    let current = null;
    const place = () => {
      if (!current) {
        marker.style.opacity = '0';
        return;
      }
      marker.style.opacity = '1';
      marker.style.width = `${current.offsetWidth - 14}px`;
      marker.style.transform = `translate(${current.offsetLeft + 7}px, ${
        current.offsetTop + current.offsetHeight * 0.5
      }px)`;
    };
    const select = (link) => {
      if (link === current) return;
      if (current) current.removeAttribute('aria-current');
      current = link;
      if (current) current.setAttribute('aria-current', 'location');
      place();
    };

    let queued = false;
    const update = () => {
      queued = false;
      bar.classList.toggle('is-stuck', window.scrollY > 8);
      // The last section whose top has passed a line a third down the window.
      const line = window.innerHeight * 0.36;
      let found = null;
      sections.forEach((section, index) => {
        if (section && section.getBoundingClientRect().top <= line) found = links[index];
      });
      select(found);
    };
    const queue = () => {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(update);
    };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', () => {
      place();
      queue();
    });
    // Another language changes the width of the links.
    if ('ResizeObserver' in window) new ResizeObserver(place).observe(nav);
    update();
  }

  /* ----- things that come into view ----- */

  function initReveals() {
    if (!animated || !('IntersectionObserver' in window)) return;
    const seen = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('is-in');
          seen.unobserve(entry.target);
        }
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.1 },
    );
    const watch = (element, delay = 0) => {
      if (delay) element.style.setProperty('--d', `${delay}s`);
      seen.observe(element);
    };
    for (const heading of document.querySelectorAll('h2.stroke')) watch(heading);
    for (const block of document.querySelectorAll('.feature .copy, .section-lead, .table-wrap')) {
      block.classList.add('reveal');
      watch(block);
    }
    document.querySelectorAll('.more li').forEach((item, index) => {
      item.classList.add('reveal');
      watch(item, (index % 3) * 0.09);
    });
    document.querySelectorAll('details').forEach((item, index) => {
      item.classList.add('reveal');
      watch(item, index * 0.05);
    });
  }

  /**
   * A picture comes into view the way the app takes one: it is dimmed, and a
   * selection frame is dragged across it, with its size in pixels.
   */
  function initCaptures() {
    if (!animated || !('IntersectionObserver' in window)) return;

    const run = (view, image) => {
      const frame = view.querySelector('.cap');
      const label = frame.firstElementChild;
      const width = Number(image.getAttribute('width'));
      const height = Number(image.getAttribute('height'));
      const start = performance.now();
      frame.classList.add('is-on');
      const step = (now) => {
        const p = ease.inOut(clamp01((now - start) / 950));
        const part = 0.05 + 0.95 * p;
        frame.style.width = `${part * 100}%`;
        frame.style.height = `${part * 100}%`;
        label.textContent = `${Math.round(width * part)} × ${Math.round(height * part)}`;
        if (p < 1) window.requestAnimationFrame(step);
        else frame.classList.add('is-done');
      };
      window.requestAnimationFrame(step);
    };

    const seen = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          seen.unobserve(entry.target);
          const view = entry.target;
          const image = view.querySelector('img');
          if (image.complete) {
            run(view, image);
          } else {
            image.addEventListener('load', () => run(view, image), { once: true });
            image.addEventListener('error', () => run(view, image), { once: true });
          }
        }
      },
      { threshold: 0.3 },
    );

    for (const view of document.querySelectorAll('.shot .view')) {
      const frame = document.createElement('div');
      frame.className = 'cap';
      frame.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      label.className = 'cap-size';
      frame.append(label);
      view.append(frame);
      seen.observe(view);
    }
  }

  /* ----- the demo ----- */

  /**
   * The outline of an arrow, the same construction the app uses
   * (src/app/editor/models/geometry.ts), so that the arrow grows here the
   * way it grows under the pointer there.
   */
  function arrowPath(x1, y1, x2, y2, width) {
    const length = Math.hypot(x2 - x1, y2 - y1);
    if (length < 0.01) return '';
    const ux = (x2 - x1) / length;
    const uy = (y2 - y1) / length;
    const nx = -uy;
    const ny = ux;
    const headLength = Math.min(width * 4.2, length);
    const headHalf = width * 1.9;
    const half = width / 2;
    const baseX = x2 - ux * headLength;
    const baseY = y2 - uy * headLength;
    const point = (x, y) => `${x.toFixed(2)} ${y.toFixed(2)}`;
    const head =
      `L${point(baseX + nx * headHalf, baseY + ny * headHalf)}` +
      `L${point(x2, y2)}` +
      `L${point(baseX - nx * headHalf, baseY - ny * headHalf)}`;
    if (length - headLength < 0.5) {
      return `M${point(baseX + nx * headHalf, baseY + ny * headHalf)}${head.slice(head.indexOf('L', 1))}Z`;
    }
    return (
      `M${point(x1 + nx * half, y1 + ny * half)}` +
      `L${point(baseX + nx * half, baseY + ny * half)}` +
      head +
      `L${point(baseX - nx * half, baseY - ny * half)}` +
      `L${point(x1 - nx * half, y1 - ny * half)}` +
      `A${half} ${half} 0 0 0 ${point(x1 + nx * half, y1 + ny * half)}Z`
    );
  }

  function initDemo() {
    const stage = document.querySelector('.stage');
    const get = (id) => document.getElementById(id);
    if (!stage || !get('d-cursor') || !('requestAnimationFrame' in window)) return;

    // Everything is measured in the 2000 × 1400 units of the drawing.
    const SHOT = { x: 360, y: 372, w: 1280, h: 760 };
    const FULL = { x: 0, y: 0, w: 2000, h: 1400 };
    const NOTE = 'Fix this first';
    /** How much faster than written down the demo plays. */
    const RATE = 1.2;

    const el = {
      clip: get('d-clip-rect'),
      bars: ['highlight', 'arrow', 'text', 'pen'].map((name) => [name, get(`d-bar-${name}`)]),
      highlight: get('d-hl'),
      arrow: get('d-arrow'),
      pen: get('d-pen'),
      penLine: get('d-pen-line'),
      textHalo: get('d-text-halo'),
      text: get('d-text'),
      caret: get('d-caret'),
      dim: get('d-dim'),
      selection: get('d-sel'),
      frames: [get('d-sel-dark'), get('d-sel-light')],
      label: get('d-sel-label'),
      size: get('d-sel-size'),
      flash: get('d-flash'),
      press: get('d-press'),
      toast: get('d-toast'),
      card: get('d-card'),
      ghost: get('d-ghost'),
      hud1: get('d-hud1'),
      hud2: get('d-hud2'),
      ripple: get('d-ripple'),
      cursor: get('d-cursor'),
      pointer: get('d-pointer'),
      cross: get('d-cross'),
    };
    const keys1 = [...el.hud1.querySelectorAll('.d-key > g')];
    const keys2 = [...el.hud2.querySelectorAll('.d-key > g')];
    const arrowParts = [...el.arrow.querySelectorAll('path')];
    const penLength = el.penLine.getTotalLength();

    // The Mac has its own names for the keys.
    if (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '')) {
      keys1[0].querySelector('text').textContent = '⌃';
      keys1[1].querySelector('text').textContent = '⇧';
      keys2[0].querySelector('text').textContent = '⌘';
    }

    /* The picture at one moment: small functions that each own one part of it. */

    const opacity = (element, value) => {
      element.style.opacity = String(value);
    };
    const clipTo = (box) => {
      el.clip.setAttribute('x', box.x);
      el.clip.setAttribute('y', box.y);
      el.clip.setAttribute('width', box.w);
      el.clip.setAttribute('height', box.h);
    };
    const between = (a, b, p) => ({
      x: lerp(a.x, b.x, p),
      y: lerp(a.y, b.y, p),
      w: lerp(a.w, b.w, p),
      h: lerp(a.h, b.h, p),
    });
    const toolbar = (shown) => {
      for (const [name, image] of el.bars) opacity(image, name === shown ? 1 : 0);
    };
    /** The selection after part `p` of the drag; `visible` fades the frame. */
    const select = (p, visible) => {
      const w = SHOT.w * p;
      const h = SHOT.h * p;
      const hole = p > 0 ? `M${SHOT.x} ${SHOT.y}V${SHOT.y + h}H${SHOT.x + w}V${SHOT.y}Z` : '';
      el.dim.setAttribute('d', `M0 0H2000V1400H0Z${hole}`);
      for (const frame of el.frames) {
        frame.setAttribute('width', w);
        frame.setAttribute('height', h);
      }
      el.label.setAttribute('transform', `translate(${SHOT.x + 4} ${SHOT.y + h + 16})`);
      el.size.textContent = `${Math.round(w)} × ${Math.round(h)}`;
      opacity(el.selection, p > 0 ? visible : 0);
    };
    const highlight = (p) => {
      el.highlight.setAttribute('width', 524 * p);
      el.highlight.setAttribute('height', 56 * p);
      opacity(el.highlight, p > 0 ? 1 : 0);
    };
    const arrow = (p) => {
      const d = arrowPath(1212, 340, lerp(1212, 1132, p), lerp(340, 212, p), 10);
      for (const part of arrowParts) part.setAttribute('d', d);
      opacity(el.arrow, p > 0 ? 1 : 0);
    };
    const note = (p) => {
      const typed = NOTE.slice(0, Math.round(NOTE.length * p));
      el.textHalo.textContent = typed;
      el.text.textContent = typed;
      el.caret.setAttribute('x', 962 + (typed ? el.text.getComputedTextLength() : 0));
    };
    const pen = (p) => {
      // A dash as long as the part that is drawn; no dash at all draws a dot.
      el.pen.setAttribute('stroke-dasharray', `${Math.max(p, 0.0001)} 2`);
      opacity(el.pen, p > 0 ? 1 : 0);
    };
    const hud = (group, x, y, p) => {
      group.setAttribute('transform', `translate(${x} ${y + 18 * (1 - p)})`);
      opacity(group, p);
    };
    const key = (cap, p) => {
      cap.setAttribute('transform', `translate(0 ${8 * p})`);
      cap.parentNode.classList.toggle('is-down', p > 0.5);
    };
    const toast = (p) => {
      el.toast.setAttribute('y', 1254 + 18 * (1 - p));
      opacity(el.toast, p);
    };
    const card = (p) => {
      el.card.setAttribute('transform', `translate(1230 ${1172 + 46 * (1 - p)})`);
      opacity(el.card, p);
    };
    /** The copied picture on its way from the editor into the message. */
    const ghost = (p) => {
      const x = lerp(SHOT.x, 1254, p);
      const y = lerp(SHOT.y, 1194, p) - 70 * Math.sin(Math.PI * p);
      el.ghost.setAttribute('transform', `translate(${x} ${y}) scale(${lerp(1, 0.2, p)})`);
      opacity(el.ghost, p > 0 ? 1 : 0);
    };
    const ring = (x, y, p) => {
      el.ripple.setAttribute('cx', x);
      el.ripple.setAttribute('cy', y);
      el.ripple.setAttribute('r', 12 + 54 * p);
      opacity(el.ripple, p > 0 && p < 1 ? 0.75 * (1 - p) : 0);
    };

    // The pointer is moved, pressed and shown by different parts of the script.
    const pointer = { x: 0, y: 0, press: 1, shown: 0, cross: true };
    const drawPointer = () => {
      el.cursor.setAttribute(
        'transform',
        `translate(${pointer.x.toFixed(1)} ${pointer.y.toFixed(1)}) scale(${pointer.press})`,
      );
      opacity(el.cursor, pointer.shown);
      el.cross.setAttribute('display', pointer.cross ? 'inline' : 'none');
      el.pointer.setAttribute('display', pointer.cross ? 'none' : 'inline');
    };

    /*
     * The script of the demo. A channel owns one part of the picture and
     * holds what happens to it, in order. At any moment the last entry that
     * has begun decides, so the picture can be drawn for any time: playing,
     * jumping to a step and the finished state are all the same code.
     */
    const channels = [];
    const channel = () => {
      const entries = [];
      channels.push(entries);
      return {
        /** `fn(p)` with p from 0 to 1 between `at` and `at + length`. */
        run(at, length, fn, curve = ease.inOut) {
          entries.push({ at, length, fn, curve });
          return this;
        },
        /** `fn(p)` with p = 0 before `at` and 1 from then on. */
        set(at, fn) {
          entries.push({ at, length: 0, fn, curve: ease.linear });
          return this;
        },
      };
    };

    const where = channel();
    const pressed = channel();
    const rings = channel();
    let spot = { x: 900, y: 236 };
    const move = (at, length, x, y) => {
      const from = spot;
      where.run(at, length, (p) => {
        pointer.x = lerp(from.x, x, p);
        pointer.y = lerp(from.y, y, p);
      });
      spot = { x, y };
    };
    const click = (at) => {
      const { x, y } = spot;
      pressed.run(at, 0.24, (p) => (pointer.press = 1 - 0.16 * Math.sin(Math.PI * p)), ease.linear);
      rings.run(at + 0.04, 0.5, (p) => ring(x, y, p), ease.out);
    };
    const hold = (from, to) => {
      pressed.run(from, 0.08, (p) => (pointer.press = 1 - 0.14 * p), ease.linear);
      pressed.run(to, 0.1, (p) => (pointer.press = 0.86 + 0.14 * p), ease.linear);
    };
    const tap = (keys, index, down, up) => {
      channel()
        .run(down, 0.1, (p) => key(keys[index], p))
        .run(up, 0.12, (p) => key(keys[index], 1 - p));
    };

    // 1 — the shortcut: the keys appear, the screen freezes and dims.
    channel()
      .run(0.25, 0.3, (p) => hud(el.hud1, 1000, 1216, p), ease.out)
      .run(1.65, 0.3, (p) => hud(el.hud1, 1000, 1216, 1 - p));
    tap(keys1, 0, 0.6, 1.45);
    tap(keys1, 1, 0.8, 1.45);
    tap(keys1, 2, 1.0, 1.45);
    channel()
      .run(1.15, 0.35, (p) => opacity(el.dim, p))
      .run(3.7, 0.3, (p) => opacity(el.dim, 1 - p));
    channel()
      .run(1.3, 0.25, (p) => (pointer.shown = p))
      .run(18.5, 0.4, (p) => (pointer.shown = 1 - p));

    // 2 — the area: a frame around the window, then the editor opens around it.
    const SELECT = 1.75;
    move(SELECT, 0.6, SHOT.x, SHOT.y);
    hold(2.42, 3.62);
    move(2.48, 1.1, SHOT.x + SHOT.w, SHOT.y + SHOT.h);
    channel()
      .run(2.48, 1.1, (p) => select(p, 1))
      .run(3.72, 0.3, (p) => select(1, 1 - p));
    channel().run(3.64, 0.4, (p) => opacity(el.flash, 0.42 * Math.sin(Math.PI * p)), ease.linear);
    channel()
      .set(0, () => clipTo(SHOT))
      .run(3.86, 0.75, (p) => clipTo(between(SHOT, FULL, p)), ease.out);
    channel()
      .set(0, () => (pointer.cross = true))
      .set(3.9, () => (pointer.cross = false));

    // 3 — the marks, each with its tool from the toolbar.
    const MARK = 4.7;
    const bar = channel().set(0, () => toolbar(null));
    move(MARK, 0.55, 228, 51);
    click(5.28);
    bar.set(5.36, () => toolbar('highlight'));
    move(5.6, 0.5, SHOT.x + 440, SHOT.y + 316);
    hold(6.14, 6.84);
    move(6.2, 0.6, SHOT.x + 964, SHOT.y + 372);
    channel().run(6.2, 0.6, highlight);

    move(6.98, 0.5, 300, 51);
    click(7.5);
    bar.set(7.58, () => toolbar('arrow'));
    move(7.82, 0.5, SHOT.x + 1212, SHOT.y + 340);
    hold(8.36, 8.92);
    move(8.42, 0.45, SHOT.x + 1132, SHOT.y + 212);
    channel().run(8.42, 0.45, arrow);

    move(9.06, 0.5, 156, 51);
    click(9.58);
    bar.set(9.66, () => toolbar('text'));
    move(9.9, 0.5, SHOT.x + 962, SHOT.y + 450);
    click(10.42);
    channel()
      .set(10.5, (p) => opacity(el.caret, p))
      .set(11.95, () => opacity(el.caret, 0));
    channel().run(10.62, 1.05, note, ease.linear);

    move(12.02, 0.5, 372, 51);
    click(12.54);
    bar.set(12.62, () => toolbar('pen'));
    const penStart = el.penLine.getPointAtLength(0);
    const penEnd = el.penLine.getPointAtLength(penLength);
    move(12.86, 0.5, SHOT.x + penStart.x, SHOT.y + penStart.y);
    hold(13.4, 14.62);
    where.run(13.46, 1.1, (p) => {
      const at = el.penLine.getPointAtLength(penLength * p);
      pointer.x = SHOT.x + at.x;
      pointer.y = SHOT.y + at.y;
    });
    spot = { x: SHOT.x + penEnd.x, y: SHOT.y + penEnd.y };
    channel().run(13.46, 1.1, pen);

    // 4 — copy, and paste where the picture is needed.
    const COPY = 14.8;
    move(COPY, 0.6, 1893, 51);
    click(15.42);
    channel().run(15.44, 0.36, (p) => opacity(el.press, 0.3 * Math.sin(Math.PI * p)), ease.linear);
    channel()
      .run(15.55, 0.24, toast, ease.out)
      .run(18.1, 0.4, (p) => toast(1 - p));
    channel().run(15.95, 0.5, card, ease.out);
    move(16.05, 0.6, 1600, 1276);
    click(16.68);
    channel()
      .run(16.9, 0.25, (p) => hud(el.hud2, 1810, 1090, p), ease.out)
      .run(18.0, 0.3, (p) => hud(el.hud2, 1810, 1090, 1 - p));
    tap(keys2, 0, 17.15, 17.75);
    tap(keys2, 1, 17.3, 17.75);
    channel().run(17.36, 0.7, ghost);

    const END = 19;
    const STEPS = [0, SELECT, MARK, COPY, END];

    const steps = [...document.querySelectorAll('.steps li')];
    const draw = (time) => {
      for (const entries of channels) {
        let entry = entries[0];
        for (const candidate of entries) {
          if (candidate.at > time) break;
          entry = candidate;
        }
        const p =
          entry.length > 0 ? clamp01((time - entry.at) / entry.length) : time >= entry.at ? 1 : 0;
        entry.fn(entry.curve(p));
      }
      drawPointer();
      steps.forEach((step, index) => {
        const from = STEPS[index];
        const to = STEPS[index + 1];
        step.style.setProperty('--p', clamp01((time - from) / (to - from)).toFixed(4));
        step.classList.toggle('is-active', time >= from && time < to);
        step.classList.toggle('is-done', time >= to);
      });
    };

    /* Playing. */

    const playButton = get('demo-play');
    const pauseButton = get('demo-pause');
    let time = animated ? 0 : END;
    let started = !animated; // without movement it never starts by itself
    let wanted = false; // somebody (the page or the visitor) wants it to play
    let running = false; // it really advances: wanted, in view, tab visible
    let inView = false;
    let last = 0;

    const controls = () => {
      if (playButton) playButton.hidden = wanted;
      if (pauseButton) pauseButton.hidden = !wanted;
    };
    const tick = (now) => {
      if (!running) return;
      time = Math.min(END, time + Math.min(0.05, (now - last) / 1000) * RATE);
      last = now;
      draw(time);
      if (time >= END) {
        const focused = document.activeElement === pauseButton;
        wanted = false;
        running = false;
        controls();
        if (focused && playButton) playButton.focus();
        return;
      }
      window.requestAnimationFrame(tick);
    };
    const sync = () => {
      const should = wanted && inView && !document.hidden;
      if (should && !running) {
        running = true;
        last = performance.now();
        window.requestAnimationFrame(tick);
      } else if (!should) {
        running = false;
      }
      controls();
    };
    const play = (from) => {
      if (from !== undefined) time = from;
      else if (time >= END) time = 0;
      started = true;
      wanted = true;
      draw(time);
      sync();
    };
    const pause = () => {
      wanted = false;
      sync();
    };

    /** Keeps the focus on the controls when one button replaces the other. */
    const swap = (action, next) => {
      action();
      if (next && !next.hidden) next.focus();
    };
    if (playButton) playButton.addEventListener('click', () => swap(() => play(), pauseButton));
    if (pauseButton) pauseButton.addEventListener('click', () => swap(pause, playButton));
    steps.forEach((step, index) => {
      const button = step.querySelector('button');
      if (!button) return;
      button.disabled = false;
      button.addEventListener('click', () => play(STEPS[index]));
    });
    document.addEventListener('visibilitychange', sync);

    // It starts by itself once: when the pictures are there and it is in view.
    let ready = document.readyState === 'complete';
    let share = 0;
    const autostart = () => {
      if (started || !ready || share < 0.5) return;
      started = true;
      play(0);
    };
    if (!ready) {
      const arrived = () => {
        ready = true;
        autostart();
      };
      window.addEventListener('load', arrived, { once: true });
      window.setTimeout(arrived, 3000);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(
        (entries) => {
          share = entries[entries.length - 1].intersectionRatio;
          inView = share >= 0.15;
          autostart();
          sync();
        },
        { threshold: [0, 0.15, 0.5] },
      ).observe(stage);
    } else {
      inView = true;
      share = 1;
      autostart();
    }

    draw(time);
    controls();
  }

  initBar();
  initReveals();
  initCaptures();
  initDemo();
})();
