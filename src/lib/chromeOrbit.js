/**
 * The chrome-star orbit: the big Stelli star hangs in the dark, and the two
 * smaller chrome stars travel around it on tilted rings of fine silver dust,
 * like a small astrolabe. Plain canvas, no library.
 *
 * Layers, back to front: a back canvas (everything behind the big star), the
 * big star itself (a DOM ChromeStar, so it keeps the light sweep it has
 * everywhere else on the site), and a front canvas (everything in front of
 * it). Each frame, every speck, hairline and star goes on the canvas that
 * matches its depth. A ring only crosses from back to front at its widest
 * point, well clear of the big star, so nothing ever pops through it.
 *
 * What keeps it from feeling mechanical:
 * - Real orbits. Each ring is a slightly eccentric Kepler orbit, so a star
 *   speeds up as it swings close and slows as it drifts out, and dust on
 *   wider paths moves slower than dust on tighter ones, so it shears into
 *   soft streams instead of turning like a rigid wheel.
 * - Nothing repeats. The periods don't divide into each other and every ring
 *   precesses very slowly, so the exact picture never comes back.
 * - Depth. A true perspective projection: things in front are larger,
 *   brighter and crisp; things behind are smaller, dimmer and slightly out of
 *   focus, like a lens with shallow depth of field.
 * - Light. One fixed light, front left. A band of reflection slides across
 *   each orbiting star as it passes in front, a glowing ribbon trails behind
 *   it, and now and then a speck of dust catches the light and flares into a
 *   tiny four-point sparkle.
 * - Continuous motion only. Every sway, float and tilt is a sum of slow sine
 *   waves at unrelated rates, so nothing ever stops, ticks or reverses on a
 *   beat. The big star's float and tilt are driven from here for the same
 *   reason, instead of by CSS keyframes, which ease to a stop at each key.
 * - Calm arrival and response. It settles into orbit when it first scrolls
 *   into view (a quick spin that eases out over a couple of seconds, never a
 *   jump), and the rings lean gently toward the pointer on a soft spring.
 *
 * Frame-rate independent (it runs on elapsed time, so 60 and 120 Hz screens
 * look the same). Pauses off screen and in background tabs. For reduced
 * motion it draws one still frame and stops.
 */

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// A small seeded random, so the dust lands the same way on every visit.
function seeded(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Silver and ice for most of the dust, with the odd fleck of brand lime and cyan.
const DUST_COLORS = [
  { rgb: [236, 242, 255], weight: 0.56 },
  { rgb: [196, 230, 255], weight: 0.26 },
  { rgb: [207, 247, 90], weight: 0.1 },
  { rgb: [113, 228, 244], weight: 0.08 },
];

// Rings in units of S (half the visual's size). Periods are in seconds and
// chosen so they never line up the same way twice.
const RINGS = [
  { key: 'inner', a: 0.66, e: 0.12, inc: 72, roll: -16, omega: 40, period: 31, precess: 420, star: 'medium', starSize: 0.22, dust: 520, trail: 300, mist: 70, glints: 14, spread: 0.045, tint: 2 },
  { key: 'outer', a: 1.02, e: 0.08, inc: 67, roll: 10, omega: 200, period: 53, precess: -610, star: 'small', starSize: 0.16, dust: 700, trail: 240, mist: 90, glints: 16, spread: 0.04, tint: 3 },
  { key: 'halo', a: 1.36, e: 0.05, inc: 76, roll: -5, omega: 110, period: 97, precess: 900, star: null, dust: 380, trail: 0, mist: 60, glints: 8, spread: 0.07, tint: 3 },
];

// Cut at 720px from brand/Stelli-chrome-stars-4x.png, so they stay sharp at
// this size on high-density screens.
export const ORBIT_STAR_IMAGES = {
  large: '/stars/hd/chrome-star-large.webp',
  medium: '/stars/hd/chrome-star-medium.webp',
  small: '/stars/hd/chrome-star-small.webp',
};

// The light comes from the front left: a star is lit most when it is in
// front and toward the left of the big star.
const LIGHT = { x: -0.55, z: 0.84 };

// Solve Kepler's equation for the eccentric anomaly.
function kepler(M, e) {
  let E = M + e * Math.sin(M);
  for (let k = 0; k < 4; k += 1) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  return E;
}

function makeCanvas(size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

// A soft round speck: white-hot center, colored falloff.
function makeSprite(rgb) {
  const size = 64;
  const c = makeCanvas(size);
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  const [r, gg, b] = rgb;
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.16, `rgba(${r},${gg},${b},0.95)`);
  grad.addColorStop(0.42, `rgba(${r},${gg},${b},0.28)`);
  grad.addColorStop(1, `rgba(${r},${gg},${b},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

// An out-of-focus speck for dust far behind: a flat disc with a soft rim.
function makeBokeh(rgb) {
  const size = 64;
  const c = makeCanvas(size);
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  const [r, gg, b] = rgb;
  grad.addColorStop(0, `rgba(${r},${gg},${b},0.55)`);
  grad.addColorStop(0.62, `rgba(${r},${gg},${b},0.5)`);
  grad.addColorStop(0.8, `rgba(${r},${gg},${b},0.22)`);
  grad.addColorStop(1, `rgba(${r},${gg},${b},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

// A wide, featureless haze for the glow along each ring (no visible edge).
function makeHaze(rgb) {
  const size = 64;
  const c = makeCanvas(size);
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  const [r, gg, b] = rgb;
  for (let i = 0; i <= 8; i += 1) {
    const x = i / 8;
    grad.addColorStop(x, `rgba(${r},${gg},${b},${(Math.exp(-x * x * 4.5) * (1 - x)).toFixed(3)})`);
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

// A tiny four-point sparkle, the same shape as the Stelli stars, for a speck
// of dust catching the light.
function makeSparkle() {
  const size = 128;
  const c = makeCanvas(size);
  const g = c.getContext('2d');
  const m = size / 2;
  g.translate(m, m);
  const ray = (len, wid) => {
    const grad = g.createLinearGradient(-len, 0, len, 0);
    grad.addColorStop(0, 'rgba(220,240,255,0)');
    grad.addColorStop(0.5, 'rgba(255,255,255,1)');
    grad.addColorStop(1, 'rgba(220,240,255,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(-len, 0);
    g.quadraticCurveTo(0, -wid, len, 0);
    g.quadraticCurveTo(0, wid, -len, 0);
    g.fill();
  };
  ray(m, 5);
  g.rotate(Math.PI / 2);
  ray(m * 0.82, 4.5);
  g.setTransform(1, 0, 0, 1, 0, 0);
  const halo = g.createRadialGradient(m, m, 0, m, m, m * 0.36);
  halo.addColorStop(0, 'rgba(255,255,255,0.9)');
  halo.addColorStop(1, 'rgba(200,236,255,0)');
  g.fillStyle = halo;
  g.fillRect(0, 0, size, size);
  return c;
}

/**
 * One speck of dust. Free specks (dust, mist, glint) ride their own orbit;
 * trail specks follow a star at a lag.
 * @typedef {object} Speck
 * @property {'dust' | 'mist' | 'glint' | 'trail'} kind
 * @property {number} size
 * @property {number} alpha
 * @property {number} color
 * @property {number} tw
 * @property {number} ph
 * @property {number} dInc
 * @property {number} lift
 * @property {number} [keep]
 * @property {number} [a]
 * @property {number} [M0]
 * @property {number} [n]
 * @property {number} [every]
 * @property {number} [flare]
 * @property {number} [lag]
 * @property {number} [sway]
 * @property {number} [swayF]
 * @property {number} [da]
 */

/**
 * Starts the orbit inside `host`. `back` and `front` are the two canvases,
 * `center` is the element holding the big star. Returns a stop function.
 */
export function startChromeOrbit({ host, back, front, center, field: fieldCanvas }, { reduce = false } = {}) {
  const bctx = back.getContext('2d');
  const fctx = front.getContext('2d');
  const rnd = seeded(20261209);

  const sprites = DUST_COLORS.map((c) => makeSprite(c.rgb));
  const bokehs = DUST_COLORS.map((c) => makeBokeh(c.rgb));
  const hazes = DUST_COLORS.map((c) => makeHaze(c.rgb));
  const glow = makeSprite([200, 236, 255]);
  const sparkle = makeSparkle();
  const pickColor = () => {
    let x = rnd();
    for (let i = 0; i < DUST_COLORS.length; i += 1) {
      x -= DUST_COLORS[i].weight;
      if (x <= 0) return i;
    }
    return 0;
  };

  const images = {};
  for (const k of ['medium', 'small']) {
    const img = new Image();
    img.decoding = 'async';
    img.src = ORBIT_STAR_IMAGES[k];
    images[k] = img;
  }
  // A scratch canvas per orbiting star for lighting it (its reflection band).
  // Sized in steps of 32px so it isn't reallocated as the star's size drifts.
  const scratches = {};
  for (const k of ['medium', 'small']) {
    const c = document.createElement('canvas');
    scratches[k] = { c, ctx: c.getContext('2d') };
  }

  // The big star's own parts, moved from here (see the header).
  const bigStar = center ? center.querySelector('.chrome-star') : null;
  const bigBody = center ? center.querySelector('.chrome-star__body') : null;

  // Dust: free specks spread around each ring, a trail behind each star, a
  // faint mist that gives each ring a soft glow, and a few specks that flare.
  const rings = RINGS.map((ring) => {
    const n = TAU / ring.period;
    /** @type {Speck[]} */
    const specks = [];
    const freeSpeck = (kind) => {
      // Gaussian-ish spread across the ring's width, so its edges are soft.
      const g = (rnd() + rnd() + rnd() - 1.5) / 1.5;
      const a = ring.a * (1 + g * ring.spread * (kind === 'mist' ? 1.6 : 1));
      return {
        kind,
        a,
        dInc: (rnd() - 0.5) * 3 * DEG,
        lift: (rnd() - 0.5) * 0.03,
        M0: rnd() * TAU,
        n: n * (ring.a / a) ** 1.5,
        tw: 0.2 + rnd() * 0.8,
        ph: rnd() * TAU,
      };
    };
    for (let i = 0; i < ring.dust; i += 1) {
      specks.push({ ...freeSpeck('dust'), keep: rnd(), size: 0.5 + rnd() ** 2.4 * 1.6, alpha: 0.24 + rnd() * 0.6, color: pickColor() });
    }
    for (let i = 0; i < ring.mist; i += 1) {
      specks.push({ ...freeSpeck('mist'), size: 7 + rnd() * 9, alpha: 0.035 + rnd() * 0.04, color: rnd() < 0.7 ? 1 : ring.tint });
    }
    for (let i = 0; i < ring.glints; i += 1) {
      // Each flares briefly every 6 to 14 seconds, at its own time.
      specks.push({ ...freeSpeck('glint'), size: 0.9 + rnd() * 0.6, alpha: 0.6, color: 0, every: 6 + rnd() * 8, flare: 7 + rnd() * 6 });
    }
    for (let i = 0; i < ring.trail; i += 1) {
      const lagMax = 1.05;
      const lag = 0.03 + lagMax * rnd() ** 1.7;
      const fall = 1 - lag / (lagMax + 0.03);
      specks.push({
        kind: 'trail',
        lag,
        sway: 0.012 + rnd() * 0.03,
        swayF: 0.2 + rnd() * 0.5,
        da: (rnd() + rnd() - 1) * (0.012 + lag * 0.07),
        dInc: (rnd() - 0.5) * (0.6 + lag * 3) * DEG,
        lift: (rnd() - 0.5) * (0.004 + lag * 0.03),
        size: 0.5 + rnd() ** 2 * 1.4 * (0.5 + fall * 0.8),
        alpha: (0.45 + rnd() * 0.55) * fall ** 1.2,
        tw: 0.3 + rnd() * 1.1,
        ph: rnd() * TAU,
        color: rnd() < 0.82 ? (rnd() < 0.6 ? 0 : 1) : ring.tint,
      });
    }
    return { ...ring, n, specks, M0: rnd() * TAU, swayPh: rnd() * TAU, spinPh: rnd() * TAU };
  });

  // Faint background specks across the whole card (on their own still canvas).
  let field = [];

  let w = 0;
  let h = 0;
  let dpr = 1;
  let S = 100;
  let cx = 0;
  let cy = 0;
  let camera = 400;
  // The animated canvases only cover the box around the stars (less to clear
  // and redraw each frame); ox/oy is that box's corner in card coordinates.
  let ox = 0;
  let oy = 0;
  let bw = 0;
  let bh = 0;
  let raf = 0;
  let last = 0;
  let clock = 0; // seconds of orbit time, eased at the start
  let alive = 0; // seconds since it first came into view
  let visible = false;
  let started = false;
  let stopped = false;
  const tilt = { x: 0, y: 0 };
  const tiltTarget = { x: 0, y: 0 };
  let pointerActive = false;
  // Share of the free dust drawn: all of it on a big card, less on a phone,
  // where the card is small and the device slower (it looks the same).
  let detail = 1;

  function layout() {
    const r = host.getBoundingClientRect();
    w = r.width;
    h = r.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const phone = w < 640;
    const tablet = !phone && w < 980;
    if (phone) {
      S = clamp(Math.min(w * 0.36, h * 0.3), 110, 180);
      cx = w * 0.5;
      cy = S * 1.05 + 48;
    } else if (tablet) {
      S = clamp(Math.min(w * 0.26, h * 0.36), 150, 230);
      cx = w * 0.7;
      cy = h * 0.36;
    } else {
      S = clamp(Math.min(w * 0.2, h * 0.44), 170, 290);
      cx = w * 0.71;
      cy = h * 0.46;
    }
    camera = S * 4.2;
    detail = phone ? 0.62 : tablet ? 0.82 : 1;
    host.style.setProperty('--orbit-x', `${cx}px`);
    host.style.setProperty('--orbit-y', `${cy}px`);
    host.style.setProperty('--orbit-star', `${Math.round(S * 0.5)}px`);

    // Rings reach about 1.75 S sideways and 1.25 S up and down (with
    // perspective, the pointer lean and the stars' glow), so a box with room
    // to spare around that holds everything that moves.
    const x0 = Math.max(0, Math.floor(cx - S * 2.05));
    const x1 = Math.min(w, Math.ceil(cx + S * 2.05));
    const y0 = Math.max(0, Math.floor(cy - S * 1.45));
    const y1 = Math.min(h, Math.ceil(cy + S * 1.45));
    ox = x0;
    oy = y0;
    bw = x1 - x0;
    bh = y1 - y0;
    for (const c of [back, front]) {
      c.width = Math.round(bw * dpr);
      c.height = Math.round(bh * dpr);
      c.style.left = `${ox}px`;
      c.style.top = `${oy}px`;
      c.style.width = `${bw}px`;
      c.style.height = `${bh}px`;
    }

    const fr = seeded(77);
    field = [];
    const count = Math.round((w * h) / 4200);
    for (let i = 0; i < count; i += 1) {
      field.push({ x: fr() * w, y: fr() * h, s: 0.5 + fr() ** 3 * 1.1, a: 0.06 + fr() ** 2 * 0.3, ph: fr() * TAU });
    }
    drawField();
    if (reduce || !started) draw();
  }

  // Faint background specks over the whole card, drawn once per resize.
  function drawField() {
    if (!fieldCanvas) return;
    fieldCanvas.width = Math.round(w * dpr);
    fieldCanvas.height = Math.round(h * dpr);
    const ctx = fieldCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#ffffff';
    for (const f of field) {
      ctx.globalAlpha = f.a * (0.6 + 0.4 * Math.sin(f.ph));
      ctx.fillRect(f.x, f.y, f.s, f.s);
    }
  }

  // Ring point at mean anomaly M (plus tweaks), projected to the screen.
  function project(ring, a, M, dInc, lift, t) {
    const E = kepler(M, ring.e);
    const cosE = Math.cos(E);
    const nu = Math.atan2(Math.sqrt(1 - ring.e * ring.e) * Math.sin(E), cosE - ring.e);
    const r = a * (1 - ring.e * cosE) * S;
    const omega = ring.omega * DEG + (t / ring.precess) * TAU;
    const px = r * Math.cos(nu + omega);
    const py = r * Math.sin(nu + omega);
    const inc = ring.inc * DEG + dInc + tilt.y * 7 * DEG;
    const y1 = py * Math.cos(inc) + lift * S;
    const z = py * Math.sin(inc);
    const roll = ring.roll * DEG + tilt.x * 6 * DEG;
    const cr = Math.cos(roll);
    const sr = Math.sin(roll);
    const x2 = px * cr - y1 * sr;
    const y2 = px * sr + y1 * cr;
    const k = camera / (camera - z);
    return { x: cx + x2 * k, y: cy + y2 * k, z, k, rx: x2 };
  }

  const depthOf = (ring, z) => clamp(0.5 + z / (2 * ring.a * S), 0, 1);

  function drawSpeck(ctx, p, sp, alpha, depth) {
    if (alpha < 0.008) return;
    // Out of focus behind: larger, softer and fainter, like a lens would see it.
    const blur = 1 - smoothstep(0.05, 0.42, depth);
    const size = sp.size * p.k * (1 + blur * 1.0);
    if (blur > 0.25) {
      const d = size * 2.6;
      ctx.globalAlpha = alpha * (0.8 - blur * 0.42);
      ctx.drawImage(bokehs[sp.color], p.x - d / 2, p.y - d / 2, d, d);
      return;
    }
    if (size < 0.9) {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = `rgb(${DUST_COLORS[sp.color].rgb.join(',')})`;
      ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
      return;
    }
    const d = size * 4.2;
    ctx.globalAlpha = alpha;
    ctx.drawImage(sprites[sp.color], p.x - d / 2, p.y - d / 2, d, d);
  }

  // Very faint hairlines tracing each ring's path, like the rings of an
  // astrolabe. Brighter in front, fainter behind; batched into a few paths
  // by brightness so it costs a handful of strokes, not hundreds.
  const HAIR_BANDS = 6;
  function drawHairlines(ring, t, fade) {
    if (fade < 0.01) return;
    const steps = 200;
    const paths = { back: [], front: [] };
    for (let b = 0; b < HAIR_BANDS; b += 1) {
      paths.back.push(new Path2D());
      paths.front.push(new Path2D());
    }
    let prev = project(ring, ring.a, 0, 0, 0, t);
    for (let i = 1; i <= steps; i += 1) {
      const p = project(ring, ring.a, (i / steps) * TAU, 0, 0, t);
      const z = (p.z + prev.z) / 2;
      const band = Math.min(HAIR_BANDS - 1, Math.floor(depthOf(ring, z) * HAIR_BANDS));
      const path = (z >= 0 ? paths.front : paths.back)[band];
      path.moveTo(prev.x, prev.y);
      path.lineTo(p.x, p.y);
      prev = p;
    }
    for (const [side, ctx] of [['back', bctx], ['front', fctx]]) {
      for (let b = 0; b < HAIR_BANDS; b += 1) {
        const depth = (b + 0.5) / HAIR_BANDS;
        ctx.globalAlpha = (0.04 + 0.08 * depth) * fade;
        ctx.lineWidth = 0.5 + 0.5 * depth;
        ctx.stroke(paths[side][b]);
      }
    }
  }

  // A glowing ribbon behind a star: fullest just behind it, tapering to nothing.
  function drawRibbon(ring, Mstar, t, fade) {
    if (fade < 0.01) return;
    const steps = 32;
    const span = 0.62;
    const base = ring.starSize * S;
    let prev = project(ring, ring.a, Mstar, 0, 0, t);
    for (let i = 1; i <= steps; i += 1) {
      const u = i / steps;
      const p = project(ring, ring.a, Mstar - u * span, 0, 0, t);
      const z = (p.z + prev.z) / 2;
      const ctx = z >= 0 ? fctx : bctx;
      const depth = depthOf(ring, z);
      const taper = (1 - u) ** 1.6 * smoothstep(0, 0.08, u);
      const k = (p.k + prev.k) / 2;
      const a = taper * (0.45 + 0.55 * depth) * fade;
      // Soft outer glow, then a bright thin core.
      ctx.strokeStyle = 'rgb(170,215,255)';
      ctx.globalAlpha = a * 0.16;
      ctx.lineWidth = base * 0.42 * k * (0.35 + 0.65 * (1 - u));
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.strokeStyle = 'rgb(240,248,255)';
      ctx.globalAlpha = a * 0.5;
      ctx.lineWidth = Math.max(0.6, base * 0.05 * k * (1 - u));
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      prev = p;
    }
  }

  function drawOrbiter(ring, p, t, rise) {
    const img = images[ring.star];
    if (!img.complete || !img.naturalWidth || rise < 0.01) return;
    const ctx = p.z >= 0 ? fctx : bctx;
    const depth = depthOf(ring, p.z);
    const base = ring.starSize * S * p.k * (0.88 + 0.12 * rise);
    const aspect = img.naturalWidth / img.naturalHeight;
    const sw = aspect >= 1 ? base : base * aspect;
    const sh = aspect >= 1 ? base / aspect : base;
    // Its own slow sway and turn, from waves at unrelated rates.
    const sway = Math.sin(t * 0.37 + ring.swayPh) * 7 * DEG + Math.sin(t * 0.83 + ring.swayPh * 2) * 2.5 * DEG;
    const turn = 0.9 + 0.1 * Math.cos(t * 0.29 + ring.spinPh) * Math.cos(t * 0.11 + ring.spinPh * 1.7);
    // How squarely it faces the light, from where it is on its ring.
    const nx = p.rx / (ring.a * S);
    const nz = p.z / (ring.a * S);
    const facing = clamp(nx * LIGHT.x + nz * LIGHT.z, -1, 1);
    const light = smoothstep(-0.1, 0.95, facing);

    // Halo behind it.
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = (0.12 + 0.22 * light) * rise;
    const gsize = base * (2 + light * 0.9);
    ctx.drawImage(glow, p.x - gsize / 2, p.y - gsize / 2, gsize, gsize);

    // The star, lit on a scratch canvas: a band of reflection that slides
    // across the metal as it moves past the light.
    const { c: scratch, ctx: sctx } = scratches[ring.star];
    const need = Math.ceil(Math.max(sw, sh) * dpr * 1.1);
    if (scratch.width < need || scratch.width > need + 96) {
      scratch.width = Math.ceil(need / 32) * 32 + 32;
      scratch.height = scratch.width;
    }
    const px = scratch.width;
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.globalCompositeOperation = 'source-over';
    sctx.globalAlpha = 1;
    sctx.clearRect(0, 0, px, px);
    const dw = sw * dpr;
    const dh = sh * dpr;
    sctx.drawImage(img, (px - dw) / 2, (px - dh) / 2, dw, dh);
    if (light > 0.02) {
      const band = clamp(0.5 - nx * 0.9, -0.3, 1.3);
      const grad = sctx.createLinearGradient(0, 0, px, px * 0.55);
      const at = (v) => clamp(v, 0, 1);
      grad.addColorStop(at(band - 0.28), 'rgba(255,255,255,0)');
      grad.addColorStop(at(band), 'rgba(255,255,255,0.85)');
      grad.addColorStop(at(band + 0.06), 'rgba(205,245,255,0.4)');
      grad.addColorStop(at(band + 0.3), 'rgba(255,255,255,0)');
      sctx.globalCompositeOperation = 'source-atop';
      sctx.globalAlpha = light * 0.55;
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, px, px);
    }

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.translate(p.x, p.y);
    ctx.rotate(sway);
    ctx.scale(turn, 1);
    ctx.globalAlpha = (0.5 + 0.5 * depth) * rise;
    const d = px / dpr;
    ctx.drawImage(scratch, -d / 2, -d / 2, d, d);
    ctx.restore();
  }

  function draw() {
    const t = clock;
    for (const ctx of [bctx, fctx]) {
      ctx.setTransform(dpr, 0, 0, dpr, -ox * dpr, -oy * dpr);
      ctx.clearRect(ox, oy, bw, bh);
      ctx.globalCompositeOperation = 'lighter';
    }

    // How far into its arrival it is: specks fade in, stars rise in.
    const arrive = reduce ? 1 : smoothstep(0, 2.6, alive);
    const rise = reduce ? 1 : smoothstep(0.25, 1, arrive);

    for (const ctx of [bctx, fctx]) ctx.strokeStyle = 'rgb(200,225,255)';
    for (const ring of rings) drawHairlines(ring, t, smoothstep(0.3, 1, arrive));

    const stars = [];
    for (const ring of rings) {
      const Mstar = ring.M0 + ring.n * t;
      for (const sp of ring.specks) {
        if (sp.keep > detail) continue;
        let p;
        if (sp.kind === 'trail') {
          const lag = sp.lag + sp.sway * Math.sin(t * sp.swayF + sp.ph);
          p = project(ring, ring.a + sp.da, Mstar - lag, sp.dInc, sp.lift, t);
        } else {
          p = project(ring, sp.a, sp.M0 + sp.n * t, sp.dInc, sp.lift, t);
        }
        const ctx = p.z >= 0 ? fctx : bctx;
        const depth = depthOf(ring, p.z);
        // Each speck arrives a little after the one before it, around the ring.
        const stagger = sp.kind === 'trail' ? 0.15 : (sp.ph / TAU) * 0.35;
        const born = reduce ? 1 : smoothstep(stagger, stagger + 0.55, arrive);
        if (sp.kind === 'glint') {
          drawSpeck(ctx, p, sp, sp.alpha * (0.5 + 0.5 * depth) * born, depth);
          // A brief, smooth flare: up and back down over about a second.
          const phase = ((alive + sp.ph * sp.every) % sp.every) / sp.every;
          const f = reduce ? 0 : Math.sin(clamp((phase - 0.9) / 0.1, 0, 1) * Math.PI) ** 2;
          if (f > 0.01 && depth > 0.3) {
            const d = sp.flare * p.k * (0.4 + 0.6 * f);
            ctx.globalAlpha = f * 0.9 * born;
            ctx.drawImage(sparkle, p.x - d / 2, p.y - d / 2, d, d);
          }
          continue;
        }
        if (sp.kind === 'mist') {
          // A soft glow along the ring: wide, edgeless haze.
          const d = sp.size * 3.2 * p.k;
          ctx.globalAlpha = sp.alpha * 1.6 * (0.42 + 0.58 * depth) * born;
          ctx.drawImage(hazes[sp.color], p.x - d / 2, p.y - d / 2, d, d);
          continue;
        }
        const twinkle = 0.64 + 0.36 * Math.sin(alive * sp.tw * TAU * 0.5 + sp.ph);
        drawSpeck(ctx, p, sp, sp.alpha * twinkle * (0.42 + 0.58 * depth) * born, depth);
      }
      if (ring.star) {
        drawRibbon(ring, Mstar, t, rise);
        stars.push({ ring, p: project(ring, ring.a, Mstar, 0, 0, t) });
      }
    }

    for (const { ring, p } of stars) drawOrbiter(ring, p, t, rise);

    for (const ctx of [bctx, fctx]) {
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    // The big star: a slow float and a gentle 3D tilt from layered waves.
    if (center) {
      const a = alive;
      center.style.opacity = String(reduce ? 1 : smoothstep(0, 1.4, alive));
      center.style.setProperty('--orbit-par-x', `${(tilt.x * 6).toFixed(2)}px`);
      center.style.setProperty('--orbit-par-y', `${(tilt.y * 4).toFixed(2)}px`);
      if (bigStar) {
        const fx = 4 * Math.sin(a * 0.21) + 1.6 * Math.sin(a * 0.53 + 1.2);
        const fy = -7 * Math.sin(a * 0.17 + 1) - 2.5 * Math.sin(a * 0.41 + 0.3);
        bigStar.style.transform = `translate3d(${fx.toFixed(2)}px, ${fy.toFixed(2)}px, 0)`;
      }
      if (bigBody) {
        const rx = 8 * Math.sin(a * 0.23) + 2.5 * Math.sin(a * 0.61 + 2) - tilt.y * 6;
        const ry = 11 * Math.sin(a * 0.19 + 0.5) + 3 * Math.sin(a * 0.47) + tilt.x * 8;
        const rz = 3 * Math.sin(a * 0.13 + 1.1) + 1.2 * Math.sin(a * 0.37);
        bigBody.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
      }
    }
  }

  function frame(now) {
    raf = 0;
    if (stopped) return;
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    alive += dt;
    // A quick settle into orbit that eases out: speed 1 + B/tau * e^(-t/tau).
    const B = 5.5;
    const tau = 1.5;
    clock += dt * (1 + (B / tau) * Math.exp(-alive / tau));

    // Pointer lean on a soft spring; with no pointer, a slow idle drift.
    if (!pointerActive) {
      tiltTarget.x = Math.sin(alive * 0.09) * 0.45;
      tiltTarget.y = Math.sin(alive * 0.07 + 1.3) * 0.35;
    }
    const k = 1 - Math.exp(-dt / 0.9);
    tilt.x += (tiltTarget.x - tilt.x) * k;
    tilt.y += (tiltTarget.y - tilt.y) * k;

    draw();
    if (visible && !document.hidden) raf = requestAnimationFrame(frame);
  }

  function resume() {
    if (stopped || reduce || raf || !visible || document.hidden) return;
    started = true;
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  const onPointer = (e) => {
    if (e.pointerType === 'touch') return;
    const r = host.getBoundingClientRect();
    pointerActive = true;
    tiltTarget.x = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
    tiltTarget.y = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
  };
  const onLeave = () => {
    pointerActive = false;
  };
  const onVisibility = () => resume();

  const ro = new ResizeObserver(() => layout());
  ro.observe(host);
  layout();

  if (reduce) {
    clock = 14;
    alive = 0;
    let tries = 0;
    const settle = () => {
      if (stopped) return;
      draw();
      const ready = Object.values(images).every((im) => im.complete);
      if (!ready && tries < 40) {
        tries += 1;
        setTimeout(settle, 100);
      }
    };
    settle();
    return () => {
      stopped = true;
      ro.disconnect();
    };
  }

  const io = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      resume();
    },
    { threshold: 0.12 },
  );
  io.observe(host);
  const pointerHost = host.parentElement || host;
  pointerHost.addEventListener('pointermove', onPointer);
  pointerHost.addEventListener('pointerleave', onLeave);
  document.addEventListener('visibilitychange', onVisibility);

  return () => {
    stopped = true;
    if (raf) cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    pointerHost.removeEventListener('pointermove', onPointer);
    pointerHost.removeEventListener('pointerleave', onLeave);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}
