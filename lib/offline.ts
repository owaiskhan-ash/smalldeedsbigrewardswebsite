'use client';

import { useSyncExternalStore } from 'react';

export type OfflineState = 'unsupported' | 'registering' | 'ready' | 'caching' | 'complete' | 'error';

export type OfflineStatus = {
  state: OfflineState;
  done: number;
  total: number;
};

let status: OfflineStatus = { state: 'registering', done: 0, total: 0 };
const listeners = new Set<() => void>();

function set(next: Partial<OfflineStatus>) {
  status = { ...status, ...next };
  listeners.forEach((l) => l());
}

export function subscribeOffline(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export const getOfflineStatus = () => status;

const serverStatus: OfflineStatus = { state: 'registering', done: 0, total: 0 };

export function useOfflineStatus(): OfflineStatus {
  return useSyncExternalStore(subscribeOffline, getOfflineStatus, () => serverStatus);
}

export async function bootOffline(routes: string[]) {
  if (typeof window === 'undefined') return;
  if (!('serviceWorker' in navigator)) {
    set({ state: 'unsupported' });
    return;
  }
  if (process.env.NODE_ENV !== 'production') {
    set({ state: 'unsupported' });
    return;
  }

  try {
    const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    const ready = await navigator.serviceWorker.ready;
    set({ state: 'ready', total: routes.length });

    navigator.serviceWorker.addEventListener('message', (event) => {
      const data = event.data;
      if (data?.type === 'warm-progress') {
        set({ state: 'caching', done: data.done, total: data.total });
        if (data.done >= data.total) set({ state: 'complete' });
      }
    });

    // Ask the service worker to store every page for offline reading,
    // but only once the browser is idle so first paint stays quick.
    const start = () => {
      const worker = reg.active || ready.active;
      worker?.postMessage({ type: 'warm', urls: routes });
    };
    if ('requestIdleCallback' in window) {
      (window as unknown as { requestIdleCallback: (cb: () => void, o?: object) => void })
        .requestIdleCallback(start, { timeout: 4000 });
    } else {
      setTimeout(start, 2500);
    }
  } catch {
    set({ state: 'error' });
  }
}
