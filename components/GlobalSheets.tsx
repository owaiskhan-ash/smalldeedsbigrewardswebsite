'use client';

import { useEffect } from 'react';
import SearchOverlay from './SearchOverlay';
import SettingsSheet from './SettingsSheet';
import BottomNav from './BottomNav';
import { ui, useUI } from '@/lib/ui';

export default function GlobalSheets() {
  const { search, settings } = useUI();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
      if (typing) return;
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !search && !settings)) {
        e.preventDefault();
        ui.openSearch();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [search, settings]);

  return (
    <>
      <BottomNav />
      <SearchOverlay />
      <SettingsSheet />
    </>
  );
}
