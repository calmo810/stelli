/**
 * The For Creators star field: a breathing ring of short strokes that follows
 * the pointer on a soft spring, with Stelli sparkles riding the ring. Plain
 * canvas, no library. Pauses off screen; draws one still frame for reduced motion.
 */
const PALETTES = {
  light: { colors: ['hsl(75 85% 38%)', 'hsl(315 85% 55%)', 'hsl(225 100% 48%)'], speck: 'rgba(10,18,38,0.16)', alpha: 0.8 },
  dark: { colors: ['hsl(75 94% 60%)', 'hsl(185 94% 60%)', '#9aa8ff'], speck: 'rgba(255,255,255,0.22)', alpha: 1 },
};

export function startConstellation(canvas, { theme = 'light', reduce = false } = {}) {
  const ctx = canvas.getContext('2d');
  const host = canvas.parentElement;
  const dark = theme === 'dark';
  const pal = PALETTES[dark ? 'dark' : 'light'];
  let w = 0, h = 0, dpr = 1, pts = [], pos = null, pointer = null, raf = null, visible = true;

  const build = () => {
    const r = host.getBoundingClientRect();
    w = r.width; h = r.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const s = dark ? 20 : w < 700 ? 22 : 25;
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    pts = [];
    for (let y = s / 2; y < h; y += s) {
      for (let x = s / 2; x < w; x += s) {
        pts.push({ x: x + (rnd() - 0.5) * s * 0.9, y: y + (rnd() - 0.5) * s * 0.9, ph: rnd() * 6.283 });
      }
    }
    if (!pos) pos = { x: w * 0.5, y: h * 0.45 };
    if (reduce) draw(4000);
  };

  const sparkle = (x, y, size) => {
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.quadraticCurveTo(x, y, x + size, y);
    ctx.quadraticCurveTo(x, y, x, y + size);
    ctx.quadraticCurveTo(x, y, x - size, y);
    ctx.quadraticCurveTo(x, y, x, y - size);
    ctx.fill();
  };

  function draw(t) {
    const idle = dark
      ? { x: w * (0.7 + Math.sin(t * 0.00021) * 0.12), y: h * (0.45 + Math.cos(t * 0.00027) * 0.14) }
      : { x: w * (0.5 + Math.sin(t * 0.00019) * 0.3), y: h * (0.4 + Math.cos(t * 0.00026) * 0.2) };
    const target = pointer || idle;
    const k = pointer ? 0.05 : 0.02;
    pos.x += (target.x - pos.x) * k;
    pos.y += (target.y - pos.y) * k;
    const R = Math.min(w, h) * (dark ? 0.36 : 0.32) * (1 + Math.sin(t * 0.001) * 0.14 + Math.cos(t * 0.003) * 0.06);
    const W = R * (dark ? 0.55 : 0.42);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const specks = new Path2D();
    const buckets = Array.from({ length: 15 }, () => new Path2D());
    for (const p of pts) {
      const dx = p.x - pos.x, dy = p.y - pos.y;
      const d = Math.hypot(dx, dy) || 1;
      const band = Math.exp(-(((d - R) / W) ** 2));
      if (band < 0.04) { specks.rect(p.x, p.y, 1.3, 1.3); continue; }
      const nx = dx / d, ny = dy / d;
      const pull = (R - d) * 0.22 * band;
      const wob = Math.sin(t * 0.002 + p.ph) * 2 * band;
      const x = p.x + nx * pull - ny * wob, y = p.y + ny * pull + nx * wob;
      const len = (dark ? 1.6 : 1.4) + (dark ? 8.5 : 7.5) * band;
      const ratio = d / R;
      const ci = ratio < 0.84 ? 0 : ratio < 1.1 ? 1 : 2;
      const ai = Math.min(4, Math.floor((0.12 + 0.88 * band) * pal.alpha * 5));
      const path = buckets[ci * 5 + ai];
      path.moveTo(x - (nx * len) / 2, y - (ny * len) / 2);
      path.lineTo(x + (nx * len) / 2, y + (ny * len) / 2);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = pal.speck;
    ctx.fill(specks);
    ctx.lineWidth = dark ? 1.5 : 1.7;
    ctx.lineCap = 'round';
    buckets.forEach((path, i) => {
      ctx.globalAlpha = ((i % 5) + 1) / 5;
      ctx.strokeStyle = pal.colors[Math.floor(i / 5)];
      ctx.stroke(path);
    });
    const n = dark ? 7 : 6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + t * 0.00012 * (i % 2 ? 1 : -1);
      const rr = R * (0.92 + 0.16 * Math.sin(i * 2.1 + t * 0.0007));
      ctx.globalAlpha = 0.35 + 0.65 * Math.sin(t * 0.0018 + i * 1.7) ** 2;
      ctx.fillStyle = pal.colors[i % 2 ? 1 : 0];
      sparkle(pos.x + Math.cos(a) * rr, pos.y + Math.sin(a) * rr, (dark ? 5 : 4.2) + (i % 3) * 1.6);
    }
    ctx.globalAlpha = 1;
  }

  const loop = () => {
    if (raf || reduce || !visible) return;
    const step = (t) => {
      raf = null;
      if (!visible) return;
      draw(t);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };

  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onLeave = () => { pointer = null; };
  const resizer = new ResizeObserver(build);
  const watcher = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; loop(); });

  build();
  resizer.observe(host);
  watcher.observe(canvas);
  host.addEventListener('pointermove', onMove);
  host.addEventListener('pointerleave', onLeave);
  if (reduce) draw(4000);

  return () => {
    cancelAnimationFrame(raf);
    resizer.disconnect();
    watcher.disconnect();
    host.removeEventListener('pointermove', onMove);
    host.removeEventListener('pointerleave', onLeave);
  };
}
