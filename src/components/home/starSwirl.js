// The side stars' swirl, meant to feel like stars circling a fairytale castle:
// each star lifts off its spot, sails in on a long arc, circles the hero phrase
// in a steady, graceful loop (behind the word across the top, in front across
// the bottom), and sails back to its spot, trailing sparkle dust that drifts
// down like snow.
//
// What keeps it calm and clean:
// - One continuous route per star (arc in, loop, arc out) with matching
//   tangents where the pieces meet, sampled by arc length, and one gentle
//   easing over the whole trip: it starts and ends at rest, with an even
//   glide in between. No darting, no overshoot.
// - Trails are soft tapered ribbons of light on a canvas, and the dust is
//   shed evenly by distance travelled, so it reads as a steady stream.
// - "Behind the word" is an exact cut-out of the highlight's rotated box, and
//   a star only changes sides when it is clear of the word, so it never pops.
// - The stars' idle float is paused, not removed, so nothing snaps.
//
// The hero asks for it with a window event carrying the phrase element:
//   window.dispatchEvent(new CustomEvent(STAR_SWIRL_EVENT, { detail: { target } }))
export const STAR_SWIRL_EVENT = 'stelli:star-swirl';

const TAU = Math.PI * 2;
const TRIP_MS = 4200;
const STAGGER_MS = 220;
const TRAIL_MS = 340;
const DUST_MS = 1700;
const DUST_EVERY_PX = 7;
// How long until every star is home again (the hero holds the phrase that long).
export const SWIRL_TRIP_MS = TRIP_MS + STAGGER_MS * 2;

// Per star, in sprinkle order: how far its loop sits out from the word (in
// units of a pad that scales with the font), how many times it circles, and
// how large it grows at the peak. All circle the same way, like a carousel.
const LOOPS = [
  { out: 1.0, turns: 1.0, grow: 1.35, breathe: 0.12 },
  { out: 1.7, turns: 1.0, grow: 1.45, breathe: 0.1 },
  { out: 0.55, turns: 1.25, grow: 1.6, breathe: 0.14 },
];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
const smoothstep = (a, b, t) => {
  const x = clamp((t - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};
const rand = (a, b) => a + Math.random() * (b - a);
const unit = (x, y) => {
  const l = Math.hypot(x, y) || 1;
  return { x: x / l, y: y / l };
};

function bezier(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return { x: a * p0.x + b * p1.x + c * p2.x + d * p3.x, y: a * p0.y + b * p1.y + c * p2.y + d * p3.y };
}

// The phrase's highlight as its true rotated box, in layer coordinates.
function highlightQuad(target, layerBox) {
  const box = target.getBoundingClientRect();
  const cx = box.left - layerBox.left + box.width / 2;
  const cy = box.top - layerBox.top + box.height / 2;
  const m = getComputedStyle(target.parentElement || target).transform;
  let angle = 0;
  if (m && m.startsWith('matrix(')) {
    const [a, b] = m.slice(7, -1).split(',').map(Number);
    angle = Math.atan2(b, a);
  }
  const w = target.offsetWidth || box.width;
  const h = target.offsetHeight || box.height;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const corner = (sx, sy) => ({ x: cx + (sx * w * cos - sy * h * sin) / 2, y: cy + (sx * w * sin + sy * h * cos) / 2 });
  return { cx, cy, w, h, angle, pts: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)] };
}

// Is a point (with a margin) over the highlight's rotated box?
function overQuad(quad, p, margin) {
  const dx = p.x - quad.cx;
  const dy = p.y - quad.cy;
  const cos = Math.cos(-quad.angle);
  const sin = Math.sin(-quad.angle);
  const lx = dx * cos - dy * sin;
  const ly = dx * sin + dy * cos;
  return Math.abs(lx) < quad.w / 2 + margin && Math.abs(ly) < quad.h / 2 + margin;
}

/**
 * @param {{ layer: HTMLElement, stars: HTMLElement[], target: HTMLElement }} opts
 * @returns {() => void} finish, which puts every star back at once
 */
