import { TIER_LEVELS } from '@/lib/creatorProfile';
import { clientPrice } from '@/lib/threadPricing';

/**
 * The Pricing page's numbers: Stelli's suggested range for each package
 * level, shown all-in. Creators set their ranges in TIER_LEVELS (before the
 * fee); clients see them with the fee inside, rounded to the nearest $5
 * ($60–90 becomes $70–105).
 */
const LABELS = { low: 'Quick shoot', mid: 'Standard', high: 'Full shoot' };
const LENGTHS = { low: '30 min', mid: '1 hr', high: '2 hr' };

/** A creator's price as clients see it on the Pricing page: fee included, to the nearest $5. */
const allIn = (price) => Math.round(clientPrice(price) / 5) * 5;

/** Starting price, plus a price range and typical length for each package level. */
export function priceGuide() {
  const tiers = TIER_LEVELS.map(({ k, range }) => ({
    level: k,
    label: LABELS[k],
    range: range.map(allIn),
    length: LENGTHS[k],
  }));
  return { start: tiers[0].range[0], tiers };
}
