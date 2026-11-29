'use client';

import { useState } from 'react';
import { ui, useUI } from '@/lib/ui';
import { store, useStore, useHydrated } from '@/lib/store';
import { useOfflineStatus } from '@/lib/offline';
import { PLAY_URL } from '@/lib/site';
import { ArrowRight, Close, Moon, Play, Sun, Sparkle } from './Icons';

const SCALES = [0.9, 1, 1.12, 1.24, 1.36];

export default function SettingsSheet() {
  const { settings } = useUI();
  const prefs = useStore((s) => s.prefs);
  const read = useStore((s) => s.read);
  const bookmarks = useStore((s) => s.bookmarks);
  const hydrated = useHydrated();
  const offline = useOfflineStatus();
  const [confirmReset, setConfirmReset] = useState(false);

  if (!settings) return null;

  const scaleIndex = Math.max(0, SCALES.indexOf(prefs.scale));
  const pct =
    offline.total > 0 ? Math.round((Math.min(offline.done, offline.total) / offline.total) * 100) : 0;

  const offlineLabel = () => {
    switch (offline.state) {
      case 'unsupported':
        return 'Offline mode turns on in the installed / deployed site.';
      case 'registering':
        return 'Preparing offline reading…';
      case 'ready':
        return `Saving pages for offline… ${pct}%`;
      case 'caching':
        return `Saving pages for offline… ${pct}%`;
      case 'complete':
        return 'Available offline: every page is stored on this device.';
      case 'error':
        return 'Offline storage unavailable in this browser.';
    }
  };

  return (
    <>
      <div className="scrim" onClick={() => ui.closeSettings()} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Settings">
        <div className="grab" />
        <div className="sheet-head">
          <h2>Reading settings</h2>
          <button className="icon-btn" onClick={() => ui.closeSettings()} aria-label="Close settings">
            <Close />
          </button>
        </div>

        <div className="setting">
          <div className="lab">
            <b>Appearance</b>
            <span>Match your device or pick one</span>
          </div>
          <div className="segmented">
            <button data-on={prefs.theme === 'light'} onClick={() => store.setPrefs({ theme: 'light' })}>
              <Sun size={14} />
            </button>
            <button data-on={prefs.theme === 'dark'} onClick={() => store.setPrefs({ theme: 'dark' })}>
              <Moon size={14} />
            </button>
            <button data-on={prefs.theme === 'system'} onClick={() => store.setPrefs({ theme: 'system' })}>
              Auto
            </button>
          </div>
        </div>

        <div className="setting">
          <div className="lab">
            <b>Text size</b>
            <span>Adjust the hadith text</span>
          </div>
          <div className="stepper">
            <button
              onClick={() => store.setPrefs({ scale: SCALES[Math.max(0, scaleIndex - 1)] })}
              disabled={scaleIndex === 0}
              aria-label="Smaller text"
            >
              A−
            </button>
            <span className="val">{Math.round(prefs.scale * 100)}%</span>
            <button
              onClick={() => store.setPrefs({ scale: SCALES[Math.min(SCALES.length - 1, scaleIndex + 1)] })}
              disabled={scaleIndex === SCALES.length - 1}
              aria-label="Larger text"
            >
              A+
            </button>
          </div>
        </div>

        <div className="setting">
          <div className="lab">
            <b>Arabic text</b>
            <span>Show the original Arabic of each hadith</span>
          </div>
          <button
            className="switch"
            data-on={prefs.arabic}
            role="switch"
            aria-checked={prefs.arabic}
            aria-label="Show Arabic text"
            onClick={() => store.setPrefs({ arabic: !prefs.arabic })}
          />
        </div>

        <div className="setting">
          <div className="lab">
            <b>Your progress</b>
            <span>
              {hydrated ? `${read.length} of 100 read · ${bookmarks.length} saved` : 'Loading…'}
            </span>
          </div>
          {hydrated && (read.length > 0 || bookmarks.length > 0) && (
            <button
              className="segmented"
              onClick={() => {
                if (confirmReset) {
                  store.resetProgress();
                  setConfirmReset(false);
                } else {
                  setConfirmReset(true);
                  setTimeout(() => setConfirmReset(false), 3200);
                }
              }}
              style={{ padding: '7px 12px', fontSize: 12.5 }}
            >
              {confirmReset ? 'Tap to confirm' : 'Reset'}
            </button>
          )}
        </div>

        <a
          className="setting setting-link"
          href={PLAY_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Get it on Google Play, opens the Play Store in a new tab"
        >
          <span className="play-glyph" aria-hidden>
            <Play size={13} />
          </span>
          <div className="lab">
            <b>Android app</b>
            <span>Get it on Google Play</span>
          </div>
          <span className="go">
            <ArrowRight size={15} />
          </span>
        </a>

        <div className="offline-line" data-state={offline.state}>
          <span className="pulse" />
          <span>{offlineLabel()}</span>
        </div>

        <p style={{ marginTop: 16, fontSize: 11.6, color: 'var(--muted)', display: 'flex', gap: 6, alignItems: 'center' }}>
          <Sparkle size={11} /> Small Deeds, Big Rewards · 100 ahadith · 8 chapters
        </p>
      </div>
    </>
  );
}
