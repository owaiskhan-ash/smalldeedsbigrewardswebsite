import raw from '@/data/hadiths.json';

export type Block =
  | { t: 'p' | 'h' | 'ref'; text: string }
  | { t: 'list'; items: string[] }
  | { t: 'ar'; text: string };

export type Hadith = {
  id: number;
  chapter: number;
  title: string;
  arabic: string;
  references: string[];
  content: Block[];
  search: string;
};

export type Chapter = {
  number: number;
  title: string;
  subtitle: string;
  count: number;
};

export const meta = raw.meta as {
  title: string;
  subtitle: string;
  chapters: Chapter[];
  total: number;
};

export const hadiths = raw.hadiths as Hadith[];
export const chapters = meta.chapters;

export const hadithById = new Map<number, Hadith>(hadiths.map((h) => [h.id, h]));

export function getHadith(id: number): Hadith | undefined {
  return hadithById.get(id);
}

export function chapterOf(n: number): Chapter | undefined {
  return chapters.find((c) => c.number === n);
}

export function hadithsOfChapter(n: number): Hadith[] {
  return hadiths.filter((h) => h.chapter === n);
}

/** Flatten a hadith into readable text (used for search snippets). */
export function plainText(h: Hadith): string {
  const parts: string[] = [];
  for (const b of h.content) {
    if (b.t === 'list') parts.push(b.items.join(' '));
    else if (b.t !== 'ar') parts.push(b.text);
  }
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

export function snippet(h: Hadith, query: string, length = 130): string {
  const text = plainText(h);
  if (!query) return text.slice(0, length) + (text.length > length ? '…' : '');
  const i = text.toLowerCase().indexOf(query.toLowerCase());
  if (i < 0) return text.slice(0, length) + (text.length > length ? '…' : '');
  const start = Math.max(0, i - 45);
  const out = text.slice(start, start + length);
  return (start > 0 ? '…' : '') + out + (start + length < text.length ? '…' : '');
}

export function readingMinutes(h: Hadith): number {
  const words = plainText(h).split(/\s+/).length;
  return Math.max(1, Math.round(words / 190));
}

export const neighbours = (id: number) => {
  const i = hadiths.findIndex((h) => h.id === id);
  return {
    prev: i > 0 ? hadiths[i - 1] : null,
    next: i >= 0 && i < hadiths.length - 1 ? hadiths[i + 1] : null,
  };
};

/* ------------------------------------------------------------------ */
/* Typography helpers                                                   */
/* ------------------------------------------------------------------ */

const SMALL_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'nor', 'of', 'in', 'on', 'to', 'for', 'at', 'by',
  'with', 'from', 'as', 'but', 'via', 'upon', 'into', 'than', 'that', 'is', 'are',
  'amid', 'over', 'per',
]);

const ACRONYMS = new Set(['pbuh', 'saw', 'ra', 'rh', 'swt', 'ii', 'iii', 'iv']);

const TITLE_TYPOS: Record<string, string> = {
  siting: 'sitting',
  followng: 'following',
  wich: 'which',
  beleiver: 'believer',
  saftey: 'safety',
  humongous: 'humongous',
};

/** The source book sets every heading in capitals — this softens them for reading. */
export function titleCase(input: string): string {
  const cleaned = input
    .replace(/\s*:-\s*/g, ': ')
    .replace(/\s+([:;,])/g, '$1')
    .replace(/\b([A-Za-z]+)\b/g, (m) => TITLE_TYPOS[m.toLowerCase()] ?? m);
  let capitalizeNext = true;
  return cleaned
    .split(/\s+/)
    .map((raw) => {
      if (!raw) return raw;
      const endsClause = /[:\u2014-]$/.test(raw);
      if (/\d/.test(raw)) {
        capitalizeNext = endsClause;
        return raw;
      }
      const bare = raw.replace(/[^\p{L}'\u2019]/gu, '').toLowerCase();
      if (!bare) {
        capitalizeNext = endsClause;
        return raw;
      }
      const lower = raw.toLowerCase();
      if (ACRONYMS.has(bare)) {
        capitalizeNext = endsClause;
        return lower.replace(/\p{L}+/u, (m) => m.toUpperCase());
      }
      if (!capitalizeNext && SMALL_WORDS.has(bare)) {
        capitalizeNext = endsClause;
        return lower;
      }
      capitalizeNext = endsClause;
      return lower.replace(/(^|[\s"\u201c(\u2014-])(\p{L})/gu, (_m, a: string, b: string) => a + b.toUpperCase());
    })
    .join(' ');
}

export const hadithTitle = (h: Hadith) => titleCase(h.title);
export const chapterTitle = (c: Chapter) => titleCase(c.title);
