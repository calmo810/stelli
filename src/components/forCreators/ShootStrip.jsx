import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import {
  Camera, GraduationCap, Heart, Megaphone, Moon, Music, Newspaper, Package, PartyPopper, Trophy, UserRound, Users,
} from 'lucide-react';
import Reveal from '@/components/shared/Reveal';
import { SHOOTS } from '@/lib/creatorProfile';

const ICONS = {
  Portraits: Camera, Graduation: GraduationCap, Couples: Heart, Events: PartyPopper, Nightlife: Moon, Editorial: Newspaper,
  Commercial: Megaphone, 'Music Videos': Music, Product: Package, Family: Users, Sports: Trophy, Headshots: UserRound,
};
const TINTS = ['fc-t-lime', 'fc-t-sky', 'fc-t-blush', 'fc-t-butter', 'fc-t-lilac', 'fc-t-peach'];
const ROWS = [SHOOTS.slice(0, Math.ceil(SHOOTS.length / 2)), SHOOTS.slice(Math.ceil(SHOOTS.length / 2))];

/** The shoot types a creator can list, drifting into line as the strip scrolls in. */
export default function ShootStrip() {
  const ref = useRef(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const section = ref.current;
    if (!section || reduce) return undefined;
    const rows = [...section.querySelectorAll('.fc-shoots__row')].map((row) => [...row.children]);
    let raf = null;
    const scrub = () => {
      raf = null;
      const r = section.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (window.innerHeight - r.top) / (window.innerHeight * 0.95)));
      rows.forEach((row, ri) => row.forEach((chip, i) => {
        const dir = (i + ri) % 2 === 0 ? -1 : 1;
        chip.style.transform = `translate3d(0, ${(dir * (28 + i * 9) * (1 - p)).toFixed(1)}px, 0)`;
        chip.style.opacity = (0.25 + 0.75 * p).toFixed(3);
      }));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(scrub); };
    scrub();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, [reduce]);

  return (
    <section ref={ref} className="fc-shoots" aria-labelledby="fc-shoots-title">
      <Reveal className="fc-wrap">
        <p className="fc-kicker">What clients book on Stelli</p>
        <h2 id="fc-shoots-title" className="fc-shoots__title">Every kind of shoot, from senior portraits to music videos.</h2>
      </Reveal>
      <div className="fc-shoots__rows">
        {ROWS.map((row, ri) => (
          <ul key={ri} className="fc-shoots__row">
            {row.map((shoot, i) => {
              const Icon = ICONS[shoot] || Camera;
              return <li key={shoot} className={`fc-chip ${TINTS[(i + ri * 3) % TINTS.length]}`}><span aria-hidden="true"><Icon /></span>{shoot}</li>;
            })}
          </ul>
        ))}
      </div>
    </section>
  );
}