export function runStarSwirl({ layer, stars, target }) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const canvas = document.createElement('canvas');
  canvas.className = 'star-swirl-canvas';
  layer.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const sizeCanvas = () => {
    canvas.width = Math.round(layer.clientWidth * dpr);
    canvas.height = Math.round(layer.clientHeight * dpr);
  };
  sizeCanvas();

  const quad0 = highlightQuad(target, layer.getBoundingClientRect());
  const pad = Math.min(quad0.h * 0.45, 36);

  const runs = stars.map((el, i) => {
    const loop = LOOPS[i % LOOPS.length];
    const inner = el.firstElementChild;
    let float = { x: 0, y: 0 };
    const m = inner ? getComputedStyle(inner).transform : 'none';
    if (m && m.startsWith('matrix(')) {
      const v = m.slice(7, -1).split(',').map(Number);
      float = { x: v[4], y: v[5] };
    }
    const size = el.offsetWidth;
    // The route starts and ends at the star's resting spot; its paused idle
    // float rides along inside, so lift-off and landing line up exactly.
    const home = { x: el.offsetLeft + size / 2, y: el.offsetTop + size / 2 };
    const rx = quad0.w / 2 + pad * loop.out;
    const ry = quad0.h / 2 + pad * loop.out * 1.1;
    // Join the loop a little past the point nearest home, leave a little
    // before it, so both arcs flow along the loop instead of cutting across.
    const homeAngle = Math.atan2((home.y - quad0.cy) / ry, (home.x - quad0.cx) / rx);
    const theta0 = homeAngle + 0.6;
    const exitBase = homeAngle - 0.5;
    const n = Math.max(1, Math.round((theta0 + TAU * loop.turns - exitBase) / TAU));
    const theta1 = exitBase + TAU * n;
    return { el, loop, size, float, home, rx, ry, theta0, theta1, delay: i * STAGGER_MS, trail: [], dust: [], travelled: 0, rot: 0, last: null, behind: false, done: false };
  });

  // The whole route for one star around the phrase's current center.
  const buildPath = (r, cx, cy) => {
    const breathe = (t) => 1 + r.loop.breathe * Math.sin((t - r.theta0) * 1.5);
    const E = (t) => ({ x: cx + Math.cos(t) * r.rx * breathe(t), y: cy + Math.sin(t) * r.ry * breathe(t) });
    const T = (t) => unit(-Math.sin(t) * r.rx, Math.cos(t) * r.ry);
    const pts = [];
    // Arc in: rise from home, then sweep onto the loop along its direction.
    const a3 = E(r.theta0);
    const ta = T(r.theta0);
    const dIn = Math.hypot(a3.x - r.home.x, a3.y - r.home.y);
    const a2 = { x: a3.x - ta.x * dIn * 0.6, y: a3.y - ta.y * dIn * 0.6 };
    const a1 = { x: r.home.x + (a2.x - r.home.x) * 0.25, y: r.home.y - dIn * 0.35 };
    for (let k = 0; k < 60; k += 1) pts.push(bezier(r.home, a1, a2, a3, k / 60));
    const steps = Math.ceil(((r.theta1 - r.theta0) / TAU) * 160);
    for (let k = 0; k < steps; k += 1) pts.push(E(r.theta0 + ((r.theta1 - r.theta0) * k) / steps));
    // Arc out: leave the loop along its direction, rise, and settle home.
    const b0 = E(r.theta1);
    const tb = T(r.theta1);
    const dOut = Math.hypot(b0.x - r.home.x, b0.y - r.home.y);
    const b1 = { x: b0.x + tb.x * dOut * 0.6, y: b0.y + tb.y * dOut * 0.6 };
    const b2 = { x: r.home.x + (b1.x - r.home.x) * 0.25, y: r.home.y - dOut * 0.3 };
    for (let k = 0; k <= 60; k += 1) pts.push(bezier(b0, b1, b2, r.home, k / 60));
    const lens = [0];
    for (let k = 1; k < pts.length; k += 1) lens.push(lens[k - 1] + Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y));
    return { pts, lens, total: lens[lens.length - 1] };
  };

  const at = (path, s) => {
    const d = s * path.total;
    let lo = 0;
    let hi = path.lens.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (path.lens[mid] < d) lo = mid;
      else hi = mid;
    }
    const f = (d - path.lens[lo]) / (path.lens[hi] - path.lens[lo] || 1);
    const a = path.pts[lo];
    const b = path.pts[hi];
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
  };

  const clearStar = (r) => {
    r.el.style.transform = '';
    r.el.style.clipPath = '';
    r.el.style.zIndex = '';
  };

  // Clip path (in the star's own pre-transform space) that cuts out the word.
  const cutOut = (r, p, rotDeg, scale, quad) => {
    const a = (-rotDeg * Math.PI) / 180;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const local = (q) => {
      const ux = (q.x - p.x) / scale;
      const uy = (q.y - p.y) / scale;
      return `${(ux * cos - uy * sin + r.size / 2).toFixed(1)} ${(ux * sin + uy * cos + r.size / 2).toFixed(1)}`;
    };
    const [q1, q2, q3, q4] = quad.pts;
    return `path(evenodd, "M -3000 -3000 H 3000 V 3000 H -3000 Z M ${local(q1)} L ${local(q2)} L ${local(q3)} L ${local(q4)} Z")`;
  };

  const withBehindClip = (quad, fn) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, canvas.width, canvas.height);
    const [q1, ...rest] = quad.pts;
    ctx.moveTo(q1.x * dpr, q1.y * dpr);
    rest.forEach((q) => ctx.lineTo(q.x * dpr, q.y * dpr));
    ctx.closePath();
    ctx.clip('evenodd');
    fn();
    ctx.restore();
  };

  // A trail is one tapered ribbon per stretch, filled once so overlaps never
  // brighten into beads: a soft wide glow, then a fine bright core.
  const ribbon = (pts, widthAt) => {
    const left = [];
    const right = [];
    for (let k = 0; k < pts.length; k += 1) {
      const a = pts[Math.max(0, k - 1)];
      const b = pts[Math.min(pts.length - 1, k + 1)];
      const nx = -(b.y - a.y);
      const ny = b.x - a.x;
      const l = Math.hypot(nx, ny) || 1;
      const w = widthAt(k) / 2;
      left.push({ x: pts[k].x + (nx / l) * w, y: pts[k].y + (ny / l) * w });
      right.push({ x: pts[k].x - (nx / l) * w, y: pts[k].y - (ny / l) * w });
    }
    ctx.beginPath();
    ctx.moveTo(left[0].x * dpr, left[0].y * dpr);
    left.forEach((q) => ctx.lineTo(q.x * dpr, q.y * dpr));
    for (let k = right.length - 1; k >= 0; k -= 1) ctx.lineTo(right[k].x * dpr, right[k].y * dpr);
    ctx.closePath();
    ctx.fill();
  };

  const drawTrail = (r, now, behind) => {
    const stretches = [];
    let cur = [];
    r.trail.forEach((q) => {
      if (q.behind === behind) cur.push(q);
      else if (cur.length) {
        stretches.push(cur);
        cur = [];
      }
    });
    if (cur.length) stretches.push(cur);
    stretches.forEach((pts) => {
      if (pts.length < 3) return;
      const head = pts[pts.length - 1];
      const tail = pts[0];
      const grad = (alpha, rgb) => {
        const g = ctx.createLinearGradient(tail.x * dpr, tail.y * dpr, head.x * dpr, head.y * dpr);
        g.addColorStop(0, `rgba(${rgb}, 0)`);
        g.addColorStop(1, `rgba(${rgb}, ${alpha})`);
        return g;
      };
      const life = (q) => Math.max(0, 1 - (now - q.t) / TRAIL_MS);
      ctx.fillStyle = grad(0.14, '170, 235, 255');
      ribbon(pts, (k) => r.size * 0.5 * pts[k].scale * life(pts[k]));
      ctx.fillStyle = grad(0.6, '250, 255, 250');
      ribbon(pts, (k) => r.size * 0.12 * pts[k].scale * life(pts[k]));
    });
  };

  // Sparkle dust: tiny four-point glints that drift down and twinkle out.
  const drawDust = (r, now, behind) => {
    r.dust.forEach((g) => {
      if (g.behind !== behind) return;
      const k = (now - g.t) / DUST_MS;
      if (k >= 1) return;
      const x = (g.x + Math.sin(k * 3.2 + g.phase) * g.sway) * dpr;
      const y = (g.y + g.fall * (k * (2 - k))) * dpr;
      const twinkle = 0.65 + 0.35 * Math.sin(now / 120 + g.phase);
      const a = (1 - k) * smoothstep(0, 0.08, k) * twinkle;
      const s = g.size * dpr * (1 - k * 0.4);
      ctx.fillStyle = `rgba(${g.tint}, ${0.9 * a})`;
      ctx.beginPath();
      ctx.moveTo(x, y - s);
      ctx.quadraticCurveTo(x, y, x + s, y);
      ctx.quadraticCurveTo(x, y, x, y + s);
      ctx.quadraticCurveTo(x, y, x - s, y);
      ctx.quadraticCurveTo(x, y, x, y - s);
      ctx.fill();
    });
  };

  const start = performance.now();
  let frame = 0;

  const tick = (now) => {
    const quad = highlightQuad(target, layer.getBoundingClientRect());
    if (canvas.width !== Math.round(layer.clientWidth * dpr)) sizeCanvas();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'lighter';
    let busy = false;

    for (const r of runs) {
      const u = (now - start - r.delay) / TRIP_MS;
      if (u >= 1 && !r.done) {
        r.done = true;
        clearStar(r);
      } else if (u > 0 && u < 1) {
        const path = buildPath(r, quad.cx, quad.cy);
        const p = at(path, easeInOutSine(u));
        const grow = smoothstep(0, 0.2, u) * (1 - smoothstep(0.8, 1, u));
        const depth = clamp((p.y - quad.cy) / r.ry, -1, 1);
        const scale = 1 + (r.loop.grow - 1) * grow + 0.15 * depth * grow;
        // A slow, even turn, with only a hint of lean into the curves.
        if (r.last) {
          const vx = (p.x - r.last.x) / Math.max(1, now - r.last.t);
          r.rot += (clamp(vx * 6, -10, 10) - r.rot) * 0.06;
        }
        const step = r.last ? Math.hypot(p.x - r.last.x, p.y - r.last.y) : 0;
        r.last = { x: p.x, y: p.y, t: now };
        const rotDeg = r.rot + u * 120;
        const ra = (rotDeg * Math.PI) / 180;
        const pv = {
          x: p.x + (r.float.x * Math.cos(ra) - r.float.y * Math.sin(ra)) * scale,
          y: p.y + (r.float.x * Math.sin(ra) + r.float.y * Math.cos(ra)) * scale,
        };

        // Only change sides when clear of the word, so it never pops.
        if (!overQuad(quad, pv, (r.size * scale) / 2)) r.behind = depth < 0;

        r.el.style.zIndex = '2';
        r.el.style.transform = `translate3d(${(p.x - r.home.x).toFixed(2)}px, ${(p.y - r.home.y).toFixed(2)}px, 0) rotate(${rotDeg.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
        r.el.style.clipPath = r.behind ? cutOut(r, p, rotDeg, scale, quad) : '';

        r.trail.push({ x: pv.x, y: pv.y, t: now, behind: r.behind, scale });
        // Shed dust evenly along the way, a little behind the star.
        r.travelled += step;
        while (r.travelled > DUST_EVERY_PX) {
          r.travelled -= DUST_EVERY_PX;
          if (grow > 0.15) {
            r.dust.push({
              x: pv.x + rand(-5, 5),
              y: pv.y + rand(-5, 5),
              t: now,
              size: rand(1.2, 3.2),
              fall: rand(22, 48),
              sway: rand(2, 7),
              phase: rand(0, TAU),
              tint: Math.random() < 0.75 ? '240, 252, 255' : '225, 255, 170',
              behind: r.behind,
            });
          }
        }
      }
      r.trail = r.trail.filter((q) => now - q.t < TRAIL_MS);
      r.dust = r.dust.filter((g) => now - g.t < DUST_MS);
      if (u < 1 || r.trail.length || r.dust.length) busy = true;
    }

    runs.forEach((r) => {
      drawTrail(r, now, false);
      drawDust(r, now, false);
    });
    withBehindClip(quad, () =>
      runs.forEach((r) => {
        drawTrail(r, now, true);
        drawDust(r, now, true);
      })
    );

    if (busy) frame = requestAnimationFrame(tick);
    else finish();
  };

  let finished = false;
  function finish() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(frame);
    runs.forEach(clearStar);
    stars.forEach((el) => el.classList.remove('is-swirling'));
    canvas.remove();
  }

  stars.forEach((el) => el.classList.add('is-swirling'));
  frame = requestAnimationFrame(tick);
  return finish;
}
