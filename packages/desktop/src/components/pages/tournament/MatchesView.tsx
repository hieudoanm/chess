import type { FC } from 'react';
import Link from 'next/link';
import { useData } from '@/providers/DataProvider';
import { useI18n } from '@/lib/i18n';
import { MatchRow } from './MatchRow';

interface MatchesViewProps {
  matches: ReturnType<typeof useData>['matches'];
  participants: ReturnType<typeof useData>['participants'];
  tournamentId: string;
}

export const MatchesView: FC<MatchesViewProps> = ({
  matches,
  participants,
  tournamentId,
}) => {
  const { t } = useI18n();
  const getName = (id: string | null) =>
    id
      ? (participants.find((p) => p.id === id)?.name ?? t('common.tbd'))
      : t('common.tbd');

  const rounds = Array.from(new Set(matches.map((m) => m.round))).sort(
    (a, b) => a - b
  );

  return (
    <div className="flex flex-col gap-5">
      <Link
        href={`/participants?id=${tournamentId}`}
        className="btn btn-primary btn-sm w-fit">
        {t('common.add')} {t('tournament.matches')}
      </Link>
      {rounds.map((round) => (
        <div key={round}>
          <h3 className="text-base-content/60 mb-2 text-xs font-semibold tracking-wide uppercase">
            {t('common.round')} {round}
          </h3>
          <div className="flex flex-col gap-1.5">
            {matches
              .filter((m) => m.round === round)
              .map((m) => (
                <MatchRow
                  key={m.id}
                  match={m}
                  getName={getName}
                  href={`/match?id=${m.id}`}
                />
              ))}
          </div>
        </div>
      ))}
    </div>
  );
};
