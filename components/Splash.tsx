'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

/**
 * A one-second splash: the calligraphy mark breathing in on the paper, a hair
 * line drawing itself underneath, then the whole sheet dissolving.
 *
 * Shown once per session, and only on the home screen. The head script in the
 * layout sets `data-splash="off"` before first paint on later visits, so it never
 * flashes back during navigation.
 */
export default function Splash() {
  const pathname = usePathname() || '/';
  const isHome = pathname === '/';
  const [phase, setPhase] = useState<'show' | 'leave' | 'gone'>('show');

  useEffect(() => {
    if (!isHome) {
      setPhase('gone');
      return;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hold = reduced ? 420 : 1150;
    const out = reduced ? 200 : 620;
    const a = setTimeout(() => setPhase('leave'), hold);
    const b = setTimeout(() => setPhase('gone'), hold + out);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [isHome]);

  if (!isHome || phase === 'gone') return null;

  return (
    <div className="splash" data-leave={phase === 'leave'} aria-hidden="true">
      <span className="splash-mark" />
      <span className="splash-rule" />
    </div>
  );
}
