import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { ArrowDownToLine, Rocket } from 'lucide-react';
import Reveal from '@/components/shared/Reveal';
import { SHOOTS } from '@/lib/creatorProfile';
import { startZeroG } from '@/lib/zeroG';
import { SHOOT_TINTS, iconFor } from './shootStyles';
import ShootCaption from './ShootCaption';

/** The shoot types in a zero-g box: they drift, dodge the cursor, can be thrown, and drop when gravity is on. */
export default function ShootJar({ creators = [], loading = false }) {
  const boxRef = useRef(null);
  const engine = useRef(null);
  const reduce = useReducedMotion();
  const [gravity, setGravity] = useState(false);
  const [picked, setPicked] = useState(null);
  const counts = useMemo(
    () => Object.fromEntries(SHOOTS.map((s) => [s, creators.filter((c) => (c.specialties || []).includes(s)).length])),
    [creators],
  );

  useLayoutEffect(() => {
    if (reduce || !boxRef.current) return undefined;
    engine.current = startZeroG(boxRef.current);
    return () => { engine.current?.destroy(); engine.current = null; };
  }, [reduce]);
  useEffect(() => { engine.current?.setGravity(gravity); }, [gravity]);
  useEffect(() => { engine.current?.select(picked); }, [picked]);
  useEffect(() => {
    if (picked == null) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setPicked(null); };
    const onDown = (e) => { if (!e.target.closest('[data-body], [data-caption]')) setPicked(null); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('pointerdown', onDown); };
  }, [picked]);

  const shoot = picked == null ? null : SHOOTS[picked];

  return (
    <section className="fc-shoots" aria-labelledby="fc-shoots-title">
      <Reveal className="fc-wrap">
        <p className="fc-kicker">What clients book on Stelli</p>
        <h2 id="fc-shoots-title" className="fc-shoots__title">Every kind of shoot, from senior portraits to music videos.</h2>
      </Reveal>
      <div className="fc-wrap">
        <div ref={boxRef} className={`fc-jar ${gravity ? 'is-heavy' : ''} ${reduce ? 'fc-jar--static' : ''}`}>
          <ul className="fc-jar__list" aria-label="Shoot types">
            {SHOOTS.map((name, i) => {
              const Icon = iconFor(name);
              return (
                <li key={name}>
                  <button
                    type="button"
                    data-body
                    aria-pressed={picked === i}
                    className={`fc-chip ${SHOOT_TINTS[i % SHOOT_TINTS.length]} ${picked === i ? 'is-picked' : ''}`}
                    onClick={() => setPicked((p) => (p === i ? null : i))}
                  >
                    <span aria-hidden="true"><Icon /></span>{name}
                  </button>
                </li>
              );
            })}
          </ul>
          <ShootCaption shoot={shoot} count={shoot ? counts[shoot] : 0} loading={loading} />
        </div>
        <div className="fc-jar__bar">
          <p className="fc-jar__hint">{reduce ? 'Tap a shoot to see who on Stelli shoots it.' : 'Grab a shoot and throw it. Tap one to see who on Stelli shoots it.'}</p>
          {!reduce && (
            <button type="button" className="fc-pill fc-pill--ink fc-pill--sm fc-jar__toggle" aria-pressed={gravity} onClick={() => setGravity((g) => !g)}>
              {gravity ? <Rocket aria-hidden="true" /> : <ArrowDownToLine aria-hidden="true" />}
              {gravity ? 'Back to zero-g' : 'Turn gravity on'}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
