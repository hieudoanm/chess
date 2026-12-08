import type { Metadata, NextPage } from 'next';
import type { FC } from 'react';
import CTA from '@/components/molecules/CTA';
import Features, { type Feature } from '@/components/molecules/Features';
import Hero from '@/components/molecules/Hero';
import SectionHead from '@/components/molecules/SectionHead';
import Terminal from '@/components/molecules/Terminal';
import {
  PiGitBranch,
  PiTrophy,
  PiTerminal,
  PiDatabase,
  PiLightning,
  PiDesktop,
} from 'react-icons/pi';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

const GITHUB = 'https://github.com/hieudoanm/open.swiss.manager';

const FEATURES: Feature[] = [
  {
    icon: PiGitBranch,
    title: 'Swiss & round-robin pairing',
    body: 'Dutch-style Swiss pairing with score-group ordering, rematch avoidance, and color balancing — plus circle-method round-robin schedules.',
  },
  {
    icon: PiTrophy,
    title: 'FIDE-style tiebreaks',
    body: 'Buchholz, Sonneborn-Berger, average opponent rating, and progress — standings sorted exactly the way arbiters expect.',
  },
  {
    icon: PiTerminal,
    title: 'Scriptable CLI',
    body: 'swiss-manager new / add / pair / result / standings / export — every tournament operation from the shell, data in one SQLite file.',
  },
  {
    icon: PiDatabase,
    title: 'SQLite storage',
    body: 'Tournaments, players, pairings, and results live in a single SQLite database — shared by the CLI, the desktop app, and exports.',
  },
  {
    icon: PiDesktop,
    title: 'Tauri desktop app',
    body: 'A native desktop app for live tournament administration — pairings, result entry, and live standings without touching the command line.',
  },
  {
    icon: PiLightning,
    title: 'Fast & lean',
    body: 'No runtime dependencies, no daemon, no account. A single static binary for the CLI and a small native bundle for the desktop.',
  },
];

const HERO_LINES = [
  '$ swiss-manager new Open --rounds 7',
  'created tournament 1 (Open)',
  '$ swiss-manager pair 1',
  'Hikaru vs Giri',
  'Carlsen vs Nakamura',
  'So vs Anand',
  '$ swiss-manager standings 1',
  '1  Carlsen   3.0',
  '2  Nakamura 2.5',
  '3  Hikaru   2.0',
];

const DEMO_TERMINALS: { caption: string; lines: string[]; wide?: boolean }[] = [
  {
    caption: 'Run a Swiss tournament',
    wide: true,
    lines: [
      '$ swiss-manager new Open --rounds 7',
      'created tournament 1 (Open)',
      '$ swiss-manager add 1 Carlsen --title GM --rating 2830',
      'added player 1 (Carlsen)',
      '$ swiss-manager add 1 Nakamura --title GM --rating 2790',
      'added player 2 (Nakamura)',
      '$ swiss-manager pair 1',
      'Carlsen vs Nakamura',
      '$ swiss-manager result 1 1 Carlsen Nakamura 1',
      'recorded Carlsen - Nakamura = 1 in round 1',
      '$ swiss-manager standings 1',
      '  1  Carlsen      1.0',
      '  2  Nakamura    0.0',
    ],
  },
  {
    caption: 'Inspect pairings',
    lines: [
      '$ swiss-manager pair 1',
      'Carlsen vs Nakamura',
      'So vs Anand',
      'Giri vs Firouzja',
      '$ swiss-manager games 1 1',
      'Carlsen - Nakamura: *',
      'So - Anand: *',
      'Giri - Firouzja: *',
    ],
  },
  {
    caption: 'Standings with tiebreaks',
    lines: [
      '$ swiss-manager standings 1',
      '  #  player                pts  buchh.     s-b     avg',
      '  1  Carlsen                3.0    12.0     9.0     5.5',
      '  2  Nakamura              2.5    11.5     8.0     5.2',
      '  3  So                     2.5    10.0     7.0     4.8',
      '  4  Anand                  2.0     9.5     6.5     4.4',
    ],
  },
];

