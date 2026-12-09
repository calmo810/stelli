import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { CircleUser, LayoutDashboard, Menu } from 'lucide-react';
import MenuOverlay from './MenuOverlay';
import StelliWordmark from './StelliWordmark';
import { Btn, IconBtn } from '@/components/system';
import useCurrentUser from '@/hooks/useCurrentUser';

const LINKS = [
  { to: '/creators', label: 'Browse creators' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/for-creators', label: 'For creators' },
  { to: '/faq', label: 'FAQ' },
];

// inFlow: the bar scrolls away with the page instead of hovering over it. App
// screens (the creator workspace) use this so nothing is ever covered by it.
export default function Navbar({ inFlow = false }) {
  const [open, setOpen] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  // On laptops the home hero carries its own header inside the card, so this
  // bar stays tucked away until that header has scrolled off.
  const location = useLocation();
  const [heroNavShown, setHeroNavShown] = useState(
    () => location.pathname === '/' && typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches
  );
  const headerRef = useRef(null);
  const { user } = useCurrentUser();

  // Over the home hero the bar stays clear; it turns solid once the photo is
  // gone and only the solid page sits behind it.
  useEffect(() => {
    if (location.pathname !== '/') {
      setPastHero(false);
      setHeroNavShown(false);
      return undefined;
    }
    const onScroll = () => {
      const heroNav = document.querySelector('[data-hero-nav]');
      setHeroNavShown(Boolean(heroNav) && heroNav.getBoundingClientRect().bottom > 0);
      const hero = document.querySelector('[data-hero]');
      if (!hero) return;
      const barH = headerRef.current?.offsetHeight || 64;
      // With the card header gone the bar sits over the card, so it goes solid.
      setPastHero(Boolean(heroNav) || hero.getBoundingClientRect().bottom <= barH);
    };
    onScroll();
    // The hero can mount a beat later than this bar (page transitions).
    const recheck = [60, 450, 900].map((ms) => setTimeout(onScroll, ms));
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      recheck.forEach(clearTimeout);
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
        className={`st-ink ${inFlow ? 'relative' : 'fixed top-0'} inset-x-0 z-50 transition-[background-color,border-color,transform,opacity] duration-500`}
        aria-hidden={heroNavShown || undefined}
        inert={heroNavShown ? '' : undefined}
        style={{
          ...(heroNavShown && { transform: 'translateY(-100%)', opacity: 0, pointerEvents: 'none' }),
          paddingTop: 'var(--safe-top)',
          background: solid ? 'hsl(var(--ink) / 0.86)' : 'transparent',
          backdropFilter: solid ? 'blur(16px) saturate(1.4)' : 'none',
          WebkitBackdropFilter: solid ? 'blur(16px) saturate(1.4)' : 'none',
          borderBottom: solid ? '1px solid var(--line)' : '1px solid transparent',
        }}
      >
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 md:px-8">
          <Link to="/" aria-label="Stelli home" className="shrink-0 rounded-lg">
            <StelliWordmark />
          </Link>

          {/* With room to spare, the main doors sit in the bar itself. */}
          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
            {LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `inline-flex min-h-[40px] items-center rounded-full px-4 text-[14px] font-semibold transition-colors ${
                    isActive ? 'bg-fill text-fg' : 'text-fg-2 hover:bg-fill-2 hover:text-fg'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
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
                <Btn to="/messages" variant="ghost" size="sm" className="hidden md:inline-flex">
                  Messages
                </Btn>
                <Btn to="/portal" variant="lime" size="sm" className="hidden md:inline-flex">
                  Your portal
                </Btn>
              </>
            ) : (
              <>
                <Btn to="/login" variant="ghost" size="sm" className="hidden md:inline-flex">
                  Log in
                </Btn>
                <Btn to="/register" variant="lime" size="sm" className="hidden md:inline-flex">
                  Sign up
                </Btn>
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
