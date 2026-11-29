'use client';

import { useSyncExternalStore } from 'react';

export type UIState = { search: boolean; settings: boolean };

let state: UIState = { search: false, settings: false };
const listeners = new Set<() => void>();

function set(patch: Partial<UIState>) {
  state = { ...state, ...patch };
  if (typeof document !== 'undefined') {
    document.documentElement.style.overflow = state.search || state.settings ? 'hidden' : '';
  }
  listeners.forEach((l) => l());
}

export const ui = {
  subscribe(cb: () => void) {
    listeners.add(cb);
    return () => {
      listeners.delete(cb);
    };
  },
  get: () => state,
  openSearch: () => set({ search: true }),
  closeSearch: () => set({ search: false }),
  openSettings: () => set({ settings: true }),
  closeSettings: () => set({ settings: false }),
  closeAll: () => set({ search: false, settings: false }),
};

const serverState: UIState = { search: false, settings: false };

export function useUI(): UIState {
  return useSyncExternalStore(ui.subscribe, ui.get, () => serverState);
}
