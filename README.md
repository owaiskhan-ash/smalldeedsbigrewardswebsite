# Small Deeds, Big Rewards

A quiet, fast, offline-first reader for the 100 ahadith in *Small Deeds With Big Rewards*
(8 chapters), built as a static Next.js site.

- **Reader**: one clean column, adjustable text size, optional Arabic, source citation under each narration
- **Remembered position**: every hadith keeps its own scroll position, plus a global “continue reading” card
- **Bookmarks & progress**: saved hadith and “x of 100 read” live on the device
- **Search**: instant search across titles, narrations, duas and references (`⌘K` / `/`)
- **Offline**: the site installs a service worker and quietly stores every page for offline reading
- **Light & dark**, system-aware, with cross-document view transitions on supported browsers

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static export into out/ + service worker
npx serve out      # preview the production build
```

## Where things live

```
app/                routes (app router, static export)
  page.tsx          home: hero, continue reading, chapters, search entry
  read/[id]/        reader page, one static page per hadith
  saved/            bookmarks + recently opened
components/         UI (Reader, SearchOverlay, SettingsSheet, BottomNav, …)
lib/data.ts         typed access to the book + title casing helpers
lib/store.ts        localStorage-backed state (last read, positions, bookmarks, prefs)
lib/offline.ts      service-worker registration, warm-up and status
data/hadiths.json   generated book data (100 hadiths, 8 chapters)
tools/extract.py    PDF → JSON extractor (incl. Arabic reconstruction)
scripts/build-sw.mjs post-build service worker generator
source/             the original PDF
```

## Rebuilding the data

The text is parsed straight from the PDF, including the Arabic, which the PDF stores
as visually-ordered glyphs. The extractor rebuilds each Arabic line by sorting its
glyphs right-to-left and mapping the presentation forms back to normal letters.

```bash
pip install pymupdf
npm run extract          # or: python3 tools/extract.py source/…pdf data/hadiths.json
```

A short `typo_fix` map at the bottom of `tools/extract.py` corrects obvious
spelling slips in the source (sitting, after, offer, …); edit or empty it there.

## Deploy

Production runs on Vercel at **https://sdbr.justsimpleapps.online**
(alias of `smalldeedsbigrewardswebsite.vercel.app`).

- The project **must** keep its framework preset on **Next.js** (`vercel.json` pins it).
  With no preset, Vercel runs the build but serves no output, so every route 404s.
- `next.config.mjs` uses `output: 'export'`; Vercel serves the export directly,
  there is nothing server-side to deploy.
- Automatic git deployments are turned off for the project, so a push does not
  publish. Trigger a deployment explicitly (dashboard *Redeploy*, or the Vercel API).
- Absolute URLs (sitemap, robots, canonical, Open Graph) come from
  `NEXT_PUBLIC_SITE_URL` (default `https://sdbr.justsimpleapps.online`), see `lib/site.ts`.

## Social share cards

`scripts/make-og.py` renders four 1200x630 cards into `public/og/`:

| file | |
| --- | --- |
| `og-coffee.png` | beige editorial, coffee mark on the left (the default) |
| `og-gold.png` | espresso and gold, same layout |
| `og-lockup.png` | minimal, just the mark and wordmark in a hairline frame |
| `og-quote.png` | a line from the collection, set in serif italic |

Whichever is current is declared once in `lib/site.ts` (`SHARE_IMAGE`) and used by
every page's Open Graph and Twitter tags. Swap the file there to change all of them.

## Logo

The calligraphy lockup is generated, not hand-exported. It lives in `public/logo/`:

| file | use |
| --- | --- |
| `small-deeds-logo-silver.png` | faithful monochrome, silver on near-black (2048×2250) |
| `small-deeds-logo-coffee.png` | coffee ink on beige, the brand colourway |
| `small-deeds-logo-color.png` | gold on espresso |
| `small-deeds-logo-family.png` | the three colourways side by side |
| `small-deeds-mark-*.png` | the calligraphy alone, transparent background |

`source/logo-original.png` is the supplied artwork (948×1060). `scripts/make-logo.py`
lifts it off its background, upscales it and re-tints it, so the Arabic is never
redrawn, so every letterform stays exactly as drawn. Only the Latin wordmark below
the mark is re-typeset (Inter Light, tracked to the same width).

```bash
pip install pillow numpy fonttools brotli
npm install                          # supplies the Inter variable font
python3 scripts/make-logo.py         # lockups and marks
python3 scripts/make-brand.py        # header marks, icons, favicon (reads the PNGs above)
```

## Notes

- All state is local: no accounts, no analytics, no network calls after load.
- The service worker caches the app shell on install and then warms every hadith page
  in the background; settings shows the progress (“Available offline”).
- Titles from the book are set in capitals; the UI softens them to title case for
  reading (see `titleCase` in `lib/data.ts`).
- **Palette**: light beige paper with coffee ink, and an espresso variant for dark
  mode. Every colour is a token at the top of `app/globals.css`; the manifest and
  `app/layout.tsx` `themeColor` mirror them.
- **No em dashes**, anywhere: UI copy, book text and code comments. `tools/extract.py`
  rewrites them to commas so a fresh extraction keeps the rule.
- **Splash**: `components/Splash.tsx` shows the mark for about a second on the home
  screen, once per session. A head script sets `data-splash="off"` before first paint
  on repeat visits, so it never flashes back while navigating.
- **Swipe to read on**: on a phone the reading column follows a horizontal swipe,
  left for the next hadith and right for the previous one. At either end of the book
  it tugs and springs back. Vertical scrolling, text selections, long presses and the
  iOS edge-back gesture are all left alone, and swipes inside the left 26px are
  ignored on purpose.
- **Motion** is deliberately quiet: the paper wash drifts over 54s, the continue card
  glow breathes over 19s, a single sheen crosses the progress fill, narration settles
  in block by block. Everything sits inside `prefers-reduced-motion: no-preference`.
- **Phones are a single screen** (`@media (max-width: 700px)`): the home and saved
  views lock to `100dvh` and never scroll the page; only the chapter/saved list
  scrolls inside, above the fixed bottom nav.
- **The logo runs the chrome**: the header shows `public/brand/mark-coffee-80.webp`
  (gold in dark mode) and the favicon and app icons are the same mark on a beige
  tile, so the tab, the install prompt and the page header all carry the real
  calligraphy. `python3 scripts/make-brand.py` builds `public/brand/` (splash and
  header marks), `public/icons/*.png` and `public/favicon.ico` from the logo PNGs.
- **Android app**: `PLAY_URL` in `lib/site.ts` is the Google Play listing, linked from
  the bottom nav, the settings sheet and the home footer.
