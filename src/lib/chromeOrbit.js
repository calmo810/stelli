/**
 * The chrome-star orbit: the big Stelli star hangs in the dark, and the two
 * smaller chrome stars travel around it on tilted rings of fine silver dust,
 * like a small astrolabe. Plain canvas, no library.
 *
 * Layers, back to front: a back canvas (dust and stars behind the big star),
 * the big star itself (a DOM ChromeStar, so it keeps the float, tilt and glint
 * it has everywhere else on the site), and a front canvas (everything in
 * front of it). Each frame, every speck and star goes on the canvas that
 * matches its depth. A ring only crosses from back to front at its widest
 * point, well clear of the big star, so nothing ever pops through it.
 *
 * What keeps it from feeling mechanical:
 * - Real orbits. Each ring is a slightly eccentric Kepler orbit, so a star
 *   speeds up as it swings close and slows as it drifts out, and the dust on
 *   wider paths moves slower than the dust on tighter ones, so it shears into
 *   soft streams instead of turning like a rigid wheel.
 * - Nothing repeats. The two star periods don't divide into each other and
 *   every ring precesses very slowly, so the exact picture never comes back.
 * - Depth. Things in front are larger and brighter, things behind are smaller
 *   and dimmer, through a true perspective projection.
 * - Light. A star catches the light as it swings to the front, its dust trail
 *   is fullest right behind it and thins out, and every speck twinkles at its
 *   own pace.
 * - Calm arrival and response. It settles into orbit when it first scrolls
 *   into view (a fast spin that eases out over a couple of seconds, never a
 *   jump), and the rings lean gently toward the pointer on a soft spring.
 *
 * Pauses off screen and in background tabs. For reduced motion it draws one
 * still frame and stops.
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
  { key: 'inner', a: 0.66, e: 0.12, inc: 72, roll: -16, omega: 40, period: 31, precess: 420, star: 'medium', starSize: 0.22, dust: 420, trail: 260, spread: 0.045 },
  { key: 'outer', a: 1.02, e: 0.08, inc: 67, roll: 10, omega: 200, period: 53, precess: -610, star: 'small', starSize: 0.16, dust: 560, trail: 220, spread: 0.04 },
  { key: 'halo', a: 1.36, e: 0.05, inc: 76, roll: -5, omega: 110, period: 97, precess: 900, star: null, dust: 300, trail: 0, spread: 0.07 },
];

const STAR_IMAGES = {
  medium: '/stars/chrome-star-medium.webp',
  small: '/stars/chrome-star-small.webp',
};

// Solve Kepler's equation for the eccentric anomaly.
function kepler(M, e) {
  let E = M + e * Math.sin(M);
  for (let k = 0; k < 4; k += 1) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  return E;
}

function makeSprite(rgb) {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  const [r, gg, b] = rgb;
  grad.addColorStop(0, `rgba(255,255,255,1)`);
  grad.addColorStop(0.16, `rgba(${r},${gg},${b},0.95)`);
  grad.addColorStop(0.42, `rgba(${r},${gg},${b},0.28)`);
  grad.addColorStop(1, `rgba(${r},${gg},${b},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

/**
 * Starts the orbit inside `host`. `back` and `front` are the two canvases,
 * `center` is the element holding the big star. Returns a stop function.
 */
