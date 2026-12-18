'use client';

import { useState } from 'react';
import OfflineBadge from '@/components/OfflineBadge';
import PlayLink from '@/components/PlayLink';
import {
  chapters,
  hadithById,
  hadiths,
  hadithTitle,
  chapterTitle,
} from '@/lib/data';
import { useStore, useHydrated } from '@/lib/store';
import { ui } from '@/lib/ui';
import './home.css';
import { ArrowRight, Bookmark, Check, Chevron, Book, Search, Sliders, Sparkle, Clock } from '@/components/Icons';

export default function Home() {
  const hydrated = useHydrated();
  const last = useStore((s) => s.last);
  const read = useStore((s) => s.read);
  const bookmarks = useStore((s) => s.bookmarks);
  const [open, setOpen] = useState<number[]>([]);

  const lastHadith = hydrated && last ? hadithById.get(last.id) : null;
  const readCount = hydrated ? read.length : 0;
  const allOpen = open.length === chapters.length;

  return (
    <div className="shell collection">
      <header className="library-tools">
        <a href="/saved/" className="glass saved-link" aria-label="Saved readings">
          <Bookmark size={20} />
        </a>
        <div className="glass">
          <button onClick={() => ui.openSearch()} aria-label="Search"><Search /></button>
          <button onClick={() => ui.openSettings()} aria-label="Reading settings"><Sliders /></button>
        </div>
      </header>
      <main>
        <section className="shelf">
          <div className="volume">
            <div className="binding">
              <img src="/brand/mark-gold-300.webp" alt="" width="42" height="60" />
              <h1>Small Deeds,<br/><em>Big Rewards</em></h1>
              <span>100 Ahadith</span>
            </div>
          </div>
          <a className="glass read-button" href={`/read/${lastHadith?.id ?? 1}/`}>
            <Book size={19} />
            {lastHadith ? 'Continue reading' : 'Start reading'}
            <ArrowRight size={17}/>
          </a>
          <div className="read-status">
            <span>{readCount} of 100 read</span>
            <div><i style={{width: `${readCount}%`}} /></div>
            <span>{readCount}%</span>
          </div>
        </section>
        <div className="contents-head">
          <h2>Chapters</h2>
          <button onClick={() => setOpen(allOpen ? [] : chapters.map(c => c.number))}>
            {allOpen ? 'Collapse all' : 'Expand all'}
          </button>
        </div>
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
                  onClick={() => setOpen(prev => isOpen ? prev.filter(n => n !== c.number) : [...prev, c.number])}
                  aria-expanded={isOpen}
                >
                  <span className="ordinal">{String(c.number).padStart(2, '0')}</span>
                  <span className="txt">
                    <span className="ch-name">{chapterTitle(c)}</span>
                    <span className="sub">
                      {c.count} hadith
                    </span>
                  </span>
                  {items.some(h => read.includes(h.id)) && (
                    <span className="count">{items.filter(h => read.includes(h.id)).length}/{c.count}</span>
                  )}
                  <Chevron className="chev" />
                </button>
                <div className="chapter-body" inert={!isOpen}>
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
      </main>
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
