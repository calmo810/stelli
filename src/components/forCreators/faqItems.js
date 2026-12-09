import { clientTotal, creatorPayout } from '@/lib/threadPricing';
import { FEE_PERCENT, money } from './constants';

/** Creator questions, answered from the Terms. Keep in step with src/lib/termsText.js. */
export const FAQ_ITEMS = [
  {
    q: 'Who can apply?',
    a: [
      "Photographers and filmmakers. Admission is by application: the founders review your portfolio and decide whether to admit you to the Constellation Collective. Being admitted doesn't guarantee a set number of bookings.",
      'Stelli is piloting at Elon University first, and is built for New York City.',
    ],
  },
  {
    q: 'What does Stelli cost me?',
    a: [
      `A ${FEE_PERCENT} platform fee on your agreed price, including any add-ons the client buys, taken from your payout. Clients see all-in prices with their own service fee inside, so on a $100 shoot the client sees and pays ${money(clientTotal(100))} and you receive ${money(creatorPayout(100))}. Tips are passed to you without Stelli's fee.`,
    ],
  },
  {
    q: 'When do I get paid?',
    a: [
      "The client pays when the booking is confirmed, and Stelli holds it. Your payout is released through Stripe after you upload the edited files and they're available to the client. You'll set up a Stripe account during onboarding.",
    ],
  },
  {
    q: 'What happens if a client cancels?',
    a: [
      `72 hours or more before the shoot, the client gets a full refund. Between 48 and 72 hours, you keep 50% of your price. Under 48 hours, or if the client doesn't show, you keep 100%. Stelli's ${FEE_PERCENT} fee applies to whatever you keep.`,
    ],
  },
  {
    q: 'What do I have to deliver, and when?',
    a: [
      'Unless your Booking Contract says otherwise: unedited previews within 3 business days of the shoot, edited files within 7 days, and one round of reasonable revisions. The Candid and The Content Day include 30 edited photos, plus whatever else your listing offers.',
    ],
  },
  {
    q: 'Who owns the photos?',
    a: [
      "Once the client has paid and you've delivered, copyright in the delivered files transfers to the client. You keep your undelivered frames, presets, LUTs and know-how. You can show delivered work on your Stelli profile or social media when the client approves it on Stelli.",
    ],
  },
  {
    q: 'Will Stelli use my work to train AI?',
    a: [
      "No. Stelli doesn't use booking photos or footage for AI editing, tagging, facial recognition or model training, and doesn't let its providers train on them either.",
    ],
  },
];
