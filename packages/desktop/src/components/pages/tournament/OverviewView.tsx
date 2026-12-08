import type { FC } from 'react';
import { formatDate } from '@/lib/utils';
import { useData } from '@/providers/DataProvider';
import { useI18n, type I18nKey } from '@/lib/i18n';
import type { Tiebreaker } from '@/types';

const tbI18n: Record<Tiebreaker, I18nKey> = {
  buchholz: 'tb.buchholz',
  'sonneborn-berger': 'tb.sonnebornBerger',
  average: 'tb.average',
  progress: 'tb.progress',
  'head-to-head': 'tb.headToHead',
};

interface OverviewViewProps {
  tournament: ReturnType<typeof useData>['tournaments'][number];
  participants: ReturnType<typeof useData>['participants'];
  matches: ReturnType<typeof useData>['matches'];
  onStart: () => void;
  onDelete: () => void;
  onClone: () => void;
}

export const OverviewView: FC<OverviewViewProps> = ({
  tournament,
  participants,
  matches,
  onStart,
  onDelete,
  onClone,
}) => {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-6">
      {tournament.description && (
        <div className="border-base-content/10 bg-base-200 rounded-2xl border p-4">
          <p className="text-base-content/50 text-sm">
            {t('tournament.description')}
          </p>
          <p className="mt-1">{tournament.description}</p>
        </div>
      )}

      <div className="border-base-content/10 bg-base-200 rounded-2xl border p-4">
        <div className="flex flex-col gap-3">
          <InfoRow
            label={t('tournament.format')}
            value={t(`format.${tournament.format}` as I18nKey)}
          />
          {(tournament.bestOf ?? 1) > 1 && (
            <InfoRow
              label={t('tournament.bestOf')}
              value={t('tournament.bestOf') + ` ${tournament.bestOf}`}
            />
          )}
          {tournament.scoringRule && tournament.scoringRule !== 'standard' && (
            <InfoRow
              label={t('tournament.scoring')}
              value={t(`score.${tournament.scoringRule}` as I18nKey)}
            />
          )}
          {tournament.thirdPlacePlayoff && (
            <InfoRow
              label={t('tournament.thirdPlace')}
              value={t('tournament.playoff')}
            />
          )}
          {tournament.tiebreakers && tournament.tiebreakers.length > 0 && (
            <InfoRow
              label={t('tournament.tiebreakers')}
              value={tournament.tiebreakers
                .map((tb) => tbI18n[tb])
                .map((k) => t(k))
                .join(', ')}
            />
          )}
          <InfoRow
            label={t('tournament.participants')}
            value={`${participants.length}/${tournament.maxParticipants}`}
          />
          <InfoRow
            label={t('tournament.matches')}
            value={String(matches.length)}
          />
          <InfoRow
            label={t('tournament.created')}
            value={formatDate(tournament.createdAt)}
          />
          {tournament.startDate && (
            <InfoRow
              label="Start Date"
              value={formatDate(tournament.startDate)}
            />
          )}
          {tournament.year !== undefined && (
            <InfoRow
              label={t('tournament.year')}
              value={String(tournament.year)}
            />
          )}
          {tournament.venue && (
            <InfoRow label={t('tournament.venue')} value={tournament.venue} />
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {tournament.status === 'draft' && participants.length >= 2 && (
          <button onClick={onStart} className="btn btn-primary w-full">
            {t('tournament.start')}
          </button>
        )}
        {tournament.status === 'draft' && participants.length < 2 && (
          <div className="text-base-content/50 text-center text-sm">
            {t('tournament.startHint')}
          </div>
        )}
        <button
          onClick={onClone}
          className="btn btn-neutral w-full"
          disabled={participants.length === 0}>
          {t('tournament.clone')}
        </button>
        <button onClick={onDelete} className="btn btn-error btn-soft w-full">
          {t('tournament.delete')}
        </button>
      </div>
    </div>
  );
};

const InfoRow: FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex items-center justify-between">
    <span className="text-base-content/50 text-sm">{label}</span>
    <span className="font-mono text-sm font-bold">{value}</span>
  </div>
);
