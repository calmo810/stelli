import test from 'node:test';
import assert from 'node:assert/strict';
import {
  feeOn,
  feesEarned,
  heldForClients,
  needsYou,
  stageCounts,
  stageOf,
  upcomingShoots,
  weeklyFees,
  weekStart,
  whenLabel,
} from '../src/lib/founderToday.js';

const NOW = new Date(2026, 11, 21, 22, 5); // Monday, Dec 21, 2026, in the evening
const paidOut = {
  status: 'completed',
  payment_status: 'released',
  amount_charged: 22.8,
  creator_payout: 17.2,
  released_at: new Date(2026, 11, 16, 9).toISOString(),
};

test('a fee is both sides of the 14%, and only once the booking pays out', () => {
  assert.equal(feeOn(paidOut), 5.6);
  assert.equal(feeOn({ ...paidOut, payment_status: 'held' }), 0);
  assert.equal(feeOn({ ...paidOut, tax_amount: 1.5, amount_charged: 24.3 }), 5.6);
  assert.equal(feesEarned([paidOut, paidOut, { ...paidOut, payment_status: 'refunded' }]), 11.2);
});

test('weeks start on Monday and end with this one', () => {
  assert.equal(weekStart(NOW).getDate(), 21);
  assert.equal(weekStart(new Date(2026, 11, 20, 23)).getDate(), 14); // Sunday belongs to the week before
  const weeks = weeklyFees([paidOut, { ...paidOut, released_at: '2020-01-01T00:00:00Z' }], NOW);
  assert.equal(weeks.length, 8);
  assert.equal(weeks[7].current, true);
  assert.equal(weeks[7].total, 0);
  assert.equal(weeks[6].total, 5.6);
});

test('held money leaves out what was refunded or already sent on', () => {
  assert.equal(
    heldForClients([
      { payment_status: 'held', amount_charged: 114 },
      { payment_status: 'partially_refunded', amount_charged: 100, refund_amount: 40 },
      { payment_status: 'held', amount_charged: 50, stripe_transfer_id: 'tr_1' },
      { payment_status: 'pending', amount_charged: 80 },
    ]),
    174
  );
});

test('every status lands in a stage, even one nobody has seen before', () => {
  assert.equal(stageOf({ status: 'quote_accepted' }).key, 'to_pay');
  assert.equal(stageOf({ status: 'brand_new' }).key, 'requested');
  const counts = stageCounts([{ status: 'confirmed' }, { status: 'in_progress' }, { status: 'cancelled' }]);
  assert.equal(counts.booked, 2);
  assert.equal(counts.stopped, 1);
});

test('upcoming keeps today, drops yesterday, and sorts by day then time', () => {
  const shoot = (id, event_date, event_time, status = 'confirmed') => ({ id, event_date, event_time, status });
  const ids = upcomingShoots(
    [shoot('late', '2026-12-22', '18:00'), shoot('past', '2026-12-20', '10:00'), shoot('today', '2026-12-21', '09:00'), shoot('early', '2026-12-22', '08:00'), shoot('asked', '2026-12-23', '08:00', 'requested')],
    NOW
  ).map((s) => s.id);
  assert.deepEqual(ids, ['today', 'early', 'late']);
  assert.equal(whenLabel('2026-12-21', NOW), 'Today');
  assert.equal(whenLabel('2026-12-22', NOW), 'Tomorrow');
  assert.equal(whenLabel('2026-12-30', NOW), 'In 9 days');
});

test('needs you: the queue, then applications, then creators who can’t be paid', () => {
  const items = needsYou({
    queue: [{ id: 'b1', urgency: 1, headline: 'Jordan disputed the charge', booking: { event_type: 'Graduation', event_date: '2026-12-10' } }],
    applications: [{ id: 'a1', display_name: 'Priya', specialties: ['Events'] }],
    creators: [
      { display_name: 'Elise Whitaker' },
      { display_name: 'Wyatt Trundle', payouts_enabled: false },
      { display_name: 'Emily Novak', payouts_enabled: true },
      { display_name: 'On Hold', under_review: true },
    ],
  });
  assert.deepEqual(items.map((i) => i.kind), ['booking', 'application', 'payouts']);
  assert.equal(items[0].urgent, true);
  assert.equal(items[0].meta, 'Graduation · Dec 10');
  assert.equal(items[2].title, 'Elise and Wyatt can’t be paid yet');
  assert.equal(items[2].meta, '2 live creators haven’t set up payouts');
  assert.deepEqual(needsYou({}), []);
});
