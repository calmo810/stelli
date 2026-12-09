// The hero's star moment, built to feel like fairy dust rather than a machine.
// The big star lifts off its spot, swoops up and around the phrase on a loop
// that wanders a little (as if it has a mind of its own), passes behind the
// word over the top and in front of it underneath, and glides back home.
// The two other stars stay put and twinkle. Its dust settles over the phrase,
// and a soft shimmer runs across the highlight.
//
// What makes it read as natural (the same things fairy-dust and pixie-trail
// effects lean on):
// - Speed that breathes. One easing over the whole trip (soft take-off, soft
//   landing) with a gentle swell and lull mixed in, never a constant speed.
// - A loop that isn't a perfect ellipse: its radius drifts slowly and it is
//   tilted like a ring seen in perspective, so the star grows as it swings
//   toward you and shrinks as it goes behind.
// - Hundreds of tiny particles instead of solid shapes. Each leaves the star
//   with a bit of its momentum, slows with drag, drifts on a soft swirling
//   breeze, sinks slowly like snow, twinkles, and fades. Sizes, brightness and
//   lifetimes all vary.
// - A tapered, glowing ribbon behind the star: thin at the tail, fullest just
//   behind the star, made of a soft outer glow and a bright inner streak.
// - No snaps: the route starts and ends exactly at the star's spot, the star
//   makes exactly one full turn so it lands upright, its lean fades out before
//   landing, and its idle bob is paused rather than removed.
//
// The hero asks for it with a window event carrying the phrase element:
//   window.dispatchEvent(new CustomEvent(STAR_SWIRL_EVENT, { detail: { target } }))
export const STAR_SWIRL_EVENT = 'stelli:star-swirl';

const TAU = Math.PI * 2;
const TRIP_MS = 3900;
const RIBBON_MS = 420;
const SHIMMER_AT = [0.5, 0.78];
// How long until the lead star is home again (the hero holds the phrase that long).
export const SWIRL_TRIP_MS = TRIP_MS;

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

// Soft take-off and landing, with a gentle swell and lull in between. Stays
// strictly increasing, so the star never stalls or backs up.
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

