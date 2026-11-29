'use client';

import { useEffect, useMemo, useState } from 'react';
import TopBar from '@/components/TopBar';
import OfflineBadge from '@/components/OfflineBadge';
import PlayLink from '@/components/PlayLink';
import {
  chapters,
  hadithById,
  hadiths,
  getHadith,
  chapterOf,
  hadithTitle,
  chapterTitle,
} from '@/lib/data';
import { useStore, useHydrated } from '@/lib/store';
import { ui } from '@/lib/ui';
import { ArrowRight, Bookmark, Check, Chevron, Search, Sparkle, Clock } from '@/components/Icons';

export default function Home() {
  const hydrated = useHydrated();
  const last = useStore((s) => s.last);
  const progress = useStore((s) => s.progress);
  const read = useStore((s) => s.read);
  const bookmarks = useStore((s) => s.bookmarks);
  const [open, setOpen] = useState<number[]>([]);

  useEffect(() => {
    if (!hydrated) return;
    // On phones the list is only a few rows tall, so it starts with every chapter
    // shut: all eight read as a table of contents and the reader opens one.
    if (window.matchMedia('(max-width: 700px)').matches) {
      setOpen([]);
      return;
    }
    const current = last ? getHadith(last.id) : null;
    setOpen([current?.chapter ?? 1]);
  }, [hydrated, last]);

  const lastHadith = hydrated && last ? hadithById.get(last.id) : null;
  const lastChapter = lastHadith ? chapterOf(lastHadith.chapter) : null;
  const readCount = hydrated ? read.length : 0;
  const pct = Math.round((readCount / 100) * 100);

  const lastRatio = lastHadith ? Math.round((progress[String(lastHadith.id)] ?? 0) * 100) : 0;

  const toggle = (n: number) =>
    setOpen((cur) => (cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n]));

  // On phones the chapter list is its own scroll area, so an opened chapter is
  // pulled to the top of it instead of being buried below the fold.
  const openChapter = (n: number, el: HTMLElement) => {
    const opening = !open.includes(n);
    toggle(n);
    if (!opening) return;
    if (!window.matchMedia('(max-width: 700px)').matches) return;
    const card = el.closest('.chapter');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() => {
      card?.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
    });
  };

  return (
    <div className="shell home">
      <TopBar />

      <section className="hero">
        <span className="eyebrow">100 ahadith · 8 chapters</span>
        <h1>
          Small deeds, <em>big rewards</em>.
        </h1>
        <p className="lede">
          One hundred authentic narrations on the quiet, everyday acts that carry an immense
          reward.
        </p>

        <div className="meta-row">
          <span className="meta-chip">
            <b>{hydrated ? readCount : '…'}</b> of 100 read
          </span>
          <div className="progress-track" aria-hidden>
            <i style={{ width: `${hydrated ? pct : 0}%` }} />
          </div>
          <span className="meta-chip" style={{ opacity: hydrated ? 1 : 0.4 }}>
            {pct}%
          </span>
        </div>
      </section>

      {lastHadith && lastChapter ? (
        <a className="continue" href={`/read/${lastHadith.id}/`}>
          <span className="label">Continue reading</span>
          <div className="title">
            {lastHadith.id}. {hadithTitle(lastHadith)}
          </div>
          <div className="row">
            <span>
              Chapter {lastChapter.number} · {lastChapter.title}
            </span>
            {lastRatio > 0 && <span>· {lastRatio}% through</span>}
            <span className="go">
              Resume <ArrowRight size={16} />
            </span>
          </div>
        </a>
      ) : (
        <a className="continue" href="/read/1/">
          <span className="label">Begin the collection</span>
          <div className="title">{hadithTitle(hadithById.get(1)!)}</div>
          <div className="row">
            <span>Chapter 1 · {chapterOf(1)?.title}</span>
            <span className="go">
              Start reading <ArrowRight size={16} />
            </span>
          </div>
        </a>
      )}

      <button className="searchbar" onClick={() => ui.openSearch()} style={{ width: '100%', textAlign: 'left' }}>
        <Search size={18} />
        <span style={{ flex: 1, color: 'var(--muted)', fontSize: 15 }}>
          Search the collection: “Fajr”, “charity”, “dua”…
        </span>
        <kbd className="desktop-only">⌘K</kbd>
      </button>

      <div className="chapters">
        {chapters.map((c, index) => {
          const isOpen = open.includes(c.number);
          const items = hadiths.filter((h) => h.chapter === c.number);
          return (
            <section
              className="chapter"
              key={c.number}
              data-open={isOpen}
              style={{ animationDelay: `${0.04 + Math.min(index, 8) * 0.035}s` }}
            >
              <button
                className="chapter-head"
                onClick={(e) => openChapter(c.number, e.currentTarget)}
                aria-expanded={isOpen}
              >
                <span className="chapter-num">{String(c.number).padStart(2, '0')}</span>
                <span className="txt">
                  <span className="ch-name">{chapterTitle(c)}</span>
                  <span className="sub">
                    {c.subtitle ? `${c.subtitle} · ` : ''}
                    {c.count} hadith
                  </span>
                </span>
                <span className="count">
                  {items.filter((h) => read.includes(h.id)).length}/{c.count}
                </span>
                <Chevron className="chev" />
              </button>
              <div className="chapter-body">
                <div>
                  <div className="h-list">
                    {items.map((h) => (
                      <a
                        className="h-row"
                        key={h.id}
                        href={`/read/${h.id}/`}
                        data-read={read.includes(h.id)}
                      >
                        <span className="num">{h.id}</span>
                        <span className="t">{hadithTitle(h)}</span>
                        {bookmarks.includes(h.id) && <Bookmark size={14} className="bmk" filled />}
                        {read.includes(h.id) && <Check size={15} className="done" />}
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      <footer className="reader-foot" style={{ marginTop: 44 }}>
        <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center', justifyContent: 'center' }}>
          <Sparkle size={11} /> Sourced from Sahih al-Bukhari, Sahih Muslim, Sunan Abi Dawud,
          Jamiʿ at-Tirmidhi and others
        </span>
        <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center', justifyContent: 'center' }}>
          <Clock size={12} /> Works offline once opened · your progress stays on this device
        </span>
        <span style={{ marginTop: 10 }}>
          <PlayLink />
        </span>
        <span style={{ marginTop: 6 }}>
          <OfflineBadge />
        </span>
      </footer>
    </div>
  );
}
