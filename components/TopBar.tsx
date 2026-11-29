'use client';

import { useEffect, useState } from 'react';
import { ui } from '@/lib/ui';
import { Search, Sliders, Star } from './Icons';

export default function TopBar({ compact = false }: { compact?: boolean }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 6);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className="topbar" data-scrolled={scrolled}>
      <a href="/" className="brand" aria-label="Home">
        <span className="star">
          <Star size={15} />
        </span>
        <span>Small Deeds</span>
      </a>
      <span className="spacer" />
      <button className="icon-btn" onClick={() => ui.openSearch()} aria-label="Search">
        <Search />
      </button>
      <button className="icon-btn" onClick={() => ui.openSettings()} aria-label="Reading settings">
        <Sliders />
      </button>
    </header>
  );
}
