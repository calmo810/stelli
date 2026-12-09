import React, { useEffect, useState } from 'react';
import HeroVideo from '@/components/home/HeroVideo';
import PhoneHero from '@/components/home/PhoneHero';
import TwoDoors from '@/components/home/TwoDoors';
import MeetCreators from '@/components/home/MeetCreators';
import FaqButton from '@/components/home/FaqButton';
import StarSprinkle from '@/components/home/StarSprinkle';
import Reveal from '@/components/shared/Reveal';

// Phones are everything under Tailwind's md breakpoint, the same line the tab
// bar uses. Laptops and tablets keep the original hero exactly as it was.
const PHONE_QUERY = '(max-width: 767.98px)';

function useIsPhone() {
  const [phone, setPhone] = useState(() => typeof window !== 'undefined' && window.matchMedia(PHONE_QUERY).matches);
  useEffect(() => {
    const query = window.matchMedia(PHONE_QUERY);
    const onChange = (event) => setPhone(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return phone;
}

export default function Home() {
  const phone = useIsPhone();
  return (
    <div className="relative bg-ink">
      {phone ? (
        <PhoneHero />
      ) : (
        /* On laptops the hero sits in a rounded card with a thin ink margin
           (see .home-hero-frame in index.css). */
        <div className="home-hero-frame">
          <div className="home-hero-card relative">
            <StarSprinkle />
            <HeroVideo />
          </div>
        </div>
      )}
      {/* On phones the hero already splits clients from photographers. */}
      {!phone && <Reveal><TwoDoors /></Reveal>}
      <Reveal><MeetCreators /></Reveal>
      <Reveal><FaqButton /></Reveal>
    </div>
  );
}
