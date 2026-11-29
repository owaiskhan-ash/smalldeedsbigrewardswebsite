#!/usr/bin/env node
/**
 * Post-build step: writes out/sw.js, a service worker that
 *   • precaches the app shell, fonts and icons at install time
 *   • caches every page it sees, and can be told to warm the whole book
 *   • serves navigations from the cache first (instant + works offline)
 */
import { createHash } from 'node:crypto';
import { readdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative, extname, sep } from 'node:path';

const OUT = 'out';
if (!existsSync(OUT)) {
  console.error('[build-sw] out/ not found, run `next build` first.');
  process.exit(1);
}

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, acc);
    else acc.push({ path: '/' + relative(OUT, p).split(sep).join('/'), size: st.size });
  }
  return acc;
}

const files = walk(OUT);
const ASSET_EXT = new Set(['.js', '.css', '.woff2', '.woff', '.ttf', '.svg', '.png', '.webp', '.webmanifest', '.ico']);
const core = files
  .filter((f) => ASSET_EXT.has(extname(f.path)) && !f.path.includes('.map'))
  // brand artwork is not part of the app shell: precaching it would cost several
  // megabytes on first install for images the reader never renders
  .filter((f) => !f.path.startsWith('/logo/') && !f.path.startsWith('/og/'))
  // the full-size marks are only needed for the splash, the 80px ones run the header
  .filter((f) => !f.path.endsWith('-300.webp'))
  .filter((f) => f.size < 400 * 1024)
  .map((f) => f.path);

core.push('/', '/saved/');

const hash = createHash('sha1')
  .update(files.map((f) => `${f.path}:${f.size}`).sort().join('|'))
  .digest('hex')
  .slice(0, 10);

const sw = `/* Small Deeds, Big Rewards, service worker ${hash} */
const VERSION = '${hash}';
const CACHE = 'sdbr-' + VERSION;
const CORE = ${JSON.stringify(core)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.allSettled(
        CORE.map(async (url) => {
          try {
            const res = await fetch(new Request(url, { cache: 'reload' }));
            if (res && res.ok) await cache.put(url, res);
          } catch (e) {}
        })
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k.startsWith('sdbr-') && k !== CACHE).map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

const normalize = (url) => {
  const u = new URL(url);
  const p = u.pathname;
  if (/\\/[^/]+\\.[a-z0-9]{2,5}$/i.test(p)) return p;
  return p.endsWith('/') ? p : p + '/';
};

async function warm(urls, client) {
  const cache = await caches.open(CACHE);
  const queue = [...urls];
  const total = urls.length;
  let done = 0;
  const worker = async () => {
    while (queue.length) {
      const url = queue.shift();
      try {
        const hit = await cache.match(url, { ignoreSearch: true });
        if (!hit) {
          const res = await fetch(url, { cache: 'reload' });
          if (res && res.ok) await cache.put(url, res);
        }
      } catch (e) {}
      done += 1;
      if (client && (done % 4 === 0 || done === total)) {
        client.postMessage({ type: 'warm-progress', done, total });
      }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  if (client) client.postMessage({ type: 'warm-progress', done: total, total });
}

self.addEventListener('message', (event) => {
  const data = event.data;
  if (data && data.type === 'warm' && Array.isArray(data.urls)) {
    event.waitUntil(warm(data.urls, event.source));
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        const key = normalize(req.url);
        const cached = await cache.match(key, { ignoreSearch: true });
        const network = fetch(req)
          .then(async (res) => {
            if (res && res.ok) await cache.put(key, res.clone());
            return res;
          })
          .catch(() => null);
        if (cached) return cached;
        const fresh = await network;
        if (fresh) return fresh;
        const shell = await cache.match('/');
        return shell || Response.error();
      })()
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(req, { ignoreSearch: true });
      if (cached) return cached;
      try {
        const res = await fetch(req);
        if (res && res.ok && url.pathname.startsWith('/_next/')) {
          await cache.put(req, res.clone());
        }
        return res;
      } catch (e) {
        return cached || Response.error();
      }
    })()
  );
});
`;

writeFileSync(join(OUT, 'sw.js'), sw);
console.log(`[build-sw] wrote out/sw.js (${core.length} precached assets, version ${hash})`);
