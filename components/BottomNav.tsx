'use client';

import { usePathname } from 'next/navigation';
import { ui } from '@/lib/ui';
import { useStore } from '@/lib/store';
import { PLAY_URL } from '@/lib/site';
import { Bookmark, Home, Play, Search } from './Icons';

export default function BottomNav() {
  const pathname = usePathname() || '/';
  const bookmarks = useStore((s) => s.bookmarks);
  const isReader = pathname.startsWith('/read');
  if (isReader) return null;

  return (
    <nav className="bottom-nav" aria-label="Main">
      <a href="/" data-active={pathname === '/'}>
        <Home size={19} />
        Read
      </a>
      <button onClick={() => ui.openSearch()}>
        <Search size={19} />
        Search
      </button>
      <a href="/saved/" data-active={pathname.startsWith('/saved')}>
        <span style={{ position: 'relative', display: 'grid', placeItems: 'center' }}>
          <Bookmark size={19} />
          {bookmarks.length > 0 && (
            <span
              style={{
                position: 'absolute',
                top: -3,
                right: -6,
                width: 6,
                height: 6,
                borderRadius: 99,
                background: 'var(--gold)',
              }}
            />
          )}
        </span>
        Saved
      </a>
      <a
        href={PLAY_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Android app on Google Play"
      >
        <Play size={19} />
        App
      </a>
    </nav>
  );
}