export function startChromeOrbit({ host, back, front, center }, { reduce = false } = {}) {
  const bctx = back.getContext('2d');
  const fctx = front.getContext('2d');
  const rnd = seeded(20261209);

  const sprites = DUST_COLORS.map((c) => makeSprite(c.rgb));
  const glow = makeSprite([200, 236, 255]);
  const pickColor = () => {
    let x = rnd();
    for (let i = 0; i < DUST_COLORS.length; i += 1) {
      x -= DUST_COLORS[i].weight;
      if (x <= 0) return i;
    }
    return 0;
  };

  const images = {};
  for (const [k, src] of Object.entries(STAR_IMAGES)) {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    images[k] = img;
  }

  // Dust: free specks spread around each ring, and a trail behind each star.
  const rings = RINGS.map((ring) => {
    const n = TAU / ring.period;
    const specks = [];
    for (let i = 0; i < ring.dust; i += 1) {
      // Gaussian-ish spread across the ring's width, so its edges are soft.
      const g = (rnd() + rnd() + rnd() - 1.5) / 1.5;
      const a = ring.a * (1 + g * ring.spread);
      specks.push({
        trail: false,
        a,
        dInc: (rnd() - 0.5) * 3 * DEG,
        lift: (rnd() - 0.5) * 0.03,
        M0: rnd() * TAU,
        n: n * (ring.a / a) ** 1.5,
        size: 0.55 + rnd() ** 2.2 * 1.5,
        alpha: 0.26 + rnd() * 0.6,
        tw: 0.25 + rnd() * 1.1,
        ph: rnd() * TAU,
        color: pickColor(),
      });
    }
    for (let i = 0; i < ring.trail; i += 1) {
      const lagMax = 1.05;
      const u = rnd();
      const lag = 0.03 + lagMax * u ** 1.7;
      const fall = 1 - lag / (lagMax + 0.03);
      specks.push({
        trail: true,
        lag,
        sway: 0.012 + rnd() * 0.03,
        swayF: 0.2 + rnd() * 0.5,
        da: (rnd() + rnd() - 1) * (0.012 + lag * 0.07),
        dInc: (rnd() - 0.5) * (0.6 + lag * 3) * DEG,
        lift: (rnd() - 0.5) * (0.004 + lag * 0.03),
        size: 0.5 + rnd() ** 2 * 1.4 * (0.5 + fall * 0.8),
        alpha: (0.45 + rnd() * 0.55) * fall ** 1.2,
        tw: 0.4 + rnd() * 1.4,
        ph: rnd() * TAU,
        color: rnd() < 0.82 ? (rnd() < 0.6 ? 0 : 1) : (ring.key === 'inner' ? 2 : 3),
        born: 0,
      });
    }
    return { ...ring, n, specks, M0: rnd() * TAU, swayPh: rnd() * TAU };
  });

  // Faint background specks across the whole card.
  let field = [];

  let w = 0;
  let h = 0;
  let dpr = 1;
  let S = 100;
  let cx = 0;
  let cy = 0;
  let camera = 400;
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

  function layout() {
    const r = host.getBoundingClientRect();
    w = r.width;
    h = r.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [back, front]) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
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
    const starPx = Math.round(S * 0.5);
    host.style.setProperty('--orbit-x', `${cx}px`);
    host.style.setProperty('--orbit-y', `${cy}px`);
    host.style.setProperty('--orbit-star', `${starPx}px`);

    const fr = seeded(77);
    field = [];
    const count = Math.round((w * h) / 5200);
    for (let i = 0; i < count; i += 1) {
      field.push({ x: fr() * w, y: fr() * h, s: 0.5 + fr() ** 3 * 1.1, a: 0.06 + fr() ** 2 * 0.32, tw: 0.15 + fr() * 0.6, ph: fr() * TAU });
    }
    if (reduce || !started) draw();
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
    return { x: cx + x2 * k, y: cy + y2 * k, z, k };
  }

  function drawDust(ctx, p, sp, alpha) {
    if (alpha < 0.01) return;
    const size = sp.size * p.k;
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

  function draw() {
    const t = clock;
    for (const ctx of [bctx, fctx]) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
    }

    // How far into its arrival it is: specks fade in, stars rise in.
    const arrive = reduce ? 1 : smoothstep(0, 2.6, alive);

    // Background field: a faint, slow twinkle.
    bctx.fillStyle = '#ffffff';
    for (const f of field) {
      const tw = 0.6 + 0.4 * Math.sin(alive * f.tw * TAU * 0.25 + f.ph);
      bctx.globalAlpha = f.a * tw * (0.35 + 0.65 * arrive);
      bctx.fillRect(f.x, f.y, f.s, f.s);
    }

    const stars = [];
    for (const ring of rings) {
      const Mstar = ring.M0 + ring.n * t;
      for (const sp of ring.specks) {
        let p;
        if (sp.trail) {
          const lag = sp.lag + sp.sway * Math.sin(t * sp.swayF + sp.ph);
          p = project(ring, ring.a + sp.da, Mstar - lag, sp.dInc, sp.lift, t);
        } else {
          p = project(ring, sp.a, sp.M0 + sp.n * t, sp.dInc, sp.lift, t);
        }
        const depth = clamp(0.5 + p.z / (2 * ring.a * S), 0, 1);
        const twinkle = 0.62 + 0.38 * Math.sin(alive * sp.tw * TAU * 0.5 + sp.ph);
        // Each speck arrives a little after the one before it, around the ring.
        const stagger = sp.trail ? 0.15 : (sp.ph / TAU) * 0.35;
        const born = reduce ? 1 : smoothstep(stagger, stagger + 0.55, arrive);
        const alpha = sp.alpha * twinkle * (0.42 + 0.58 * depth) * born;
        drawDust(p.z >= 0 ? fctx : bctx, p, sp, alpha);
      }
      if (ring.star) {
        const p = project(ring, ring.a, Mstar, 0, 0, t);
        stars.push({ ring, p });
      }
    }

    // The two orbiting stars, drawn over their own dust.
    for (const { ring, p } of stars) {
      const img = images[ring.star];
      if (!img.complete || !img.naturalWidth) continue;
      const ctx = p.z >= 0 ? fctx : bctx;
      const depth = clamp(0.5 + p.z / (2 * ring.a * S), 0, 1);
      const rise = reduce ? 1 : smoothstep(0.25, 1, arrive);
      const base = ring.starSize * S * p.k * (0.88 + 0.12 * rise);
      const aspect = img.naturalWidth / img.naturalHeight;
      const sw = aspect >= 1 ? base : base * aspect;
      const sh = aspect >= 1 ? base / aspect : base;
      // A soft sway of its own, from two slow waves so it never ticks back and forth.
      const sway = Math.sin(t * 0.37 + ring.swayPh) * 7 * DEG + Math.sin(t * 0.83 + ring.swayPh * 2) * 2.5 * DEG;
      // It catches the light as it swings to the front.
      const light = smoothstep(0.62, 0.98, depth);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (0.14 + 0.2 * light) * rise;
      const gsize = base * (2.1 + light * 0.9);
      ctx.drawImage(glow, p.x - gsize / 2, p.y - gsize / 2, gsize, gsize);

      ctx.globalCompositeOperation = 'source-over';
      ctx.translate(p.x, p.y);
      ctx.rotate(sway);
      ctx.globalAlpha = (0.5 + 0.5 * depth) * rise;
      ctx.drawImage(img, -sw / 2, -sh / 2, sw, sh);
      if (light > 0.01) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = light * 0.2 * rise;
        ctx.drawImage(img, -sw / 2, -sh / 2, sw, sh);
      }
      ctx.restore();
    }

    for (const ctx of [bctx, fctx]) {
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    if (center) center.style.opacity = String(reduce ? 1 : smoothstep(0, 1.4, alive));
    if (center) center.style.setProperty('--orbit-par-x', `${(tilt.x * 6).toFixed(2)}px`);
    if (center) center.style.setProperty('--orbit-par-y', `${(tilt.y * 4).toFixed(2)}px`);
  }

  function frame(now) {
    raf = 0;
    if (stopped) return;
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    alive += dt;
    // A fast settle into orbit that eases out: speed 1 + B/tau * e^(-t/tau).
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
    alive = 14;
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
