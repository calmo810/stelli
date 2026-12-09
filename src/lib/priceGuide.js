import { TIER_LEVELS } from '@/lib/creatorProfile';

/**
 * The Pricing page's numbers: Stelli's suggested range for each package
 * level, the same ranges creators see when they set their own prices.
 */
const LABELS = { low: 'Quick shoot', mid: 'Standard', high: 'Full shoot' };
const LENGTHS = { low: '30 min', mid: '1 hr', high: '2 hr' };

/** Starting price, plus a price range and typical length for each package level. */
export function priceGuide() {
  const tiers = TIER_LEVELS.map(({ k, range }) => ({
    level: k,
    label: LABELS[k],
    range,
    length: LENGTHS[k],
  }));
  return { start: tiers[0].range[0], tiers };
}
