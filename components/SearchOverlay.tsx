'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { hadiths, chapterOf, chapterTitle, hadithTitle, snippet } from '@/lib/data';
import { ui, useUI } from '@/lib/ui';
import { useStore } from '@/lib/store';
import { ArrowLeft, Search, Close } from './Icons';

function Highlight({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>;
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <em>{text.slice(i, i + q.length)}</em>
      {text.slice(i + q.length)}
    </>
  );
}

export default function SearchOverlay() {
  const { search } = useUI();
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const history = useStore((s) => s.history);

  useEffect(() => {
    if (search) {
      setQ('');
      setActive(0);
      const t = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(t);
    }
  }, [search]);

  useEffect(() => {
    if (!search) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') ui.closeSearch();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [search]);

  const results = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return [];
    const words = query.split(/\s+/).filter(Boolean);
    return hadiths
      .map((h) => {
        const title = h.title.toLowerCase();
        const body = h.search;
        let score = 0;
        for (const w of words) {
          if (title.includes(w)) score += 6;
          if (body.includes(w)) score += 2;
        }
        return { h, score };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score || a.h.id - b.h.id)
      .slice(0, 40)
      .map((r) => r.h);
  }, [q]);

  useEffect(() => setActive(0), [q]);

  if (!search) return null;

  const open = (id: number) => {
    ui.closeSearch();
    window.location.href = `/read/${id}/`;
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault();
      open(results[active].id);
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Search hadith">
      <div className="scrim" onClick={() => ui.closeSearch()} />
      <div className="search-panel">
        <div className="search-head">
          <button className="icon-btn" onClick={() => ui.closeSearch()} aria-label="Close search">
            <ArrowLeft />
          </button>
          <div className="field">
            <Search size={18} />
            <input
              ref={inputRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Search 100 hadith, duas, rewards…"
              enterKeyHint="search"
              aria-label="Search hadith"
            />
            {q && (
              <button className="clear-btn" onClick={() => setQ('')} aria-label="Clear">
                <Close size={13} />
              </button>
            )}
          </div>
        </div>

        <div className="search-results">
          {!q.trim() && (
            <>
              <div className="search-count">Jump back in</div>
              {(history.length ? history.slice(0, 4) : [1, 2, 3, 4]).map((id) => {
                const h = hadiths.find((x) => x.id === id);
                if (!h) return null;
                return (
                  <a className="result" key={id} href={`/read/${id}/`} onClick={() => ui.closeSearch()}>
                    <span className="n">{id}</span>
                    <span className="body">
                      <span className="chap">Chapter {h.chapter}</span>
                      <b>{hadithTitle(h)}</b>
                    </span>
                  </a>
                );
              })}
              <div className="search-hint">
                Try “Fajr”, “charity”, “forgiveness”, “Surah Mulk” or a chapter name.
              </div>
            </>
          )}

          {q.trim() && results.length === 0 && (
            <div className="search-hint">
              Nothing found for “{q}”. Try a shorter word like “prayer” or “dua”.
            </div>
          )}

          {results.length > 0 && (
            <>
              <div className="search-count">
                {results.length} result{results.length > 1 ? 's' : ''}
              </div>
              {results.map((h, i) => (
                <a
                  key={h.id}
                  className="result"
                  href={`/read/${h.id}/`}
                  onClick={() => ui.closeSearch()}
                  style={i === active ? { background: 'var(--surface)' } : undefined}
                >
                  <span className="n">{h.id}</span>
                  <span className="body">
                    <span className="chap">
                      {chapterOf(h.chapter) ? chapterTitle(chapterOf(h.chapter)!) : `Chapter ${h.chapter}`}
                    </span>
                    <b>
                      <Highlight text={hadithTitle(h)} q={q.trim()} />
                    </b>
                    <p>
                      <Highlight text={snippet(h, q.trim(), 120)} q={q.trim()} />
                    </p>
                  </span>
                </a>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
