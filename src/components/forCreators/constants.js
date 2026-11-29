import { SERVICE_FEE_RATE, clientTotal, creatorPayout } from '@/lib/threadPricing';

/** Where every "Apply" on the For Creators page goes. */
export const APPLY_PATH = '/apply';

/** "14%", read from the same rate checkout charges, so the page never drifts from it. */
export const FEE_PERCENT = `${Math.round(SERVICE_FEE_RATE * 100)}%`;

export const money = (n) =>
  `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

/** The worked example the page uses throughout: a $250 Content Day. */
export const EXAMPLE = {
  price: 250,
  client: clientTotal(250),
  payout: creatorPayout(250),
};
