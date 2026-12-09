import React from 'react';
import HeroVideo from '@/components/home/HeroVideo';
import HeroDesk from '@/components/home/HeroDesk';
import TwoDoors from '@/components/home/TwoDoors';
import MeetCreators from '@/components/home/MeetCreators';
import FaqButton from '@/components/home/FaqButton';
import StarSprinkle from '@/components/home/StarSprinkle';
import Reveal from '@/components/shared/Reveal';
import useIsDesktop from '@/hooks/useIsDesktop';

export default function Home() {
  // Laptops get the dark card hero with its own header; phones and tablets
  // keep the full-bleed photo hero.
  const isDesktop = useIsDesktop();
  return (
    <div className="relative bg-ink">
      {isDesktop ? (
        <HeroDesk />
      ) : (
        <div className="relative">
          <StarSprinkle />
          <HeroVideo />
        </div>
      )}
      <Reveal><TwoDoors /></Reveal>
      <Reveal><MeetCreators /></Reveal>
      <Reveal><FaqButton /></Reveal>
    </div>
  );
}
