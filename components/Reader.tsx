'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  chapterOf,
  chapterTitle,
  getHadith,
  hadithTitle,
  neighbours,
  plainText,
  readingMinutes,
} from '@/lib/data';
import { store, useStore } from '@/lib/store';
import { ui } from '@/lib/ui';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Clock,
  TextSize,
  Check,
} from './Icons';

export default function Reader({ id }: { id: number }) {
  const hadith = getHadith(id)!;
  const chapter = chapterOf(hadith.chapter);
  const { prev, next } = neighbours(id);
  const arabic = useStore((s) => s.prefs.arabic);
  const saved = useStore((s) => s.bookmarks.includes(id));
  const [furthest, setFurthest] = useState(0);
  const barRef = useRef<HTMLElement | null>(null);
  const restored = useRef(false);
  const lastSave = useRef(0);
  const [resumedAt, setResumedAt] = useState<number | null>(null);

  // scroll progress + persistence (writes to the DOM so scrolling never re-renders)
  useEffect(() => {
    setFurthest(store.get().progress[String(id)] ?? 0);
    store.touchLast(id);
    let raf = 0;
    const measure = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const r = max > 40 ? Math.min(1, Math.max(0, window.scrollY / max)) : 1;
      if (barRef.current) barRef.current.style.width = `${(r * 100).toFixed(2)}%`;
      const now = Date.now();
      if (restored.current && now - lastSave.current > 240) {
        lastSave.current = now;
        store.saveProgress(id, r);
      }
    };
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        measure();
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    requestAnimationFrame(measure);
    // once the resume-jump has settled, start recording the position
    const settle = setTimeout(() => {
      restored.current = true;
      measure();
    }, 850);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      clearTimeout(settle);
      if (raf) cancelAnimationFrame(raf);
      // keep the last known position when leaving the page
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 40) store.saveProgress(id, Math.min(1, Math.max(0, window.scrollY / max)));
    };
  }, [id]);

  // restore the saved position once the layout has settled
  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    const savedRatio = store.get().pos[String(id)] ?? 0;
    if (savedRatio <= 0.015) {
      restored.current = true;
      return;
    }
    let tries = 0;
    let cancelled = false;
    if (savedRatio > 0.05) setResumedAt(savedRatio);
    const jump = () => {
      if (cancelled) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 60) window.scrollTo({ top: Math.round(max * savedRatio), behavior: 'instant' as ScrollBehavior });
      tries += 1;
      if (tries === 4) restored.current = true;
      if (tries < 6) requestAnimationFrame(jump);
    };
    requestAnimationFrame(jump);
    if (document.fonts?.ready) document.fonts.ready.then(() => { if (!cancelled) jump(); });
    const hide = setTimeout(() => setResumedAt(null), 9000);
    return () => {
      cancelled = true;
      clearTimeout(hide);
    };
  }, [id]);

  // keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowRight' && next) window.location.href = `/read/${next.id}/`;
      if (e.key === 'ArrowLeft' && prev) window.location.href = `/read/${prev.id}/`;
      if (e.key === 'b') store.toggleBookmark(id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [id, next, prev]);

  const onShare = useCallback(async () => {
    const url = `${window.location.origin}/read/${id}/`;
    const text = `${id}. ${hadithTitle(hadith)} · Small Deeds, Big Rewards`;
    if (navigator.share) {
      try {
        await navigator.share({ title: hadithTitle(hadith), text, url });
      } catch {
        /* cancelled */
      }
    } else {
      try {
        await navigator.clipboard.writeText(`${text}\n${url}`);
      } catch {
        /* ignore */
      }
    }
  }, [hadith, id]);

  const isNarrator = (t: string) => t.length < 130 && t.trim().endsWith(':');

  return (
    <div className="shell" style={{ paddingBottom: 64 }}>
      <div className="reader-top">
        <a className="icon-btn" href="/" aria-label="Back to chapters">
          <ArrowLeft />
        </a>
        <div className="where">
          Chapter {hadith.chapter} · <b>Hadith {id} of 100</b>
        </div>
        <button
          className="icon-btn"
          data-active={saved}
          onClick={() => store.toggleBookmark(id)}
          aria-label={saved ? 'Remove bookmark' : 'Save hadith'}
          aria-pressed={saved}
        >
          <Bookmark filled={saved} />
        </button>
        <button className="icon-btn" onClick={() => ui.openSettings()} aria-label="Text settings">
          <TextSize />
        </button>
      </div>

      <div className="read-progress" aria-hidden>
        <i ref={barRef as React.RefObject<HTMLElement>} />
      </div>

      <article className="article">
        <span className="chapter-tag">
          Chapter {hadith.chapter} · {chapter ? chapterTitle(chapter) : ''}
        </span>
        <h1>{hadithTitle(hadith)}</h1>

        <div className="hadith-meta">
          <span>
            <Clock size={13} /> {readingMinutes(hadith)} min read
          </span>
          <span>{plainText(hadith).split(/\s+/).length} words</span>
          {furthest > 0.02 && (
            <span style={{ color: 'var(--accent)', display: 'inline-flex', gap: 5, alignItems: 'center' }}>
              <Check size={13} /> {Math.round(furthest * 100)}% read
            </span>
          )}
          <button
            onClick={onShare}
            style={{ marginLeft: 'auto', fontSize: 12.5, color: 'var(--muted)', textDecoration: 'underline', textUnderlineOffset: 3 }}
          >
            Share
          </button>
        </div>

        <div className="prose">
          {hadith.content.map((b, i) => {
            if (b.t === 'ar') {
              if (!arabic) return null;
              return (
                <div className="arabic" key={i}>
                  <p className="ar-row">{b.text}</p>
                </div>
              );
            }
            if (b.t === 'ref') {
              return (
                <div className="source" key={i}>
                  <span className="tag">Source</span>
                  <span>{b.text}</span>
                </div>
              );
            }
            if (b.t === 'h') {
              return <h3 key={i}>{b.text}</h3>;
            }
            if (b.t === 'list') {
              return (
                <ul key={i}>
                  {b.items.map((it, j) => (
                    <li key={j}>{it}</li>
                  ))}
                </ul>
              );
            }
            return (
              <p key={i} className={isNarrator(b.text) ? 'narrator' : undefined}>
                {b.text}
              </p>
            );
          })}
        </div>

        <nav className="pager" aria-label="Hadith navigation">
          {prev ? (
            <a href={`/read/${prev.id}/`}>
              <span className="k">
                <ArrowLeft size={14} /> Previous
              </span>
              <span className="v">{hadithTitle(prev)}</span>
            </a>
          ) : (
            <a href="/" aria-disabled="true">
              <span className="k">
                <ArrowLeft size={14} /> Back
              </span>
              <span className="v">Chapters</span>
            </a>
          )}
          {next ? (
            <a href={`/read/${next.id}/`} className="next">
              <span className="k">
                Next <ArrowRight size={14} />
              </span>
              <span className="v">{hadithTitle(next)}</span>
            </a>
          ) : (
            <a href="/" aria-disabled="true" className="next">
              <span className="k">
                Finished <Check size={14} />
              </span>
              <span className="v">Back to chapters</span>
            </a>
          )}
        </nav>

        <div className="reader-foot">
          <span>
            {saved ? 'Saved to your bookmarks' : 'Tap the bookmark to keep this hadith close'}
          </span>
          <span>Position saved automatically on this device</span>
        </div>
      </article>

      {resumedAt !== null && (
        <div className="resume-pill" role="status">
          <span>Resumed at {Math.round(resumedAt * 100)}%</span>
          <button
            onClick={() => {
              setResumedAt(null);
              store.setPos(id, 0);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            Start over
          </button>
        </div>
      )}
    </div>
  );
}
