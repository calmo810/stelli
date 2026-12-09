import { useSyncExternalStore } from 'react';

// The creator portal's laptop layout starts where the side rail appears.
const QUERY = '(min-width: 1024px)';

const subscribe = (onChange) => {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const list = window.matchMedia(QUERY);
  list.addEventListener('change', onChange);
  return () => list.removeEventListener('change', onChange);
};

const snapshot = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(QUERY).matches : true);

/** True on a laptop-size screen (the rail layout), false on a phone or tablet. */
export default function useIsDesktop() {
  return useSyncExternalStore(subscribe, snapshot, () => true);
}
