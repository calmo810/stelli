/** Mirrors base44/shared/money.ts so the thread can show the same numbers. */
export const SERVICE_FEE_RATE = 0.14;

const toCents = (amount) => {
  const value = Number(amount);
  return Number.isFinite(value) ? Math.round(value * 100) : 0;
};

/**
 * What the client sees and pays for a price the creator set: the price with
 * Stelli's 14% inside it, to the nearest whole dollar ($100 shows as $114).
 * Never less than the creator's price.
 */
export function clientPrice(amount) {
  const cents = toCents(amount);
  if (cents <= 0) return 0;
  const nearest = Math.round((cents * 11400) / 1_000_000) * 100;
  return Math.max(nearest, Math.ceil(cents / 100) * 100) / 100;
}

/** The all-in total for a quote and the add-ons picked on it: each line all-in, then summed. */
export function clientTotal(amount, addOns = []) {
  return (addOns || []).reduce((sum, addOn) => sum + clientPrice(addOn?.price), clientPrice(amount));
}

/** Stelli's client-side share inside an all-in price. */
export function serviceFee(amount) {
  return Math.round((clientPrice(amount) - Number(amount || 0)) * 100) / 100;
}

export function creatorPayout(amount) {
  return Math.round(Number(amount || 0) * (1 - SERVICE_FEE_RATE) * 100) / 100;
}
