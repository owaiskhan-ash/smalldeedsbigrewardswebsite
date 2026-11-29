'use client';

import { useEffect } from 'react';
import { hadiths } from '@/lib/data';
import { initStore } from '@/lib/store';
import { bootOffline } from '@/lib/offline';

const routes = [
  '/',
  '/saved/',
  ...hadiths.map((h) => `/read/${h.id}/`),
];

export default function AppBoot() {
  useEffect(() => {
    initStore();
    bootOffline(routes);
  }, []);

  return null;
}
