/**
 * Zero-G: a tiny physics box for the For Creators shoot chips. Each chip is an
 * upright pill (a horizontal segment with round ends), so collisions are exact
 * without a physics library. Chips drift in zero gravity, shy away from the
 * pointer, can be grabbed and thrown, and drop into a pile when gravity is on.
 *
 * The box holds [data-body] chips and one [data-caption]; positions are written
 * straight to the DOM, so React never re-renders a frame.
 */
const GRAVITY = 2200;
const REPEL_RADIUS = 130;

/**
 * @param {HTMLElement} box
 * @param {{ onDrop?: () => void }} [options]
 */
export function startZeroG(box, { onDrop } = {}) {
  const chips = /** @type {HTMLElement[]} */ (Array.from(box.querySelectorAll('[data-body]')));
  const caption = /** @type {HTMLElement | null} */ (box.querySelector('[data-caption]'));
  let W = 0, H = 0, gravity = false, selected = null, raf = null, visible = true, last = 0;
  let pointer = null, drag = null;

  const bodies = chips.map((el, i) => ({ el, x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, w: 0, h: 0, ph: i * 1.7, rot: 0, suppressClick: false }));

  const measure = () => {
    const r = box.getBoundingClientRect();
    W = r.width; H = r.height;
    bodies.forEach((b) => { b.w = b.el.offsetWidth; b.h = b.el.offsetHeight; });
  };

  /** Lay the chips out in centered rows, the way the strip used to sit. */
  const layout = () => {
    const gap = 14;
    const rows = [[]];
    let rowW = 0;
    bodies.forEach((b) => {
      if (rowW + b.w > W - 40 && rows[rows.length - 1].length) { rows.push([]); rowW = 0; }
      rows[rows.length - 1].push(b);
      rowW += b.w + gap;
    });
    const rowH = (bodies[0]?.h || 54) + 22;
    let y = (H - rows.length * rowH) / 2 + rowH / 2;
    rows.forEach((row, ri) => {
      const total = row.reduce((s, b) => s + b.w, 0) + gap * (row.length - 1);
      let x = (W - total) / 2 + (ri % 2 ? 18 : -18);
      row.forEach((b) => {
        b.x = x + b.w / 2;
        b.y = y + (Math.random() - 0.5) * 16;
        b.vx = (Math.random() - 0.5) * 40;
        b.vy = (Math.random() - 0.5) * 40;
        x += b.w + gap;
      });
      y += rowH;
    });
  };

  // Pill-to-pill: closest points between two horizontal segments.
  const contact = (a, b) => {
    const ra = a.h / 2, rb = b.h / 2;
    const ha = Math.max(0, a.w / 2 - ra), hb = Math.max(0, b.w / 2 - rb);
    const gapX = Math.max(0, (b.x - hb) - (a.x + ha), (a.x - ha) - (b.x + hb));
    const dx = gapX === 0 ? 0 : Math.sign(b.x - a.x) * gapX;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy);
    const overlap = ra + rb - d;
    if (overlap <= 0) return null;
    if (d < 0.001) return { nx: 0, ny: b.y >= a.y ? 1 : -1, overlap };
    return { nx: dx / d, ny: dy / d, overlap };
  };

  const pinned = (b) => b === drag?.body || b === selected;

  const step = (dt, t) => {
    const rest = gravity ? 0.3 : 0.88;
    bodies.forEach((b) => { b.px = b.x; b.py = b.y; });
    bodies.forEach((b) => {
      if (pinned(b)) return;
      if (gravity) b.vy += GRAVITY * dt;
      else {
        b.vx += Math.sin(t * 0.0007 + b.ph) * 14 * dt;
        b.vy += Math.cos(t * 0.0009 + b.ph) * 14 * dt;
        const speed = Math.hypot(b.vx, b.vy);
        if (speed < 14) { b.vx *= 1.02; b.vy *= 1.02; }
        b.vx *= 0.996; b.vy *= 0.996;
      }
      if (pointer && !drag) {
        const dx = b.x - pointer.x;
        const dy = b.y - pointer.y;
        const edge = Math.max(0, Math.abs(dx) - b.w / 2 + b.h / 2);
        const d = Math.hypot(edge, dy) - b.h / 2;
        if (d < REPEL_RADIUS) {
          const f = ((REPEL_RADIUS - Math.max(d, 0)) / REPEL_RADIUS) * (gravity ? 900 : 1400) * dt;
          const n = Math.hypot(dx, dy) || 1;
          b.vx += (dx / n) * f;
          b.vy += (dy / n) * f;
        }
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    });

    // A pile under gravity needs more passes to settle without chips sinking into each other.
    const passes = gravity ? 12 : 4;
    const keepIn = (b) => {
      b.x = Math.min(W - b.w / 2, Math.max(b.w / 2, b.x));
      b.y = Math.min(H - b.h / 2, Math.max(b.h / 2, b.y));
    };
    for (let pass = 0; pass < passes; pass++) {
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i], b = bodies[j];
          const hit = contact(a, b);
          if (!hit) continue;
          const pa = pinned(a), pb = pinned(b);
          if (pa && pb) continue;
          const sa = pa ? 0 : pb ? 1 : 0.5, sb = pb ? 0 : pa ? 1 : 0.5;
          a.x -= hit.nx * hit.overlap * sa; a.y -= hit.ny * hit.overlap * sa;
          b.x += hit.nx * hit.overlap * sb; b.y += hit.ny * hit.overlap * sb;
          const rel = (b.vx - a.vx) * hit.nx + (b.vy - a.vy) * hit.ny;
          if (rel < 0) {
            const k = -(1 + rest) * rel;
            if (!pa) { a.vx -= hit.nx * k * sa; a.vy -= hit.ny * k * sa; }
            if (!pb) { b.vx += hit.nx * k * sb; b.vy += hit.ny * k * sb; }
          }
        }
      }
      bodies.forEach((b) => { if (!pinned(b)) keepIn(b); });
    }
    // Under gravity, speed is read back from where the solver left each chip, so a
    // resting pile can't quietly build up speed and sink into itself.
    if (gravity) {
      bodies.forEach((b) => {
        if (pinned(b)) return;
        b.vx = (b.x - b.px) / dt;
        b.vy = (b.y - b.py) / dt;
      });
    }
    bodies.forEach((b) => {
      const speed = Math.hypot(b.vx, b.vy);
      if (speed > 2600) { b.vx *= 2600 / speed; b.vy *= 2600 / speed; }
    });

    bodies.forEach((b) => {
      const hw = b.w / 2, hh = b.h / 2;
      if (b.x < hw) { b.x = hw; b.vx = Math.abs(b.vx) * rest; }
      if (b.x > W - hw) { b.x = W - hw; b.vx = -Math.abs(b.vx) * rest; }
      if (b.y < hh) { b.y = hh; b.vy = Math.abs(b.vy) * rest; }
      if (b.y > H - hh) {
        b.y = H - hh;
        b.vy = -Math.abs(b.vy) * rest;
        if (gravity) b.vx *= 0.9;
      }
      const tilt = pinned(b) ? 0 : Math.max(-14, Math.min(14, b.vx * 0.025));
      b.rot += (tilt - b.rot) * 0.15;
    });
  };

  const paint = () => {
    bodies.forEach((b) => {
      b.el.style.transform = `translate3d(${(b.x - b.w / 2).toFixed(1)}px, ${(b.y - b.h / 2).toFixed(1)}px, 0) rotate(${b.rot.toFixed(2)}deg)`;
    });
    if (caption && selected) {
      const cw = caption.offsetWidth, ch = caption.offsetHeight;
      const above = selected.y - selected.h / 2 - ch - 12 > 0;
      const cx = Math.max(8, Math.min(W - cw - 8, selected.x - cw / 2));
      const cy = above ? selected.y - selected.h / 2 - ch - 12 : selected.y + selected.h / 2 + 12;
      caption.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
    }
  };

  const frame = (t) => {
    raf = null;
    if (!visible) return;
    const dt = Math.min(1 / 30, last ? (t - last) / 1000 : 1 / 60);
    last = t;
    step(dt, t);
    paint();
    raf = requestAnimationFrame(frame);
  };
  const run = () => { if (!raf && visible) { last = 0; raf = requestAnimationFrame(frame); } };

  /* ---- input ---- */
  const local = (e) => {
    const r = box.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onBoxMove = (e) => {
    if (e.pointerType === 'mouse') pointer = local(e);
    if (!drag) return;
    const p = local(e);
    const b = drag.body;
    if (!drag.moved && Math.hypot(p.x - drag.start.x, p.y - drag.start.y) > 5) {
      drag.moved = true;
      b.el.classList.add('is-grabbed');
    }
    if (!drag.moved) return;
    const now = performance.now();
    const dt = Math.max(0.008, (now - drag.t) / 1000);
    b.vx = (p.x - drag.offX - b.x) / dt;
    b.vy = (p.y - drag.offY - b.y) / dt;
    b.x = p.x - drag.offX;
    b.y = p.y - drag.offY;
    drag.t = now;
  };
  const onBoxLeave = () => { pointer = null; };
  const onDown = (e) => {
    const el = e.target.closest('[data-body]');
    if (!el || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const body = bodies.find((b) => b.el === el);
    const p = local(e);
    drag = { body, start: p, offX: p.x - body.x, offY: p.y - body.y, t: performance.now(), moved: false };
    el.setPointerCapture?.(e.pointerId);
  };
  const onUp = () => {
    if (!drag) return;
    const { body, moved } = drag;
    body.el.classList.remove('is-grabbed');
    if (moved) {
      body.suppressClick = true;
      const speed = Math.hypot(body.vx, body.vy);
      const cap = 2600;
      if (speed > cap) { body.vx *= cap / speed; body.vy *= cap / speed; }
      onDrop?.();
    }
    drag = null;
  };
  // A throw never counts as a tap. Stopping it here keeps React's onClick from firing.
  const onClick = (e) => {
    const body = bodies.find((b) => b.el === e.currentTarget);
    if (body?.suppressClick) { body.suppressClick = false; e.preventDefault(); e.stopPropagation(); }
  };

  measure();
  layout();
  paint();
  box.addEventListener('pointermove', onBoxMove);
  box.addEventListener('pointerleave', onBoxLeave);
  box.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  chips.forEach((el) => el.addEventListener('click', onClick));
  const resizer = new ResizeObserver(() => { measure(); run(); });
  resizer.observe(box);
  const watcher = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); });
  watcher.observe(box);
  document.fonts?.ready.then(() => { measure(); });
  run();

  return {
    setGravity(on) {
      const was = gravity;
      gravity = on;
      // Switching gravity off kicks everything back up into the air.
      if (!on && was) bodies.forEach((b) => { if (!pinned(b)) { b.vy = -380 - Math.random() * 360; b.vx += (Math.random() - 0.5) * 260; } });
      run();
    },
    select(index) {
      selected = index == null ? null : bodies[index];
      if (selected) { selected.vx = 0; selected.vy = 0; }
      paint();
    },
    destroy() {
      cancelAnimationFrame(raf);
      resizer.disconnect();
      watcher.disconnect();
      box.removeEventListener('pointermove', onBoxMove);
      box.removeEventListener('pointerleave', onBoxLeave);
      box.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      chips.forEach((el) => el.removeEventListener('click', onClick));
    },
  };
}
