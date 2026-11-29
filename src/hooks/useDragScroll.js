import { useEffect, useState } from 'react';

/**
 * A horizontal rail you can drag with a mouse (touch already swipes), with
 * edge state for prev/next buttons. A drag never turns into a click.
 */
export default function useDragScroll(trackRef, deps = []) {
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;
    const sync = () => setEdges({
      start: track.scrollLeft < 8,
      end: track.scrollLeft + track.clientWidth >= track.scrollWidth - 8,
    });
    let down = null;
    let moved = 0;
    const onDown = (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = { x: e.clientX, left: track.scrollLeft };
      moved = 0;
    };
    const onMove = (e) => {
      if (!down) return;
      const dx = e.clientX - down.x;
      moved = Math.max(moved, Math.abs(dx));
      if (moved > 6) {
        track.classList.add('is-dragging');
        track.scrollLeft = down.left - dx;
      }
    };
    const onUp = () => {
      if (!down) return;
      down = null;
      const left = track.scrollLeft;
      track.classList.remove('is-dragging');
      track.scrollLeft = left;
    };
    const onClick = (e) => {
      if (moved > 6) { e.preventDefault(); e.stopPropagation(); moved = 0; }
    };
    sync();
    track.addEventListener('scroll', sync, { passive: true });
    track.addEventListener('pointerdown', onDown);
    track.addEventListener('click', onClick, true);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('resize', sync);
    return () => {
      track.removeEventListener('scroll', sync);
      track.removeEventListener('pointerdown', onDown);
      track.removeEventListener('click', onClick, true);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', sync);
    };
    // deps re-run the sync when the rail's contents change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackRef, ...deps]);

  const scrollBy = (direction) => {
    const track = trackRef.current;
    const card = track?.firstElementChild;
    const step = (card?.getBoundingClientRect().width || 320) + 18;
    track?.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  return { edges, scrollBy };
}
