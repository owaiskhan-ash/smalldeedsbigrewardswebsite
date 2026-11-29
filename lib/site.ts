/**
 * Canonical origin of the deployed site.
 *
 * Everything absolute (sitemap, robots, canonical + Open Graph URLs) is built from
 * this value. Override it with NEXT_PUBLIC_SITE_URL — e.g. for a preview domain —
 * otherwise it points at the production domain.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://sdbr.justsimpleapps.online'
).replace(/\/+$/, '');
