'use client';

import { formatDate } from '@/lib/utils';
import type { Tournament } from '@/types';
import Link from 'next/link';
import { ContextMenu } from '@/components/atoms/ContextMenu';
import { useTournamentActions } from './useTournamentActions';
import { FormatBadge } from './FormatBadge';
import { StatusBadge } from './StatusBadge';

interface TournamentCardProps {
  tournament: Tournament;
  participantCount: number;
}

export const TournamentCard = ({
  tournament,
  participantCount,
}: TournamentCardProps) => {
  const { contextItems } = useTournamentActions(tournament);

  return (
    <ContextMenu items={contextItems}>
      <Link
        href={`/tournament?id=${tournament.id}`}
        className="border-base-content/10 bg-base-200 hover:bg-base-300 block rounded-2xl border p-3 transition-colors sm:p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="text-base-content truncate text-base font-medium">
              {tournament.name}
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <FormatBadge format={tournament.format} />
              <StatusBadge status={tournament.status} />
            </div>
          </div>
          <div className="text-base-content/50 flex shrink-0 flex-col items-end gap-1 text-xs">
            <span>
              {participantCount}/{tournament.maxParticipants}
            </span>
            <span>{formatDate(tournament.createdAt)}</span>
          </div>
        </div>
      </Link>
    </ContextMenu>
  );
};
