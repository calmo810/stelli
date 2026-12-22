/**
 * What the founder dashboard's Today page says, worked out from the records.
 *
 * Pure: it only reads what it is given. Tested in tests/founderToday.test.mjs.
 */
import { toDate } from './format.js';

/** What Stelli is aiming to earn in fees in a week. Change it here. */
export const WEEKLY_GOAL = 400;

const DAY = 86_400_000;

/** Where a booking stands, in the order it moves. Several statuses can share a stage. */
export const STAGES = [
  { key: 'requested', label: 'Requested', tone: 'sky', statuses: ['requested'] },
  { key: 'quoted', label: 'Quoted', tone: 'lilac', statuses: ['quoted'] },
  { key: 'to_pay', label: 'To pay', tone: 'butter', statuses: ['quote_accepted', 'pending', 'awaiting_creator_acceptance'] },
  { key: 'booked', label: 'Booked', tone: 'lime', statuses: ['confirmed', 'in_progress', 'awaiting_delivery'] },
  { key: 'delivered', label: 'Delivered', tone: 'ink', statuses: ['delivered'] },
  { key: 'done', label: 'Done', tone: 'plain', statuses: ['completed'] },
  { key: 'stopped', label: 'Stopped', tone: 'blush', statuses: ['cancelled', 'disputed'] },
];

/** The stage a booking is in. An unknown status counts as requested, so nothing drops out of sight. */
export function stageOf(booking) {
  return STAGES.find((stage) => stage.statuses.includes(booking?.status)) || STAGES[0];
}

/** How many bookings sit in each stage. */
export function stageCounts(bookings = []) {
  const counts = Object.fromEntries(STAGES.map((stage) => [stage.key, 0]));
  for (const booking of bookings) counts[stageOf(booking).key] += 1;
  return counts;
}

const cents = (amount) => Math.round(Number(amount || 0) * 100);

/**
 * Stelli's fee on one paid-out booking: what the client was charged (less tax
 * and refunds) minus what the creator kept. Nothing counts until it pays out.
 */
export function feeOn(booking) {
  if (booking?.payment_status !== 'released') return 0;
  const kept = cents(booking.amount_charged) - cents(booking.tax_amount) - cents(booking.refund_amount);
  const paid = cents(booking.creator_payout) - cents(booking.reversal_amount_done);
  return (kept - paid) / 100;
}

export function feesEarned(bookings = []) {
  return Math.max(0, bookings.reduce((sum, b) => sum + cents(feeOn(b)), 0) / 100);
}

/** Monday, 00:00, of the week a moment falls in, on the founder's own clock. */
export function weekStart(value) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return date;
}

/** Fees by the week they were paid out, oldest first, ending with this week. */
export function weeklyFees(bookings = [], now = new Date(), weeks = 8) {
  const current = weekStart(now);
  const list = Array.from({ length: weeks }, (_, i) => {
    const start = new Date(current);
    start.setDate(start.getDate() - 7 * (weeks - 1 - i));
    return { start, total: 0, current: i === weeks - 1 };
  });
  for (const booking of bookings) {
    const at = toDate(booking.released_at || booking.completed_at);
    if (!at) continue;
    const week = list.find((item) => item.start.getTime() === weekStart(at).getTime());
    if (week) week.total = (cents(week.total) + cents(feeOn(booking))) / 100;
  }
  return list;
}

/** Client money Stelli is holding until photos are delivered. */
export function heldForClients(bookings = []) {
  return (
    bookings
      .filter((b) => ['held', 'partially_refunded'].includes(b.payment_status) && !b.stripe_transfer_id)
      .reduce((sum, b) => sum + cents(b.amount_charged) - cents(b.refund_amount), 0) / 100
  );
}

/** Booked shoots from today on, soonest first. */
export function upcomingShoots(bookings = [], now = new Date()) {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  return bookings
    .filter((b) => stageOf(b).key === 'booked' && toDate(b.event_date) && toDate(b.event_date) >= today)
    .sort((a, b) => `${a.event_date} ${a.event_time || ''}`.localeCompare(`${b.event_date} ${b.event_time || ''}`));
}

/** "Today", "Tomorrow", "In 5 days". */
export function whenLabel(eventDate, now = new Date()) {
  const date = toDate(eventDate);
  if (!date) return 'No date';
  const today = new Date(now);
  today.setHours(12, 0, 0, 0);
  const days = Math.round((date.getTime() - today.getTime()) / DAY);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return days > 1 ? `In ${days} days` : 'Past';
}

const list = (names) =>
  names.length <= 2 ? names.join(' and ') : `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`;

/**
 * Everything waiting on a founder, as one short list: the money and booking
 * queue first (already sorted by urgency), then people waiting for a decision,
 * then live creators who can't be paid yet.
 */
export function needsYou({ queue = [], applications = [], creators = [] }) {
  const items = queue.map((item) => ({
    id: `queue-${item.id}`,
    kind: 'booking',
    urgent: item.urgency <= 2,
    title: item.headline,
    meta: [item.booking?.event_type, item.booking?.event_date && whenShort(item.booking.event_date)].filter(Boolean).join(' · '),
    action: 'Open',
    go: { view: 'needs' },
  }));

  for (const person of applications) {
    items.push({
      id: `application-${person.id}`,
      kind: 'application',
      urgent: false,
      title: `${person.display_name || 'Someone'} applied to join`,
      meta: (person.specialties || []).filter(Boolean).slice(0, 3).join(' · ') || 'New creator application',
      action: 'Review',
      go: { view: 'creators', tab: 'applications' },
    });
  }

  const unpaid = creators.filter((c) => !c.payouts_enabled && !c.under_review);
  if (unpaid.length) {
    const names = unpaid.map((c) => String(c.display_name || 'A creator').trim().split(/\s+/)[0]);
    items.push({
      id: 'payouts',
      kind: 'payouts',
      urgent: false,
      title: `${list(names)} can’t be paid yet`,
      meta: `${unpaid.length} live creator${unpaid.length === 1 ? ' hasn’t' : 's haven’t'} set up payouts`,
      action: 'See who',
      go: { view: 'creators' },
    });
  }
  return items;
}

function whenShort(value) {
  const date = toDate(value);
  return date ? date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
}
