import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { CircleUser, LayoutDashboard, Menu } from 'lucide-react';
import MenuOverlay from './MenuOverlay';
import StelliWordmark from './StelliWordmark';
import { Btn, IconBtn } from '@/components/system';
import useCurrentUser from '@/hooks/useCurrentUser';

const LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/creators', label: 'Browse creators' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/for-creators', label: 'For creators' },
  { to: '/faq', label: 'FAQ' },
];

// Laptop-only versions of the bar's two account buttons: a plain bold text
// link and a big lime pill, like the links in the middle.
const TEXT_LINK =
  'hidden lg:inline-flex min-h-[40px] items-center whitespace-nowrap px-2 mr-1 xl:mr-3 text-[15px] font-semibold text-white transition-opacity hover:opacity-70';
const PILL =
  'hidden lg:inline-flex h-12 items-center whitespace-nowrap rounded-full px-5 xl:px-7 mr-1 text-[15px] font-bold bg-neon-lime text-ink transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_10px_28px_-12px_hsl(var(--neon-lime)/0.65)]';

// inFlow: the bar scrolls away with the page instead of hovering over it. App
// screens (the creator workspace) use this so nothing is ever covered by it.
export default function Navbar({ inFlow = false }) {
  const [open, setOpen] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const headerRef = useRef(null);
  const location = useLocation();
  const { user } = useCurrentUser();

  // Over the home hero the bar stays clear; it turns solid once the photo is
  // gone and only the solid page sits behind it.
  useEffect(() => {
    if (location.pathname !== '/') {
      setPastHero(false);
      return undefined;
    }
    const onScroll = () => {
      const hero = document.querySelector('[data-hero]');
      if (!hero) return;
      const barH = headerRef.current?.offsetHeight || 64;
      setPastHero(hero.getBoundingClientRect().bottom <= barH);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [location.pathname]);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const isHome = location.pathname === '/';
  const solid = !isHome || pastHero;

  return (
    <>
      <header
        ref={headerRef}
        className={`st-ink ${inFlow ? 'relative' : 'fixed top-0'} inset-x-0 z-50 transition-[background-color,border-color] duration-500`}
        style={{
          paddingTop: 'var(--safe-top)',
          background: solid ? 'hsl(var(--ink) / 0.86)' : 'transparent',
          backdropFilter: solid ? 'blur(16px) saturate(1.4)' : 'none',
          WebkitBackdropFilter: solid ? 'blur(16px) saturate(1.4)' : 'none',
          borderBottom: solid ? '1px solid var(--line)' : '1px solid transparent',
        }}
      >
        {/* On laptops the bar is three columns, so the links sit at the true
            center whatever the width of the logo or the buttons. */}
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 md:px-8 lg:grid lg:h-20 lg:grid-cols-[1fr_auto_1fr] lg:px-12">
          <Link to="/" aria-label="Stelli home" className="shrink-0 justify-self-start rounded-lg">
            <StelliWordmark />
          </Link>

          {/* With room to spare, the main doors sit in the bar itself. */}
          <nav aria-label="Primary" className="hidden items-center gap-5 lg:flex xl:gap-10">
            {LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `inline-flex min-h-[40px] items-center whitespace-nowrap text-[15px] transition-colors duration-200 [text-shadow:0_1px_12px_hsl(var(--ink)/0.6)] ${
                    isActive ? 'font-semibold text-neon-lime' : 'font-medium text-white/70 hover:text-white'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2 justify-self-end">
            {user ? (
              <>
                {/* Founders only: the admin page has no other way in. */}
                {user.role === 'admin' && (
                  <IconBtn to="/admin" label="Founder dashboard" title="Founder dashboard">
                    <LayoutDashboard />
                  </IconBtn>
                )}
                <IconBtn to="/account-settings" label="Account" title="Account">
                  <CircleUser />
                </IconBtn>
                <Btn to="/messages" variant="ghost" size="sm" className="hidden md:inline-flex lg:hidden">
                  Messages
                </Btn>
                <Btn to="/portal" variant="lime" size="sm" className="hidden md:inline-flex lg:hidden">
                  Your portal
                </Btn>
                <Link to="/messages" className={TEXT_LINK}>
                  Messages
                </Link>
                <Link to="/portal" className={PILL}>
                  Your portal
                </Link>
              </>
            ) : (
              <>
                <Btn to="/login" variant="ghost" size="sm" className="hidden md:inline-flex lg:hidden">
                  Log in
                </Btn>
                <Btn to="/register" variant="lime" size="sm" className="hidden md:inline-flex lg:hidden">
                  Sign up
                </Btn>
                <Link to="/login" className={TEXT_LINK}>
                  Log in
                </Link>
                <Link to="/register" className={PILL}>
                  Sign up
                </Link>
              </>
            )}
            <IconBtn label="Open menu" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(true)}>
              <Menu />
            </IconBtn>
          </div>
        </div>
      </header>

      <AnimatePresence>{open && <MenuOverlay onClose={() => setOpen(false)} />}</AnimatePresence>
    </>
  );
}
