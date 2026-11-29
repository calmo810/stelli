import { useEffect } from 'react';

/**
 * A pill that follows the pointer inside a zone (Antigravity's "Play intro"
 * cursor). The pill is the host's direct .fc-cpill child; the host gets
 * .fc-cursor-on while it shows. With `selector`, it only shows over matching
 * elements. Mouse and trackpad only: touch screens never see it.
 */
export default function useCursorPill(hostRef, zoneRef = null, selector = null) {
  useEffect(() => {
    const host = hostRef.current;
    const zone = (zoneRef || hostRef).current;
    if (!host || !zone || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;
    const pill = host.querySelector(':scope > .fc-cpill');
    if (!pill) return undefined;

    let tx = 0, ty = 0, x = 0, y = 0, raf = null, on = false;
    const run = () => {
      x += (tx - x) * 0.22;
      y += (ty - y) * 0.22;
      pill.style.setProperty('--x', `${x.toFixed(1)}px`);
      pill.style.setProperty('--y', `${y.toFixed(1)}px`);
      raf = on || Math.abs(tx - x) > 0.5 ? requestAnimationFrame(run) : null;
    };
    const show = (next) => {
      if (next === on) return;
      on = next;
      host.classList.toggle('fc-cursor-on', on);
    };
    const track = (e) => {
      const r = host.getBoundingClientRect();
      tx = e.clientX - r.left;
      ty = e.clientY - r.top;
      if (!raf) raf = requestAnimationFrame(run);
    };
    const enter = (e) => {
      track(e);
      x = tx;
      y = ty;
      show(selector ? Boolean(e.target.closest(selector)) : true);
    };
    const move = (e) => {
      track(e);
      if (selector) show(Boolean(e.target.closest(selector)));
    };
    const leave = () => show(false);

    zone.addEventListener('pointerenter', enter);
    zone.addEventListener('pointermove', move);
    zone.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(raf);
      zone.removeEventListener('pointerenter', enter);
      zone.removeEventListener('pointermove', move);
      zone.removeEventListener('pointerleave', leave);
      host.classList.remove('fc-cursor-on');
    };
  }, [hostRef, zoneRef, selector]);
}
