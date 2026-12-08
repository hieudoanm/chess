import type { FC } from 'react';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { FiExternalLink } from 'react-icons/fi';
import { useData } from '@/providers/DataProvider';
import { resyncAfterResult } from '@/lib/schedule';
import { useI18n } from '@/lib/i18n';
import type { Match, MatchStatus, Participant, Tournament } from '@/types';

interface PairingsViewProps {
  tournament: Tournament;
  matches: Match[];
  participants: Participant[];
}

const statusKey: Record<
  MatchStatus,
  Parameters<ReturnType<typeof useI18n>['t']>[0]
> = {
  scheduled: 'status.scheduled',
  'in-progress': 'status.in-progress',
  completed: 'status.completed',
  postponed: 'status.postponed',
  walkover: 'status.completed',
};

const statusBadge: Record<MatchStatus, string> = {
  scheduled: 'badge-neutral',
  'in-progress': 'badge-warning',
  completed: 'badge-success',
  postponed: 'badge-info',
  walkover: 'badge-error',
};

/// swiss-manager.at-style pairings board: pick a round, tap a result,
/// standings/bracket advance automatically.
export const PairingsView: FC<PairingsViewProps> = ({
  tournament,
  matches,
  participants,
}) => {
  const { groups, updateMatch, refresh } = useData();
  const { t } = useI18n();
  const [round, setRound] = useState<number | null>(null);
  const [saving, setSaving] = useState<string | null>(null);

  const rounds = useMemo(
    () => [...new Set(matches.map((m) => m.round))].sort((a, b) => a - b),
    [matches]
  );
  const activeRound = round ?? rounds[rounds.length - 1] ?? 0;

  const roundMatches = useMemo(
    () =>
      matches
        .filter((m) => m.round === activeRound)
        .sort((a, b) => (a.slotIndex ?? 0) - (b.slotIndex ?? 0)),
    [matches, activeRound]
  );

  const name = (id: string | null) =>
    id
      ? (participants.find((p) => p.id === id)?.name ?? t('common.tbd'))
      : t('common.tbd');

  const persist = async (updated: Match) => {
    setSaving(updated.id);
    try {
      await updateMatch(updated);
      const merged = matches.map((m) => (m.id === updated.id ? updated : m));
      const scoped = merged.filter((m) => m.tournamentId === tournament.id);
      await resyncAfterResult(
        tournament,
        participants,
        scoped,
        groups.filter((g) => g.tournamentId === tournament.id)
      );
      await refresh();
    } finally {
      setSaving(null);
    }
  };

  const score = async (m: Match, p1: number, p2: number) => {
    const draw = p1 === p2;
    await persist({
      ...m,
      participant1Score: p1,
      participant2Score: p2,
      winnerId: draw ? null : p1 > p2 ? m.participant1Id : m.participant2Id,
      status: 'completed',
      sets: undefined,
    });
  };

  const walkover = async (m: Match, winnerId: string) => {
    await persist({
      ...m,
      winnerId,
      status: 'walkover',
      participant1Score: null,
      participant2Score: null,
      sets: undefined,
    });
  };

  if (rounds.length === 0) {
    return (
      <div className="text-base-content/50 py-8 text-center text-sm">
        {t('tournament.noMatches')}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-base-content/60 text-sm">
          {t('pairings.selectRound')}:
        </span>
        {rounds.map((r) => (
          <button
            key={r}
            onClick={() => setRound(r)}
            className={`btn btn-sm ${
              r === activeRound ? 'btn-primary' : 'btn-ghost'
            }`}>
            {r}
          </button>
        ))}
      </div>

      <div className="border-base-content/10 bg-base-200 overflow-x-auto rounded-2xl border">
        <table className="table-sm table w-full">
          <thead>
            <tr>
              <th className="w-8">#</th>
              <th className="text-left">{t('common.player')}</th>
              <th className="w-40 text-center">{t('pairings.enterResult')}</th>
              <th className="text-left">{t('common.player')}</th>
              <th className="w-24 text-center">{t('common.status')}</th>
              <th className="w-10" />
            </tr>
          </thead>
          <tbody>
            {roundMatches.map((m, i) => {
              const done = m.status === 'completed' || m.status === 'walkover';
              const pending = !m.participant1Id || !m.participant2Id;
              const isBye = m.participant2Id === null && done;
              return (
                <tr key={m.id} className={done ? '' : 'bg-base-300/40'}>
                  <td className="text-base-content/50 text-center font-mono text-xs">
                    {i + 1}
                  </td>
                  <td
                    className={`font-medium ${
                      m.winnerId !== null && m.winnerId === m.participant1Id
                        ? 'text-success'
                        : ''
                    }`}>
                    {name(m.participant1Id)}
                  </td>
                  <td className="text-center">
                    {isBye ? (
                      <span className="badge badge-sm badge-success">
                        {t('common.bye')}
                      </span>
                    ) : pending ? (
                      <span className="text-base-content/50 text-xs">
                        {t('pairings.pending')}
                      </span>
                    ) : done ? (
                      <span className="font-mono text-sm font-bold whitespace-nowrap">
                        {m.status === 'walkover'
                          ? 'W/O'
                          : `${m.participant1Score ?? '-'} : ${
                              m.participant2Score ?? '-'
                            }`}
                      </span>
                    ) : (
                      <div className="flex justify-center gap-1">
                        <button
                          className="btn btn-xs"
                          disabled={saving === m.id}
                          onClick={() => score(m, 1, 0)}>
                          1:0
                        </button>
                        <button
                          className="btn btn-xs"
                          disabled={saving === m.id}
                          onClick={() => score(m, 0.5, 0.5)}>
                          ½:½
                        </button>
                        <button
                          className="btn btn-xs"
                          disabled={saving === m.id}
                          onClick={() => score(m, 0, 1)}>
                          0:1
                        </button>
                      </div>
                    )}
                  </td>
                  <td
                    className={`font-medium ${
                      m.winnerId !== null && m.winnerId === m.participant2Id
                        ? 'text-success'
                        : ''
                    }`}>
                    {isBye ? (
                      <span className="text-base-content/40">—</span>
                    ) : (
                      name(m.participant2Id)
                    )}
                  </td>
                  <td className="text-center">
                    {done && !isBye && (
                      <div className="flex flex-col items-center gap-1">
                        <span
                          className={`badge badge-sm ${statusBadge[m.status]}`}>
                          {m.status === 'walkover'
                            ? 'W/O'
                            : t(statusKey[m.status])}
                        </span>
                        {m.status === 'completed' && (
                          <button
                            className="btn btn-ghost btn-xs"
                            disabled={saving === m.id}
                            onClick={() =>
                              persist({
                                ...m,
                                winnerId: null,
                                status: 'scheduled',
                                participant1Score: null,
                                participant2Score: null,
                              })
                            }>
                            ↺
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="text-center">
                    {!done && !pending && !isBye && (
                      <div className="flex flex-col items-center gap-1">
                        <button
                          className="btn btn-ghost btn-xs"
                          title={`${t('common.walkover')}: ${name(m.participant1Id)}`}
                          disabled={saving === m.id}
                          onClick={() => walkover(m, m.participant1Id!)}>
                          W/O
                        </button>
                        <button
                          className="btn btn-ghost btn-xs"
                          title={`${t('common.walkover')}: ${name(m.participant2Id)}`}
                          disabled={saving === m.id}
                          onClick={() => walkover(m, m.participant2Id!)}>
                          W/O
                        </button>
                        <Link
                          href={`/match?id=${m.id}`}
                          className="btn btn-ghost btn-xs"
                          title={t('match.detail')}>
                          <FiExternalLink />
                        </Link>
                      </div>
                    )}
                    {done && !isBye && (
                      <Link
                        href={`/match?id=${m.id}`}
                        className="btn btn-ghost btn-xs"
                        title={t('match.detail')}>
                        <FiExternalLink />
                      </Link>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
