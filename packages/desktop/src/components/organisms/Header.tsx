'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FC, useEffect, useState } from 'react';
import { FiMenu, FiMoon, FiSun } from 'react-icons/fi';
import { useI18n, type I18nKey } from '@/lib/i18n';

const NAV_LINKS: { href: string; i18nKey: I18nKey }[] = [
  { href: '/', i18nKey: 'nav.dashboard' },
  { href: '/create', i18nKey: 'nav.create' },
  { href: '/about', i18nKey: 'nav.about' },
];

const APP_NAME: string = 'OpenSwissManager';
const THEME_KEY: string = 'chess-theme';
const THEME_DARK: string = 'chess-dark';
const THEME_LIGHT: string = 'chess-light';

const getInitialTheme = (): string => {
  if (typeof window === 'undefined') return THEME_DARK;
  return localStorage.getItem(THEME_KEY) || THEME_DARK;
};

export const Header: FC = () => {
  const { t } = useI18n();
  const pathname = usePathname();
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const toggleTheme = () =>
    setTheme((current) => (current === THEME_LIGHT ? THEME_DARK : THEME_LIGHT));

  const isActive = (href: string) => {
    const path = pathname ?? '/';
    return href === '/' ? path === '/' : path.startsWith(href);
  };

  const linkClass = (href: string) =>
    `px-3 py-1.5 text-sm transition-colors ${
      isActive(href)
        ? 'text-primary font-semibold'
        : 'text-base-content/60 hover:text-base-content'
    }`;

  return (
    <header className="border-base-300 bg-base-100/90 sticky top-0 z-20 w-full border-b backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="text-base-content text-base font-bold">
          {APP_NAME}
        </Link>

        <nav className="flex items-center gap-1">
          <div className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map(({ href, i18nKey }) => (
              <Link key={href} href={href} className={linkClass(href)}>
                {t(i18nKey)}
              </Link>
            ))}
          </div>
          <div className="dropdown dropdown-end md:hidden">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              aria-label="Menu"
              aria-haspopup="menu"
              tabIndex={0}>
              <FiMenu className="text-lg" />
            </button>
            <ul
              tabIndex={0}
              role="menu"
              className="dropdown-content bg-base-100 border-base-300 menu rounded-box mt-2 border px-2 py-2 shadow">
              {NAV_LINKS.map(({ href, i18nKey }) => (
                <li key={href}>
                  <Link href={href} className={linkClass(href)}>
                    {t(i18nKey)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            data-testid="theme-toggle">
            {theme === THEME_DARK ? (
              <FiSun className="text-lg" />
            ) : (
              <FiMoon className="text-lg" />
            )}
          </button>
        </nav>
      </div>
    </header>
  );
};

Header.displayName = 'Header';