// Pre-rendered sprites: a soft round mote and a crisp four-point glint.
function makeSprites(dpr) {
  const mote = document.createElement('canvas');
  const ms = Math.round(32 * dpr);
  mote.width = ms;
  mote.height = ms;
  const m = mote.getContext('2d');
  const g = m.createRadialGradient(ms / 2, ms / 2, 0, ms / 2, ms / 2, ms / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(235,250,255,0.9)');
  g.addColorStop(0.45, 'rgba(160,225,255,0.28)');
  g.addColorStop(1, 'rgba(120,200,255,0)');
  m.fillStyle = g;
  m.fillRect(0, 0, ms, ms);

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
  return { mote, glint };
}

/**
 * @param {{ layer: HTMLElement, stars: HTMLElement[], target: HTMLElement }} opts
 * @returns {() => void} finish, which puts every star back at once
 */
export function runStarSwirl({ layer, stars, target }) {
  const lead = stars[0];
  const others = stars.slice(1);
  if (!lead) return () => {};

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

  // The lead star's paused idle bob, so lift-off and landing line up exactly.
  let float = { x: 0, y: 0 };
  const innerTransform = lead.firstElementChild ? getComputedStyle(lead.firstElementChild).transform : 'none';
  if (innerTransform && innerTransform.startsWith('matrix(')) {
    const v = innerTransform.slice(7, -1).split(',').map(Number);
    float = { x: v[4], y: v[5] };
  }
  const size = lead.offsetWidth;
  const home = { x: lead.offsetLeft + size / 2, y: lead.offsetTop + size / 2 };

  // The loop: a little wider than the phrase, its radius drifting slowly.
  const rx = quad0.w / 2 + em * 0.55;
  const ry = quad0.h / 2 + em * 0.5;
  const drift = (t) => 1 + 0.07 * Math.sin(t * 0.8 + 0.6) + 0.05 * Math.sin(t * 1.9 + 2.1);
  const homeAngle = Math.atan2((home.y - quad0.cy) / ry, (home.x - quad0.cx) / rx);
  // Join over the top (moving clockwise), leave a little before home's side.
  const theta0 = homeAngle + 0.7;
  const exitBase = homeAngle - 0.55;
  const theta1 = exitBase + TAU * Math.max(1, Math.round((theta0 + TAU - exitBase) / TAU));

  const buildPath = (cx, cy) => {
    const E = (t) => ({ x: cx + Math.cos(t) * rx * drift(t), y: cy + Math.sin(t) * ry * drift(t) });
    const T = (t) => {
      const a = E(t - 0.01);
      const b = E(t + 0.01);
      return unit(b.x - a.x, b.y - a.y);
    };
    const pts = [];
    // Swoop in: rise off the spot, then fall into the loop along its direction.
    const a3 = E(theta0);
    const ta = T(theta0);
    const dIn = Math.hypot(a3.x - home.x, a3.y - home.y);
    const a2 = { x: a3.x - ta.x * dIn * 0.55, y: a3.y - ta.y * dIn * 0.55 };
    const a1 = { x: home.x + (a2.x - home.x) * 0.2, y: home.y - dIn * 0.4 };
    for (let k = 0; k < 70; k += 1) pts.push(bezier(home, a1, a2, a3, k / 70));
    const steps = Math.ceil(((theta1 - theta0) / TAU) * 180);
    for (let k = 0; k < steps; k += 1) pts.push(E(theta0 + ((theta1 - theta0) * k) / steps));
    // Glide out: leave along the loop, lift a touch, settle onto the spot.
    const b0 = E(theta1);
    const tb = T(theta1);
    const dOut = Math.hypot(b0.x - home.x, b0.y - home.y);
    const b1 = { x: b0.x + tb.x * dOut * 0.55, y: b0.y + tb.y * dOut * 0.55 };
    const b2 = { x: home.x + (b1.x - home.x) * 0.15, y: home.y - dOut * 0.18 };
    for (let k = 0; k <= 70; k += 1) pts.push(bezier(b0, b1, b2, home, k / 70));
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
    const f = (d - path.lens[lo]) / (path.lens[hi] - path.lens[lo] || 1);
    const a = path.pts[lo];
    const b = path.pts[hi];
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
  };

  const cutOut = (p, rotDeg, scale, quad) => {
    const a = (-rotDeg * Math.PI) / 180;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const local = (q) => {
      const ux = (q.x - p.x) / scale;
      const uy = (q.y - p.y) / scale;
      return `${(ux * cos - uy * sin + size / 2).toFixed(1)} ${(ux * sin + uy * cos + size / 2).toFixed(1)}`;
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

  // The ribbon: a tapered band along the recent path. Thin at the tail,
  // fullest just behind the star, thin again at the star itself.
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

  const trail = [];
  const motes = [];
  let rot = 0;
  let last = null;
  let behind = false;
  let landed = false;
  let emitCarry = 0;

  const drawRibbon = (now, side) => {
    const stretch = trail.filter((q) => q.behind === side);
    if (stretch.length < 3) return;
    const n = stretch.length;
    const shape = (k) => {
      const f = k / (n - 1);
      const life = Math.max(0, 1 - (now - stretch[k].t) / RIBBON_MS);
      // Rises from the tail, peaks just behind the star, eases at the head.
      return Math.sin(Math.PI * Math.pow(f, 0.7)) * life * stretch[k].scale;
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
    ctx.fillStyle = fill('90, 170, 255', 0.1);
    ribbon(stretch, (k) => size * 0.95 * shape(k));
    ctx.fillStyle = fill('150, 225, 255', 0.2);
    ribbon(stretch, (k) => size * 0.45 * shape(k));
    ctx.fillStyle = fill('245, 252, 255', 0.55);
    ribbon(stretch, (k) => size * 0.1 * shape(k));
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
      const img = p.glint ? sprites.glint : sprites.mote;
      ctx.drawImage(img, p.x * dpr - s, p.y * dpr - s, s * 2, s * 2);
    }
    ctx.globalAlpha = 1;
  };

  // A soft swirling breeze the dust drifts on (a cheap stand-in for curl noise).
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
    const [q1, ...rest] = quad.pts;
    ctx.moveTo(q1.x * dpr, q1.y * dpr);
    rest.forEach((q) => ctx.lineTo(q.x * dpr, q.y * dpr));
    ctx.closePath();
    ctx.clip();
    const x = quad.cx - quad.w * 0.7 + quad.w * 1.4 * e;
    const band = quad.w * 0.16;
    const g = ctx.createLinearGradient((x - band) * dpr, 0, (x + band) * dpr, 0);
    const a = 0.28 * Math.sin(Math.PI * k);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, `rgba(255,255,240,${a})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  };

  const clearLead = () => {
    lead.style.transform = '';
    lead.style.clipPath = '';
    lead.style.zIndex = '';
  };

  const start = performance.now();
  let prevNow = start;
  let frame = 0;

  const tick = (now) => {
    const dt = Math.min(48, now - prevNow) / 1000;
    prevNow = now;
    const quad = highlightQuad(target, layer.getBoundingClientRect());
    if (canvas.width !== Math.round(layer.clientWidth * dpr)) sizeCanvas();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'lighter';

    const u = (now - start) / TRIP_MS;
    if (u < 1) {
      const path = buildPath(quad.cx, quad.cy);
      const p = at(path, progress(u));
      const env = smoothstep(0, 0.18, u) * (1 - smoothstep(0.82, 1, u));
      // Depth from where it is on the loop: nearer (bigger) below the word,
      // farther (smaller) above it.
      const depth = clamp((p.y - quad.cy) / ry, -1, 1);
      const scale = 1 + 0.55 * env + 0.22 * depth * env;
      let vx = 0;
      let vy = 0;
      if (last) {
        const ms = Math.max(1, now - last.t);
        vx = (p.x - last.x) / ms;
        vy = (p.y - last.y) / ms;
        rot += (clamp(vx * 10, -16, 16) - rot) * Math.min(1, dt * 6);
      }
      last = { x: p.x, y: p.y, t: now };
      // Exactly one full turn over the trip, so it lands upright; the lean
      // fades out with the envelope.
      const rotDeg = rot * env + 360 * progress(u);
      const ra = (rotDeg * Math.PI) / 180;
      const pv = {
        x: p.x + (float.x * Math.cos(ra) - float.y * Math.sin(ra)) * scale,
        y: p.y + (float.x * Math.sin(ra) + float.y * Math.cos(ra)) * scale,
      };
      if (!overQuad(quad, pv, (size * scale) / 2)) behind = depth < 0;

      lead.style.zIndex = '2';
      lead.style.transform = `translate3d(${(p.x - home.x).toFixed(2)}px, ${(p.y - home.y).toFixed(2)}px, 0) rotate(${rotDeg.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      lead.style.clipPath = behind ? cutOut(p, rotDeg, scale, quad) : '';

      trail.push({ x: pv.x, y: pv.y, t: now, behind, scale });

      // Shed dust: more when moving faster, none while still on the spot.
      const speed = Math.hypot(vx, vy) * 1000;
      emitCarry += (40 + speed * 0.55) * dt * env;
      while (emitCarry >= 1) {
        emitCarry -= 1;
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
          twRate: rand(70, 160),
          phase: rand(0, TAU),
          behind,
        });
      }
    } else if (!landed) {
      landed = true;
      clearLead();
      others.forEach((el) => el.classList.remove('is-twinkling'));
    }

    // Move the dust: a little of the star's momentum, drag, a swirling breeze,
    // and a slow snow-like sink.
    for (const m of motes) {
      const b = breeze(m.x, m.y, now);
      const drag = Math.pow(0.12, dt);
      m.vx = m.vx * drag + b.x * dt * 6;
      m.vy = m.vy * drag + (b.y + 14) * dt * 6;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
    }
    for (let i = motes.length - 1; i >= 0; i -= 1) if (now - motes[i].born > motes[i].life) motes.splice(i, 1);
    while (trail.length && now - trail[0].t > RIBBON_MS) trail.shift();

    drawRibbon(now, false);
    drawMotes(now, false);
    withBehindClip(quad, () => {
      drawRibbon(now, true);
      drawMotes(now, true);
    });
    drawShimmer(u, quad);

    if (u < 1 || motes.length || trail.length) frame = requestAnimationFrame(tick);
    else finish();
  };

  let finished = false;
  function finish() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(frame);
    clearLead();
    lead.classList.remove('is-swirling');
    others.forEach((el) => el.classList.remove('is-twinkling'));
    canvas.remove();
  }

  lead.classList.add('is-swirling');
  // The resting stars twinkle out of step with each other (different pace and
  // start), and always finish before the lead star lands.
  others.forEach((el, i) => {
    el.style.setProperty('--twinkle-ms', `${Math.round(rand(1050, 1500))}ms`);
    el.style.setProperty('--twinkle-delay', `${Math.round(120 + i * 380 + rand(0, 160))}ms`);
    el.classList.add('is-twinkling');
  });
  frame = requestAnimationFrame(tick);
  return finish;
}
