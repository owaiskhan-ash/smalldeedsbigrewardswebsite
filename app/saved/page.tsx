'use client';

import TopBar from '@/components/TopBar';
import { chapterOf, chapterTitle, hadithById, hadithTitle } from '@/lib/data';
import { store, useStore, useHydrated } from '@/lib/store';
import { ui } from '@/lib/ui';
import { ArrowRight, Bookmark, Search, Sparkle } from '@/components/Icons';

export default function SavedPage() {
  const hydrated = useHydrated();
  const bookmarks = useStore((s) => s.bookmarks);
  const history = useStore((s) => s.history);
  const progress = useStore((s) => s.progress);

  const items = hydrated ? bookmarks.map((id) => hadithById.get(id)).filter(Boolean) : [];

  return (
    <div className="shell screen">
      <TopBar />

      <section className="hero" style={{ paddingBottom: 10 }}>
        <span className="eyebrow">Your library</span>
        <h1 style={{ fontSize: 'clamp(1.9rem, 5.4vw, 2.7rem)' }}>
          Saved <em>ahadith</em>.
        </h1>
        <p className="lede">
          Everything you bookmark stays on this device, ready even without a connection.
        </p>
      </section>

      <div className="screen-body">

      {hydrated && items.length === 0 && (
        <div className="empty" style={{ marginTop: 30 }}>
          <Bookmark size={30} className="chev" />
          <h3 style={{ marginTop: 14 }}>Nothing saved yet</h3>
          <p style={{ marginBottom: 20 }}>
            Open any hadith and tap the bookmark, and it will appear here.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <a
              href="/read/1/"
              style={{
                padding: '11px 18px',
                borderRadius: 12,
                background: 'var(--accent)',
                color: 'var(--accent-ink)',
                fontWeight: 600,
                fontSize: 14,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
              }}
            >
              Start reading <ArrowRight size={15} />
            </a>
            <button
              onClick={() => ui.openSearch()}
              style={{
                padding: '11px 18px',
                borderRadius: 12,
                border: '1px solid var(--line)',
                background: 'var(--surface)',
                fontSize: 14,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
              }}
            >
              <Search size={15} /> Search
            </button>
          </div>
        </div>
      )}

      {items.length > 0 && (
        <div className="saved-list">
          {items.map((h, i) => (
            <div
              key={h!.id}
              className="saved-item"
              style={{ animationDelay: `${Math.min(i, 8) * 0.03}s` }}
            >
              <a href={`/read/${h!.id}/`} style={{ display: 'flex', gap: 14, flex: 1, minWidth: 0 }}>
                <span className="n">{h!.id}</span>
                <span className="txt">
                  <b>{hadithTitle(h!)}</b>
                  <span>
                    {chapterOf(h!.chapter) ? chapterTitle(chapterOf(h!.chapter)!) : ''} ·{' '}
                    {Math.round((progress[String(h!.id)] ?? 0) * 100)}% read
                  </span>
                </span>
              </a>
              <button
                className="icon-btn"
                onClick={() => store.toggleBookmark(h!.id)}
                aria-label="Remove bookmark"
                data-active
                style={{ width: 34, height: 34 }}
              >
                <Bookmark size={16} filled />
              </button>
            </div>
          ))}
        </div>
      )}

      {hydrated && history.length > 0 && (
        <>
          <h2 style={{ fontSize: 17, margin: '38px 0 4px' }}>Recently opened</h2>
          <div className="saved-list">
            {history
              .map((id) => hadithById.get(id))
              .filter(Boolean)
              .filter((h) => !bookmarks.includes(h!.id))
              .slice(0, 6)
              .map((h) => (
                <a className="saved-item" key={h!.id} href={`/read/${h!.id}/`}>
                  <span className="n">{h!.id}</span>
                  <span className="txt">
                    <b style={{ fontWeight: 500, color: 'var(--ink-soft)' }}>{hadithTitle(h!)}</b>
                    <span>{Math.round((progress[String(h!.id)] ?? 0) * 100)}% read</span>
                  </span>
                  <ArrowRight size={16} className="chev" />
                </a>
              ))}
          </div>
        </>
      )}

        <footer className="reader-foot" style={{ marginTop: 44 }}>
          <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center', justifyContent: 'center' }}>
            <Sparkle size={11} /> No account needed · stored in your browser
          </span>
        </footer>
      </div>
    </div>
  );
}
