// The side stars' swirl. Each star has a mind of its own: it lifts off its
// spot, darts in, curls and loops around the hero phrase on its own wandering
// route (passing behind the word above it and in front below), drifts, darts
// again, and then glides back to its spot and settles. No bounce.
//
// What keeps it clean:
// - Each route is one smooth spline (centripetal Catmull-Rom, so no kinks),
//   sampled by arc length. Speed comes from a hand-shaped profile with darts
//   and drifts that starts and ends at zero, so take-off and landing are soft.
// - Loops are layered on as small circles that fade in and out, so they never
//   start or stop abruptly.
// - Trails and the falling glints are drawn on one canvas as additive light.
// - "Behind the word" is an exact cut-out of the highlight's rotated box, and
//   a star only switches between behind and in front when it is clear of the
//   word, so it never pops.
// - The stars' idle float is paused, not removed, so nothing snaps.
//
// The hero asks for it with a window event carrying the phrase element:
//   window.dispatchEvent(new CustomEvent(STAR_SWIRL_EVENT, { detail: { target } }))
export const STAR_SWIRL_EVENT = 'stelli:star-swirl';

const TAU = Math.PI * 2;
const TRAIL_MS = 210;
const GLINT_MS = 1100;
const MAX_TRIP_MS = 3300;
const MAX_DELAY_MS = 260;
export const SWIRL_TOTAL_MS = MAX_TRIP_MS + MAX_DELAY_MS + GLINT_MS;

