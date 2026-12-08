import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import type { FC, ReactNode } from 'react';
import Footer from '@/components/molecules/Footer';
import Navbar from '@/components/molecules/Navbar';
import './globals.css';

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('chess-theme');if(!t){t='chess-dark';}document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`;

const inter = Inter({ subsets: ['latin'] });

const GITHUB = 'https://github.com/hieudoanm/open.swiss.manager';
const BASE = process.env.NODE_ENV === 'production' ? '/open.swiss.manager' : '';
// next/image with unoptimized does not apply basePath — mirror next.config.ts.
const LOGO =
  process.env.NODE_ENV === 'production'
    ? '/open.swiss.manager/logo.svg'
    : '/logo.svg';

const NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'Demo', href: '#demo' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Install', href: '#install' },
  { label: 'Docs', href: '/docs/' },
  { label: 'Downloads', href: '/downloads/' },
];

export const metadata: Metadata = {
  metadataBase: new URL('https://hieudoanm.github.io/open.swiss.manager/'),
  title: {
    default: 'OpenSwissManager — Swiss-system tournament manager',
    template: '%s — OpenSwissManager',
  },
  description:
    'OpenSwissManager pairs and ranks Swiss-system chess tournaments — Dutch pairing, Buchholz/Sonneborn-Berger tiebreaks, SQLite storage — as a Rust CLI and a Tauri desktop app.',
  keywords: [
    'chess tournament',
    'swiss system',
    'pairing',
    'Buchholz',
    'Sonneborn-Berger',
    'tournament manager',
    'Rust',
    'Tauri',
  ],
  authors: [
    {
      name: 'hieudoan',
      url: 'https://github.com/hieudoanm/open.swiss.manager',
    },
  ],
  category: 'software',
  openGraph: {
    siteName: 'OpenSwissManager',
    type: 'website',
    title: 'OpenSwissManager — Swiss-system tournament manager',
    description:
      'OpenSwissManager pairs and ranks Swiss-system chess tournaments — Dutch pairing, Buchholz/Sonneborn-Berger tiebreaks, SQLite storage — as a Rust CLI and a Tauri desktop app.',
    url: 'https://hieudoanm.github.io/open.swiss.manager/',
    images: ['/og.png'],
  },
  twitter: { card: 'summary_large_image', images: ['/og.png'] },
  icons: {
    icon: [
      { url: `${BASE}/favicon.ico`, sizes: 'any' },
      { url: `${BASE}/favicon.svg`, type: 'image/svg+xml' },
    ],
  },
};

const JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      name: 'OpenSwissManager',
      url: 'https://hieudoanm.github.io/open.swiss.manager/',
      description:
        'OpenSwissManager pairs and ranks Swiss-system chess tournaments — Dutch pairing, Buchholz/Sonneborn-Berger tiebreaks, SQLite storage — as a Rust CLI and a Tauri desktop app.',
    },
    {
      '@type': 'SoftwareApplication',
      name: 'OpenSwissManager',
      applicationCategory: 'BusinessApplication',
      description:
        'OpenSwissManager pairs and ranks Swiss-system chess tournaments — Dutch pairing, Buchholz/Sonneborn-Berger tiebreaks, SQLite storage — as a Rust CLI and a Tauri desktop app.',
      url: 'https://hieudoanm.github.io/open.swiss.manager/',
      codeRepository: 'https://github.com/hieudoanm/open.swiss.manager',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    },
  ],
};

interface RootLayoutProps {
  children: ReactNode;
}

const RootLayout: FC<RootLayoutProps> = ({ children }) => (
  <html
    lang="en"
    data-theme="chess-dark"
    suppressHydrationWarning
    className={`scroll-smooth antialiased motion-reduce:scroll-auto ${inter.className}`}>
    <body className="bg-base-100 text-base-content m-0 leading-relaxed">
      <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
      <Navbar
        name="OpenSwissManager"
        logoSrc={LOGO}
        links={NAV_LINKS}
        githubUrl={GITHUB}
      />
      {children}
      <Footer
        name="OpenSwissManager"
        tagline="Swiss-system tournament manager · MIT licensed"
        githubUrl={GITHUB}
      />
    </body>
  </html>
);

export default RootLayout;
