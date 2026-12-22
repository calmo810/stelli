import React from 'react';
import HeroVideo from '@/components/home/HeroVideo';
import TwoDoors from '@/components/home/TwoDoors';
import MeetCreators from '@/components/home/MeetCreators';
import FaqButton from '@/components/home/FaqButton';
import StarSprinkle from '@/components/home/StarSprinkle';
import Reveal from '@/components/shared/Reveal';
import '@/styles/home.css';

export default function Home() {
  return (
    <div className="relative bg-ink">
      {/* On laptops the hero sits in a rounded card with a thin ink margin
          (see .home-hero-frame in index.css); phones stay full-bleed. */}
      <div className="home-hero-frame">
        <div className="home-hero-card relative">
          <StarSprinkle />
          <HeroVideo />
        </div>
      </div>
      <div className="home">
        <Reveal><TwoDoors /></Reveal>
        <Reveal><MeetCreators /></Reveal>
        <Reveal><FaqButton /></Reveal>
      </div>
    </div>
  );
}