// Each star's personality, in sprinkle order. Radii are multiples of the
// word's edge, in units of a pad that scales with the font; turns is how far
// it travels around the word.
const PERSONAS = [
  { dir: 1, turns: 1.15, reach: [0.5, 2.0], curls: 2, curlR: 0.42, darts: 3, grow: 1.35, trip: 3200, delay: 0 },
  { dir: -1, turns: 1.4, reach: [0.6, 2.3], curls: 3, curlR: 0.34, darts: 4, grow: 1.5, trip: 3050, delay: 160 },
  { dir: 1, turns: 1.7, reach: [0.4, 1.7], curls: 3, curlR: 0.5, darts: 4, grow: 1.65, trip: 3300, delay: 90 },
];

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smoothstep = (a, b, t) => {
  const x = clamp((t - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};
const gauss = (x, mu, w) => Math.exp(-((x - mu) * (x - mu)) / (2 * w * w));

// Centripetal Catmull-Rom through points, densely sampled.
function spline(points, perSeg = 36) {
  const out = [];
  const P = [points[0], ...points, points[points.length - 1]];
  const tj = (ti, a, b) => ti + Math.pow(Math.hypot(b.x - a.x, b.y - a.y) || 0.001, 0.5);
  for (let i = 0; i < P.length - 3; i += 1) {
    const [p0, p1, p2, p3] = [P[i], P[i + 1], P[i + 2], P[i + 3]];
    const t0 = 0;
    const t1 = tj(t0, p0, p1);
    const t2 = tj(t1, p1, p2);
    const t3 = tj(t2, p2, p3);
    for (let k = 0; k < perSeg; k += 1) {
      const t = t1 + ((t2 - t1) * k) / perSeg;
      const lerp = (a, b, ta, tb) => ({
        x: ((tb - t) / (tb - ta)) * a.x + ((t - ta) / (tb - ta)) * b.x,
        y: ((tb - t) / (tb - ta)) * a.y + ((t - ta) / (tb - ta)) * b.y,
      });
      const A1 = lerp(p0, p1, t0, t1);
      const A2 = lerp(p1, p2, t1, t2);
      const A3 = lerp(p2, p3, t2, t3);
      const B1 = lerp(A1, A2, t0, t2);
      const B2 = lerp(A2, A3, t1, t3);
      out.push(lerp(B1, B2, t1, t2));
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

function lengthTable(pts) {
  const lens = [0];
  for (let k = 1; k < pts.length; k += 1) lens.push(lens[k - 1] + Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y));
  return lens;
}

function sampleAt(pts, lens, d) {
  let lo = 0;
  let hi = lens.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (lens[mid] < d) lo = mid;
    else hi = mid;
  }
  const f = (d - lens[lo]) / (lens[hi] - lens[lo] || 1);
  return { x: pts[lo].x + (pts[hi].x - pts[lo].x) * f, y: pts[lo].y + (pts[hi].y - pts[lo].y) * f };
}

// Progress along the route over time: zero speed at both ends, with darts
// (short bursts) and drifts (slow patches) at the star's own moments.
function speedProfile(darts) {
  const bursts = Array.from({ length: darts }, (_, i) => ({
    mu: (i + 1) / (darts + 1) + rand(-0.06, 0.06),
    amp: rand(1.1, 2.2),
    w: rand(0.025, 0.045),
  }));
  const drifts = Array.from({ length: darts - 1 }, (_, i) => ({
    mu: (i + 1.5) / (darts + 1) + rand(-0.04, 0.04),
    w: rand(0.03, 0.05),
  }));
  const N = 400;
  const S = [0];
  for (let k = 1; k <= N; k += 1) {
    const u = k / N;
    let v = Math.pow(Math.sin(Math.PI * u), 1.4);
    let boost = 1;
    bursts.forEach((b) => {
      boost += b.amp * gauss(u, b.mu, b.w);
    });
    drifts.forEach((d) => {
      boost *= 1 - 0.55 * gauss(u, d.mu, d.w);
    });
    v *= boost;
    S.push(S[k - 1] + v);
  }
  const total = S[N];
  return (u) => {
    const x = clamp(u, 0, 1) * N;
    const i = Math.min(N - 1, Math.floor(x));
    return (S[i] + (S[i + 1] - S[i]) * (x - i)) / total;
  };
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
  const hx = quad0.w / 2;
  const hy = quad0.h / 2;

  const runs = stars.map((el, i) => {
    const me = PERSONAS[i % PERSONAS.length];
    const inner = el.firstElementChild;
    let float = { x: 0, y: 0 };
    const m = inner ? getComputedStyle(inner).transform : 'none';
    if (m && m.startsWith('matrix(')) {
      const v = m.slice(7, -1).split(',').map(Number);
      float = { x: v[4], y: v[5] };
    }
    const size = el.offsetWidth;
    const layoutCenter = { x: el.offsetLeft + size / 2, y: el.offsetTop + size / 2 };
    // The route starts and ends at the star's resting spot; its paused idle
    // float rides along inside, so lift-off and landing line up exactly.
    const home = { ...layoutCenter };

    // Waypoints relative to the phrase's center, so the whole route follows
    // the phrase if the hero drifts with scroll. Home stays put.
    const pad = Math.min(hy * 0.9, 36);
    // Distance out from the word's edge is added, not multiplied, so a wide
    // phrase doesn't fling the stars across the screen.
    const ell = (angle, out) => ({ x: Math.cos(angle) * (hx + pad * out), y: Math.sin(angle) * (hy + pad * out * 1.1) });
    const homeAngle = Math.atan2((home.y - quad0.cy) / (hy + pad), (home.x - quad0.cx) / (hx + pad));
    const sweep = TAU * me.turns * me.dir;
    const count = Math.round(5 + me.turns * 4);
    const rel = [];
    for (let k = 0; k <= count; k += 1) {
      const f = k / count;
      const angle = homeAngle + me.dir * 0.35 + sweep * f + rand(-0.12, 0.12);
      // Wander in and out: near the word, then out wide, never the same twice.
      const out = k % 2 ? rand(me.reach[0], me.reach[0] + 0.3) : rand(me.reach[1] - 0.5, me.reach[1]);
      rel.push(ell(angle, out));
    }
    const curls = Array.from({ length: me.curls }, (_, k) => ({
      mu: (k + 1) / (me.curls + 1) + rand(-0.07, 0.07),
      w: rand(0.05, 0.08),
      r: me.curlR * (hy + pad) * rand(0.8, 1.2),
      spin: rand(2.2, 3.2) * me.dir * (Math.random() < 0.3 ? -1 : 1),
      phase: rand(0, TAU),
    }));

    return {
      el,
      me,
      size,
      float,
      layoutCenter,
      home,
      rel,
      curls,
      progress: speedProfile(me.darts),
      trip: me.trip * rand(0.95, 1.05),
      delay: me.delay,
      trail: [],
      glints: [],
      rot: 0,
      last: null,
      behind: false,
      done: false,
    };
  });

  const clearStar = (r) => {
    r.el.style.transform = '';
    r.el.style.clipPath = '';
    r.el.style.zIndex = '';
  };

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

  // A trail is one tapered ribbon per stretch (filled once, so overlaps never
  // brighten into beads): a soft wide glow, then a bright thin core.
  const ribbon = (pts, widthAt) => {
    const left = [];
    const right = [];
    for (let k = 0; k < pts.length; k += 1) {
      const a = pts[Math.max(0, k - 1)];
      const b = pts[Math.min(pts.length - 1, k + 1)];
      const n = { x: -(b.y - a.y), y: b.x - a.x };
      const l = Math.hypot(n.x, n.y) || 1;
      const w = widthAt(k) / 2;
      left.push({ x: pts[k].x + (n.x / l) * w, y: pts[k].y + (n.y / l) * w });
      right.push({ x: pts[k].x - (n.x / l) * w, y: pts[k].y - (n.y / l) * w });
    }
    ctx.beginPath();
    ctx.moveTo(left[0].x * dpr, left[0].y * dpr);
    left.forEach((q) => ctx.lineTo(q.x * dpr, q.y * dpr));
    for (let k = right.length - 1; k >= 0; k -= 1) ctx.lineTo(right[k].x * dpr, right[k].y * dpr);
    ctx.closePath();
    ctx.fill();
  };

  const drawTrail = (r, now, behind) => {
    // Split into stretches on the same side of the word.
    const runsOf = [];
    let cur = [];
    r.trail.forEach((q) => {
      if (q.behind === behind) cur.push(q);
      else if (cur.length) {
        runsOf.push(cur);
        cur = [];
      }
    });
    if (cur.length) runsOf.push(cur);
    runsOf.forEach((pts) => {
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
      ctx.fillStyle = grad(0.16, '150, 230, 255');
      ribbon(pts, (k) => r.size * 0.55 * pts[k].scale * life(pts[k]));
      ctx.fillStyle = grad(0.85, '245, 255, 252');
      ribbon(pts, (k) => r.size * 0.16 * pts[k].scale * life(pts[k]));
    });
  };

  const drawGlints = (r, now, behind) => {
    r.glints.forEach((g) => {
      if (g.behind !== behind) return;
      const k = (now - g.t) / GLINT_MS;
      if (k >= 1) return;
      const x = g.x + Math.sin(k * 5 + g.phase) * g.sway;
      const y = g.y + k * g.fall;
      const a = (1 - k) * (k < 0.15 ? k / 0.15 : 1);
      const s = g.size * dpr;
      ctx.fillStyle = `rgba(225, 250, 255, ${0.85 * a})`;
      ctx.beginPath();
      // A tiny four-point glint.
      ctx.moveTo(x * dpr, y * dpr - s);
      ctx.quadraticCurveTo(x * dpr, y * dpr, x * dpr + s, y * dpr);
      ctx.quadraticCurveTo(x * dpr, y * dpr, x * dpr, y * dpr + s);
      ctx.quadraticCurveTo(x * dpr, y * dpr, x * dpr - s, y * dpr);
      ctx.quadraticCurveTo(x * dpr, y * dpr, x * dpr, y * dpr - s);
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
    ctx.lineCap = 'round';
    let busy = false;

    for (const r of runs) {
      const u = (now - start - r.delay) / r.trip;
      if (u >= 1 && !r.done) {
        r.done = true;
        clearStar(r);
      } else if (u > 0 && u < 1) {
        // Route: home, the wandering loop around the phrase, home.
        const pts = spline([r.home, ...r.rel.map((q) => ({ x: quad.cx + q.x, y: quad.cy + q.y })), r.home]);
        const lens = lengthTable(pts);
        const s = r.progress(u);
        const base = sampleAt(pts, lens, s * lens[lens.length - 1]);
        // Loops layered on top, each fading in and out so it never jerks.
        let cxo = 0;
        let cyo = 0;
        let curlSpin = 0;
        r.curls.forEach((c) => {
          const env = gauss(u, c.mu, c.w) * smoothstep(0, 0.12, u) * (1 - smoothstep(0.88, 1, u));
          const ang = c.phase + (c.spin * TAU * (u - c.mu)) / (c.w * 4);
          cxo += Math.cos(ang) * c.r * env;
          cyo += Math.sin(ang) * c.r * env;
          curlSpin += env * c.spin * 40;
        });
        const p = { x: base.x + cxo, y: base.y + cyo };

        const grow = smoothstep(0, 0.14, u) * (1 - smoothstep(0.86, 1, u));
        const depth = clamp((p.y - quad.cy) / (hy * 2.2), -1, 1);
        const scale = 1 + (r.me.grow - 1) * grow + 0.18 * depth * grow;
        if (r.last) {
          const vx = (p.x - r.last.x) / Math.max(1, now - r.last.t);
          const bank = clamp(vx * 16, -26, 26);
          r.rot += (bank - r.rot) * 0.2;
        }
        r.last = { x: p.x, y: p.y, t: now };
        const rotDeg = r.rot + curlSpin;
        // Where the star actually shows: the route point plus its paused float,
        // turned and scaled with it.
        const ra = (rotDeg * Math.PI) / 180;
        const pv = {
          x: p.x + (r.float.x * Math.cos(ra) - r.float.y * Math.sin(ra)) * scale,
          y: p.y + (r.float.x * Math.sin(ra) + r.float.y * Math.cos(ra)) * scale,
        };

        // Only change sides when clear of the word, so it never pops.
        if (!overQuad(quad, pv, (r.size * scale) / 2)) r.behind = depth < 0;

        r.el.style.zIndex = '2';
        r.el.style.transform = `translate3d(${(p.x - r.layoutCenter.x).toFixed(2)}px, ${(p.y - r.layoutCenter.y).toFixed(2)}px, 0) rotate(${rotDeg.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
        r.el.style.clipPath = r.behind ? cutOut(r, p, rotDeg, scale, quad) : '';

        r.trail.push({ x: pv.x, y: pv.y, t: now, behind: r.behind, scale });
        // Shed a few glints that drift down, more when it is moving fast.
        const speed = r.trail.length > 1 ? Math.hypot(pv.x - r.trail[r.trail.length - 2].x, pv.y - r.trail[r.trail.length - 2].y) : 0;
        if (grow > 0.3 && Math.random() < Math.min(0.5, speed / 40)) {
          r.glints.push({ x: pv.x + rand(-4, 4), y: pv.y + rand(-4, 4), t: now, size: rand(1.6, 3.4), fall: rand(14, 34), sway: rand(2, 6), phase: rand(0, TAU), behind: r.behind });
        }
      }
      r.trail = r.trail.filter((q) => now - q.t < TRAIL_MS);
      r.glints = r.glints.filter((g) => now - g.t < GLINT_MS);
      if (u < 1 || r.trail.length || r.glints.length) busy = true;
    }

    // Front pieces as they are; behind pieces with the word cut out.
    runs.forEach((r) => {
      drawTrail(r, now, false);
      drawGlints(r, now, false);
    });
    withBehindClip(quad, () =>
      runs.forEach((r) => {
        drawTrail(r, now, true);
        drawGlints(r, now, true);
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
