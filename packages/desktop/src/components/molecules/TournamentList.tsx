import type { FC } from 'react';
import Link from 'next/link';
import { FiAward } from 'react-icons/fi';
import { TournamentCard } from '@/components/molecules/TournamentCard';
import { FormatBadge } from '@/components/molecules/FormatBadge';
import { StatusBadge } from '@/components/molecules/StatusBadge';
import { ContextMenu } from '@/components/atoms/ContextMenu';
import { useTournamentActions } from './useTournamentActions';
import { EmptyState } from '@/components/atoms/EmptyState';
import { formatDate } from '@/lib/utils';
import type { Tournament } from '@/types';
import { useI18n } from '@/lib/i18n';

export type TournamentView = 'grid' | 'list';

interface TournamentListProps {
  loading: boolean;
  tournaments: Tournament[];
  participantCounts: Record<string, number>;
  view?: TournamentView;
}

const TournamentRow: FC<{
  tournament: Tournament;
  participantCount: number;
}> = ({ tournament, participantCount }) => {
  const { contextItems } = useTournamentActions(tournament);
  return (
    <ContextMenu items={contextItems}>
      <Link
        href={`/tournament?id=${tournament.id}`}
        className="border-base-content/10 bg-base-200 hover:bg-base-300 flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium">{tournament.name}</div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <FormatBadge format={tournament.format} />
            <StatusBadge status={tournament.status} />
          </div>
        </div>
        <div className="text-base-content/50 flex shrink-0 flex-col items-end gap-0.5 text-xs">
          <span>
            {participantCount}/{tournament.maxParticipants}
          </span>
          <span>{formatDate(tournament.createdAt)}</span>
        </div>
      </Link>
    </ContextMenu>
  );
};

export const TournamentList: FC<TournamentListProps> = ({
  loading,
  tournaments,
  participantCounts,
  view = 'grid',
}) => {
  const { t } = useI18n();
  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  if (tournaments.length === 0) {
    return (
      <EmptyState
        icon={<FiAward className="text-base-content/30" />}
        title={t('dashboard.empty')}
        description={t('dashboard.emptyHint')}
        action={
          <Link href="/create" className="btn btn-primary btn-sm">
            {t('dashboard.create')}
          </Link>
        }
      />
    );
  }

  if (view === 'list') {
    return (
      <div className="flex flex-col gap-2">
        {tournaments.map((t) => (
          <TournamentRow
            key={t.id}
            tournament={t}
            participantCount={participantCounts[t.id] ?? 0}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {tournaments.map((t) => (
        <TournamentCard
          key={t.id}
          tournament={t}
          participantCount={participantCounts[t.id] ?? 0}
        />
      ))}
    </div>
  );
};
