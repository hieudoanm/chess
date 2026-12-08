'use client';

import { useCallback, useMemo } from 'react';
import { FiCopy, FiTrash2 } from 'react-icons/fi';
import { useData } from '@/providers/DataProvider';
import { useI18n } from '@/lib/i18n';
import type { ContextMenuItem } from '@/components/atoms/ContextMenu';
import type { Tournament } from '@/types';

export const useTournamentActions = (
  tournament: Tournament
): { contextItems: ContextMenuItem[] } => {
  const { t } = useI18n();
  const {
    participants,
    matches,
    groups,
    deleteTournament,
    createTournament,
    createParticipants,
    createMatches,
    createGroup,
  } = useData();

  const handleClone = useCallback(async () => {
    const t = await createTournament({
      name: `${tournament.name} (Copy)`,
      description: tournament.description,
      format: tournament.format,
      status: 'draft',
      maxParticipants: tournament.maxParticipants,
    });

    const tournamentParticipants = participants.filter(
      (p) => p.tournamentId === tournament.id
    );
    if (tournamentParticipants.length > 0) {
      const newParticipants = await createParticipants(
        tournamentParticipants.map((p) => ({
          tournamentId: t.id,
          name: p.name,
          seed: p.seed,
          rating: p.rating,
          groupId: p.groupId,
        }))
      );

      const oldToNew = new Map(
        tournamentParticipants.map((p, i) => [p.id, newParticipants[i].id])
      );

      const tournamentMatches = matches.filter(
        (m) => m.tournamentId === tournament.id
      );
      if (tournamentMatches.length > 0) {
        await createMatches(
          tournamentMatches.map((m) => ({
            tournamentId: t.id,
            round: m.round,
            bracket: m.bracket,
            participant1Id: m.participant1Id
              ? (oldToNew.get(m.participant1Id) ?? null)
              : null,
            participant2Id: m.participant2Id
              ? (oldToNew.get(m.participant2Id) ?? null)
              : null,
            participant1Score: null,
            participant2Score: null,
            winnerId: null,
            status: 'scheduled' as const,
          }))
        );
      }

      const tournamentGroups = groups.filter(
        (g) => g.tournamentId === tournament.id
      );
      for (const g of tournamentGroups) {
        await createGroup({
          tournamentId: t.id,
          name: g.name,
          participantIds: g.participantIds
            .map((pid) => oldToNew.get(pid))
            .filter((pid): pid is string => pid !== undefined),
        });
      }
    }
  }, [
    tournament,
    participants,
    matches,
    groups,
    createTournament,
    createParticipants,
    createMatches,
    createGroup,
  ]);

  const handleDelete = useCallback(() => {
    if (window.confirm(t('common.deleteNamed', { name: tournament.name }))) {
      deleteTournament(tournament.id);
    }
  }, [tournament, deleteTournament, t]);

  const contextItems = useMemo<ContextMenuItem[]>(
    () => [
      { label: t('tournament.clone'), icon: <FiCopy />, onClick: handleClone },
      ...(!tournament.isSample
        ? [
            {
              label: t('common.delete'),
              icon: <FiTrash2 />,
              destructive: true,
              onClick: handleDelete,
            },
          ]
        : []),
    ],
    [t, tournament.isSample, handleClone, handleDelete]
  );

  return { contextItems };
};
