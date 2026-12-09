import { useEffect, useRef } from 'react';
import { CHROME_STARS } from '@/components/shared/ChromeStar';

// The three chrome stars swirl around a word together, like rings around a
// planet: each passes behind the word across the top and in front of it
// across the bottom, on its own loop, leaving a trail of falling sparkles,
// and each pops into a small burst when its loop ends.
//
// Render it as a direct child of a positioned element that also holds the
// target (so z-index can put the stars behind or in front of the word). The
// target needs position: relative and z-index: 1.
const DURATION = 1500;
const TRAIL_EVERY_MS = 22;

// Each star's loop. Sizes and paddings are in em of the headline. start and
// turns are in full circles; wobble makes the loop swirl in and out. Tilts
// stay small: the word is wide, so a real tilt throws the ends far off it.
const ORBITS = [
  { variant: 'large', size: 0.82, padX: 0.55, padY: 0.32, start: 0.45, turns: 1.15, delay: 0, wobble: 0.08, tilt: -2 },
  { variant: 'medium', size: 0.64, padX: 0.75, padY: 0.4, start: 0.95, turns: 1.3, delay: 110, wobble: 0.12, tilt: 3 },
  { variant: 'small', size: 0.5, padX: 0.3, padY: 0.18, start: 0.7, turns: 1.55, delay: 220, wobble: 0.1, tilt: -3 },
];

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export default function OrbitStar({ targetRef }) {
  const starRefs = useRef([]);

  useEffect(() => {
    const stars = starRefs.current.filter(Boolean);
    const target = targetRef.current;
    const layer = stars[0]?.parentElement;
    if (stars.length !== ORBITS.length || !target || !layer) return undefined;

    const layerBox = layer.getBoundingClientRect();
    const box = target.getBoundingClientRect();
    const em = parseFloat(getComputedStyle(layer).fontSize) || 40;
    const cx = box.left - layerBox.left + box.width / 2;
    const cy = box.top - layerBox.top + box.height / 2;

    const sparks = new Set();
    const spark = (x, y, z, size, life, dx, dy) => {
      const s = document.createElement('span');
      s.className = 'orbit-spark';
      s.style.cssText = `left:${x}px;top:${y}px;z-index:${z};width:${size}px;height:${size}px;--dx:${dx}px;--dy:${dy}px;animation-duration:${life}ms`;
      layer.appendChild(s);
      sparks.add(s);
      s.addEventListener('animationend', () => {
        s.remove();
        sparks.delete(s);
      });
    };

    const runs = ORBITS.map((o, i) => {
      const tilt = (o.tilt * Math.PI) / 180;
      return {
        ...o,
        el: stars[i],
        rx: box.width / 2 + em * o.padX,
        ry: box.height / 2 + em * o.padY,
        cosT: Math.cos(tilt),
        sinT: Math.sin(tilt),
        lastTrail: 0,
        done: false,
      };
    });

    const start = performance.now();
    let frame = 0;

    const tick = (now) => {
      let running = false;
      for (const r of runs) {
        if (r.done) continue;
        running = true;
        const t = Math.max(0, Math.min(1, (now - start - r.delay) / DURATION));
        const e = easeInOut(t);
        // Clockwise on screen: left, over the top (behind), right, under the
        // bottom (in front).
        const theta = Math.PI * 2 * (r.start + e * r.turns);
        const swirl = 1 + r.wobble * Math.sin(theta * 3);
        const ex = Math.cos(theta) * r.rx * swirl;
        const ey = Math.sin(theta) * r.ry * swirl;
        const x = cx + ex * r.cosT - ey * r.sinT;
        const y = cy + ex * r.sinT + ey * r.cosT;
        const depth = Math.sin(theta);
        const front = depth > 0;
        const z = front ? 2 : 0;
        const grow = Math.min(1, t / 0.1);
        const shrink = t > 0.9 ? 1 - (t - 0.9) / 0.1 : 1;
        const scale = (0.88 + 0.2 * depth) * grow * shrink;

        r.el.style.width = `${r.size}em`;
        r.el.style.height = `${r.size}em`;
        r.el.style.left = `${x}px`;
        r.el.style.top = `${y}px`;
        r.el.style.zIndex = String(z);
        r.el.style.opacity = t > 0 ? String(Math.min(1, grow * 1.5) * (front ? 1 : 0.9)) : '0';
        r.el.style.transform = `translate(-50%, -50%) rotate(${e * 540}deg) scale(${scale})`;

        if (now - r.lastTrail > TRAIL_EVERY_MS && t > 0.04 && t < 0.97) {
          r.lastTrail = now;
          const size = em * (0.06 + Math.random() * 0.09);
          spark(x, y, z, size, 480 + Math.random() * 360, (Math.random() - 0.5) * em * 0.25, em * (0.15 + Math.random() * 0.3));
        }

        if (t >= 1) {
          r.done = true;
          r.el.style.opacity = '0';
          for (let k = 0; k < 7; k += 1) {
            const a = (k / 7) * Math.PI * 2 + Math.random() * 0.4;
            const d = em * (0.3 + Math.random() * 0.3);
            spark(x, y, 2, em * (0.09 + Math.random() * 0.08), 600 + Math.random() * 250, Math.cos(a) * d, Math.sin(a) * d);
          }
        }
      }
      if (running) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      sparks.forEach((s) => s.remove());
      sparks.clear();
    };
  }, [targetRef]);

  return ORBITS.map((o, i) => (
    <img
      key={o.variant}
      ref={(el) => {
        starRefs.current[i] = el;
      }}
      src={CHROME_STARS[o.variant]}
      alt=""
      aria-hidden
      draggable={false}
      className="orbit-star"
    />
  ));
}
