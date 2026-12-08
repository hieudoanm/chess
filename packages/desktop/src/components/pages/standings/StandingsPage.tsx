'use client';

import type { FC } from 'react';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useI18n } from '@/lib/i18n';
import Link from 'next/link';
import { useData } from '@/providers/DataProvider';
import type { Standing, StandingSnapshot } from '@/types';
import { tournamentStandings } from '@/lib/schedule';
import { StandingsView } from '../tournament/StandingsView';

const StandingsPageContent: FC = () => {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const [snapshotLabel, setSnapshotLabel] = useState('');
  const [selectedSnapshot, setSelectedSnapshot] =
    useState<StandingSnapshot | null>(null);

  const {
    tournaments,
    participants,
    matches,
    snapshots,
    groups,
    createSnapshot,
    deleteSnapshot,
  } = useData();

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

  const tournamentSnapshots = useMemo(
    () =>
      snapshots
        .filter((s) => s.tournamentId === id)
        .sort((a, b) => b.createdAt - a.createdAt),
    [snapshots, id]
  );

  const [standings, setStandings] = useState<Standing[]>([]);
  useEffect(() => {
    if (!tournament) {
      setStandings([]);
      return;
    }
    let live = true;
    tournamentStandings(
      tournament,
      tournamentParticipants,
      tournamentMatches,
      groups
    ).then((s) => {
      if (live) setStandings(s);
    });
    return () => {
      live = false;
    };
  }, [tournament, tournamentParticipants, tournamentMatches, groups]);

  const handleCaptureSnapshot = async (): Promise<void> => {
    if (!id) return;
    await createSnapshot(
      id,
      snapshotLabel.trim() || t('standings.snapshotDefault'),
      standings
    );
    setSnapshotLabel('');
  };

  const handleDeleteSnapshot = async (snapshotId: string): Promise<void> => {
    if (selectedSnapshot?.id === snapshotId) setSelectedSnapshot(null);
    await deleteSnapshot(snapshotId);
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

  return (
    <div className="flex min-h-dvh flex-col">
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
        <div className="border-base-content/10 bg-base-200 rounded-2xl border p-4">
          <h3 className="mb-2 text-sm font-medium">
            {t('standings.snapshots')}
          </h3>
          <p className="text-base-content/50 mb-3 text-xs">
            {t('standings.snapshotsHint')}
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={snapshotLabel}
              onChange={(e) => setSnapshotLabel(e.target.value)}
              placeholder={t('standings.snapshotLabel')}
              className="input input-sm input-bordered flex-1"
            />
            <button
              onClick={handleCaptureSnapshot}
              className="btn btn-primary btn-sm">
              {t('standings.capture')}
            </button>
          </div>

          {tournamentSnapshots.length > 0 && (
            <div className="mt-4 flex flex-col gap-2">
              {tournamentSnapshots.map((s) => (
                <div
                  key={s.id}
                  className="border-base-content/10 flex items-center justify-between gap-2 rounded-xl border px-3 py-2">
                  <button
                    onClick={() =>
                      setSelectedSnapshot(
                        selectedSnapshot?.id === s.id ? null : s
                      )
                    }
                    className="text-left text-sm">
                    {s.label}
                    <span className="text-base-content/50 ml-2 text-xs">
                      {new Date(s.createdAt).toLocaleString()}
                    </span>
                  </button>
                  <button
                    onClick={() => handleDeleteSnapshot(s.id)}
                    className="btn btn-error btn-soft btn-xs"
                    aria-label={`${t('standings.deleteSnapshot')} ${s.label}`}>
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {selectedSnapshot ? (
          <div>
            <button
              onClick={() => setSelectedSnapshot(null)}
              className="btn btn-neutral btn-sm mb-2">
              {t('standings.backToLive')}
            </button>
            <StandingsView
              standings={selectedSnapshot.standings}
              participants={tournamentParticipants}
            />
          </div>
        ) : (
          <StandingsView
            standings={standings}
            participants={tournamentParticipants}
          />
        )}
      </main>
    </div>
  );
};

export const StandingsPage: FC = () => (
  <Suspense>
    <StandingsPageContent />
  </Suspense>
);
