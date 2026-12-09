import React, { useEffect, useRef } from 'react';
import ChromeStar from '@/components/shared/ChromeStar';
import { STAR_SWIRL_EVENT, runStarSwirl, makeSprites } from '@/components/home/starSwirl';

// The three chrome Stelli stars over the hero. Kept to the edges and never in
// the way of a click. Between their big moment they stay alive:
// - they drift a little with the cursor, each at its own depth;
// - tapping or clicking one makes it spin and throw off a pop of stardust;
// - now and then a shooting star streaks across the sky above the quad.
// When the hero asks, all three fly in, form a constellation around its
// phrase, burst, and fly home (see starSwirl.js).
const STARS = [
  { variant: 'large', top: '16%', left: '7%', size: 52, delay: 0, depth: 22 },
  { variant: 'medium', top: '30%', left: '88%', size: 40, delay: 1.4, depth: 14 },
  { variant: 'small', top: '66%', left: '5%', size: 32, delay: 0.7, depth: 9 },
];

const SHOOT_MIN_MS = 4500;
const SHOOT_MAX_MS = 9000;

export default function StarSprinkle() {
  const layerRef = useRef(null);
  const starRefs = useRef([]);
  const swirling = useRef(false);

  // The big moment.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let stop = null;
    const onSwirl = (event) => {
      const target = event.detail?.target;
      const layer = layerRef.current;
      const stars = starRefs.current.filter(Boolean);
      if (!target || !layer || stars.length === 0) return;
      if (stop) stop();
      swirling.current = true;
      const finish = runStarSwirl({ layer, stars, target });
      stop = () => {
        finish();
        swirling.current = false;
      };
      // Mark idle again once every star is home.
      const check = () => {
        if (stars.every((s) => !s.classList.contains('is-swirling'))) swirling.current = false;
        else setTimeout(check, 250);
      };
      setTimeout(check, 500);
    };
    window.addEventListener(STAR_SWIRL_EVENT, onSwirl);
    return () => {
      window.removeEventListener(STAR_SWIRL_EVENT, onSwirl);
      if (stop) stop();
    };
  }, []);

  // Ambient life: cursor drift, tap pops and shooting stars, all on one canvas
  // that only animates while something is happening.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const layer = layerRef.current;
    if (!layer) return undefined;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const canvas = document.createElement('canvas');
    canvas.className = 'star-ambient-canvas';
    layer.prepend(canvas);
    const ctx = canvas.getContext('2d');
    const sprites = makeSprites(dpr);
    const size = () => {
      canvas.width = Math.round(layer.clientWidth * dpr);
      canvas.height = Math.round(layer.clientHeight * dpr);
    };
    size();

    const motes = [];
    const streaks = [];
    let frame = 0;
    let visible = true;
    let shootTimer = 0;

    const tick = (now) => {
      frame = 0;
      if (canvas.width !== Math.round(layer.clientWidth * dpr)) size();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'lighter';

      for (let i = streaks.length - 1; i >= 0; i -= 1) {
        const s = streaks[i];
        const k = (now - s.born) / s.life;
        if (k >= 1) {
          streaks.splice(i, 1);
          continue;
        }
        const e = 1 - Math.pow(1 - k, 2);
        const hx = s.x + s.dx * e;
        const hy = s.y + s.dy * e;
        const len = s.len * Math.sin(Math.PI * Math.min(1, k * 1.4));
        const tx = hx - (s.dx / s.dist) * len;
        const ty = hy - (s.dy / s.dist) * len;
        const a = Math.sin(Math.PI * k);
        const g = ctx.createLinearGradient(tx * dpr, ty * dpr, hx * dpr, hy * dpr);
        g.addColorStop(0, 'rgba(150,225,255,0)');
        g.addColorStop(0.7, `rgba(200,255,60,${0.35 * a})`);
        g.addColorStop(1, `rgba(255,255,255,${0.95 * a})`);
        ctx.strokeStyle = g;
        ctx.lineCap = 'round';
        ctx.lineWidth = 2 * dpr;
        ctx.beginPath();
        ctx.moveTo(tx * dpr, ty * dpr);
        ctx.lineTo(hx * dpr, hy * dpr);
        ctx.stroke();
        const hs = 9 * dpr * (0.6 + 0.4 * a);
        ctx.globalAlpha = a;
        ctx.drawImage(sprites.glint, hx * dpr - hs, hy * dpr - hs, hs * 2, hs * 2);
        ctx.globalAlpha = 1;
        if (Math.random() < 0.5) {
          motes.push({ x: hx, y: hy, vx: 0, vy: 12, born: now, life: 600, size: 1.6, tint: 'ice' });
        }
      }

      const dt = 1 / 60;
      for (let i = motes.length - 1; i >= 0; i -= 1) {
        const m = motes[i];
        const k = (now - m.born) / m.life;
        if (k >= 1) {
          motes.splice(i, 1);
          continue;
        }
        m.vx *= 0.93;
        m.vy = m.vy * 0.93 + 2.2;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        ctx.globalAlpha = (1 - k) * (0.7 + 0.3 * Math.sin(now / 60 + i));
        const s = m.size * dpr;
        ctx.drawImage(m.glint ? sprites.glint : sprites[m.tint], m.x * dpr - s, m.y * dpr - s, s * 2, s * 2);
      }
      ctx.globalAlpha = 1;

      if (streaks.length || motes.length) frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const shoot = () => {
      if (visible && !document.hidden && !swirling.current) {
        const w = layer.clientWidth;
        const h = Math.min(layer.clientHeight, window.innerHeight);
        const fromLeft = Math.random() < 0.5;
        const x = fromLeft ? rand(-40, w * 0.35) : rand(w * 0.65, w + 40);
        const y = rand(h * 0.02, h * 0.22);
        const dist = rand(w * 0.28, w * 0.45);
        const ang = rand(0.22, 0.42);
        const dx = Math.cos(ang) * dist * (fromLeft ? 1 : -1);
        const dy = Math.sin(ang) * dist;
        streaks.push({ x, y, dx, dy, dist, len: rand(90, 170), born: performance.now(), life: rand(800, 1150) });
        wake();
      }
      shootTimer = window.setTimeout(shoot, rand(SHOOT_MIN_MS, SHOOT_MAX_MS));
    };
    shootTimer = window.setTimeout(shoot, 2200);

    // Pop: a star spins and throws off a ring of stardust.
    const pop = (el) => {
      if (el.classList.contains('is-swirling')) return;
      el.classList.remove('is-popping');
      // Restart the CSS spin.
      void el.offsetWidth;
      el.classList.add('is-popping');
      setTimeout(() => el.classList.remove('is-popping'), 900);
      const lb = layer.getBoundingClientRect();
      const b = el.getBoundingClientRect();
      const cx = b.left - lb.left + b.width / 2;
      const cy = b.top - lb.top + b.height / 2;
      const now = performance.now();
      for (let i = 0; i < 48; i += 1) {
        const a = (i / 48) * Math.PI * 2 + rand(-0.1, 0.1);
        const sp = rand(80, 260);
        const glint = Math.random() < 0.15;
        motes.push({
          x: cx,
          y: cy,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          born: now,
          life: rand(600, 1200),
          size: glint ? rand(4, 7) : rand(1.4, 3.2),
          glint,
          tint: Math.random() < 0.5 ? 'lime' : 'ice',
        });
      }
      wake();
    };
    const stars = starRefs.current.filter(Boolean);
    const onPop = (event) => pop(event.currentTarget);
    stars.forEach((el) => el.addEventListener('pointerdown', onPop));

    // Cursor drift, each star at its own depth.
    let px = 0;
    let py = 0;
    let driftFrame = 0;
    const applyDrift = () => {
      driftFrame = 0;
      if (swirling.current) return;
      stars.forEach((el, i) => {
        const inner = el.querySelector('.star-parallax');
        if (!inner || el.classList.contains('is-swirling')) return;
        const d = STARS[i]?.depth || 10;
        inner.style.transform = `translate3d(${(px * d).toFixed(1)}px, ${(py * d).toFixed(1)}px, 0)`;
      });
    };
    const onMove = (event) => {
      if (event.pointerType === 'touch') return;
      px = (event.clientX / window.innerWidth - 0.5) * 2;
      py = (event.clientY / window.innerHeight - 0.5) * 2;
      if (!driftFrame) driftFrame = requestAnimationFrame(applyDrift);
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(layer);

    return () => {
      window.clearTimeout(shootTimer);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(driftFrame);
      window.removeEventListener('pointermove', onMove);
      stars.forEach((el) => el.removeEventListener('pointerdown', onPop));
      io.disconnect();
      canvas.remove();
    };
  }, []);

  return (
    <div ref={layerRef} aria-hidden className="absolute inset-0 z-20 overflow-hidden pointer-events-none">
      {STARS.map((star, i) => (
        <span
          key={star.variant}
          ref={(el) => {
            starRefs.current[i] = el;
          }}
          className="star-sprinkle absolute"
          style={{ top: star.top, left: star.left, width: star.size, height: star.size }}
        >
          <span className="star-parallax">
            <ChromeStar variant={star.variant} size={star.size} delay={star.delay} />
          </span>
        </span>
      ))}
    </div>
  );
}

function rand(a, b) {
  return a + Math.random() * (b - a);
}