const STEPS = [
  {
    title: 'Create & seed',
    body: 'Define the tournament — Swiss or round-robin, number of rounds — and add players with titles and ratings for seeding.',
    snippet: 'swiss-manager new Open --rounds 7',
  },
  {
    title: 'Pair',
    body: 'swiss-core ranks players by points and tiebreaks, then pairs adjacent score groups while avoiding rematches and balancing colors.',
    snippet: 'swiss-manager pair 1',
  },
  {
    title: 'Record & rank',
    body: 'Enter results as you go; standings recompute Buchholz, Sonneborn-Berger, and average tiebreaks on every query.',
    snippet: 'swiss-manager standings 1',
  },
];

const INSTALL_LINES = [
  '$ ./scripts/install.sh',
  'Installed swiss-manager to ~/.local/bin/swiss-manager',
  '$ swiss-manager new Open --rounds 7',
  'created tournament 1 (Open)',
  '$ swiss-manager pair 1',
  'Carlsen vs Nakamura',
];

const StepCard: FC<{ step: (typeof STEPS)[number]; index: number }> = ({
  step,
  index,
}) => (
  <article className="card border-base-300 bg-base-100 rounded-2xl border p-6">
    <span className="text-accent mb-2 block font-mono text-sm font-semibold">
      {String(index + 1).padStart(2, '0')}
    </span>
    <h3 className="text-base-content m-0 mb-2 text-lg font-bold">
      {step.title}
    </h3>
    <p className="text-base-content/60 text-sm">{step.body}</p>
    <code className="border-base-300 bg-base-200 text-base-content/60 mt-4 block overflow-x-auto rounded-lg border px-3 py-2 font-mono text-xs">
      {step.snippet}
    </code>
  </article>
);

const HomePage: NextPage = () => (
  <main>
    <Hero
      title="Run your tournament, Swiss-style."
      description="OpenSwissManager pairs Swiss-system chess tournaments with Buchholz and Sonneborn-Berger tiebreaks — as a scriptable Rust CLI, a SQLite-backed store, and a Tauri desktop app. No accounts, no cloud, no dependencies."
      primary={{ label: 'Get started', href: '#install' }}
      secondary={{ label: 'See it in action', href: '#demo' }}
      stats={[
        { value: 'Swiss + RR', label: 'pairing formats' },
        { value: 'BH · SB · Avg', label: 'tiebreaks' },
        { value: 'SQLite', label: 'single-file storage' },
      ]}>
      <Terminal lines={HERO_LINES} />
    </Hero>

    <Features
      title="Features"
      description="Tournament administration end to end — pairing, results, standings, and a desktop app, all local and deterministic."
      features={FEATURES}
    />

    <section id="demo" className="py-20">
      <div className="mx-auto w-full max-w-6xl px-5">
        <SectionHead
          title="See it in action"
          description="Create a tournament, pair a round, enter results, and read live standings — all from the CLI."
        />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {DEMO_TERMINALS.map((t) => (
            <Terminal
              key={t.caption}
              lines={t.lines}
              className={t.wide ? 'lg:col-span-2' : ''}
            />
          ))}
        </div>
      </div>
    </section>

    <section id="how-it-works" className="py-20">
      <div className="mx-auto w-full max-w-6xl px-5">
        <SectionHead
          title="How it works"
          description="Create, pair, record — swiss-core ranks by points and tiebreaks, pairs adjacent score groups, and keeps colors balanced."
        />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((step, i) => (
            <StepCard key={step.title} step={step} index={i} />
          ))}
        </div>
      </div>
    </section>

    <section id="install" className="bg-base-200 py-20">
      <div className="mx-auto w-full max-w-3xl px-5">
        <SectionHead
          title="Get started"
          description="Install a prebuilt binary or build from source with Cargo. Rust stable is the only requirement — no runtime dependencies."
        />
        <Terminal lines={INSTALL_LINES} />
        <p className="text-base-content/60 mt-6 text-center text-sm">
          Or build from your checkout:{' '}
          <code className="bg-base-300 rounded px-1.5 py-0.5 font-mono text-xs">
            ./scripts/install-local.sh
          </code>{' '}
          — see the{' '}
          <a
            href={`${GITHUB}/blob/master/README.md`}
            target="_blank"
            rel="noreferrer"
            className="text-primary font-semibold">
            README
          </a>{' '}
          for details.
        </p>
      </div>
    </section>

    <CTA
      title="Ready to pair?"
      description="One binary, one command — install swiss-manager and run your next Swiss."
      primary={{ label: 'Download', href: '/downloads/' }}
      secondary={{ label: 'View Docs', href: '/docs/' }}
    />
  </main>
);

export default HomePage;
