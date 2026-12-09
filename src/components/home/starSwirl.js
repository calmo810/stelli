// The hero's star moment: "the constellation".
//
// When the hero asks (a phrase finishes typing), all three chrome stars lift
// off their spots one after another and fly into tilted orbits around the
// highlighted phrase, each on its own ring, like moons seen in perspective.
// They pass behind the phrase over the top and in front of it underneath.
// Once all three are in orbit, glowing lines join them into a constellation
// that turns with them. At the peak the phrase flashes: a shockwave ring, a
// burst of lime and ice-blue stardust, and a shimmer across the highlight.
// Then each star glides back to exactly where it started.
//
// What keeps it feeling alive rather than mechanical:
// - Speed that breathes (soft take-off, a swell, a soft landing).
// - Rings that aren't perfect ellipses: the radius drifts and each is tilted.
// - Hundreds of small particles that keep a bit of the star's momentum, slow
//   with drag, ride a swirling breeze, sink like snow, twinkle, and fade.
// - Tapered comet ribbons behind each star.
// - No snaps: each route starts and ends at its star's resting spot, and each
//   star makes exactly one full turn so it lands upright.
//
// The hero asks for it with a window event carrying the phrase element:
//   window.dispatchEvent(new CustomEvent(STAR_SWIRL_EVENT, { detail: { target } }))
export const STAR_SWIRL_EVENT = 'stelli:star-swirl';

const TAU = Math.PI * 2;
const TRIP_MS = 4300;
const STAGGER_MS = 240;
const RIBBON_MS = 520;
const BURST_AT = 0.52;
const SHIMMER_AT = [0.5, 0.8];
const MAX_MOTES = 900;

// Each star's own ring: size relative to the phrase, tilt, and launch delay.
const RINGS = [
  { scale: 1, tilt: -0.1, delay: 0 },
  { scale: 1.22, tilt: 0.28, delay: STAGGER_MS },
  { scale: 0.86, tilt: -0.34, delay: STAGGER_MS * 2 },
];

// How long until the last star is home again (the hero holds the phrase that long).
export const SWIRL_TRIP_MS = TRIP_MS + STAGGER_MS * (RINGS.length - 1);

