import type { FC, ReactNode } from 'react';
import Link from 'next/link';
import type { IconType } from 'react-icons';
import { PiCaretDown, PiDownloadSimple } from 'react-icons/pi';

import DetailsAutoClose from './DetailsAutoClose';

export interface DownloadAsset {
  label: string;
  href: string;
}

export interface DownloadCell {
  name: string;
  icon: IconType;
  desc: string;
  assets: DownloadAsset[];
  /** Render assets as direct buttons even inside a dropdown section. */
  plain?: boolean;
  /** Optional "How to install →" guide link under the assets. */
  guide?: string;
  /** Optional command snippet shown under the description. */
  command?: string;
}

export interface DownloadSection {
  /** Section icon; omit together with title for an untitled grid. */
  icon?: IconType;
  /** Section heading; omit for an untitled grid. */
  title?: string;
  cells: DownloadCell[];
  /**
   * Group cells that differ only by a parenthesised variant
   * (e.g. "macOS (Silicon)" + "macOS (Intel)" → "macOS") and render each
   * cell's assets behind a Download dropdown.
   */
  dropdown?: boolean;
  /** Responsive grid classes (default "sm:grid-cols-2 lg:grid-cols-3"). */
  cols?: string;
  /** Extra content rendered under the grid (install notes, guide links). */
  note?: ReactNode;
}

export interface DownloadPanel {
  icon?: IconType;
  title: string;
  body?: ReactNode;
  command?: string;
  /** Raw panel content; overrides body/command when set. */
  content?: ReactNode;
}

export interface DownloadsTemplateProps {
  title: string;
  tagline?: ReactNode;
  /** When set, renders "Assets are in the latest release." under the tagline. */
  releaseUrl?: string;
  sections: DownloadSection[];
  panels?: DownloadPanel[];
  children?: ReactNode;
  /** Wrap content in <main> (default true; set false when layout provides one). */
  main?: boolean;
}

const baseName = (name: string): string =>
  name.replace(/\s*\([^)]*\)/g, '').trim();

const variantOf = (name: string): string => {
  const m = name.match(/\(([^)]*)\)/);
  return m ? m[1].trim() : name;
};

/** Merge cells sharing a base platform name, keeping first-seen order. */
const mergePlatforms = (cells: DownloadCell[]): DownloadCell[] => {
  const groups = new Map<string, DownloadCell[]>();
  for (const c of cells) {
    const key = baseName(c.name).toLowerCase();
    const list = groups.get(key) ?? [];
    list.push(c);
    groups.set(key, list);
  }
  return [...groups.values()].map((group) => {
    if (group.length === 1) return group[0];
    const flat = group.flatMap((c) => c.assets);
    const labels = flat.map((a) => a.label);
    const dup = new Set(labels).size !== labels.length;
    return {
      name: baseName(group[0].name),
      icon: group[0].icon,
      desc: [...new Set(group.map((c) => c.desc).filter(Boolean))].join(' · '),
      assets: dup
        ? flat.map((a) => {
            const src = group.find((c) => c.assets.includes(a));
            return { ...a, label: `${variantOf(src?.name ?? '')} ${a.label}` };
          })
        : flat,
    };
  });
};

const AssetButtons: FC<{ assets: DownloadAsset[] }> = ({ assets }) => (
  <div className="flex flex-col gap-2">
    {assets.map((a) => (
      <a key={a.href} href={a.href} className="btn btn-primary btn-sm gap-2">
        <PiDownloadSimple className="h-3.5 w-3.5" />
        {a.label}
      </a>
    ))}
  </div>
);

const AssetDropdown: FC<{ assets: DownloadAsset[] }> = ({ assets }) => (
  <details className="group relative">
    <summary className="btn btn-primary btn-sm flex w-full cursor-pointer list-none items-center justify-center gap-2 [&::-webkit-details-marker]:hidden">
      <PiDownloadSimple className="h-3.5 w-3.5" />
      Download
      <PiCaretDown className="h-3 w-3" />
    </summary>
    <ul className="border-base-300 bg-base-100 rounded-box absolute top-full right-0 left-0 z-10 mt-2 overflow-hidden border shadow-lg">
      {assets.map((a) => (
        <li key={a.href}>
          <a
            href={a.href}
            className="text-base-content hover:bg-base-200 flex items-center gap-2 px-4 py-2.5 text-sm">
            <PiDownloadSimple className="h-3.5 w-3.5" />
            {a.label}
          </a>
        </li>
      ))}
    </ul>
  </details>
);

