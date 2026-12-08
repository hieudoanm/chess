'use client';

import type { FC } from 'react';
import { Suspense, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useData } from '@/providers/DataProvider';
import { useI18n } from '@/lib/i18n';
import {
  buildBracketExportRows,
  buildBracketPdf,
  exportBracketToPNG,
} from '@/lib/bracket-export';
import { BracketView } from '../tournament/BracketView';

const BracketPageContent: FC = () => {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const id = searchParams.get('id');

  const { tournaments, participants, matches } = useData();

  const tournament = useMemo(
    () => tournaments.find((t) => t.id === id),
    [tournaments, id]
  );

  const tournamentParticipants = useMemo(
    () => participants.filter((p) => p.tournamentId === id),
    [participants, id]
  );

  const tournamentMatches = useMemo(
    () => matches.filter((m) => m.tournamentId === id),
    [matches, id]
  );

  const getName = (participantId: string | null): string => {
    if (!participantId) return t('common.bye');
    return (
      tournamentParticipants.find((p) => p.id === participantId)?.name ??
      t('common.tbd')
    );
  };

  if (!id || !tournament) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center px-6">
        <p className="mb-4 text-6xl">⚠️</p>
        <h2 className="text-base-content/50 mb-2">
          {t('tournament.notFound')}
        </h2>
        <Link href="/" className="btn btn-primary btn-sm mt-4">
          {t('match.goDashboard')}
        </Link>
      </div>
    );
  }

  const handleExportPng = (): void => {
    exportBracketToPNG(
      tournament.name,
      buildBracketExportRows(tournamentMatches, getName)
    );
  };

  const handleExportPdf = (): void => {
    buildBracketPdf(
      tournament.name,
      buildBracketExportRows(tournamentMatches, getName)
    );
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <main className="mx-auto w-full max-w-6xl flex-1 overflow-x-auto px-4 py-6 sm:px-6">
        <div className="mb-4 flex flex-wrap gap-2">
          <button
            onClick={handleExportPng}
            className="btn btn-neutral btn-sm w-fit">
            {t('bracket.exportPng')}
          </button>
          <button
            onClick={handleExportPdf}
            className="btn btn-neutral btn-sm w-fit">
            {t('bracket.exportPdf')}
          </button>
        </div>
        <BracketView
          matches={tournamentMatches}
          participants={tournamentParticipants}
          format={tournament.format}
        />
      </main>
    </div>
  );
};

export const BracketPage: FC = () => (
  <Suspense>
    <BracketPageContent />
  </Suspense>
);
