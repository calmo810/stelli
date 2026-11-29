import { DURATIONS } from '@/lib/creatorProfile';

/**
 * The Pricing page's numbers, worked out from creators' own packages so the
 * page never drifts from what creators actually charge. Only typical
 * (median) figures are shown, and only when at least MIN_CREATORS creators
 * have a package at that level, so no one creator's price stands alone.
 */
export const MIN_CREATORS = 2;
const LEVELS = [
  { level: 'low', label: 'Quick' },
  { level: 'mid', label: 'Standard' },
  { level: 'high', label: 'Full shoot' },
];

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

/** Rounded to the nearest $5, so the page reads "around $80", not "$82.50". */
export const roundTo5 = (n) => Math.round(n / 5) * 5;

const priced = (creator) => (creator?.pricing_tiers || []).filter((t) => Number(t?.price) > 0);

function lengthRange(packs) {
  const spots = packs.map((p) => DURATIONS.indexOf(p.duration)).filter((i) => i >= 0).sort((a, b) => a - b);
  if (!spots.length) return null;
  const [first, last] = [DURATIONS[spots[0]], DURATIONS[spots[spots.length - 1]]];
  return first === last ? first : `${first} – ${last}`;
}

/** Typical starting price, plus a typical price and length for each package level. */
export function priceGuide(creators = []) {
  const bookable = creators.filter((c) => !c.under_review);
  const starts = bookable.map(priced).filter((packs) => packs.length).map((packs) => Math.min(...packs.map((p) => Number(p.price))));

  const tiers = LEVELS.map(({ level, label }) => {
    const packs = bookable.map((c) => priced(c).find((t) => t.tier === level)).filter(Boolean);
    const enough = packs.length >= MIN_CREATORS;
    return {
      level,
      label,
      typical: enough ? roundTo5(median(packs.map((p) => Number(p.price)))) : null,
      length: enough ? lengthRange(packs) : null,
    };
  });

  return {
    start: starts.length >= MIN_CREATORS ? roundTo5(median(starts)) : null,
    tiers,
  };
}
