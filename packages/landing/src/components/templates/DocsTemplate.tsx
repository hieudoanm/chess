import Link from 'next/link';
import type { FC, ReactNode } from 'react';

export interface DocsNavSection {
  id: string;
  label: string;
}

export interface DocsTocItem {
  id: string;
  text: string;
  level: number;
}

export interface DocsPageData {
  slug: string;
  title: string;
  html: string;
  toc: DocsTocItem[];
}

export interface DocsTemplateProps {
  doc: DocsPageData;
  /** All doc pages, in nav order (used for sidebar, prev/next). */
  pages: ReadonlyArray<{ slug: string; title: string; section: string }>;
  sections: ReadonlyArray<DocsNavSection>;
  /** Optional search box rendered above the grid (e.g. <DocsSearch />). */
  search?: ReactNode;
}

const docHref = (slug: string): string => (slug ? `/docs/${slug}/` : '/docs/');

const linkClass = (active: boolean): string =>
  `block rounded-lg px-3 py-1.5 text-sm no-underline ${
    active
      ? 'bg-primary/10 text-primary font-semibold'
      : 'text-base-content/60 hover:bg-base-200 hover:text-base-content'
  }`;

const DocsTemplate: FC<DocsTemplateProps> = ({
  doc,
  pages,
  sections,
  search,
}) => {
  const overview = pages.find((p) => p.slug === '');
  const currentIndex = pages.findIndex((p) => p.slug === doc.slug);
  const previous = currentIndex > 0 ? pages[currentIndex - 1] : undefined;
  const next =
    currentIndex >= 0 && currentIndex < pages.length - 1
      ? pages[currentIndex + 1]
      : undefined;

  return (
    <div className="mx-auto flex h-[calc(100dvh-4rem)] w-full max-w-6xl flex-col px-5 py-10">
      {search}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-10 md:grid-cols-[16rem_1fr]">
        <aside className="hidden min-h-0 overflow-y-auto md:block">
          <Link
            href="/docs/"
            className="text-base-content text-sm font-bold no-underline">
            Documentation
          </Link>
          {overview && (
            <Link href="/docs/" className={linkClass(doc.slug === '')}>
              {overview.title}
            </Link>
          )}
          {sections.map((s) => {
            const items = pages.filter((p) => p.section === s.id);
            if (items.length === 0) return null;
            return (
              <div key={s.id}>
                <div className="text-base-content/50 mt-5 mb-1.5 text-xs font-semibold tracking-wider uppercase">
                  {s.label}
                </div>
                {items.map((p) => (
                  <Link
                    key={p.slug}
                    href={docHref(p.slug)}
                    className={linkClass(p.slug === doc.slug)}>
                    {p.title}
                  </Link>
                ))}
              </div>
            );
          })}
        </aside>

        <article className="min-h-0 overflow-y-auto">
          <div className="grid grid-cols-1 gap-8 pb-4 lg:grid-cols-[minmax(0,1fr)_11rem] lg:gap-10">
            {doc.toc.length > 0 && (
              <nav
                aria-label="On this page"
                className="self-start lg:sticky lg:top-0 lg:order-2 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto">
                <p className="text-base-content/50 text-xs font-semibold tracking-wider uppercase">
                  On this page
                </p>
                <ul className="border-base-content/10 mt-2 space-y-1">
                  {doc.toc.map((h) => (
                    <li key={h.id} className={h.level > 2 ? 'pl-4' : ''}>
                      <a
                        href={`#${h.id}`}
                        className="text-base-content/60 hover:text-primary block py-0.5 text-sm transition-colors">
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
            <div
              className="prose max-w-none lg:order-1"
              dangerouslySetInnerHTML={{ __html: doc.html }}
            />
          </div>
          <nav className="border-base-content/10 mt-12 flex items-center justify-between gap-4 border-t pt-6">
            <div className="flex-1">
              {previous && (
                <Link
                  href={docHref(previous.slug)}
                  className="border-base-content/10 group flex items-center gap-2 rounded-lg border px-4 py-2 text-sm">
                  <span aria-hidden="true">←</span>
                  <span className="flex flex-col">
                    <span className="text-base-content/50 text-xs">
                      Previous
                    </span>
                    <span className="font-medium">{previous.title}</span>
                  </span>
                </Link>
              )}
            </div>
            <div className="flex-1 text-right">
              {next && (
                <Link
                  href={docHref(next.slug)}
                  className="border-base-content/10 group ml-auto flex items-center justify-end gap-2 rounded-lg border px-4 py-2 text-sm">
                  <span className="flex flex-col items-end">
                    <span className="text-base-content/50 text-xs">Next</span>
                    <span className="font-medium">{next.title}</span>
                  </span>
                  <span aria-hidden="true">→</span>
                </Link>
              )}
            </div>
          </nav>
        </article>
      </div>
    </div>
  );
};

export default DocsTemplate;