const CellCard: FC<{ cell: DownloadCell; dropdown: boolean }> = ({
  cell: c,
  dropdown,
}) => (
  <div className="card border-base-300 bg-base-100 border p-6">
    <div className="bg-primary/10 text-primary mb-3.5 flex h-11 w-11 items-center justify-center rounded-lg">
      <c.icon className="h-6 w-6" />
    </div>
    <h3 className="text-base-content m-0 text-lg leading-tight">{c.name}</h3>
    <p className="text-base-content/60 mt-1 truncate text-sm">{c.desc}</p>
    {c.command && (
      <pre className="border-base-300 bg-base-200 text-base-content/60 mt-4 overflow-x-auto rounded-lg border px-3 py-2 font-mono text-xs whitespace-pre">
        {c.command}
      </pre>
    )}
    <div className="mt-4">
      {dropdown ? (
        <AssetDropdown assets={c.assets} />
      ) : (
        <AssetButtons assets={c.assets} />
      )}
      {c.guide && (
        <Link href={c.guide} className="text-primary mt-3 inline-block text-xs">
          How to install →
        </Link>
      )}
    </div>
  </div>
);

const SectionView: FC<{ section: DownloadSection }> = ({ section }) => {
  const cells = section.dropdown
    ? mergePlatforms(section.cells)
    : section.cells;
  const visible = cells.filter((c) => c.assets.length > 0);
  if (visible.length === 0) return null;
  const Icon = section.icon;
  return (
    <div className="mb-12 last:mb-0">
      {section.title && (
        <h2 className="text-base-content mb-6 flex items-center gap-2 text-2xl leading-tight">
          {Icon && <Icon className="text-primary h-6 w-6" />}
          {section.title}
        </h2>
      )}
      <div
        className={`grid grid-cols-1 gap-6 ${section.cols ?? 'sm:grid-cols-2 lg:grid-cols-3'}`}>
        {visible.map((c) => (
          <CellCard
            key={c.name}
            cell={c}
            dropdown={!!section.dropdown && !c.plain}
          />
        ))}
      </div>
      {section.note}
    </div>
  );
};

const DownloadsTemplate: FC<DownloadsTemplateProps> = ({
  title,
  tagline,
  releaseUrl,
  sections,
  panels,
  children,
  main = true,
}) => {
  const content = (
    <section className="py-20">
      <div className="mx-auto w-full max-w-6xl px-5">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <h1 className="m-0 text-4xl leading-tight tracking-normal text-balance">
            {title}
          </h1>
          {tagline && (
            <p className="text-base-content/60 mt-3 text-lg">{tagline}</p>
          )}
          {releaseUrl && (
            <p className="text-base-content/60 mt-3 text-lg">
              Assets are in the{' '}
              <a href={releaseUrl} className="text-primary">
                latest release
              </a>
              .
            </p>
          )}
        </div>

        <DetailsAutoClose>
          {sections.map((s) => (
            <SectionView key={s.title ?? s.cells[0]?.name} section={s} />
          ))}
          {children}
          {panels?.map((p) => {
            const PIcon = p.icon;
            return (
              <div
                key={p.title}
                className="border-base-300 bg-base-200/50 mt-12 rounded-2xl border p-6">
                <h2 className="text-base-content m-0 mb-2 flex items-center gap-2 text-lg leading-tight">
                  {PIcon && <PIcon className="text-primary h-5 w-5" />}
                  {p.title}
                </h2>
                {p.content ?? (
                  <>
                    {p.body && (
                      <div className="text-base-content/60 mb-4 text-sm">
                        {p.body}
                      </div>
                    )}
                    {p.command && (
                      <pre className="bg-base-300 overflow-x-auto rounded-lg p-4 font-mono text-sm">
                        <code>{p.command}</code>
                      </pre>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </DetailsAutoClose>
      </div>
    </section>
  );

  return main ? <main>{content}</main> : content;
};

export default DownloadsTemplate;