const LIME = '200, 255, 60';
const ICE = '150, 225, 255';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smoothstep = (a, b, t) => {
  const x = clamp((t - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};
const rand = (a, b) => a + Math.random() * (b - a);
const unit = (x, y) => {
  const l = Math.hypot(x, y) || 1;
  return { x: x / l, y: y / l };
};

const progress = (u) => {
  const base = -(Math.cos(Math.PI * u) - 1) / 2;
  return base + 0.035 * Math.sin(TAU * u * 1.5) * Math.sin(Math.PI * u);
};

function bezier(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return { x: a * p0.x + b * p1.x + c * p2.x + d * p3.x, y: a * p0.y + b * p1.y + c * p2.y + d * p3.y };
}

// Translation part of a computed transform, or zero.
function translationOf(el) {
  if (!el) return { x: 0, y: 0 };
  const m = getComputedStyle(el).transform;
  if (m && m.startsWith('matrix(')) {
    const v = m.slice(7, -1).split(',').map(Number);
    return { x: v[4] || 0, y: v[5] || 0 };
  }
  if (m && m.startsWith('matrix3d(')) {
    const v = m.slice(9, -1).split(',').map(Number);
    return { x: v[12] || 0, y: v[13] || 0 };
  }
  return { x: 0, y: 0 };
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

function overQuad(quad, p, margin) {
  const dx = p.x - quad.cx;
  const dy = p.y - quad.cy;
  const cos = Math.cos(-quad.angle);
  const sin = Math.sin(-quad.angle);
  const lx = dx * cos - dy * sin;
  const ly = dx * sin + dy * cos;
  return Math.abs(lx) < quad.w / 2 + margin && Math.abs(ly) < quad.h / 2 + margin;
}

// Pre-rendered sprites: soft round motes (ice and lime) and a crisp glint.
export function makeSprites(dpr) {
  const mote = (inner, outer) => {
    const c = document.createElement('canvas');
    const s = Math.round(32 * dpr);
    c.width = s;
    c.height = s;
    const m = c.getContext('2d');
    const g = m.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.18, `rgba(${inner},0.9)`);
    g.addColorStop(0.45, `rgba(${outer},0.3)`);
    g.addColorStop(1, `rgba(${outer},0)`);
    m.fillStyle = g;
    m.fillRect(0, 0, s, s);
    return c;
  };
  const glint = document.createElement('canvas');
  const gs = Math.round(48 * dpr);
  glint.width = gs;
  glint.height = gs;
  const c = glint.getContext('2d');
  const h = gs / 2;
  const halo = c.createRadialGradient(h, h, 0, h, h, h * 0.55);
  halo.addColorStop(0, 'rgba(220,245,255,0.55)');
  halo.addColorStop(1, 'rgba(160,220,255,0)');
  c.fillStyle = halo;
  c.fillRect(0, 0, gs, gs);
  c.fillStyle = 'rgba(255,255,255,0.95)';
  c.beginPath();
  c.moveTo(h, 0);
  c.quadraticCurveTo(h, h, gs, h);
  c.quadraticCurveTo(h, h, h, gs);
  c.quadraticCurveTo(h, h, 0, h);
  c.quadraticCurveTo(h, h, h, 0);
  c.fill();
  return { ice: mote('235,250,255', '120,200,255'), lime: mote('240,255,200', '190,255,60'), glint };
}

/**
 * @param {{ layer: HTMLElement, stars: HTMLElement[], target: HTMLElement }} opts
 * @returns {() => void} finish, which puts every star back at once
 */
export function runStarSwirl({ layer, stars, target }) {
  if (!stars.length) return () => {};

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
  const sprites = makeSprites(dpr);

  const quad0 = highlightQuad(target, layer.getBoundingClientRect());
  const em = parseFloat(getComputedStyle(target).fontSize) || 48;

  // One flyer per star, each with its own ring.
  const flyers = stars.slice(0, RINGS.length).map((el, i) => {
    const ring = RINGS[i];
    // Its paused idle offset (float + cursor drift), so lift-off and landing line up.
    const a = translationOf(el.querySelector('.star-parallax'));
    const b = translationOf(el.querySelector('.chrome-star'));
    const float = { x: a.x + b.x, y: a.y + b.y };
    const size = el.offsetWidth;
    const home = { x: el.offsetLeft + size / 2, y: el.offsetTop + size / 2 };
    const rx = (quad0.w / 2 + em * 0.55) * ring.scale;
    const ry = (quad0.h / 2 + em * 0.5) * ring.scale;
    const phase = rand(0, TAU);
    const drift = (t) => 1 + 0.07 * Math.sin(t * 0.8 + phase) + 0.05 * Math.sin(t * 1.9 + phase * 2);
    const cosT = Math.cos(ring.tilt);
    const sinT = Math.sin(ring.tilt);
    // Ring point in layer space for a centre, and its unrotated local y (for depth).
    const local = (t) => ({ x: Math.cos(t) * rx * drift(t), y: Math.sin(t) * ry * drift(t) });
    const E = (cx, cy, t) => {
      const l = local(t);
      return { x: cx + l.x * cosT - l.y * sinT, y: cy + l.x * sinT + l.y * cosT };
    };
    // Angle on the ring closest to home, in the ring's own frame.
    const hx = home.x - quad0.cx;
    const hy = home.y - quad0.cy;
    const homeAngle = Math.atan2((-hx * sinT + hy * cosT) / ry, (hx * cosT + hy * sinT) / rx);
    const theta0 = homeAngle + 0.7;
    const exitBase = homeAngle - 0.55;
    const theta1 = exitBase + TAU * Math.max(1, Math.round((theta0 + TAU - exitBase) / TAU));
    return {
      el,
      ring,
      float,
      size,
      home,
      rx,
      ry,
      E,
      local,
      theta0,
      theta1,
      rot: 0,
      last: null,
      behind: false,
      landed: false,
      emitCarry: 0,
      trail: [],
      pos: null,
      env: 0,
      tint: i === 1 ? 'lime' : 'ice',
    };
  });

  const buildPath = (f, cx, cy) => {
    const T = (t) => {
      const a = f.E(cx, cy, t - 0.01);
      const b = f.E(cx, cy, t + 0.01);
      return unit(b.x - a.x, b.y - a.y);
    };
    const pts = [];
    const a3 = f.E(cx, cy, f.theta0);
    const ta = T(f.theta0);
    const dIn = Math.hypot(a3.x - f.home.x, a3.y - f.home.y);
    const a2 = { x: a3.x - ta.x * dIn * 0.55, y: a3.y - ta.y * dIn * 0.55 };
    const a1 = { x: f.home.x + (a2.x - f.home.x) * 0.2, y: f.home.y - dIn * 0.4 };
    for (let k = 0; k < 60; k += 1) pts.push(bezier(f.home, a1, a2, a3, k / 60));
    const steps = Math.ceil(((f.theta1 - f.theta0) / TAU) * 160);
    for (let k = 0; k < steps; k += 1) pts.push(f.E(cx, cy, f.theta0 + ((f.theta1 - f.theta0) * k) / steps));
    const b0 = f.E(cx, cy, f.theta1);
    const tb = T(f.theta1);
    const dOut = Math.hypot(b0.x - f.home.x, b0.y - f.home.y);
    const b1 = { x: b0.x + tb.x * dOut * 0.55, y: b0.y + tb.y * dOut * 0.55 };
    const b2 = { x: f.home.x + (b1.x - f.home.x) * 0.15, y: f.home.y - dOut * 0.18 };
    for (let k = 0; k <= 60; k += 1) pts.push(bezier(b0, b1, b2, f.home, k / 60));
    const lens = [0];
    for (let k = 1; k < pts.length; k += 1) lens.push(lens[k - 1] + Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y));
    return { pts, lens, total: lens[lens.length - 1] };
  };

  const at = (path, s) => {
    const d = clamp(s, 0, 1) * path.total;
    let lo = 0;
    let hi = path.lens.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (path.lens[mid] < d) lo = mid;
      else hi = mid;
    }
    const k = (d - path.lens[lo]) / (path.lens[hi] - path.lens[lo] || 1);
    const a = path.pts[lo];
    const b = path.pts[hi];
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
  };

  // Clip the star where it passes behind the phrase.
  const cutOut = (f, p, rotDeg, scale, quad) => {
    const a = (-rotDeg * Math.PI) / 180;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const loc = (q) => {
      const ux = (q.x - p.x) / scale;
      const uy = (q.y - p.y) / scale;
      return `${(ux * cos - uy * sin + f.size / 2).toFixed(1)} ${(ux * sin + uy * cos + f.size / 2).toFixed(1)}`;
    };
    const [q1, q2, q3, q4] = quad.pts;
    return `path(evenodd, "M -3000 -3000 H 3000 V 3000 H -3000 Z M ${loc(q1)} L ${loc(q2)} L ${loc(q3)} L ${loc(q4)} Z")`;
  };

  const quadPath = (quad) => {
    const [q1, ...rest] = quad.pts;
    ctx.moveTo(q1.x * dpr, q1.y * dpr);
    rest.forEach((q) => ctx.lineTo(q.x * dpr, q.y * dpr));
    ctx.closePath();
  };

  const withBehindClip = (quad, fn) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, canvas.width, canvas.height);
    quadPath(quad);
    ctx.clip('evenodd');
    fn();
    ctx.restore();
  };

  const ribbon = (pts, widthAt) => {
    if (pts.length < 3) return;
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
    for (let k = 1; k < left.length; k += 1) ctx.lineTo(left[k].x * dpr, left[k].y * dpr);
    for (let k = right.length - 1; k >= 0; k -= 1) ctx.lineTo(right[k].x * dpr, right[k].y * dpr);
    ctx.closePath();
    ctx.fill();
  };

  const motes = [];
  const rings = [];
  let burstDone = false;

  const drawRibbon = (f, now, side) => {
    const stretch = f.trail.filter((q) => q.behind === side);
    if (stretch.length < 3) return;
    const n = stretch.length;
    const shape = (k) => {
      const t = k / (n - 1);
      const life = Math.max(0, 1 - (now - stretch[k].t) / RIBBON_MS);
      return Math.sin(Math.PI * Math.pow(t, 0.7)) * life * stretch[k].scale;
    };
    const tail = stretch[0];
    const head = stretch[n - 1];
    const fill = (rgb, alpha) => {
      const g = ctx.createLinearGradient(tail.x * dpr, tail.y * dpr, head.x * dpr, head.y * dpr);
      g.addColorStop(0, `rgba(${rgb}, 0)`);
      g.addColorStop(0.6, `rgba(${rgb}, ${alpha * 0.7})`);
      g.addColorStop(1, `rgba(${rgb}, ${alpha})`);
      return g;
    };
    const outer = f.tint === 'lime' ? LIME : '90, 170, 255';
    ctx.fillStyle = fill(outer, 0.14);
    ribbon(stretch, (k) => f.size * 1.1 * shape(k));
    ctx.fillStyle = fill(f.tint === 'lime' ? LIME : ICE, 0.26);
    ribbon(stretch, (k) => f.size * 0.5 * shape(k));
    ctx.fillStyle = fill('245, 252, 255', 0.7);
    ribbon(stretch, (k) => f.size * 0.12 * shape(k));
  };

  const drawMotes = (now, side) => {
    for (const p of motes) {
      if (p.behind !== side) continue;
      const k = (now - p.born) / p.life;
      if (k >= 1) continue;
      const fade = smoothstep(0, 0.06, k) * (1 - smoothstep(0.55, 1, k));
      const tw = p.glint ? 0.55 + 0.45 * Math.sin(now / p.twRate + p.phase) : 0.8 + 0.2 * Math.sin(now / p.twRate + p.phase);
      ctx.globalAlpha = clamp(fade * tw * p.bright, 0, 1);
      const s = p.size * dpr * (p.glint ? 1 : 1 - 0.35 * k);
      const img = p.glint ? sprites.glint : sprites[p.tint];
      ctx.drawImage(img, p.x * dpr - s, p.y * dpr - s, s * 2, s * 2);
    }
    ctx.globalAlpha = 1;
  };

  // Lines joining the three stars while they're all in orbit.
  const drawConstellation = () => {
    const live = flyers.filter((f) => f.pos && f.env > 0.05);
    if (live.length < 3) return;
    const alpha = Math.min(...live.map((f) => f.env));
    if (alpha <= 0.02) return;
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < live.length; i += 1) {
      const a = live[i].pos;
      const b = live[(i + 1) % live.length].pos;
      const g = ctx.createLinearGradient(a.x * dpr, a.y * dpr, b.x * dpr, b.y * dpr);
      g.addColorStop(0, `rgba(235, 250, 255, ${0.55 * alpha})`);
      g.addColorStop(0.5, `rgba(${LIME}, ${0.35 * alpha})`);
      g.addColorStop(1, `rgba(235, 250, 255, ${0.55 * alpha})`);
      ctx.strokeStyle = g;
      ctx.lineWidth = 4 * dpr;
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.moveTo(a.x * dpr, a.y * dpr);
      ctx.lineTo(b.x * dpr, b.y * dpr);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1.1 * dpr;
      ctx.setLineDash([2 * dpr, 5 * dpr]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  };

  // The peak: shockwave rings and a burst of stardust off the phrase.
  const burst = (quad, now) => {
    rings.push({ born: now, life: 900, cx: quad.cx, cy: quad.cy, w: quad.w, h: quad.h, angle: quad.angle, rgb: LIME });
    rings.push({ born: now + 120, life: 1100, cx: quad.cx, cy: quad.cy, w: quad.w, h: quad.h, angle: quad.angle, rgb: ICE });
    const count = Math.min(220, MAX_MOTES - motes.length);
    for (let i = 0; i < count; i += 1) {
      const a = rand(0, TAU);
      // Start on the highlight's edge, fly outward.
      const ex = Math.cos(a) * (quad.w / 2) * rand(0.6, 1.05);
      const ey = Math.sin(a) * (quad.h / 2) * rand(0.6, 1.1);
      const cos = Math.cos(quad.angle);
      const sin = Math.sin(quad.angle);
      const sp = rand(60, 340);
      const glint = Math.random() < 0.12;
      motes.push({
        x: quad.cx + ex * cos - ey * sin,
        y: quad.cy + ex * sin + ey * cos,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp * 0.75 - rand(10, 60),
        born: now,
        life: glint ? rand(1200, 2000) : rand(700, 1600),
        size: glint ? rand(4, 8) : rand(1.2, 3.6),
        bright: glint ? 1 : rand(0.5, 1),
        glint,
        tint: Math.random() < 0.55 ? 'lime' : 'ice',
        twRate: rand(60, 150),
        phase: rand(0, TAU),
        behind: false,
      });
    }
  };

  const drawRings = (now) => {
    for (const r of rings) {
      const k = (now - r.born) / r.life;
      if (k <= 0 || k >= 1) continue;
      const e = 1 - Math.pow(1 - k, 3);
      ctx.save();
      ctx.translate(r.cx * dpr, r.cy * dpr);
      ctx.rotate(r.angle);
      ctx.beginPath();
      ctx.ellipse(0, 0, (r.w / 2 + 10 + e * r.w * 0.45) * dpr, (r.h / 2 + 6 + e * r.h * 1.4) * dpr, 0, 0, TAU);
      ctx.strokeStyle = `rgba(${r.rgb}, ${0.55 * (1 - k)})`;
      ctx.lineWidth = (3 - 2 * k) * dpr;
      ctx.stroke();
      ctx.restore();
    }
  };

  const breeze = (x, y, t) => ({
    x: Math.sin(y * 0.018 + t * 0.0009) * 9 + Math.sin(y * 0.041 - t * 0.0013) * 4,
    y: Math.cos(x * 0.016 - t * 0.0011) * 6 + Math.cos(x * 0.037 + t * 0.0007) * 3,
  });

  const drawShimmer = (u, quad) => {
    const k = (u - SHIMMER_AT[0]) / (SHIMMER_AT[1] - SHIMMER_AT[0]);
    if (k <= 0 || k >= 1) return;
    const e = k * k * (3 - 2 * k);
    ctx.save();
    ctx.beginPath();
    quadPath(quad);
    ctx.clip();
    const x = quad.cx - quad.w * 0.7 + quad.w * 1.4 * e;
    const band = quad.w * 0.18;
    const g = ctx.createLinearGradient((x - band) * dpr, 0, (x + band) * dpr, 0);
    const a = 0.42 * Math.sin(Math.PI * k);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, `rgba(255,255,240,${a})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  };

  const clearStar = (el) => {
    el.style.transform = '';
    el.style.clipPath = '';
    el.style.zIndex = '';
  };

  const start = performance.now();
  let prevNow = start;
  let frame = 0;

  const stepFlyer = (f, now, dt, quad) => {
    const u = (now - start - f.ring.delay) / TRIP_MS;
    if (u <= 0) return;
    if (u >= 1) {
      if (!f.landed) {
        f.landed = true;
        f.pos = null;
        f.env = 0;
        clearStar(f.el);
        f.el.classList.remove('is-swirling');
        f.el.classList.add('is-landing');
        setTimeout(() => f.el.classList.remove('is-landing'), 700);
      }
      return;
    }
    const path = buildPath(f, quad.cx, quad.cy);
    const p = at(path, progress(u));
    const env = smoothstep(0, 0.18, u) * (1 - smoothstep(0.82, 1, u));
    f.env = env;
    // Depth from the ring's own frame: nearer (bigger) below, farther above.
    const dx = p.x - quad.cx;
    const dy = p.y - quad.cy;
    const ly = -dx * Math.sin(f.ring.tilt) + dy * Math.cos(f.ring.tilt);
    const depth = clamp(ly / f.ry, -1, 1);
    const grow = layer.clientWidth < 640 ? 0.25 : 0.6;
    const scale = 1 + grow * env + 0.25 * depth * env;
    let vx = 0;
    let vy = 0;
    if (f.last) {
      const ms = Math.max(1, now - f.last.t);
      vx = (p.x - f.last.x) / ms;
      vy = (p.y - f.last.y) / ms;
      f.rot += (clamp(vx * 10, -16, 16) - f.rot) * Math.min(1, dt * 6);
    }
    f.last = { x: p.x, y: p.y, t: now };
    const rotDeg = f.rot * env + 360 * progress(u);
    const ra = (rotDeg * Math.PI) / 180;
    const pv = {
      x: p.x + (f.float.x * Math.cos(ra) - f.float.y * Math.sin(ra)) * scale,
      y: p.y + (f.float.x * Math.sin(ra) + f.float.y * Math.cos(ra)) * scale,
    };
    if (!overQuad(quad, pv, (f.size * scale) / 2)) f.behind = depth < 0;
    f.pos = pv;

    f.el.style.zIndex = '2';
    f.el.style.transform = `translate3d(${(p.x - f.home.x).toFixed(2)}px, ${(p.y - f.home.y).toFixed(2)}px, 0) rotate(${rotDeg.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
    f.el.style.clipPath = f.behind ? cutOut(f, p, rotDeg, scale, quad) : '';

    f.trail.push({ x: pv.x, y: pv.y, t: now, behind: f.behind, scale });

    const speed = Math.hypot(vx, vy) * 1000;
    f.emitCarry += (36 + speed * 0.5) * dt * env;
    while (f.emitCarry >= 1 && motes.length < MAX_MOTES) {
      f.emitCarry -= 1;
      const glint = Math.random() < 0.09;
      const spread = rand(0, TAU);
      const kick = rand(4, 26);
      motes.push({
        x: pv.x + rand(-3, 3) * scale,
        y: pv.y + rand(-3, 3) * scale,
        vx: vx * 1000 * rand(0.05, 0.22) + Math.cos(spread) * kick,
        vy: vy * 1000 * rand(0.05, 0.22) + Math.sin(spread) * kick,
        born: now,
        life: glint ? rand(1300, 2200) : rand(700, 1900),
        size: glint ? rand(4, 7.5) : rand(1.1, 3.4),
        bright: glint ? 1 : rand(0.45, 1),
        glint,
        tint: Math.random() < 0.3 ? 'lime' : f.tint,
        twRate: rand(70, 160),
        phase: rand(0, TAU),
        behind: f.behind,
      });
    }
    if (f.emitCarry >= 1) f.emitCarry = 0;
  };

  const tick = (now) => {
    const dt = Math.min(48, now - prevNow) / 1000;
    prevNow = now;
    const quad = highlightQuad(target, layer.getBoundingClientRect());
    if (canvas.width !== Math.round(layer.clientWidth * dpr)) sizeCanvas();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'lighter';

    const u = (now - start) / TRIP_MS;
    flyers.forEach((f) => stepFlyer(f, now, dt, quad));
    if (!burstDone && u >= BURST_AT) {
      burstDone = true;
      burst(quad, now);
      target.classList.add('is-star-flash');
      setTimeout(() => target.classList.remove('is-star-flash'), 650);
    }

    for (const m of motes) {
      const b = breeze(m.x, m.y, now);
      const drag = Math.pow(0.12, dt);
      m.vx = m.vx * drag + b.x * dt * 6;
      m.vy = m.vy * drag + (b.y + 14) * dt * 6;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
    }
    for (let i = motes.length - 1; i >= 0; i -= 1) if (now - motes[i].born > motes[i].life) motes.splice(i, 1);
    for (let i = rings.length - 1; i >= 0; i -= 1) if (now - rings[i].born > rings[i].life) rings.splice(i, 1);
    flyers.forEach((f) => {
      while (f.trail.length && now - f.trail[0].t > RIBBON_MS) f.trail.shift();
    });

    drawConstellation();
    flyers.forEach((f) => drawRibbon(f, now, false));
    drawMotes(now, false);
    drawRings(now);
    withBehindClip(quad, () => {
      flyers.forEach((f) => drawRibbon(f, now, true));
      drawMotes(now, true);
    });
    drawShimmer(u, quad);

    const busy = flyers.some((f) => !f.landed || f.trail.length) || motes.length || rings.length;
    if (busy) frame = requestAnimationFrame(tick);
    else finish();
  };

  let finished = false;
  function finish() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(frame);
    flyers.forEach((f) => {
      clearStar(f.el);
      f.el.classList.remove('is-swirling');
    });
    target.classList.remove('is-star-flash');
    canvas.remove();
  }

  flyers.forEach((f) => f.el.classList.add('is-swirling'));
  frame = requestAnimationFrame(tick);
  return finish;
}
