// The side stars' swirl: each star leaves its spot, arcs in to the phrase,
// loops around it like a ring around a planet (behind the word across the
// top, in front across the bottom), then arcs home with a little overshoot,
// dropping a trail of falling sparkles the whole way.
//
// The hero asks for it with a window event carrying the phrase element:
//   window.dispatchEvent(new CustomEvent(STAR_SWIRL_EVENT, { detail: { target } }))
export const STAR_SWIRL_EVENT = 'stelli:star-swirl';

const FLY_IN = 650;
const SWIRL = 1450;
const FLY_HOME = 800;
const STAGGER = 130;
const TRAIL_EVERY_MS = 24;
export const SWIRL_TOTAL_MS = FLY_IN + SWIRL + FLY_HOME + STAGGER * 2;

// Per star, by its order in the sprinkle: loop padding (in em of the phrase's
// font), turns, how far it grows while swirling, and how much the loop
// breathes in and out.
const LOOPS = [
  { padX: 0.55, padY: 0.32, turns: 1.15, grow: 1.25, wobble: 0.08 },
  { padX: 0.8, padY: 0.45, turns: 1.35, grow: 1.35, wobble: 0.12 },
  { padX: 0.32, padY: 0.2, turns: 1.6, grow: 1.4, wobble: 0.1 },
];

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutBack = (t) => {
  const c = 1.4;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};
const clamp01 = (t) => Math.max(0, Math.min(1, t));

// A point on a quadratic curve from a to b that bows upward by `lift` of the
// distance, so flights arc instead of sliding in a straight line.
function arc(a, b, t, lift) {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  // Perpendicular, pointing up the screen.
  let px = -dy / len;
  let py = dx / len;
  if (py > 0) {
    px = -px;
    py = -py;
  }
  const c = { x: mx + px * len * lift, y: my + py * len * lift };
  const u = 1 - t;
  return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
}

/**
 * @param {{ layer: HTMLElement, stars: HTMLElement[], target: HTMLElement }} opts
 * @returns {() => void} cancel, which puts every star back home at once
 */
export function runStarSwirl({ layer, stars, target }) {
  const sparks = new Set();
  const spark = (x, y, size, life, dx, dy) => {
    const s = document.createElement('span');
    s.className = 'orbit-spark';
    s.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;--dx:${dx}px;--dy:${dy}px;animation-duration:${life}ms`;
    layer.appendChild(s);
    sparks.add(s);
    s.addEventListener('animationend', () => {
      s.remove();
      sparks.delete(s);
    });
  };

  const reset = (el) => {
    el.style.transform = '';
    el.style.clipPath = '';
    el.style.zIndex = '';
  };

  const runs = stars.map((el, i) => ({ el, loop: LOOPS[i % LOOPS.length], delay: i * STAGGER, lastTrail: 0 }));
  const start = performance.now();
  let frame = 0;

  const tick = (now) => {
    const layerBox = layer.getBoundingClientRect();
    const box = target.getBoundingClientRect();
    if (!box.width) {
      frame = requestAnimationFrame(tick);
      return;
    }
    const em = parseFloat(getComputedStyle(target).fontSize) || 40;
    const cx = box.left - layerBox.left + box.width / 2;
    const cy = box.top - layerBox.top + box.height / 2;
    // The word's box in layer coordinates, for hiding a star behind it.
    const hole = { x: box.left - layerBox.left, y: box.top - layerBox.top, w: box.width, h: box.height };
    let running = false;

    for (const r of runs) {
      const { el, loop } = r;
      const size = el.offsetWidth;
      const home = { x: el.offsetLeft + size / 2, y: el.offsetTop + size / 2 };
      const rx = box.width / 2 + em * loop.padX;
      const ry = box.height / 2 + em * loop.padY;
      // Each star joins the loop on its own side of the word.
      const startTheta = home.x < cx ? Math.PI * 0.95 : Math.PI * 0.05;
      const orbit = (theta) => {
        const swirl = 1 + loop.wobble * Math.sin(theta * 3);
        return { x: cx + Math.cos(theta) * rx * swirl, y: cy + Math.sin(theta) * ry * swirl, depth: Math.sin(theta) };
      };
      const endTheta = startTheta + Math.PI * 2 * loop.turns;

      const elapsed = now - start - r.delay;
      let p;
      let scale = 1;
      let spin = 0;
      let behind = false;

      if (elapsed <= 0) {
        running = true;
        continue;
      } else if (elapsed < FLY_IN) {
        const t = easeInOut(elapsed / FLY_IN);
        p = arc(home, orbit(startTheta), t, 0.28);
        scale = 1 + (loop.grow - 1) * t;
        spin = t * 180;
      } else if (elapsed < FLY_IN + SWIRL) {
        const t = easeInOut((elapsed - FLY_IN) / SWIRL);
        const o = orbit(startTheta + (endTheta - startTheta) * t);
        p = o;
        behind = o.depth < 0;
        scale = loop.grow * (0.86 + 0.22 * o.depth);
        spin = 180 + t * 360;
      } else if (elapsed < FLY_IN + SWIRL + FLY_HOME) {
        const raw = clamp01((elapsed - FLY_IN - SWIRL) / FLY_HOME);
        const t = easeOutBack(raw);
        const from = orbit(endTheta);
        p = arc(from, home, t, 0.22);
        scale = loop.grow + (1 - loop.grow) * clamp01(raw * 1.3);
        spin = 540 + raw * 180;
      } else {
        reset(el);
        continue;
      }
      running = true;

      const dx = p.x - home.x;
      const dy = p.y - home.y;
      el.style.zIndex = '1';
      el.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${spin}deg) scale(${scale})`;
      if (behind) {
        // Cut the word's box out of the star, in the star's own (pre-transform)
        // coordinates, so it reads as passing behind the word.
        const toLocal = (x, y) => {
          const ux = x - p.x;
          const uy = y - p.y;
          const a = (-spin * Math.PI) / 180;
          return {
            x: (ux * Math.cos(a) - uy * Math.sin(a)) / scale + size / 2,
            y: (ux * Math.sin(a) + uy * Math.cos(a)) / scale + size / 2,
          };
        };
        const c1 = toLocal(hole.x, hole.y);
        const c2 = toLocal(hole.x + hole.w, hole.y);
        const c3 = toLocal(hole.x + hole.w, hole.y + hole.h);
        const c4 = toLocal(hole.x, hole.y + hole.h);
        const pt = (c) => `${c.x.toFixed(1)} ${c.y.toFixed(1)}`;
        el.style.clipPath = `path(evenodd, "M -4000 -4000 H 4000 V 4000 H -4000 Z M ${pt(c1)} L ${pt(c2)} L ${pt(c3)} L ${pt(c4)} Z")`;
      } else {
        el.style.clipPath = '';
      }

      const inWord = p.x > hole.x && p.x < hole.x + hole.w && p.y > hole.y && p.y < hole.y + hole.h;
      if (now - r.lastTrail > TRAIL_EVERY_MS && !inWord) {
        r.lastTrail = now;
        spark(p.x, p.y, em * (0.06 + Math.random() * 0.09), 480 + Math.random() * 360, (Math.random() - 0.5) * em * 0.25, em * (0.15 + Math.random() * 0.3));
      }
    }

    if (running) frame = requestAnimationFrame(tick);
  };

  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    runs.forEach((r) => reset(r.el));
    sparks.forEach((s) => s.remove());
    sparks.clear();
  };
}
