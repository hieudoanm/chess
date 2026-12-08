import { type TournamentStatus, type MatchStatus } from '@/types';
import { useI18n, type I18nKey } from '@/lib/i18n';

type Status = TournamentStatus | MatchStatus;

interface StatusBadgeProps {
  status: Status;
}

const STATUS_STYLES: Record<Status, string> = {
  draft: 'badge-ghost',
  upcoming: 'badge-info',
  'in-progress': 'badge-warning',
  completed: 'badge-success',
  cancelled: 'badge-error',
  scheduled: 'badge-info',
  postponed: 'badge-ghost',
  walkover: 'badge-error',
};

const STATUS_LABELS: Record<Status, I18nKey> = {
  draft: 'status.draft',
  upcoming: 'status.upcoming',
  'in-progress': 'status.in-progress',
  completed: 'status.completed',
  cancelled: 'status.cancelled',
  scheduled: 'status.scheduled',
  postponed: 'status.postponed',
  walkover: 'status.walkover',
};

export const StatusBadge = ({ status }: StatusBadgeProps) => {
  const { t } = useI18n();
  return (
    <span className={`badge ${STATUS_STYLES[status]}`}>
      {t(STATUS_LABELS[status])}
    </span>
  );
};
