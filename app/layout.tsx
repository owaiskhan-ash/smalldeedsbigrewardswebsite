import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/fraunces/wght.css';
import '@fontsource-variable/fraunces/wght-italic.css';
import '@fontsource-variable/inter/index.css';
import '@fontsource/amiri/arabic-400.css';
import '@fontsource/amiri/arabic-700.css';
import './globals.css';
import AppBoot from '@/components/AppBoot';
import Splash from '@/components/Splash';
import GlobalSheets from '@/components/GlobalSheets';
import { SHARE_IMAGE, SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Small Deeds, Big Rewards · 100 Ahadith',
    template: '%s · Small Deeds, Big Rewards',
  },
  description:
    'A calm, offline-ready reader for 100 authentic hadith on small deeds that carry immense reward, arranged in 8 chapters.',
  applicationName: 'Small Deeds',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: 'Small Deeds, Big Rewards',
    url: '/',
    title: 'Small Deeds, Big Rewards · 100 Ahadith',
    description:
      'A calm, offline-ready reader for 100 authentic hadith on small deeds that carry immense reward, arranged in 8 chapters.',
    locale: 'en',
    images: [SHARE_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Small Deeds, Big Rewards · 100 Ahadith',
    description:
      'A calm, offline-ready reader for 100 authentic hadith on small deeds that carry immense reward.',
    images: [SHARE_IMAGE.url],
  },
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'Small Deeds',
    statusBarStyle: 'default',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '16x16 32x32 48x48' },
      { url: '/icons/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: ['/favicon.ico'],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180' }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f3e9dc' },
    { media: '(prefers-color-scheme: dark)', color: '#15100c' },
  ],
};

const splashScript = `
(function(){
  try {
    if (sessionStorage.getItem('sdbr.splash')) {
      document.documentElement.dataset.splash = 'off';
    } else {
      sessionStorage.setItem('sdbr.splash', '1');
    }
  } catch (e) { document.documentElement.dataset.splash = 'off'; }
})();
`;

const themeScript = `
(function(){
  try {
    var raw = localStorage.getItem('sdbr.v1');
    var s = raw ? JSON.parse(raw) : {};
    var p = (s && s.prefs) || {};
    var t = p.theme || 'system';
    var dark = t === 'dark' || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    if (p.scale) document.documentElement.style.setProperty('--reading-scale', String(p.scale));
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: splashScript }} />
      </head>
      <body>
        <Splash />
        {children}
        <GlobalSheets />
        <AppBoot />
      </body>
    </html>
  );
}
