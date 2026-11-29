'use client';

import { useSyncExternalStore } from 'react';

export type Theme = 'system' | 'light' | 'dark';

export type Prefs = {
  theme: Theme;
  scale: number; // reader font scale
  arabic: boolean; // show the Arabic text block
};

export type LastRead = { id: number; at: number };

export type State = {
  prefs: Prefs;
  bookmarks: number[];
  /** furthest read ratio per hadith (0-1) */
  progress: Record<string, number>;
  /** exact scroll position per hadith (0-1), used to resume */
  pos: Record<string, number>;
  read: number[];
  last: LastRead | null;
  history: number[];
};

export const STORAGE_KEY = 'sdbr.v1';

const defaults: State = {
  prefs: { theme: 'system', scale: 1, arabic: true },
  bookmarks: [],
  progress: {},
  pos: {},
  read: [],
  last: null,
  history: [],
};

let state: State = defaults;
let loaded = false;
const listeners = new Set<() => void>();
let persistTimer: ReturnType<typeof setTimeout> | null = null;

function emit() {
  for (const l of listeners) l();
}

function writeNow() {
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage blocked — the app keeps working in memory */
  }
}

function persist() {
  if (typeof window === 'undefined') return;
  if (persistTimer) return;
  persistTimer = setTimeout(writeNow, 350);
}

function applyTheme() {
  const t = state.prefs.theme;
  const root = document.documentElement;
  const dark =
    t === 'dark' ||
    (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  root.dataset.theme = dark ? 'dark' : 'light';
  root.style.colorScheme = dark ? 'dark' : 'light';
}

function applyScale() {
  document.documentElement.style.setProperty('--reading-scale', String(state.prefs.scale));
}

function hydrate(notify = true) {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<State>;
      state = {
        ...defaults,
        ...parsed,
        prefs: { ...defaults.prefs, ...(parsed.prefs || {}) },
        bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
        read: Array.isArray(parsed.read) ? parsed.read : [],
        history: Array.isArray(parsed.history) ? parsed.history : [],
        progress: parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : {},
        pos: parsed.pos && typeof parsed.pos === 'object' ? parsed.pos : {},
      };
    }
  } catch {
    state = defaults;
  }
  applyTheme();
  applyScale();
  if (notify) emit();
}

export function initStore() {
  if (typeof window === 'undefined') return;
  hydrate();
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) {
      loaded = false;
      hydrate();
    }
  });
  window.addEventListener('pagehide', writeNow);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') writeNow();
  });
}

function update(patch: Partial<State> | ((s: State) => Partial<State>)) {
  const p = typeof patch === 'function' ? patch(state) : patch;
  state = { ...state, ...p };
  persist();
  emit();
}

export const store = {
  subscribe(cb: () => void) {
    listeners.add(cb);
    return () => {
      listeners.delete(cb);
    };
  },
  get(): State {
    hydrate(false);
    return state;
  },
  setPrefs(patch: Partial<Prefs>) {
    hydrate(false);
    update({ prefs: { ...state.prefs, ...patch } });
    if (patch.theme) applyTheme();
    if (typeof patch.scale === 'number') applyScale();
    writeNow();
  },
  toggleTheme() {
    const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    store.setPrefs({ theme: current === 'dark' ? 'light' : 'dark' });
  },
  toggleBookmark(id: number) {
    hydrate(false);
    const has = state.bookmarks.includes(id);
    update({
      bookmarks: has ? state.bookmarks.filter((b) => b !== id) : [id, ...state.bookmarks],
    });
    writeNow();
  },
  saveProgress(id: number, ratio: number) {
    hydrate(false);
    const clamped = Math.min(1, Math.max(0, ratio));
    const key = String(id);
    const progress = { ...state.progress, [key]: Math.max(clamped, state.progress[key] ?? 0) };
    const read = clamped > 0.92 && !state.read.includes(id) ? [...state.read, id] : state.read;
    const history = [id, ...state.history.filter((h) => h !== id)].slice(0, 12);
    update({ progress, pos: { ...state.pos, [key]: clamped }, read, last: { id, at: Date.now() }, history });
  },
  setPos(id: number, ratio: number) {
    hydrate(false);
    update({ pos: { ...state.pos, [String(id)]: Math.min(1, Math.max(0, ratio)) } });
  },
  touchLast(id: number) {
    hydrate(false);
    if (state.last?.id === id) return;
    update({
      last: { id, at: Date.now() },
      history: [id, ...state.history.filter((h) => h !== id)].slice(0, 12),
    });
  },
  resetProgress() {
    update({ progress: {}, pos: {}, read: [], last: null, history: [] });
    writeNow();
  },
};

const serverSnapshot: State = defaults;

export function useStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(
    store.subscribe,
    () => selector(store.get()),
    () => selector(serverSnapshot),
  );
}

export function useHydrated() {
  return useSyncExternalStore(
    store.subscribe,
    () => true,
    () => false,
  );
}
