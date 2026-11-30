import React from 'react';
import PageShell from '@/components/shared/PageShell';
import { PageHeader, Card, Btn } from '@/components/system';

/** What Stelli is, who it is for, and who builds it. */
export default function About() {
  return (
    <PageShell width="reading">
      <PageHeader
        kicker="About Stelli"
        title="The photographer you need is already on campus."
        lede="Stelli is a photography marketplace for Elon University: browse vetted creators, request a date, and book the shoot in one place."
      />

      <div className="mt-8 space-y-5 text-[16px] leading-[1.75] text-fg-2">
        <p>
          Stelli is a photography booking marketplace built for Elon University. Instead of hunting
          through group chats for someone with a camera, you browse a hand-picked collective of
          photographers, look at real shoots from campus and around town, and request the date you
          need. The creator replies with a quote, you accept it, and the shoot is booked.
        </p>
        <p>
          Every creator on Stelli is reviewed by a person before their profile goes live. Profiles
          show the work, the specialties and the person behind the camera, so you know what you are
          booking before you book it. If a photographer is on Stelli, someone here has looked at
          their portfolio and said yes.
        </p>
        <p>
          For clients, Stelli covers the moments people actually hire photographers for: headshots,
          senior portraits, date parties, club and team events, concerts, product photos and
          graduation weekend. For photographers, it replaces a dozen scattered DMs with one link — a
          profile that takes requests, holds the payment and keeps every booking in one place.
        </p>
        <p>
          Money is held until the photos are delivered, so both sides finish the shoot the way it
          was agreed, and the price, the date and the agreement are written down instead of
          remembered. Stelli is designed, built and run by a small independent team based in Elon,
          North Carolina. We started with one campus on purpose.
        </p>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        <Card tone="soft">
          <p className="st-kicker mb-2">For clients</p>
          <p className="text-[15px] leading-[1.7] text-fg-2">
            Find a creator who shoots what you need, request your date, and pay once the quote is
            agreed. Your photos arrive in a private album you can share.
          </p>
        </Card>
        <Card tone="soft">
          <p className="st-kicker mb-2">For creators</p>
          <p className="text-[15px] leading-[1.7] text-fg-2">
            One profile link instead of scattered posts. Take requests, send quotes, deliver the
            gallery, and get paid when the work lands.
          </p>
        </Card>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Btn to="/creators" variant="lime" arrow="end">
          Browse creators
        </Btn>
        <Btn to="/contact" variant="outline">
          Contact us
        </Btn>
      </div>
    </PageShell>
  );
}